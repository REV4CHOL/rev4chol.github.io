/** THE PAGE'S OWN ZOOM ALWAYS WINS UNTIL IT IS BACK AT 1 (owner, 2026-12-23, on an iPhone: "Cant zoom out. Stuck"; asked
 *  how the page got zoomed: "I pinched"). WORK's strip and wall take every touch for themselves, so a page zoomed by a
 *  pinch that began on the foot, the header or the loading screen could not be pinched back: nearly the whole screen
 *  swallowed the way out. While the page stands zoomed, `<html>` carries `rvl-zoomed`: the styles then hand the touches
 *  back to the browser (components.css, the block above the reveal), and the scripts that would cancel a pinch or a pan
 *  ask `pageZoomed()` and stand down (works/input.ts, lib/swipe-nav.ts).
 *  This is the zoom of two fingers (`visualViewport.scale`), not the browser's Ctrl zoom (lib/poster-lock.ts). */

export const ZOOMED_CLASS = 'rvl-zoomed';

/** Is that a zoomed page's scale? A hair over 1 is a pinch's rounding. */
export function isZoomed(scale: number | undefined): boolean {
  return typeof scale === 'number' && scale > 1.01;
}

/** Is the page zoomed now? False where nothing can say (no window, no visualViewport). */
export function pageZoomed(): boolean {
  return typeof window !== 'undefined' && isZoomed(window.visualViewport?.scale);
}

let armed = false;
/** Keep the class as the zoom stands, on every page (shell/page.ts, before the loading screen: it can be pinched too). The
 *  viewport's own events say it as it happens; every other moment here reads it again, so an event a browser never sent
 *  costs one touch at most. */
export function armPageZoom(): void {
  if (armed || typeof window === 'undefined' || typeof document === 'undefined') return;
  armed = true;
  const html = document.documentElement;
  const sync = () => {
    const on = pageZoomed();
    if (html.classList.contains(ZOOMED_CLASS) !== on) html.classList.toggle(ZOOMED_CLASS, on); // (written only when it changes: others watch this element's class)
  };
  for (const t of ['resize', 'scroll']) window.visualViewport?.addEventListener(t, sync);
  for (const t of ['pageshow', 'resize', 'orientationchange']) window.addEventListener(t, sync);
  window.addEventListener('touchstart', sync, { capture: true, passive: true });
  document.addEventListener('visibilitychange', sync);
  sync();
}
