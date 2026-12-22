/** THE WAY BACK FROM A FILM (the overnight audit, 2026-12-23): ALL FILMS and BACK TO ALL FILMS were a plain /works.html,
 *  so a visitor who opened an AI film was put down among the COLORIST ones. The links go back to the tab the visitor
 *  came from when the address they came from names it (`?ch=`), else to AI for a film whose category is AI, else to
 *  WORK's own first tab. Read from `document.referrer`, so nothing is stored; the browser's own Back is untouched. */

export const WORK = '/works.html';

/** WORK's tabs as its address names them (works/channels.ts). `human` is COLORIST, the first: it needs no `ch`. */
export const TABS = ['human', 'editor', 'filmmaker', 'machine'] as const;
export type Tab = (typeof TABS)[number];

/** The addresses WORK may stand at: its own, and the site's front door. */
const WORK_PATHS = ['/', '/index.html', WORK];

/** The tab the page the visitor came from had open, when its address says so; null when it does not. */
export function tabCameFrom(referrer: string, origin: string): Tab | null {
  let from: URL;
  try { from = new URL(referrer); } catch { return null; }
  if (from.origin !== origin || !WORK_PATHS.includes(from.pathname)) return null;
  const ch = from.searchParams.get('ch');
  return TABS.find((t) => t === ch) ?? null;
}

/** The address ALL FILMS and BACK TO ALL FILMS lead to. Nothing else of the address the visitor came from is carried. */
export function wayBack(referrer: string, origin: string, category: 'human' | 'machine'): string {
  const tab = tabCameFrom(referrer, origin) ?? (category === 'machine' ? 'machine' : TABS[0]);
  return tab === TABS[0] ? WORK : `${WORK}?ch=${tab}`;
}
