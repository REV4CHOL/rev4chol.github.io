/** WHAT A FILM PAGE PRELOADS under the loading screen (owner, 2026-12-09: "the whole next page has already been
 *  preload"; spec 2026-12-09-loader-preload-design.md). In two phases (shell/preload.ts): FIRST the first screen, the
 *  poster (decoded: the hero's veil is dithered from it at mount), the top loop in the page's own element and the
 *  player's hosts (the player itself can only load once the page exists); THEN, once the poster and the loop have
 *  answered, the thread's small frames and every still in wall order (fetched, decoded only as they near the screen),
 *  marked `later`. The order of a list only sets the order its requests are made, not the order their bytes arrive: on a
 *  slow line sixty stills started beside the loop share the line with it, and the one moving thing on the first screen
 *  may come last. Save-Data or a 2g line: the first screen only. */
import type { PreloadItem } from '../shell/preload';

export interface FilmMedia { poster: string; loop: string | null; stills: string[]; thread: string[]; players: string[] }

export function filmPreload(m: FilmMedia, saver: boolean, hero: HTMLVideoElement | null): PreloadItem[] {
  const items: PreloadItem[] = [{ kind: 'image', url: m.poster, decode: true }];
  if (m.loop) items.push({ kind: 'video', url: m.loop, el: hero });
  for (const origin of new Set(m.players)) items.push({ kind: 'connect', origin });
  if (saver) return items;
  for (const url of m.thread) items.push({ kind: 'image', url, later: true });
  for (const url of m.stills) items.push({ kind: 'image', url, later: true });
  return items;
}
