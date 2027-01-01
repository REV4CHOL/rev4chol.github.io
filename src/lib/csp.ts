/**
 * The site's Content-Security-Policy (security review 2026-10-07). GitHub Pages lets a site send no headers of its
 * own, so the policy rides in a <meta> at the head of every page, put there at build time (vite.config.ts). Each
 * page's own inline scripts (the stale-deploy self-heal, the music boot) are allowed by their
 * sha256, worked out from the built page itself, so an edit to one can never outrun its hash.
 *
 * What each source is for:
 *  - script, connect, font: this site only. PixiJS runs without eval (pixi.js/unsafe-eval, in hero.ts and world.ts);
 *  - style 'unsafe-inline': the pages build style="--d:…" attributes;
 *  - img and media data:/blob:, worker blob:: PixiJS's video probe, its uploads and its workers;
 *  - frame: nothing, but on a film's page the players its films play from, read from projects.json by the build
 *    (embeds.ts playerSources; until 2027-01-01 any https address). A film from a new platform brings its own source;
 *  - no plugins, no <base>, no forms.
 * Tried report-only on the live site first: PixiJS's eval and its data: video probe were all it raised.
 * Built in Node and tested in it, so it uses only what Node and a browser both have (crypto.subtle).
 */
import { SITE_ORIGIN } from './sitemap';

const directives = (hashes: readonly string[], frames: readonly string[]): string[] => [
  "default-src 'self'",
  ["script-src 'self'", ...hashes].join(' '),
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "media-src 'self' data: blob:",
  "font-src 'self'",
  "connect-src 'self'",
  "worker-src 'self' blob:",
  `frame-src ${frames.length ? frames.join(' ') : "'none'"}`,
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'none'",
];

/** The site's pages open at their https address. GitHub Pages answers plain http too, and forces https only for a site
 *  with a domain of its own, so the page moves its visitor itself, before anything else of it runs (2027-01-01). Only at
 *  the site's own name: a local preview has no https to go to. */
export const HTTPS_FIRST = `if(location.protocol==='http:'&&location.hostname==='${new URL(SITE_ORIGIN).hostname}')location.replace('https:'+location.href.slice(5))`;

/** The one page that holds players. */
export const PLAYER_PAGE = 'project.html';

const SCRIPT = /<script\b([^>]*)>([\s\S]*?)<\/script\b[^>]*>/gi; // (a browser ends a script at `</script anything>` too)

/** The sha256 of each inline script, as a CSP source. The HTML parser turns CR LF into LF before a script runs, so
 *  the hash is of the text with LF line ends, whatever the file on disk has. */
export async function inlineScriptHashes(html: string): Promise<string[]> {
  const out = new Set<string>();
  for (const [, attrs, body] of html.matchAll(SCRIPT)) {
    if (/(?:^|\s)src\s*=/i.test(attrs)) continue;
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(body.replace(/\r\n?/g, '\n')));
    out.add(`'sha256-${btoa(String.fromCharCode(...new Uint8Array(digest)))}'`);
  }
  return [...out];
}

export async function policyOf(html: string, frames: readonly string[] = []): Promise<string> {
  return directives(await inlineScriptHashes(html), frames).join('; ');
}

/** The page with the policy, a referrer policy and the way to https (HTTPS_FIRST) at the top of its head: right after <meta charset>, which belongs
 *  in the first 1024 bytes, or first when there is none. A policy in a <meta> covers only what comes after it.
 *  `frames`: where this page's players come from (none: it may hold no frame at all). */
export async function withCsp(html: string, frames: readonly string[] = []): Promise<string> {
  const head = /<head\b[^>]*>/i.exec(html);
  if (!head) throw new Error('a page without <head> cannot carry the Content-Security-Policy');
  let at = head.index + head[0].length;
  const lead = /^(?:\s+|<!--[\s\S]*?-->)*/.exec(html.slice(at))![0];
  const lineBreak = lead.lastIndexOf('\n');
  const indent = lineBreak >= 0 && /^[ \t]*$/.test(lead.slice(lineBreak + 1)) ? lead.slice(lineBreak + 1) : '';
  const charset = /^<meta\s+charset\s*=[^>]*>/i.exec(html.slice(at + lead.length));
  if (charset) at += lead.length + charset[0].length;
  const first = `<script>${HTTPS_FIRST}</script>`;
  const tags =
    `\n${indent}<meta http-equiv="Content-Security-Policy" content="${await policyOf(first + html, frames)}">` +
    `\n${indent}<meta name="referrer" content="strict-origin-when-cross-origin">` +
    `\n${indent}${first}`;
  return html.slice(0, at) + tags + html.slice(at);
}
