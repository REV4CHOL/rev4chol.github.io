import { POSTER_W } from './poster-lock';
import { quality, resolutionFor, videoCapFor } from './quality';
import { NARROW_CLASS, narrowWindow, winPin } from './window-fit';

// Calm mode is a SITE choice, not the OS's. Motion is this site's identity, so it
// runs full by default: Windows commonly ships with "animation effects" off, which
// Chrome reports as prefers-reduced-motion — honoring that silently killed every
// animation for those visitors (including the owner). The HUD MTN toggle
// (lib/motion.ts) and the pre-paint <head> snippet stamp .rvl-calm on <html>;
// that class is the single source of truth for stillness.
export const reducedMotion = (): boolean =>
  typeof document !== 'undefined' && document.documentElement.classList.contains('rvl-calm');

/** The page's media queries, each asked for once: a query answers for the page as it is now however old it is, and the floor
 *  asks at every frame. Only the browser's own are kept (a stand-in's answer may be that moment's alone), and none past a
 *  change of `matchMedia` itself. */
const asked = new Map<string, MediaQueryList>();
let askedOf: typeof window.matchMedia | null = null;
function media(query: string): boolean {
  if (askedOf !== window.matchMedia) { asked.clear(); askedOf = window.matchMedia; }
  let q = asked.get(query);
  if (!q) {
    q = window.matchMedia(query);
    if (typeof MediaQueryList !== 'undefined' && q instanceof MediaQueryList) asked.set(query, q);
  }
  return q.matches;
}

export const finePointer = (): boolean =>
  typeof window !== 'undefined' && media('(pointer: fine)');

/** Is the page laid out as a touch screen's? A touch screen, or a narrow PC window (`rvl-narrow`, set by the poster
 *  lock: lib/window-fit.ts), which takes the tablet's LAYOUT and keeps a mouse's behaviour (`finePointer()` still
 *  says true there: hover, the cursor, click to open). */
export const touchLayout = (): boolean =>
  !finePointer() || (typeof document !== 'undefined' && document.documentElement.classList.contains(NARROW_CLASS));

/** Does the page take a phone's or a tablet's budget (WORK's own loops, the canvases' resolution, STORY's phone city)?
 *  A touch screen always; a page under 820 px only in a NARROW window. Browser zoom shrinks the page's own width but
 *  not the window (Chrome and Edge: lib/window-fit.ts), so a fine pointer's window is judged by the poster lock's own
 *  threshold, with the arguments the lock passes (the window against the screen, never the page's width or the pixel
 *  ratio): a wide window at a high zoom keeps the desktop's budget, as it keeps the desktop's page (lib/poster-lock.ts:
 *  browser zoom changes nothing in a wide window). Read afresh at every call, with no memory. */
export const isMobile = (): boolean => {
  if (typeof window === 'undefined' || !media('(max-width: 820px), (pointer: coarse)')) return false;
  if (!finePointer()) return true; // a phone or a tablet: as always, whatever its window says
  if (!(window.outerWidth > 0)) return true; // a window that reports no width cannot be judged: the page's answer stands
  return narrowWindow(window.outerWidth, window.screen?.width || 0, POSTER_W, winPin(location.search));
};

// The two device caps read the site's quality tier (lib/quality.ts; owner 2026-09-28: "weaker PCs and laptops and
// phones … develop a system where the website automatically adapts"). Before, they knew only "phone or not".
export const liveVideoCap = (): number => videoCapFor(quality.tier(), isMobile());

export const dprCap = (): number => resolutionFor(quality.tier(), window.devicePixelRatio || 1, isMobile());
