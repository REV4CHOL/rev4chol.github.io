import { createHash } from 'node:crypto';
import { closeSync, existsSync, openSync, readFileSync, readSync, readdirSync, writeFileSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig, type Plugin } from 'vite';
import { PHOTO_EXTS } from './src/about/operator';
import { DATA_FILES, DATA_META, MEDIA_FILE, MEDIA_KEY, parseFloor, parseJson, parseProjects } from './src/lib/content';
import { jpegSize } from './src/lib/jpeg-size';
import { PLAYER_PAGE, withCsp } from './src/lib/csp';
import { playerSources } from './src/lib/embeds';
import { pickLoopFiles } from './src/lib/loop-files';
import { narrowCss } from './src/lib/narrow-css';
import { robotsTxt, sitemapXml } from './src/lib/sitemap';
import { THREAD_DIR, type ThreadEntry } from './src/lib/thread-files';
import { scanHover, scanSmall, scanWalls } from './src/lib/wall-scan';

const p = (f: string) => fileURLToPath(new URL(f, import.meta.url));

/** The homepage reel's slots, listed instead of probed: the old HEAD-probe
 *  discovery cost the first paint ~20 sequential round-trips. */
function scanHomeLoops(): string[] {
  const dir = p('public/content/home/');
  if (!existsSync(dir)) return [];
  try {
    return readdirSync(dir)
      .filter((f) => /^loop[-_]\d+\.(mp4|webm|gif)$/i.test(f))
      .sort((a, b) => parseInt(a.match(/(\d+)/)![1], 10) - parseInt(b.match(/(\d+)/)![1], 10));
  } catch {
    return [];
  }
}

/** Each project's stills wall, listed instead of probed: the old HEAD-probe
 *  discovery treated ANY dropped request as "numbering gap, end the reel" —
 *  on a flaky mobile connection one blip stranded the wall at a single
 *  still until a refresh. The manifest is the truth; probing is only the
 *  no-manifest fallback. */
function scanStills(): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  const root = p('public/content/projects/');
  if (!existsSync(root)) return out;
  for (const ent of readdirSync(root, { withFileTypes: true })) {
    if (!ent.isDirectory()) continue;
    try {
      const files = readdirSync(`${root}${ent.name}/stills/`)
        .filter((f) => /\.(jpe?g|png|gif|webp|avif)$/i.test(f))
        .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
      if (files.length) out[ent.name] = files;
    } catch { /* no stills folder */ }
  }
  return out;
}

/** A JPEG still's own size from its header: the first 16 KB are read (the frame header comes before the picture's
 *  data), the whole file only when a long metadata segment pushed the header past them. Null for any other kind. */
function stillSizeOnFile(file: string): [number, number] | null {
  const head = Buffer.alloc(16384);
  const fd = openSync(file, 'r');
  let got = 0;
  try {
    got = readSync(fd, head, 0, head.length, 0);
  } finally {
    closeSync(fd);
  }
  return jpegSize(head.subarray(0, got)) ?? (got === head.length ? jpegSize(readFileSync(file)) : null);
}

/** Each still's own size, by film and file name (owner, 2026-12-17: a still wider than its film stands whole on a row
 *  of its own; its slot takes its shape before the picture arrives, so the page never moves when it does). A picture
 *  whose size is not read here (not a JPEG) is left out: its slot keeps the film's shape, as before. */
export function scanStillSizes(root = p('public/content/projects/')): Record<string, Record<string, [number, number]>> {
  const out: Record<string, Record<string, [number, number]>> = {};
  if (!existsSync(root)) return out;
  for (const ent of readdirSync(root, { withFileTypes: true })) {
    if (!ent.isDirectory()) continue;
    const dir = join(root, ent.name, 'stills');
    let files: string[] = [];
    try {
      files = readdirSync(dir).filter((f) => /\.jpe?g$/i.test(f));
    } catch { /* no stills folder */ }
    const sizes: Record<string, [number, number]> = {};
    for (const f of files) {
      const size = stillSizeOnFile(join(dir, f));
      if (size) sizes[f] = size;
    }
    if (Object.keys(sizes).length) out[ent.name] = sizes;
  }
  return out;
}

/** Per-project loop listing plus the homepage reel and the stills walls:
 *  { projects, home, stills }. Served live by the dev server (drop a file
 *  with ANY name, refresh, it's listed) and baked into dist on build so
 *  static hosting gets the same answer. */
function scanLoops(): { projects: Record<string, string[]>; home: string[]; stills: Record<string, string[]> } {
  const out: Record<string, string[]> = {};
  const root = p('public/content/projects/');
  if (!existsSync(root)) return { projects: out, home: scanHomeLoops(), stills: scanStills() };
  // a self-hosted full film (film.src) must never be picked as the loop
  const filmBySlug = new Map<string, string>();
  try {
    const parsed = JSON.parse(readFileSync(p('public/content/projects.json'), 'utf8')) as unknown;
    const arr = Array.isArray(parsed) ? parsed : [];
    for (const e of arr as { slug?: string; film?: { type?: string; src?: string } | null }[]) {
      if (e?.slug && e.film?.type === 'local' && e.film.src) filmBySlug.set(e.slug, e.film.src);
    }
  } catch { /* no json, no exclusions */ }
  for (const ent of readdirSync(root, { withFileTypes: true })) {
    if (!ent.isDirectory()) continue;
    let files: string[] = [];
    try {
      files = readdirSync(root + ent.name);
    } catch {
      continue;
    }
    const film = filmBySlug.get(ent.name);
    const loops = pickLoopFiles(files, film ? [film] : []);
    if (loops.length) out[ent.name] = loops;
  }
  return { projects: out, home: scanHomeLoops(), stills: scanStills() };
}

/** Each film's thread pictures (npm run threads): the map as the script wrote it, without a film whose files are not
 *  all there (its thread is then drawn without frames). */
function scanThreads(): Record<string, ThreadEntry[]> {
  const out: Record<string, ThreadEntry[]> = {};
  try {
    const map = JSON.parse(readFileSync(p('public/content/threads.json'), 'utf8')) as Record<string, ThreadEntry[]>;
    for (const [slug, list] of Object.entries(map)) {
      if (!Array.isArray(list) || list.length === 0) continue;
      if (list.every((e) => existsSync(p(`public/content/projects/${slug}/${THREAD_DIR}/${e[0]}.jpg`)))) out[slug] = list;
    }
  } catch { /* no map: no thread pictures */ }
  return out;
}

/** ABOUT's portrait, listed instead of probed: the first `portrait.<ext>` on file in the order the page once probed
 *  (jpg, jpeg, png, webp: src/about/operator.ts), or null when there is none. The page asked HEAD of each in turn, a
 *  round trip more before the picture's own request, and one dropped HEAD left the frame black until a reload. */
export function scanAbout(dir = p('public/content/about/')): { portrait: string | null } {
  let files: string[] = [];
  try {
    files = readdirSync(dir);
  } catch { /* no folder: no portrait */ }
  return { portrait: PHOTO_EXTS.map((e) => `portrait.${e}`).find((f) => files.includes(f)) ?? null };
}

/** The whole manifest: the loops, the reel and the stills (scanLoops), each still's own size (scanStillSizes), then
 *  each chapter's wall video with only the tiles that are still good, the films that have a hover clip
 *  and small loops (src/lib/wall-scan.ts), each film's thread pictures and ABOUT's portrait:
 *  { projects, home, stills, stillSizes, walls, hover, small, threads, about }. The pages read walls, hover clips,
 *  threads and the portrait from here and never probe. */
export function scanMedia() {
  const root = p('public/content/');
  return { ...scanLoops(), stillSizes: scanStillSizes(), walls: scanWalls(root), hover: scanHover(root), small: scanSmall(root), threads: scanThreads(), about: scanAbout() };
}

/** The manifest's text and its version, worked out once for a build: what the pages' heads name is what is written. */
let mediaBuilt: { text: string; version: string } | null = null;
function builtMedia(): { text: string; version: string } {
  if (mediaBuilt) return mediaBuilt;
  const media = scanMedia();
  // (folders are listed in another order on another system: the version is taken with every object's keys sorted, so
  // Windows and the deploy agree)
  const sorted = JSON.stringify(media, (_k, v: unknown) =>
    v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : 1))) : v);
  return (mediaBuilt = { text: JSON.stringify(media), version: createHash('sha256').update(sorted).digest('hex').slice(0, 8) });
}
/** The media manifest's version, as the pages' heads name it (src/lib/content.ts MEDIA_KEY). */
export const mediaVersion = (): string => builtMedia().version;

function mediaManifest(): Plugin {
  // the build's real output folder: `vite build --outDir <elsewhere>` gets its manifest too
  let outDir = p('dist/');
  return {
    name: 'revachol-media-manifest',
    configResolved(config) {
      outDir = resolve(config.root, config.build.outDir);
    },
    buildStart() {
      mediaBuilt = null; // (a second build in one process lists the folders anew)
    },
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if (!req.url?.startsWith('/content/media-manifest.json')) return next();
        res.setHeader('Content-Type', 'application/json');
        res.setHeader('Cache-Control', 'no-store');
        res.end(JSON.stringify(scanMedia()));
      });
    },
    closeBundle() {
      const dir = join(outDir, 'content');
      if (existsSync(dir)) writeFileSync(join(dir, MEDIA_FILE), builtMedia().text);
    },
  };
}

/** The players' addresses, from the films themselves (src/lib/embeds.ts playerSources): a film page may open these and
 *  no other, every other page none. */
export const framesOf = (page: string): string[] =>
  basename(page) === PLAYER_PAGE
    ? playerSources(parseProjects(parseJson(readFileSync(p('public/content/projects.json'), 'utf8'), 'projects.json')).flatMap((f) => f.films))
    : [];

/** Every built page carries the site's Content-Security-Policy (src/lib/csp.ts), its script hashes worked out from the
 *  finished page ('post': after Vite's own tags are in). Build only: the dev server, its client and its error overlay
 *  are left as they were. */
function contentSecurityPolicy(): Plugin {
  return {
    name: 'revachol-csp',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler: (html, ctx) => withCsp(html, framesOf(ctx.filename)),
    },
  };
}

/** Each content file the pages fetch by name, with its version: the first 8 hex of the sha256 of its text with LF line
 *  ends, as `site:…,projects:…,about:…` (src/lib/content.ts reads it). Taken from the content alone, so every build of
 *  the same content agrees: a Windows checkout holds the files with CR LF, the deploy with LF. A file that is not there
 *  (about.json is optional) is left out. */
export function dataVersions(root = p('public/content/')): string {
  return (Object.entries(DATA_FILES) as [string, string][])
    .filter(([, file]) => existsSync(join(root, file)))
    .map(([key, file]) => {
      const text = readFileSync(join(root, file), 'utf8').replace(/\r\n/g, '\n');
      return `${key}:${createHash('sha256').update(text).digest('hex').slice(0, 8)}`;
    })
    .join(',');
}

/** Every built page carries the content files' versions in its head (`<meta name="rvl-data">`),
 *  and the page asks for each file at its version: GitHub Pages serves the JSON for ten minutes under its own name, and
 *  Chrome's normal reload refreshed the page but not the JSON, so new code ran on old content until a hard reload. The
 *  version rides in the HTML, never in the JS: a content-only publish renames no chunk. Build only: the dev server
 *  reads the files fresh, and its pages ask for the plain names. The media manifest's version rides with them, and a
 *  page that preloads the manifest is given the address its script asks for. */
export function contentVersion(): Plugin {
  return {
    name: 'revachol-content-version',
    apply: 'build',
    transformIndexHtml: (html) => ({
      html: html.replace(`href="/content/${MEDIA_FILE}"`, `href="/content/${MEDIA_FILE}?v=${mediaVersion()}"`),
      tags: [{ tag: 'meta', attrs: { name: DATA_META, content: `${dataVersions()},${MEDIA_KEY}:${mediaVersion()}` }, injectTo: 'head' }],
    }),
  };
}

/** robots.txt and sitemap.xml (src/lib/sitemap.ts), written into the build from projects.json, so every film page
 *  is listed without a hand-kept copy. Build only. It first reads the file with the pages' own reader: a file they
 *  would refuse (CONTENT ERROR on WORK and every film page) fails the build, so it never goes live (the deploy runs
 *  only `npm ci` and `npm run build`; `tests/build-content-check.test.ts`). */
function siteMap(): Plugin {
  return {
    name: 'revachol-sitemap',
    apply: 'build',
    generateBundle() {
      const text = readFileSync(p('public/content/projects.json'), 'utf8');
      parseFloor(parseJson(text, 'projects.json'));
      const parsed = JSON.parse(text) as unknown;
      const slugs = (Array.isArray(parsed) ? parsed : []).map((e: { slug?: unknown }) => String(e?.slug ?? ''));
      this.emitFile({ type: 'asset', fileName: 'sitemap.xml', source: sitemapXml(slugs) });
      this.emitFile({ type: 'asset', fileName: 'robots.txt', source: robotsTxt() });
    },
  };
}

/** A narrow PC window reads the tablet's layout blocks (src/lib/narrow-css.ts): each sheet of src/styles/ but the
 *  archived ABOUT's gets its marked blocks mirrored, before Vite's own CSS handling, in dev and in the build. */
function narrowWindowCss(): Plugin {
  return {
    name: 'revachol-narrow-css',
    enforce: 'pre',
    transform(code, id) {
      const file = id.split('?')[0].replace(/\\/g, '/');
      if (!/\/src\/styles\/[^/]+\.css$/.test(file) || file.endsWith('/about-old.css')) return null;
      return { code: narrowCss(code), map: null };
    },
  };
}

export default defineConfig({
  appType: 'mpa',
  plugins: [narrowWindowCss(), mediaManifest(), contentVersion(), contentSecurityPolicy(), siteMap()],
  build: {
    target: 'es2022',
    rollupOptions: {
      input: {
        index: p('index.html'), // the landing: the WORK page itself, a second copy of works.html (tests/landing.test.ts holds the two equal)
        works: p('works.html'),
        home: p('home.html'), // the old homepage, disabled (owner, 2026-12-23): kept whole, linked from nowhere
        about: p('about.html'),
        // (about-old.html, the archive of the first ABOUT, is not built since 2027-01-01, the owner: "Take it offline". Its
        // files stay in the repo, never touched, and `npm run dev` still opens it)
        story: p('story.html'), // the city — the tour rides here now
        contact: p('contact.html'),
        project: p('project.html'),
        lost: p('404.html'), // the site's own "not found": GitHub Pages serves it for any unknown address
      },
    },
  },
});
