/** ONE FLOOR KEPT FOR BACK, NOT ONE FOR EVERY VISIT (the performance round, 2026-12-29). A page left is kept whole by the
 *  browser so that Back is instant, WORK with its floor and all it holds on the graphics card. A visitor who goes WORK, a
 *  film, ALL FILMS, a film, ALL FILMS leaves one more such page each time: measured in Chrome, 0.8 GB of graphics memory
 *  became 2.7 GB after three rounds, and a small machine has nothing like that.
 *  A page of WORK that opens asks those kept before it to go; the one just left is always kept, so Back from a film is as
 *  quick as it was. EACH TAB FOR ITSELF: the channel carries the visit's own mark (shell/hud.ts writes it for the tab), so
 *  WORK opened in another tab never takes this one's page away; a tab without the mark has kept none. The way is Chrome's own rule: a kept page that a message reaches is let go. The channel is opened only
 *  as the page is put away, and only in a browser that has the rule: elsewhere a channel might stop a page being kept at
 *  all. Back to a page that went loads it afresh, at the place its history entry remembers (works/back-state.ts). */
function channel(): BroadcastChannel | null {
  let tab: string | null = null;
  try { tab = sessionStorage.getItem('rvl-sid'); } catch { /* no storage: nothing is asked, nothing listens */ }
  return tab ? new BroadcastChannel(`rvl-floor-${tab}`) : null;
}

/** `none`: this page builds no floor (a phone's). */
export function oneFloor(none: () => boolean): void {
  if (typeof BroadcastChannel === 'undefined' || typeof PerformanceNavigationTiming === 'undefined') return;
  if (!('notRestoredReasons' in PerformanceNavigationTiming.prototype) || none()) return;
  const ask = channel();
  ask?.postMessage('a floor opens');
  ask?.close();
  let kept: BroadcastChannel | null = null;
  window.addEventListener('pagehide', (e) => {
    if (!e.persisted || kept) return;
    kept = channel();
    if (kept) kept.onmessage = () => { /* (never run: the page goes instead) */ };
  });
  window.addEventListener('pageshow', () => { kept?.close(); kept = null; });
}
