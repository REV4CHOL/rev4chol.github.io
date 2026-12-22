/** A PIXEL-ART STAGE FOR ORDINARY PAGES: a canvas that fills its host's box and hands a drawing function the loader's
 *  own grid (src/shell/loader/layout.ts: one art px = U whole device px, centred), so `sq`, `fig`, `orbit`, `trail`
 *  from src/shell/loader/engine.ts draw on it as they do on the loading screen.
 *
 *  THE HOST is the caller's: it must be POSITIONED (relative, absolute...) and have a size of its own. The canvas lies
 *  over its padding box, takes no press, and never changes its size.
 *  THE CLOCK steps 12 times a second (6 at LITE) and only while the host is on screen, the page is shown and MOTION is
 *  on; at any other time no frame is asked for. MOTION OFF draws one still picture.
 *  FOR THE CALLER: move things by `f.t` (seconds), not `f.n`: a step is twice as long at LITE. Hand `t: f.t` to `fig`:
 *  its own shared clock belongs to the loading screen. */
import { LAND_CLUSTER, PORT_CLUSTER, type Stage } from '../shell/loader/layout';
import { figReady, loadAssets, sheetReady } from '../shell/loader/engine';
import { reducedMotion } from './env';
import { posterZoom } from './poster-lock';
import { quality } from './quality';

/** the picture's size in art pixels */
export interface PixelSpec { w: number; h: number }
/** One frame. The object is reused: read it, never keep it. t: seconds of running time; n: the step; still: MOTION OFF */
export interface PixelFrame { g: CanvasRenderingContext2D; L: Stage; t: number; n: number; still: boolean; tier: 0 | 1 | 2 }
export interface PixelStageOpts {
  /** the picture's size in art px for a host box of this many CSS px (called again when the box changes). The px are the
   *  page's own (the plate's, on a poster-locked page), so browser zoom never changes the answer */
  spec(cssW: number, cssH: number): PixelSpec;
  /** draw one frame; the canvas is already cleared (transparent) and imageSmoothing is off */
  draw(f: PixelFrame): void;
  /** the time (s) drawn while MOTION is OFF. Default 6. */
  stillAt?: number;
  /** needs the loader's sprite sheet: nothing is drawn until it is in. Default false. */
  cast?: boolean;
  /** 'contain' (default): the whole picture inside the box, centred. 'cover': fills the box, centred, overflow cut. */
  fit?: 'contain' | 'cover';
}
export interface PixelStage { readonly canvas: HTMLCanvasElement; readonly L: Stage | null; redraw(): void; destroy(): void }

/** The Stage for a box (cssW x cssH CSS px on screen, i.e. viewport px) and a picture of spec art px. U is never under
 *  1: a box smaller than the picture shows its middle. */
export function stageForBox(cssW: number, cssH: number, dpr: number, spec: PixelSpec, fit: 'contain' | 'cover' = 'contain'): Stage {
  const dw = Math.round(cssW * dpr), dh = Math.round(cssH * dpr), portrait = cssW / cssH < 0.9;
  const aw = Math.max(1, Math.round(spec.w)), ah = Math.max(1, Math.round(spec.h));
  const U = Math.max(1, fit === 'cover' ? Math.ceil(Math.max(dw / aw, dh / ah)) : Math.floor(Math.min(dw / aw, dh / ah)));
  return {
    dpr, vw: cssW, vh: cssH, dw, dh, portrait, U, aw, ah,
    ox: Math.floor((dw - aw * U) / 2), oy: Math.floor((dh - ah * U) / 2),
    G: portrait ? PORT_CLUSTER : LAND_CLUSTER, // (the loader's name and log: not used here, the type asks for it)
  };
}

/** How many steps a second at a tier (FULL and BALANCED 12, LITE 6). */
export function stepsFor(tier: 0 | 1 | 2): number { return tier === 0 ? 6 : 12; }

/** The sheet and the two small pictures (moon, plus) come one by one: how many of the three are in. */
const castIn = (): number => Number(sheetReady()) + Number(figReady('moon')) + Number(figReady('plus'));
let asked = false;
function askCast(): void {
  if (asked || castIn() === 3) return;
  asked = true;
  loadAssets(`${import.meta.env.BASE_URL}content/loader/`);
}
const POLL_MS = 200;
/** under MOTION OFF the wait ends after 30 s: a picture that has not come by then is not coming */
const POLLS = 150;

export function mountPixelStage(host: HTMLElement, opts: PixelStageOpts): PixelStage {
  const canvas = document.createElement('canvas');
  canvas.className = 'px-stage';
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;image-rendering:pixelated';
  host.append(canvas);
  const g = canvas.getContext('2d');
  const stillAt = opts.stillAt ?? 6;

  let L: Stage | null = null, tier = quality.tier(), calm = reducedMotion(), zoom = posterZoom();
  let seen = false, dead = false, dirty = true;
  let t = 0, last = -1, lastN = -1; // (last: the previous frame's stamp, -1 after a pause, so t never jumps)
  let raf = 0, layoutRaf = 0, poll = 0, polls = 0, got = 0;
  let f: PixelFrame | null = null;

  const paint = (at: number): void => {
    if (!L || !g || (opts.cast && !sheetReady())) return;
    const n = Math.floor(at * stepsFor(tier) + 1e-6);
    if (!dirty && n === lastN) return;
    dirty = false; lastN = n;
    if (!f) f = { g, L, t: at, n, still: calm, tier };
    f.L = L; f.t = at; f.n = n; f.still = calm; f.tier = tier;
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    g.clearRect(0, 0, L.dw, L.dh); g.imageSmoothingEnabled = false;
    try { opts.draw(f); } catch (e) { fail(e); }
  };

  const frame = (now: number): void => {
    raf = requestAnimationFrame(frame);
    if (last >= 0) t += Math.min(0.25, Math.max(0, now - last) / 1000);
    last = now;
    paint(t);
  };
  const stop = (): void => { if (raf) cancelAnimationFrame(raf); raf = 0; last = -1; };

  /** MOTION OFF: the one picture, drawn again as each part of the cast arrives */
  const still = (): void => {
    paint(stillAt);
    if (dead || !opts.cast || poll || polls >= POLLS || castIn() === 3) return;
    poll = window.setTimeout(() => {
      poll = 0; polls++;
      const now = castIn();
      if (now !== got) { got = now; dirty = true; }
      still();
    }, POLL_MS);
  };

  /** runs, stands still or waits: whatever the page asks for now */
  const sync = (): void => {
    if (dead) return;
    const was = calm;
    calm = reducedMotion();
    if (calm !== was) dirty = true;
    if (calm) { stop(); still(); return; }
    clearTimeout(poll); poll = 0;
    if (seen && L && !document.hidden) { if (!raf) raf = requestAnimationFrame(frame); } else stop();
  };

  const layout = (): void => {
    if (dead) return;
    zoom = posterZoom();
    const r = canvas.getBoundingClientRect(); // (the canvas is the host's padding box: a border is not counted)
    if (r.width <= 0 || r.height <= 0) { L = null; sync(); return; }
    const dpr = Math.min(window.devicePixelRatio || 1, tier === 0 ? 1.5 : 2);
    let next: Stage;
    try { next = stageForBox(r.width, r.height, dpr, opts.spec(r.width / zoom, r.height / zoom), opts.fit); } catch (e) { fail(e); return; }
    const same = L && L.dw === next.dw && L.dh === next.dh && L.aw === next.aw && L.ah === next.ah;
    L = next;
    if (!same) {
      if (canvas.width !== L.dw) canvas.width = L.dw;
      if (canvas.height !== L.dh) canvas.height = L.dh;
      dirty = true;
    }
    if (raf && dirty) paint(t); // (a new size empties the canvas: filled again before the screen shows it)
    sync();
  };
  /** after every other listener of this event (the poster lock sets its zoom in one) */
  const askLayout = (): void => { if (!layoutRaf && !dead) layoutRaf = requestAnimationFrame(() => { layoutRaf = 0; layout(); }); };

  const onShown = (): void => { dirty = true; sync(); }; // (a phone may empty a canvas behind a hidden page)
  const sizes = new ResizeObserver(layout);
  const sight = new IntersectionObserver((es) => { seen = es[es.length - 1].isIntersecting; sync(); }, { rootMargin: '100px' });
  // <html>'s classes carry the MOTION switch; <body>'s style carries the poster lock's zoom, which can change with no
  // resize event (Back, a monitor change)
  const marks = new MutationObserver(() => {
    if (reducedMotion() !== calm) sync();
    if (posterZoom() !== zoom) askLayout();
  });
  const offTier = quality.on((next) => { tier = next; dirty = true; askLayout(); });

  const halt = (): void => {
    if (dead) return;
    dead = true;
    stop();
    if (layoutRaf) cancelAnimationFrame(layoutRaf);
    clearTimeout(poll);
    sizes.disconnect(); sight.disconnect(); marks.disconnect(); offTier();
    window.removeEventListener('resize', askLayout);
    document.removeEventListener('visibilitychange', onShown);
  };
  /** decoration never breaks a page: the first error stops the stage and leaves it empty */
  const fail = (e: unknown): void => {
    halt();
    canvas.width = 0;
    console.warn('pixel stage stopped', e);
  };

  if (!g) halt();
  else {
    if (opts.cast) { askCast(); got = castIn(); }
    window.addEventListener('resize', askLayout);
    document.addEventListener('visibilitychange', onShown);
    marks.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    marks.observe(document.body, { attributes: true, attributeFilter: ['style'] });
    sizes.observe(host);
    sight.observe(host);
    layout();
  }

  return {
    canvas,
    get L() { return L; },
    redraw() { dirty = true; if (!dead && calm) still(); }, // (running: the next frame draws it; paused: the first one back)
    destroy() { halt(); canvas.remove(); },
  };
}
