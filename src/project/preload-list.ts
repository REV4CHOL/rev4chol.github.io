/** WHAT A FILM PAGE PRELOADS under the loading screen (owner, 2026-12-09: "the whole next page has already been
 *  preload"; spec 2026-12-09-loader-preload-design.md). In the order the visitor meets it: the poster (decoded: the hero's
 *  veil is dithered from it at mount), the top loop in the page's own element, the player's hosts (the player itself can
 *  only load once the page exists), the thread's small frames, then every still in wall order (fetched, decoded only
 *  as they near the screen). Save-Data or a 2g line: the first screen only. */
import type { PreloadItem } from '../shell/preload';

export interface FilmMedia { poster: string; loop: string | null; stills: string[]; thread: string[]; players: string[] }

export function filmPreload(m: FilmMedia, saver: boolean, hero: HTMLVideoElement | null): PreloadItem[] {
  const items: PreloadItem[] = [{ kind: 'image', url: m.poster, decode: true }];
  if (m.loop) items.push({ kind: 'video', url: m.loop, el: hero });
  for (const origin of new Set(m.players)) items.push({ kind: 'connect', origin });
  if (saver) return items;
  for (const url of m.thread) items.push({ kind: 'image', url });
  for (const url of m.stills) items.push({ kind: 'image', url });
  return items;
}
