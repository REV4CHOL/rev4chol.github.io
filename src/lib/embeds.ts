import type { FilmRef } from './content';

export function youtubeId(url: string): string | null {
  const m = url.match(/(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([\w-]{6,20})/);
  return m ? m[1] : null;
}

export function vimeoId(url: string): string | null {
  const m = url.match(/vimeo\.com\/(?:video\/)?(\d{6,12})/);
  return m ? m[1] : null;
}

/** An unlisted Vimeo video's code, which its player needs beside the number: without it Vimeo shows its "does not
 *  exist" error where the film should be (review, 2026-12-09). The share link carries it after the number
 *  (vimeo.com/<number>/<code>), the Share ▸ Embed code as `h=`. Only a whole code of hex digits is taken, so nothing
 *  else of a pasted link reaches the player's address. Null for a public video, whose links carry none. */
export function vimeoHash(url: string): string | null {
  const m =
    url.match(/vimeo\.com\/(?:video\/)?\d{6,12}\/([0-9a-f]{6,20})(?![\w-])/i) ??
    url.match(/vimeo\.com\/video\/\d{6,12}\?(?:[^"'\s<>]*?&(?:amp;)?)?h=([0-9a-f]{6,20})(?![\w-])/i);
  return m ? m[1] : null;
}

/** The platforms a pasted player may come from: the ones the films play from, with or without www (security review
 *  2026-10-07: any https site could put itself inside a film page). A new platform is one more name here. */
const EMBED_HOSTS: ReadonlySet<string> = new Set([
  'facebook.com', 'www.facebook.com',
  'tiktok.com', 'www.tiktok.com',
  'instagram.com', 'www.instagram.com',
  'player.vimeo.com',
  'youtube.com', 'www.youtube.com', 'www.youtube-nocookie.com',
]);

/** The generic escape hatch: a platform's Share ▸ Embed iframe (Facebook,
 *  TikTok, Instagram, …). Accepts the full pasted snippet or a bare player url;
 *  only an https player on one of EMBED_HOSTS survives — anything else
 *  (javascript:, http:, prose, another site) is refused. */
export function iframeSrc(input: string): string | null {
  const m = input.match(/<iframe[^>]*\ssrc\s*=\s*["']([^"']+)["']/i);
  const url = (m ? m[1] : input).trim();
  if (!/^https:\/\//i.test(url)) return null;
  let u: URL;
  try {
    u = new URL(url);
  } catch {
    return null;
  }
  return u.port === '' && u.username === '' && u.password === '' && EMBED_HOSTS.has(u.hostname) ? url : null;
}

/** Platforms whose player may move to another name of its own: on a phone Facebook sends www.facebook.com/plugins/… on
 *  to m.facebook.com, and the page's policy is asked about that address too. */
const ROAMING: readonly string[] = ['facebook.com', 'tiktok.com', 'instagram.com'];

/** Where the players of these films come from, as sources for the page's policy (csp.ts frame-src): each player's own
 *  address, and every name under it for a platform that moves (ROAMING). Sorted, so every build writes the same. */
export function playerSources(films: readonly FilmRef[]): string[] {
  const out = new Set<string>();
  for (const film of films) {
    const src = embedSrc(film);
    if (!src) continue;
    const host = new URL(src).hostname, home = ROAMING.find((h) => host === h || host.endsWith(`.${h}`));
    out.add(`https://${host}`);
    if (home) out.add(`https://*.${home}`);
  }
  return [...out].sort();
}

/** The player url for a film. `autoplay` (default true): a part of a film in parts that waits its turn starts
 *  without it. `origin`: a YouTube player that talks back over postMessage (enablejsapi) to this page. `controls:
 *  false`: a YouTube player draws no controls of its own (the big frame, project/frame-size.ts: the site draws its
 *  own bar at normal size); other platforms take no such parameter. */
export function embedSrc(film: FilmRef, opts: { autoplay?: boolean; origin?: string; controls?: boolean } = {}): string | null {
  const auto = opts.autoplay === false ? 0 : 1;
  if (film.type === 'youtube') {
    const id = youtubeId(film.src);
    if (!id) return null;
    const ctl = opts.controls === false ? '&controls=0' : '';
    const api = opts.origin ? `&enablejsapi=1&origin=${encodeURIComponent(opts.origin)}` : '';
    return `https://www.youtube-nocookie.com/embed/${id}?autoplay=${auto}&rel=0${ctl}${api}`;
  }
  if (film.type === 'vimeo') {
    const id = vimeoId(film.src);
    if (!id) return null;
    // (an unlisted video's code stands first: Vimeo asks for the other parameters after it)
    const h = vimeoHash(film.src);
    return `https://player.vimeo.com/video/${id}?${h ? `h=${h}&` : ''}autoplay=${auto}`;
  }
  if (film.type === 'embed') return iframeSrc(film.src);
  return null;
}
