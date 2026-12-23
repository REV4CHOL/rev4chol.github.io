/** THE PAGE'S OWN ZOOM ALWAYS WINS UNTIL IT IS BACK AT 1 (owner, 2026-12-23, on an iPhone: "Cant zoom out. Stuck"; asked
 *  how the page got zoomed: "I pinched"). WORK's strip and wall take every touch for themselves, so a page zoomed by a
 *  pinch that began on the foot, the header or the loading screen could not be pinched back: nearly the whole screen
 *  swallowed the way out. While the page stands zoomed, `<html>` carries `rvl-zoomed`: the styles then hand the touches
 *  back to the browser (components.css, the block above the reveal), and the scripts that would cancel a pinch or a pan
 *  ask `pageZoomed()` and stand down (works/input.ts, lib/swipe-nav.ts).
 *  This is the zoom of two fingers (`visualViewport.scale`), not the browser's Ctrl zoom (lib/poster-lock.ts). */

export const ZOOMED_CLASS = 'rvl-zoomed';
/** Zoomed far enough that ONE finger has something to pan (zoomWorthPanning): the strip gives that finger up only here. */
export const ZOOMED_FAR_CLASS = 'rvl-zoomed-far';

/** Is that a zoomed page's scale? A hair over 1 is a pinch's rounding. */
export function isZoomed(scale: number | undefined): boolean {
  return typeof scale === 'number' && scale > 1.01;
}

/** Is there enough of a zoom for one finger to move the view about in? A pinch back that stops a hair short, or two
 *  fingers brushing the foot, can leave the page at 1.03, which nobody sees; handing every drag to the browser there would leave a strip that rolls and takes
 *  no finger, half of the owner's own report ("no roll, no drag"). Below this the strip keeps its finger, and the two
 *  fingers that bring the page back are the browser's from the first hair of zoom (`touch-action: pinch-zoom` under
 *  `rvl-zoomed`). At the page's own size the strip takes them too: a pinch there zooms nothing (owner, 2026-12-23,
 *  "Strip ignores pinch-in"). */
export function zoomWorthPanning(scale: number | undefined): boolean {
  return typeof scale === 'number' && scale > 1.15;
}

/** The page's own zoom now; undefined where nothing can say (no window, no visualViewport). */
export function pageScale(): number | undefined {
  return typeof window === 'undefined' ? undefined : window.visualViewport?.scale;
}

/** Is the page zoomed now? False where nothing can say. */
export function pageZoomed(): boolean {
  return isZoomed(pageScale());
}

let armed = false;
/** Keep the classes as the zoom stands, on every page (shell/page.ts, before the loading screen: it can be pinched too). The
 *  viewport's own events say it as it happens; every other moment here reads it again, so an event a browser never sent
 *  costs one touch at most. */
export function armPageZoom(): void {
  if (armed || typeof window === 'undefined' || typeof document === 'undefined') return;
  armed = true;
  const html = document.documentElement;
  const sync = () => {
    const scale = pageScale();
    for (const [name, on] of [[ZOOMED_CLASS, isZoomed(scale)], [ZOOMED_FAR_CLASS, zoomWorthPanning(scale)]] as const) {
      if (html.classList.contains(name) !== on) html.classList.toggle(name, on); // (written only when it changes: others watch this element's class)
    }
  };
  for (const t of ['resize', 'scroll']) window.visualViewport?.addEventListener(t, sync);
  for (const t of ['pageshow', 'resize', 'orientationchange']) window.addEventListener(t, sync);
  // (a finger's landing and its lift: since the strip is deaf to a pinch at the page's own size, the way back on it hangs
  //  on these classes, and the lift of the pinch that zoomed the page is the last moment before the next touch)
  for (const t of ['touchstart', 'touchend', 'touchcancel']) window.addEventListener(t, sync, { capture: true, passive: true });
  document.addEventListener('visibilitychange', sync);
  sync();
}
