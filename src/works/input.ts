import { pageZoomed } from '../lib/page-zoom';

export interface Bounds { minX: number; maxX: number; minY: number; maxY: number }

/**
 * Lets the pan controller drive a camera zoom without knowing the renderer: `get`/`set`
 * the current scale, `center` is the screen point the world container is anchored to.
 * The controller keeps the world point under the fingers fixed while scale changes.
 */
export interface ZoomHost {
  get(): number;
  set(s: number): void;
  center(): { x: number; y: number };
  /** Optional zoom-out floor override — small screens use it to reach a
   *  desktop-wide overview instead of stopping at the default 0.5. */
  min?(): number;
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/**
 * Release velocity ceiling, px per 60Hz frame. A vigorous human flick peaks around
 * 40–50; the cap only exists so a mis-sampled gesture can never eject the camera
 * (70 px/frame coasts ~875px total — about two phone screens, never "lost in the void").
 */
const MAX_VEL = 70;

/** Pinch zoom range: 0.5 shows the whole neighborhood, 2 reads a pane full-screen on a phone. */
const MIN_SCALE = 0.5;
const MAX_SCALE = 2;

/** Two wheels of one trackpad pinch never stand further apart than this. */
const WHEEL_PAUSE_MS = 250;

/** Drag/inertia/rubber-band camera. pos is the camera offset applied to the world. */
export class PanController {
  pos = { x: 0, y: 0 };
  dragging = false;
  lastGestureDist = 0;
  private vel = { x: 0, y: 0 };
  /** Unclamped drag position — the rubber band is a fixed 35% of (raw - clamp), not a per-frame decay. */
  private raw = { x: 0, y: 0 };
  private last = { x: 0, y: 0 };
  /** Event-time clock (same origin as performance.now()) of the last processed sample. */
  private lastStamp = 0;
  /** The single pointer that owns the pan — every other finger is ignored for deltas. */
  private activeId: number | null = null;
  /** Every live pointer, so a lifted first finger can hand the drag to a survivor. */
  private touches = new Map<number, { x: number; y: number }>();
  /** The press in progress began on something that keeps it (`keeps`): the wall stays where it is, and this is where the
   *  hand is; a second finger makes it a pinch like any other. */
  held: { x: number; y: number } | null = null;
  /** Does what lies at this screen point keep a press for itself? (works/teddy/: a hand on him pets him) */
  keeps: ((x: number, y: number) => boolean) | null = null;
  /** Finger distance of the pinch in progress, or null when not pinching. */
  private pinchDist: number | null = null;

  constructor(
    private el: HTMLElement,
    private bounds: Bounds,
    private inertia = true,
    private zoomHost?: ZoomHost,
    /** The visitor's hand takes the wall (the main press, a wheel, a trackpad's pinch, an arrow key), told before the
     *  wall's place is read: whoever is gliding `pos` stops it here. A glide left running rewrote `pos` under the
     *  finger, and the wall jumped by the whole drag when the glide ended. */
    private onGrab?: () => void,
  ) {
    el.addEventListener('pointerdown', this.onDown);
    el.addEventListener('pointermove', this.onMove);
    el.addEventListener('pointerup', this.onUp);
    el.addEventListener('pointercancel', this.onUp);
    // THE DESKTOP'S ZOOM (owner, on a Mac Studio: "I cannot zoom out or in in the Works section" — the floor only knew
    // a two-finger pinch on a touch screen): a trackpad's pinch arrives as a wheel with ctrlKey held (Chrome, Edge,
    // Firefox) or as Safari's gesture events; EVERY OTHER WHEEL ZOOMS TOO, a mouse's and a trackpad's two-finger scroll
    // alike (onWheel says why). A drag moves the wall; a wheel never does.
    // Every zoom is about the cursor, the world point under it held still, as the pinch does.
    el.addEventListener('wheel', this.onWheel, { passive: false });
    el.addEventListener('gesturestart', this.onGestureStart as EventListener, { passive: false });
    el.addEventListener('gesturechange', this.onGestureChange as EventListener, { passive: false });
    el.addEventListener('gestureend', this.onGestureEnd as EventListener, { passive: false });
  }

  /** Zoom by a factor about a screen point, the world point under it held still; clamped to the host's range. The
   *  caller settles `pos` from `raw` afterwards (applyDelta does). */
  zoomAbout(px: number, py: number, factor: number): boolean {
    if (!this.zoomHost || !(factor > 0)) return false;
    const sOld = this.zoomHost.get();
    const floor = Math.min(this.zoomHost.min?.() ?? MIN_SCALE, MIN_SCALE);
    const sNew = clamp(sOld * factor, floor, MAX_SCALE);
    if (sNew === sOld) return false;
    // world = (p - C - pos) / s  =>  pos' = p - C - world * s'
    const C = this.zoomHost.center();
    const k = sNew / sOld;
    this.raw.x = px - C.x - (px - C.x - this.raw.x) * k;
    this.raw.y = py - C.y - (py - C.y - this.raw.y) * k;
    this.zoomHost.set(sNew);
    return true;
  }

  /** A wheel or a gesture starts no drag: pick up from where the floor IS (a coast, a panTo) as a pointer's down does. */
  private settleRaw(): void {
    if (this.dragging) return;
    this.onGrab?.();
    this.raw = { ...this.pos };
    this.vel = { x: 0, y: 0 };
  }
  /** THE WHEEL ZOOMS, ALWAYS (owner, 2026-11-25, on a PC: "for work section, it's should have been only mouse scrolling
   *  to zoom in and out. Instead it just move around. I have to press Ctrl+ scrolling for the zoom to work"; the wall's
   *  own line says SCROLL TO ZOOM). It used to zoom only when the step looked like a classic mouse notch (a whole number
   *  of 40 px or more, nothing sideways) and to pan otherwise, taking the rest for a trackpad. That was a guess at the
   *  device, and a wrong one: a notch is 100 px only at a browser zoom of 100 % with Windows' three lines a notch (at
   *  110 % it is 90.909, at 150 % 66.667), and a smooth wheel sends small steps. Never guess the device from a wheel's
   *  numbers again. The up-and-down part zooms about the cursor; the sideways part does nothing. */
  private onWheel = (e: WheelEvent) => {
    // (a page zoomed by a trackpad's pinch is the browser's to bring back and to move about in: lib/page-zoom.ts. A pinch
    // here is a run of wheels with ctrl held and no end told, so one that began so is the page's until the run pauses)
    if (pageZoomed() || (e.ctrlKey && e.timeStamp - this.pagesWheelAt < WHEEL_PAUSE_MS)) { this.pagesWheelAt = e.timeStamp; return; }
    e.preventDefault(); // (the page under the floor must neither scroll nor browser-zoom)
    const k = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 100 : 1; // lines, pages → px
    const dy = e.deltaY * k;
    if (!dy) return;
    this.settleRaw();
    // (a pinch, ctrl held by the browser, comes in small steps: it turns faster)
    const factor = Math.exp(-dy * (e.ctrlKey ? 0.01 : 0.0025));
    if (this.zoomAbout(e.clientX, e.clientY, factor)) this.applyDelta(0, 0, 0);
  };
  /** When the last wheel left to a zoomed page came (its own clock). */
  private pagesWheelAt = -Infinity;
  /** Safari's pinch: GestureEvent.scale is cumulative from the gesture's start. */
  private gestureScale = 1;
  /** This pinch is the browser's, to its end: it began, or was met, while the page itself was zoomed (lib/page-zoom.ts;
   *  owner, 2026-12-23, on an iPhone: "Cant zoom out. Stuck"). Cancelled, the page could never be brought back; and a
   *  pinch that brings it back to 1 does not turn into the wall's half-way. */
  private pagesPinch = false;
  private onGestureStart = (e: Event & { scale?: number }) => {
    this.pagesPinch = pageZoomed();
    if (this.pagesPinch) return;
    e.preventDefault(); this.settleRaw(); this.gestureScale = e.scale ?? 1;
  };
  private onGestureChange = (e: Event & { scale?: number; clientX?: number; clientY?: number }) => {
    if (this.pagesPinch ||= pageZoomed()) return;
    e.preventDefault();
    const s = e.scale ?? 1;
    if (this.gestureScale > 0 && this.zoomAbout(e.clientX ?? 0, e.clientY ?? 0, s / this.gestureScale)) this.applyDelta(0, 0, 0);
    this.gestureScale = s;
  };
  private onGestureEnd = (e: Event) => {
    if (!this.pagesPinch) e.preventDefault();
    this.pagesPinch = false;
    this.gestureScale = 1;
  };

  /** Camera bounds in screen px scale with the zoom (world extents shrink when zoomed out). */
  private b(): Bounds {
    const s = this.zoomHost?.get() ?? 1;
    return {
      minX: this.bounds.minX * s,
      maxX: this.bounds.maxX * s,
      minY: this.bounds.minY * s,
      maxY: this.bounds.maxY * s,
    };
  }

  /**
   * Event timeStamp shares performance.now()'s origin and carries the HARDWARE sample
   * time, so bursts of queued-up moves delivered in one task still show their honest
   * spacing. Handler-run time (the old clock) made those bursts look 1ms apart and
   * inflated release velocity up to 16x — the mobile fling bug.
   */
  private stamp(e: PointerEvent): number {
    return e.timeStamp || performance.now();
  }

  private onDown = (e: PointerEvent) => {
    // Only the main button drags the wall (a finger, a pen's tip, a mouse's left): a right press is the browser's menu
    // and a middle one is the browser's, or opens a pane's film in a new tab with a mouse (works/world.ts), so neither
    // moves the wall nor takes the pointer.
    // (A press that names no button counts as the main one.)
    if (e.button > 0) return;
    const id = e.pointerId ?? 0;
    // A first finger lands only when no other is down: whatever still stands on record is a finger whose lift never came
    // here (the browser took it, the app was left), and this one would be taken for its pinch's second.
    if (e.isPrimary === true && e.pointerType === 'touch' && this.touches.size) {
      this.touches.clear();
      this.activeId = null;
      this.dragging = false;
      this.pinchDist = null;
      this.held = null;
    }
    this.touches.set(id, { x: e.clientX, y: e.clientY });
    // capture on the actual down-target (the Pixi canvas), not this.el: capturing on the
    // parent retargets pointerup away from the canvas, which makes Pixi treat every up as
    // "outside" and kills pointertap on tiles. Captured events still bubble through this.el.
    // (Element is guarded the same way src/lib/env.ts guards `window` — this file's tests
    // run under vitest's plain `node` environment, which has no DOM globals at all.)
    const target = typeof Element !== 'undefined' && e.target instanceof Element ? e.target : this.el;
    try {
      target.setPointerCapture(e.pointerId);
    } catch {
      /* synthetic or already-released pointers can't be captured — dragging still works */
    }
    // extra fingers must not restart or steer the one-finger drag — but exactly two
    // fingers begin a pinch: zoom + pan by the midpoint from here on
    if (this.dragging && this.activeId !== null && id !== this.activeId) {
      this.held = null;
      if (this.zoomHost && this.touches.size === 2) {
        if (!pageZoomed()) { // (zoomed, two fingers are the browser's; the moves before it takes them zoom no wall)
          const [p1, p2] = [...this.touches.values()];
          this.pinchDist = Math.hypot(p2.x - p1.x, p2.y - p1.y);
          this.last = { x: (p1.x + p2.x) / 2, y: (p1.y + p2.y) / 2 };
          this.lastStamp = this.stamp(e);
        }
        this.vel = { x: 0, y: 0 };
        this.lastGestureDist += 10; // a pinch is never a tap
      }
      return;
    }
    this.activeId = id;
    this.dragging = true;
    this.lastGestureDist = 0;
    this.vel = { x: 0, y: 0 };
    this.onGrab?.();
    this.raw = { ...this.pos };
    this.last = { x: e.clientX, y: e.clientY };
    this.lastStamp = this.stamp(e);
    this.held = this.keeps?.(e.clientX, e.clientY) ? { x: e.clientX, y: e.clientY } : null;
  };

  private onMove = (e: PointerEvent) => {
    const id = e.pointerId ?? this.activeId;
    const t = id !== null ? this.touches.get(id) : undefined;
    if (t) { t.x = e.clientX; t.y = e.clientY; }
    if (this.pinchDist !== null && this.touches.size >= 2 && t) {
      this.movePinch(this.stamp(e));
      return;
    }
    if (!this.dragging || id !== this.activeId) return;
    const now = this.stamp(e);
    if (this.held) { // (counted, so that a stroke is no tap)
      this.held = { x: e.clientX, y: e.clientY };
      this.lastGestureDist += Math.hypot(e.clientX - this.last.x, e.clientY - this.last.y);
      this.last = { ...this.held };
      this.lastStamp = now;
      return;
    }
    this.applyDelta(e.clientX - this.last.x, e.clientY - this.last.y, now - this.lastStamp);
    this.last = { x: e.clientX, y: e.clientY };
    this.lastStamp = now;
  };

  /** Zoom by the finger-distance ratio about the midpoint, then pan by the midpoint drift. */
  private movePinch(now: number): void {
    const [p1, p2] = [...this.touches.values()];
    const d = Math.hypot(p2.x - p1.x, p2.y - p1.y);
    const mid = { x: (p1.x + p2.x) / 2, y: (p1.y + p2.y) / 2 };
    if (this.pinchDist! > 0 && d > 0) this.zoomAbout(mid.x, mid.y, d / this.pinchDist!); // the world point under the fingers held still
    this.pinchDist = d;
    this.applyDelta(mid.x - this.last.x, mid.y - this.last.y, now - this.lastStamp);
    this.last = mid;
    this.lastStamp = now;
  }

  private applyDelta(dx: number, dy: number, dt: number): void {
    this.raw.x += dx;
    this.raw.y += dy;
    this.lastGestureDist += Math.hypot(dx, dy);
    // dt < 4ms means two samples from (near) the same instant — a velocity read there
    // is noise; keep the previous sample instead. The cap bounds whatever remains.
    if (this.inertia && dt >= 4) {
      let vx = (dx / dt) * 16;
      let vy = (dy / dt) * 16;
      const mag = Math.hypot(vx, vy);
      if (mag > MAX_VEL) {
        vx *= MAX_VEL / mag;
        vy *= MAX_VEL / mag;
      }
      this.vel = { x: vx, y: vy };
    }
    // Rubber band is distance-proportional: overshoot shown is always 35% of the actual
    // overshoot distance, so it's constant regardless of how fast or in how many steps
    // the drag covered that distance. pos === raw exactly while inside bounds.
    const b = this.b();
    const clampX = clamp(this.raw.x, b.minX, b.maxX);
    const clampY = clamp(this.raw.y, b.minY, b.maxY);
    this.pos.x = clampX + (this.raw.x - clampX) * 0.35;
    this.pos.y = clampY + (this.raw.y - clampY) * 0.35;
  }

  private onUp = (e: PointerEvent) => {
    const id = e.pointerId ?? this.activeId;
    if (id !== null) this.touches.delete(id);
    if (this.touches.size < 2) this.pinchDist = null;
    if (id !== this.activeId) return; // a helper finger lifted; the drag continues untouched
    // hand the drag to a surviving finger with no position jump and no inherited velocity
    const next = this.touches.entries().next();
    if (!next.done) {
      const [nid, npos] = next.value;
      this.activeId = nid;
      this.last = { x: npos.x, y: npos.y };
      this.lastStamp = this.stamp(e);
      this.vel = { x: 0, y: 0 };
      return;
    }
    this.activeId = null;
    this.dragging = false;
    this.held = null;
    // A pointer that sat still before release leaves a stale, possibly-seconds-old
    // velocity in this.vel (it's only ever written on move) — don't fling from it.
    // Nor from a finger the browser took for its own (pointercancel: it is moving the zoomed page, not throwing the wall).
    if (e.type === 'pointercancel' || this.stamp(e) - this.lastStamp > 80) {
      this.vel = { x: 0, y: 0 };
    }
  };

  /** Remove the host listeners — required before mounting a new world on the same host. */
  dispose(): void {
    this.el.removeEventListener('pointerdown', this.onDown);
    this.el.removeEventListener('pointermove', this.onMove);
    this.el.removeEventListener('pointerup', this.onUp);
    this.el.removeEventListener('pointercancel', this.onUp);
    this.el.removeEventListener('wheel', this.onWheel);
    this.el.removeEventListener('gesturestart', this.onGestureStart as EventListener);
    this.el.removeEventListener('gesturechange', this.onGestureChange as EventListener);
    this.el.removeEventListener('gestureend', this.onGestureEnd as EventListener);
    this.touches.clear();
  }

  /** Still gliding from a release: the floor has not come to rest (world.ts returns a strayed floor only at rest). */
  get coasting(): boolean {
    return Math.hypot(this.vel.x, this.vel.y) > 0.5;
  }

  panBy(dx: number, dy: number): void {
    this.onGrab?.();
    this.pos.x += dx;
    this.pos.y += dy;
    this.raw.x += dx;
    this.raw.y += dy;
    this.vel = { x: 0, y: 0 };
  }

  panTo(x: number, y: number): void {
    this.pos.x = x;
    this.pos.y = y;
    this.vel = { x: 0, y: 0 };
  }

  /**
   * Advance physics by dtMs of real time (default: one 60Hz frame). Friction, spring-home
   * and the resulting coast distance are all expressed relative to that 60Hz reference frame
   * and scaled by dtMs/16.667, so behavior no longer depends on the ticker's actual rate.
   */
  tick(dtMs = 16.667): void {
    if (!this.dragging) {
      const steps = dtMs / 16.667;
      this.pos.x += this.vel.x * steps;
      this.pos.y += this.vel.y * steps;
      this.vel.x *= Math.pow(0.92, steps);
      this.vel.y *= Math.pow(0.92, steps);
      if (Math.abs(this.vel.x) < 0.01) this.vel.x = 0;
      if (Math.abs(this.vel.y) < 0.01) this.vel.y = 0;
      const b = this.b();
      const cx = clamp(this.pos.x, b.minX, b.maxX);
      const cy = clamp(this.pos.y, b.minY, b.maxY);
      const spring = 1 - Math.pow(1 - 0.14, steps);
      this.pos.x += (cx - this.pos.x) * spring;
      this.pos.y += (cy - this.pos.y) * spring;
    }
  }
}
