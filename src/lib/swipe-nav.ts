/**
 * Physical swipe navigation: touch visitors scroll through the site as if the
 * pages were stacked — the page follows the thumb (a glide), the destination's
 * station card shows through behind it, and releasing past the threshold
 * commits the move. Finger up = onward through the nav, finger down = back.
 *
 * Pure math lives up top (`classifySwipe`, `glideCommit`, `navNeighbors` — all
 * unit-tested); `armGlideNav` is the one DOM armer, called per page.
 */
import { finePointer, reducedMotion } from './env';
import { music } from './music';
import { onPageEnd, pageSignal } from './page-end';
import { pageOf } from './page-path';
import { pageZoomed } from './page-zoom';
import { sound } from './sound';
import { leaveTo } from './transitions';

export interface NavStop { label: string; href: string }

const MIN_SWIPE = 70; // px of net rise for an unhurried swipe (calm-mode path)
const MIN_FLICK = 45; // px floor for the fast-flick path
const MAX_MS = 900; // slower than this is a drift, not a swipe
const FLICK_V = 0.35; // px/ms — flick speed threshold
const INTENT = 1.5; // travel must beat |cross-axis| by this ratio

/** Does this net pointer travel read as a deliberate vertical swipe up? */
export function classifySwipe(dx: number, dy: number, dtMs: number): boolean {
  if (dy >= 0) return false; // downward or flat
  const rise = -dy;
  if (rise < Math.abs(dx) * INTENT) return false; // sideways intent
  if (rise >= MIN_SWIPE && dtMs <= MAX_MS) return true;
  return rise >= MIN_FLICK && dtMs > 0 && rise / dtMs >= FLICK_V;
}

/** Release decision for a glide: deep enough drag, or a genuine flick. */
export function glideCommit(dragPx: number, vh: number, vel: number): boolean {
  if (dragPx >= vh * 0.22) return true;
  return dragPx >= 40 && vel >= 0.5;
}

/** The page before and after `path` in the nav — the chain IS the menu order. It starts at WORK, the landing page,
 *  whichever of its addresses it was opened by (page-path.ts). */
export function navNeighbors(
  nav: NavStop[],
  path: string,
): { prev: NavStop | null; next: NavStop | null } {
  const here = pageOf(path);
  const i = nav.findIndex((n) => pageOf(n.href) === here);
  if (i < 0) return { prev: null, next: null };
  return { prev: nav[i - 1] ?? null, next: nav[i + 1] ?? null };
}

/** May a swipe in `dir` leave a page that scrolls? Only at that end of its own length (6 px of slack): onward once
 *  it is scrolled to its foot, back from its top. A page that fits its screen is at both ends at once. (The review's
 *  walkthroughs, 2026-11-25: CONTACT armed the glide with no such check, so on a phone every swipe up dragged it
 *  toward STORY and its lower part could never be scrolled to.) */
export function scrollEdge(dir: 1 | -1, scrollTop: number, viewH: number, scrollH: number): boolean {
  return dir > 0 ? scrollTop + viewH >= scrollH - 6 : scrollTop <= 6;
}

/** How far down the page the screen's top stands: the scroll, held to the page's own length (iOS reads past either end
 *  while it bounces). */
export function glideTop(scrollTop: number, viewH: number, scrollH: number): number {
  return Math.min(Math.max(0, scrollTop), Math.max(0, scrollH - viewH));
}

/** Is this wheel a zoom? Ctrl held with the wheel is the browser's own zoom, and Chrome, Edge and Firefox hand a
 *  trackpad's pinch to the page as a wheel with Ctrl held (works/input.ts reads it the same way). A zoom is never a
 *  scroll on: the glide counted it as one, so three Ctrl notches on the homepage went to WORK and zooming in at the
 *  top of ABOUT or CONTACT went back a page (the 2026-12-08 round's check). The key decides, never the wheel's numbers. */
export function wheelIsZoom(e: Pick<WheelEvent, 'ctrlKey'>): boolean {
  return e.ctrlKey;
}

/** What the cue at the screen's foot says (the review's walkthroughs, 2026-09-30: "SCROLL DOWN ▾ CONTACT" stood over the ABOUT
 *  page from its first screen to its last, printed across the text being read, and at the top it named a page a
 *  scroll would not yet reach):
 *  - `next`: scrolling on leaves for the next page, and the cue names it;
 *  - `scroll`: the page has more of itself below and stands at its top: a plain scroll hint, no page named;
 *  - `hidden`: the visitor is mid-page, reading: the cue stands down. */
export type CueState = 'next' | 'scroll' | 'hidden';

export function cueState(canLeave: boolean, scrollTop: number): CueState {
  if (canLeave) return 'next';
  return scrollTop <= 40 ? 'scroll' : 'hidden';
}

/** The cue's small first line. A mouse is told the gesture; a touch screen is told what the word under it is (the
 *  page's name alone at a phone's foot, "WORK", said nothing of what it was). */
export function cueKicker(fine: boolean): string {
  return fine ? 'SCROLL DOWN ▾' : 'NEXT PAGE';
}

/** The words of the cue on a page that leads to no next page (a film's page): what ABOUT's cue says at its top. A mouse
 *  is told the gesture; a touch screen is shown the dipping mark alone (ABOUT's kicker is hidden there in its hint
 *  state). Never NEXT PAGE: scrolling on leaves for nothing. */
export function pageCueWords(fine: boolean): string | null {
  return fine ? cueKicker(true) : null;
}

/** THE CUE ON A PAGE THAT LEADS NOWHERE (owner, 2026-11-25, for a film's page: "SCROLL DOWN cue: show the same small
 *  SCROLL DOWN cue that ABOUT already has at the foot of the screen. No new words."). ABOUT's own cue in its hint state:
 *  the same element and class, so the same place, size and halo; shown while the page stands at its top, gone once
 *  the visitor has scrolled; a press scrolls one screen on. It names no page and links to none. */
export function armScrollCue(): HTMLElement {
  const cue = document.createElement('a');
  cue.className = 'swipe-cue';
  cue.setAttribute('aria-hidden', 'true'); // (a picture of a gesture; the page itself scrolls for every visitor)
  const words = pageCueWords(finePointer());
  if (words) {
    const kicker = document.createElement('span');
    kicker.className = 'swc-kicker';
    kicker.textContent = words;
    cue.append(kicker);
  }
  const chevron = document.createElement('span');
  chevron.className = 'swc-chevron';
  chevron.textContent = '⌄';
  cue.append(chevron);
  document.body.append(cue);
  const sync = () => { cue.dataset.state = cueState(false, (document.scrollingElement ?? document.documentElement).scrollTop); };
  sync();
  window.addEventListener('scroll', sync, { passive: true, signal: pageSignal() });
  window.addEventListener('resize', sync, { signal: pageSignal() });
  onPageEnd(() => cue.remove());
  cue.addEventListener('click', (e) => {
    e.preventDefault();
    window.scrollBy({ top: window.innerHeight * 0.85, behavior: reducedMotion() ? 'auto' : 'smooth' });
  });
  return cue;
}

export interface GlideOptions {
  next: NavStop | null;
  prev: NavStop | null;
  /** May this direction start right now? Scroll pages pass their boundary check. */
  allow?: (dir: 1 | -1) => boolean;
  /** Page-specific garnish on commit (the homepage bursts its hero). */
  onCommit?: (dir: 1 | -1) => void;
  /** Whether the page is in a state to leave at all (the about page's solo flight is not). */
  enabled?: () => boolean;
}

/** Drag depth where resistance kicks in / hard cap, as viewport fractions. */
const EASE_AT = 0.35;
const CAP_AT = 0.6;

export function armGlideNav(opts: GlideOptions): void {
  const { next, prev } = opts;
  if (!next && !prev) return;
  const signal = pageSignal(); // (every listener below leaves with the page: lib/page-end.ts)

  // ---- the cue: the onward page's name over a dipping chevron, tap-able ----
  const cue = next ? document.createElement('a') : null;
  if (cue && next) {
    cue.className = 'swipe-cue';
    cue.href = next.href;
    cue.setAttribute('data-internal', '');
    const kicker = document.createElement('span');
    kicker.className = 'swc-kicker';
    kicker.textContent = cueKicker(finePointer());
    kicker.setAttribute('aria-hidden', 'true');
    cue.append(kicker);
    const label = document.createElement('span');
    label.className = 'swc-label';
    label.textContent = next.label;
    const chevron = document.createElement('span');
    chevron.className = 'swc-chevron';
    chevron.textContent = '⌄';
    chevron.setAttribute('aria-hidden', 'true');
    cue.append(label, chevron);
    document.body.append(cue);
  }
  const top = () => (document.scrollingElement ?? document.documentElement).scrollTop;

  // ---- the station card behind the page: painted between the root background
  // and the body (z −1 on a child of <html>), so it exists exactly where the
  // gliding body has vacated ----
  const panel = document.createElement('div');
  panel.className = 'glide-panel';
  panel.setAttribute('aria-hidden', 'true');
  const kicker = document.createElement('span');
  kicker.className = 'gp-kicker';
  const name = document.createElement('span');
  name.className = 'gp-name';
  panel.append(kicker, name);
  document.documentElement.append(panel);

  const calm = reducedMotion();
  let id: number | null = null;
  let sx = 0;
  let sy = 0;
  let t0 = 0;
  let poisoned = false;
  let engaged: 1 | -1 | 0 = 0; // direction of the live glide, 0 = none
  let inert = false; // gesture judged not-ours (scrolling, no neighbor) — stand down
  let lastY = 0;
  let lastT = 0;
  let prevY = 0;
  let prevT = 0;
  let committed = false;

  const stopFor = (dir: 1 | -1) => (dir > 0 ? next : prev);
  const may = (dir: 1 | -1) => !!stopFor(dir) && (!opts.enabled || opts.enabled()) && (opts.allow ? opts.allow(dir) : true);

  // the cue follows the page (cueState): re-read as it scrolls, as the window resizes, and as the page's own content
  // arrives and changes its height. Only while it names the next page is it a Tab stop and read by a screen reader: as
  // a plain scroll hint it has no name, so a screen reader met an unnamed link that scrolled instead of leaving, and on
  // CONTACT, where the hint is not drawn, a keyboard's last Tab stop was invisible (the quality-of-life round's keyboard
  // check). A focus it holds as it stands down is let go first, so the focus never rests on something hidden.
  if (cue) {
    const syncCue = () => {
      cue.dataset.state = cueState(may(1), top());
      const named = cue.dataset.state === 'next';
      if (!named && document.activeElement === cue) cue.blur();
      cue.tabIndex = named ? 0 : -1;
      if (named) cue.removeAttribute('aria-hidden');
      else cue.setAttribute('aria-hidden', 'true');
    };
    syncCue();
    window.addEventListener('scroll', syncCue, { passive: true, signal });
    window.addEventListener('resize', syncCue, { signal });
    if (typeof ResizeObserver !== 'undefined') {
      const sizes = new ResizeObserver(syncCue);
      sizes.observe(document.body);
      onPageEnd(() => sizes.disconnect());
    }
    // a press of the plain hint takes no focus to it (Chrome hands a link the focus on a press, before its click): the
    // focus would rest on something a screen reader is told nothing of until the scroll stood the hint down
    cue.addEventListener('mousedown', (e) => { if (cue.dataset.state !== 'next') e.preventDefault(); });
    cue.addEventListener('click', (e) => {
      // as a plain scroll hint it scrolls the page one screen on; only as the next page's name does it leave
      if (cue.dataset.state === 'scroll') {
        e.preventDefault();
        e.stopPropagation();
        window.scrollBy({ top: window.innerHeight * 0.85, behavior: calm ? 'auto' : 'smooth' });
      }
    });
  }

  const setDrag = (px: number, dir: 1 | -1) => {
    const vh = window.innerHeight;
    const ease = vh * EASE_AT;
    const shown = Math.min(px <= ease ? px : ease + (px - ease) * 0.4, vh * CAP_AT);
    document.body.style.transform = `translateY(${(-shown * dir).toFixed(1)}px)`;
    panel.style.opacity = Math.min(1, px / (vh * 0.18)).toFixed(2);
  };

  // ---- the header stays with the page (the review's scan, 2026-12-23): a transformed body is what its fixed children
  // are placed in, so on a scrolled page the header and the switches jumped to the document's top, off the screen, as
  // soon as a finger dragged it. They are moved down by the scroll (components.css, `.is-gliding`) from before the
  // transform until it is cleared, never less. A page at its top is not marked: the two places are one there.
  const markGliding = () => {
    const se = document.scrollingElement ?? document.documentElement;
    const y = glideTop(se.scrollTop, window.innerHeight, se.scrollHeight);
    if (y <= 0) return;
    document.body.style.setProperty('--glide-top', `${y}px`);
    document.body.classList.add('is-gliding');
  };
  const unmarkGliding = () => {
    document.body.classList.remove('is-gliding');
    document.body.style.removeProperty('--glide-top');
  };

  const engage = (dir: 1 | -1) => {
    engaged = dir;
    markGliding();
    const stop = stopFor(dir)!;
    kicker.textContent = dir > 0 ? 'NEXT PAGE ▸' : '◂ PREVIOUS PAGE'; // (plain words, owner 2026-09-28: "tuning" was the house's)
    name.textContent = stop.label;
    panel.classList.toggle('glide-panel--above', dir < 0);
    panel.classList.add('on');
    document.body.style.willChange = 'transform';
    document.body.style.transition = 'none';
  };

  const settleBack = () => {
    engaged = 0;
    document.body.style.transition = 'transform 0.3s cubic-bezier(0.22, 1, 0.36, 1)';
    document.body.style.transform = 'translateY(0)';
    panel.style.opacity = '0';
    window.setTimeout(() => {
      if (engaged === 0 && !committed) {
        document.body.style.transition = '';
        document.body.style.transform = '';
        document.body.style.willChange = '';
        unmarkGliding();
        panel.classList.remove('on');
      }
    }, 330);
  };

  // ---- the page put back as it stood before the glide: in place, nothing latched, no card up. The transition is cleared
  // before the transform, so the body stands in place at once and never slides back in.
  const putBack = () => {
    clearTimeout(rescueT);
    rescueWaits = false;
    committed = false;
    engaged = 0;
    id = null;
    wheelSum = 0;
    document.body.style.transition = '';
    document.body.style.transform = '';
    document.body.style.willChange = '';
    unmarkGliding();
    panel.classList.remove('on', 'commit');
    panel.style.opacity = '0';
  };

  // ---- the rescue (the review's scan, 2026-12-23): a next page whose load stalls or is stopped left this one black, its
  // header slid off with it and every swipe dead, until a reload. After 4 s here the page is put back, as the tap's wipe
  // undoes itself (lib/transitions.ts), and like it a page hidden at that moment starts a full new 4 s when it shows. A
  // load that is only slow still lands after that.
  const RESCUE_MS = 4000;
  let rescueT = 0;
  let rescueWaits = false; // (the 4 s ran out on a hidden page)
  const armRescue = () => {
    clearTimeout(rescueT);
    rescueWaits = false;
    rescueT = window.setTimeout(() => {
      if (document.hidden) rescueWaits = true;
      else putBack();
    }, RESCUE_MS);
  };
  document.addEventListener('visibilitychange', () => { if (rescueWaits && !document.hidden) armRescue(); }, { signal });
  window.addEventListener('pagehide', () => { clearTimeout(rescueT); rescueWaits = false; }, { signal }); // (it did load: nothing may fire in a page kept for Back)

  const commit = (dir: 1 | -1) => {
    const stop = stopFor(dir);
    if (!stop || committed) return;
    committed = true;
    engaged = 0;
    sound.whoosh();
    opts.onCommit?.(dir);
    panel.classList.add('commit');
    panel.style.opacity = '1';
    document.body.style.transition = 'transform 0.26s cubic-bezier(0.5, 0, 0.9, 0.6)';
    document.body.style.transform = `translateY(${dir > 0 ? '-108vh' : '108vh'})`;
    // the slide IS the page transition — navigate as it completes (a timeout,
    // not transitionend: throttled tabs must still leave)
    music.leave();
    void fetch(stop.href, { credentials: 'same-origin' }).catch(() => { /* a warm cache is a bonus */ });
    window.setTimeout(() => { location.href = stop.href; }, 250);
    armRescue();
  };

  document.addEventListener(
    'pointerdown',
    (e) => {
      if (committed || e.pointerType !== 'touch') return;
      if (id !== null) {
        // second finger: pinch wins — poison this gesture and let go of the page
        poisoned = true;
        if (engaged) settleBack();
        return;
      }
      if ((e.target as Element).closest?.('a, button')) return;
      id = e.pointerId;
      sx = e.clientX;
      sy = e.clientY;
      t0 = e.timeStamp;
      lastY = prevY = e.clientY;
      lastT = prevT = e.timeStamp;
      poisoned = false;
      inert = false;
    },
    { passive: true, signal },
  );

  document.addEventListener(
    'pointermove',
    (e) => {
      if (committed || e.pointerType !== 'touch' || e.pointerId !== id || poisoned || inert) return;
      // A ZOOMED PAGE IS NOT DRAGGED AWAY (2026-12-23, beside the owner's "Cant zoom out. Stuck"): one finger moves the
      // zoomed view, to this gesture's end. Asked here, at the lift and at the wheel, not in may(): the cue reads may()
      // for its words, and they say where the page leads, zoomed or not.
      if (pageZoomed()) { inert = true; if (engaged) settleBack(); return; }
      const dx = e.clientX - sx;
      const dy = e.clientY - sy;
      prevY = lastY;
      prevT = lastT;
      lastY = e.clientY;
      lastT = e.timeStamp;
      let dir = engaged;
      if (dir === 0) {
        if (Math.abs(dy) < 10) return; // not yet a gesture
        if (Math.abs(dy) < Math.abs(dx) * INTENT) { inert = true; return; } // sideways
        dir = dy < 0 ? 1 : -1;
        if (calm || !may(dir)) { inert = true; return; } // scrolling / nowhere to go
        engage(dir);
      }
      setDrag(Math.max(0, -dy * dir), dir);
    },
    { passive: true, signal },
  );

  // while a glide owns the touch, the browser must not scroll or pull-to-refresh under it
  document.addEventListener(
    'touchmove',
    (e) => { if (engaged) e.preventDefault(); },
    { passive: false, signal },
  );

  const release = (e: PointerEvent) => {
    if (e.pointerType !== 'touch' || e.pointerId !== id) return;
    id = null;
    if (committed || poisoned) return;
    if (pageZoomed()) { if (engaged) settleBack(); return; }
    if (engaged !== 0) {
      const dir: 1 | -1 = engaged;
      const drag = Math.max(0, (sy - e.clientY) * dir);
      const dt = Math.max(1, e.timeStamp - prevT);
      const vel = ((prevY - e.clientY) * dir) / dt;
      if (glideCommit(drag, window.innerHeight, vel)) commit(dir);
      else settleBack();
      return;
    }
    // calm mode still navigates — the completed gesture takes the standard wipe
    if (calm && !inert) {
      const dx = e.clientX - sx;
      const dy = e.clientY - sy;
      const dir: 1 | -1 = dy < 0 ? 1 : -1;
      const stop = stopFor(dir);
      if (stop && may(dir) && classifySwipe(dx, -Math.abs(dy), e.timeStamp - t0)) {
        leaveTo(stop.href);
      }
    }
  };
  document.addEventListener('pointerup', release, { passive: true, signal });
  document.addEventListener(
    'pointercancel',
    (e) => {
      if (e.pointerId !== id) return;
      id = null;
      if (engaged && !committed) settleBack();
    },
    { passive: true, signal },
  );

  // ---- the wheel (owner: scroll down to each section, on to the next): on a page that cannot scroll, or one
  // scrolled to its end, a deliberate scroll on — a few notches, after the page has come to rest — goes to
  // the next stop; from the top, back. The same slide as a swipe.
  let wheelSum = 0;
  let wheelAt = 0;
  let restAt = 0;
  let lastTop = -1;
  window.addEventListener('scroll', () => {
    const top = (document.scrollingElement ?? document.documentElement).scrollTop;
    if (top !== lastTop) { lastTop = top; restAt = performance.now(); }
  }, { passive: true, signal });
  window.addEventListener('wheel', (e) => {
    if (committed || calm) return;
    // a zoom is not counted, and it ends a scroll counted before it, so a notch after the zoom starts a fresh count
    // (nor is a wheel over a page zoomed by a pinch: it moves the zoomed view)
    if (wheelIsZoom(e) || pageZoomed()) { wheelSum = 0; return; }
    const now = performance.now();
    if (now - wheelAt > 700 || now - restAt < 450) wheelSum = 0; // a fresh gesture; nothing while the page still moves
    wheelAt = now;
    const dir: 1 | -1 = e.deltaY > 0 ? 1 : -1;
    if (!may(dir) || now - restAt < 450) return;
    wheelSum = Math.sign(wheelSum) === dir ? wheelSum + e.deltaY : e.deltaY;
    if (Math.abs(wheelSum) >= 360) { wheelSum = 0; commit(dir); }
  }, { passive: true, signal });

  // ---- Back into a page the glide left: the browser's back cache shows it exactly as it left, the body slid 108vh
  // away (the header and the HUD with it), the glide latched and its card up, so the page came back black and dead to
  // the wheel and the finger until a reload (the 2026-12-08 round's check). Put the page back and arm the glide again. A
  // fresh load's pageshow is left alone: a glide that has already started to leave must finish.
  window.addEventListener('pageshow', (e) => { if (e.persisted) putBack(); }, { signal });
  onPageEnd(() => { putBack(); cue?.remove(); panel.remove(); });

  // debug handle for verification
  (window as unknown as { rvlGlide: unknown }).rvlGlide = {
    commit,
    engagedDir: () => engaged,
    committed: () => committed,
  };
}
