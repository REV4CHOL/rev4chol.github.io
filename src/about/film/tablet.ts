/** WHAT IS A TOUCH SCREEN'S OWN IN THE FILM (specs: docs/superpowers/specs/2026-12-31-about-film-tablet-design.md, then -phone-design.md): who gets it there,
 *  what a finger asks for, and how finely it opens. How it is framed is framing.ts's. The rules are pure; `openHands` and `toTheRim` put them to the page. */
import { pageZoomed } from '../../lib/page-zoom';

/* ---------------------------------------------------------------------------------------------- who gets it -- */

/** The short side of the smallest iPad, CSS px (an 11-inch Android tablet has 753 or 800), and the narrowest window the film opens in: half of a large
 *  tablet beside another app, never the sliver of one. */
export const SHORT = 744, COLUMN = 640;
/** Is it a tablet's screen? Its SCREEN's short side: a phone on its side is wide, and a tablet's window is lower than its screen. */
export const tabletFor = (screenW: number, screenH: number, windowW: number): boolean => Math.min(screenW, screenH) >= SHORT && windowW >= COLUMN;
/** A PHONE HAS IT TOO (owner, 2026-12-31: "start adapting About page onto Phone"), and with it all between a phone and a tablet: any smaller screen, by a window that
 *  is the screen's own and no sliver beside another app (`OWN` of its side, whichever way it is held: a phone on its side keeps its rounded ends out of the page, and
 *  Apple tells the screen's sides upright whatever the hand does), and is no less than this, px: 320 x 440 upright, 440 x 280 on its side. */
export const OWN = 0.75, LEAST_SIDE = 280, LEAST_LONG = 440;
export function phoneFor(screenW: number, screenH: number, w: number, h: number): boolean {
  const short = Math.min(screenW, screenH), own = w < h ? short : Math.max(screenW, screenH);
  return short < SHORT && w >= OWN * own && w >= (w < h ? 320 : LEAST_LONG) && h >= (w < h ? LEAST_LONG : LEAST_SIDE);
}
/** a small screen, whichever way it is held: its words and its room are a phone's (framing.ts) */
export const smallScreen = (): boolean => Math.min(screen.width, screen.height) < SHORT;
/** The page's own window, px, as it is without two fingers' zoom: iOS gives `innerWidth` and `innerHeight` of the part that is seen. */
export function windowNow(): [w: number, h: number] {
  const v = window.visualViewport, k = pageZoomed() && v ? v.scale : 0;
  return [document.documentElement.clientWidth || window.innerWidth, k ? Math.round(v!.height * k) : window.innerHeight];
}
/** TO THE GLASS'S OWN RIM: on its side a phone keeps a page between its rounded ends and paints a bar at either side (owner: "full screen, no black bar"). The film
 *  asks for all of the glass, and keeps what is read and pressed off the ends by itself (film.css, `rvl-rim`); no other page does, so the page as it was takes it back. */
export function toTheRim(on: boolean): void {
  const meta = document.querySelector('meta[name="viewport"]'), was = meta?.getAttribute('content') ?? '', plain = was.replace(/,\s*viewport-fit=cover/, '');
  if (meta && smallScreen()) meta.setAttribute('content', on ? `${plain}, viewport-fit=cover` : plain);
  document.documentElement.classList.toggle('rvl-rim', on && smallScreen());
}

/** This tablet could not hold the film's lowest grade: for this visit it has the page (page.ts leaves the note, wanted.ts reads it). `tire` is true the
 *  first time only: where `?film=on` holds the film all the same, the page is not loaded over and over. */
const TIRED = 'rvl-film-tired';
export function tired(): boolean { try { return sessionStorage.getItem(TIRED) !== null; } catch { return false; } }
export function tire(): boolean { try { const first = !tired(); sessionStorage.setItem(TIRED, '1'); return first; } catch { return false; } }

/* ------------------------------------------------------------------------------------------ how finely it opens -- */

/** The finest it is ever drawn (stage.ts, GRADES): the film's 1080 rows, on the window's short side; and a small one (4 GB) for the memory they take: 900,
 *  each px looked at once. */
export const FINEST = 4, SMALL_FINEST = 2;
/** A PHONE'S OWN MOST: 900 rows on its screen's short side, each px looked at once. Its px are so small that what comes after (each edge looked at twice, 1080 rows) takes the
 *  card twice as long for steps of a px and a third of the screen's; a small one (4 GB) has 720, all the px there are at a ratio of 2. */
export const PHONE_FINEST = 2, PHONE_SMALL = 1;
/** Is it a phone's screen? Its short side, whichever way it is held (a small tablet counts as one: whoever is no tablet here). */
export const phoneFor = (screenW: number, screenH: number): boolean => Math.min(screenW, screenH) < SHORT;
/** The grade a tablet opens at, and the finest it may come to. Apple tells no more of its graphics than its name, and its browsers have no clock for the
 *  card, but every iPad that runs WebGL 2 is far over the least; any other is as the site has it (`tier`, lib/quality.ts), and `small` (4 GB, or 4
 *  threads: Safari's word for threads says nothing) begins at the lowest. A `phone` opens as finely, and comes to less. */
export function opensAt(tier: number, small: boolean, gpu: string | undefined, phone = false): { grade: number; ceiling: number } {
  if (/\bapple\b/i.test(gpu ?? '')) return { grade: tier > 0 ? 2 : 1, ceiling: phone ? PHONE_FINEST : FINEST };
  return { grade: tier > 0 && !small ? 1 : 0, ceiling: phone ? (small ? PHONE_SMALL : PHONE_FINEST) : small ? SMALL_FINEST : FINEST };
}
/** CRAWLING at the lowest grade: pictures farther apart than this, ms, for so long, ms. A good stretch pays it back twice as fast. (On a slowed screen, pace.ts, one refresh
 *  missed is 66.7 ms already: there it takes two.) */
export const CRAWL = 66, CRAWLS = 4000;
export const crawled = (so: number, dt: number, slowed = 0): number => (dt > Math.max(CRAWL, 2.2 * slowed) ? so + Math.min(dt, 1000) : Math.max(0, so - 2 * dt));

/* ------------------------------------------------------------------------------------------- the visitor's hands -- */

/** A SWIPE: so far, px, rather across than up or down, in so long, ms. To the left the film goes on (1), to the right a stop back (-1). */
const FAR = 48, ACROSS = 1.4, LONG = 900;
export const swipeOf = (dx: number, dy: number, ms: number): -1 | 0 | 1 => (ms > LONG || Math.abs(dx) < FAR || Math.abs(dx) < ACROSS * Math.abs(dy) ? 0 : dx < 0 ? 1 : -1);
/** a finger that comes in from the window's very edge is the browser's own (back, the app switcher), px */
export const RIM = 24;

/** The fingers on the film: a swipe is told, nothing scrolls, bounces or grows, and no press comes of a swipe. A tap is a click, as on a PC (page.ts). */
export function openHands(film: HTMLElement, life: AbortSignal, swipe: (way: -1 | 1) => void): void {
  let from: { x: number; y: number; at: number } | null = null, spent = -Infinity;
  film.addEventListener('touchstart', (e) => {
    const t = e.touches[0];
    // (a second finger is a pinch: it asks for nothing, and neither does what is left of it; nor does one that moves a zoomed page about)
    from = e.touches.length === 1 && !pageZoomed() && t.clientX > RIM && t.clientX < window.innerWidth - RIM ? { x: t.clientX, y: t.clientY, at: performance.now() } : null;
  }, { passive: true, signal: life });
  film.addEventListener('touchend', (e) => {
    const t = e.changedTouches[0], was = from;
    from = null;
    const way = was && t ? swipeOf(t.clientX - was.x, t.clientY - was.y, performance.now() - was.at) : 0;
    if (way) { spent = performance.now(); swipe(way); }
  }, { passive: true, signal: life });
  film.addEventListener('touchcancel', () => { from = null; }, { passive: true, signal: life });
  film.addEventListener('click', (e) => { if (performance.now() - spent < 350) { e.preventDefault(); e.stopPropagation(); } }, { capture: true, signal: life });
  // (film.css says so too, by touch-action; Safari's own pinch, and its bounce at a page's ends, ask here. A PAGE THAT CAME IN ZOOMED IS LET GO: whoever is in it must
  // get out again: owner, 2026-12-23, "Cant zoom out. Stuck")
  const held = (e: Event): void => { if (e.cancelable && !pageZoomed()) e.preventDefault(); };
  document.addEventListener('touchmove', held, { passive: false, signal: life });
  document.addEventListener('gesturestart', held, { passive: false, signal: life });
}
