import { channelsOf } from '../lib/roles';
import { channelNamed, CHANNELS, type ChannelKey } from '../works/channels';

/** THE WAY BACK FROM A FILM (the overnight audit, 2026-12-23): ALL FILMS and BACK TO ALL FILMS were a plain /works.html,
 *  so a visitor who opened an AI film was put down among other films. From WORK, the links go back to the tab the
 *  visitor came from: the one its address names (`?ch=`), or WORK's first tab, which writes no `ch`. From anywhere else
 *  (a pasted link, another film), a film whose category is AI goes to AI, any other to the first tab THAT HOLDS IT
 *  (a film graded only never stands on EDITOR, the first tab). Which tabs there
 *  are, which is first and which names they answer to are works/channels.ts's alone. Read from `document.referrer`, so
 *  nothing is stored; the browser's own Back is untouched. */

export const WORK = '/works.html';

/** The addresses WORK may stand at: its own, and the site's front door. */
const WORK_PATHS = ['/', '/index.html', WORK];

/** The tab the page the visitor came from had open; null when that page was not WORK. */
export function tabCameFrom(referrer: string, origin: string): ChannelKey | null {
  let from: URL;
  try { from = new URL(referrer); } catch { return null; }
  if (from.origin !== origin || !WORK_PATHS.includes(from.pathname)) return null;
  return channelNamed(from.searchParams.get('ch') ?? '');
}

/** The address ALL FILMS and BACK TO ALL FILMS lead to. Nothing else of the address the visitor came from is carried. */
export function wayBack(referrer: string, origin: string, film: { role: string; category: 'human' | 'machine' }): string {
  const first = CHANNELS[0].key;
  const holds = channelsOf(film);
  const home = film.category === 'machine' ? channelNamed('machine') : CHANNELS.find((c) => holds.includes(c.key))?.key ?? first;
  const tab = tabCameFrom(referrer, origin) ?? home;
  return tab === first ? WORK : `${WORK}?ch=${tab}`;
}
