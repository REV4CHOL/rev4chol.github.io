import { embedSrc } from './embeds';
import { THREAD_DIR, type ThreadEntry } from './thread-files';
import { readSmall, smallName, type SmallCopy, type SmallEntry } from './small-loops';
import { readWalls, type WallEntry } from './wall-files';

export interface NavItem { label: string; href: string }
export interface Social { label: string; href: string }
export interface SiteContent {
  name: string;
  tagline: string;
  email: string;
  nav: NavItem[];
  socials: Social[];
}
export interface FilmRef {
  type: 'vimeo' | 'youtube' | 'local' | 'embed';
  src: string;
  /** a part's name, when the film comes in parts ("Digital Ad #1") */
  label?: string;
}
export interface Credit { role: string; name: string }
export interface GridPos { col: number; row: number }
export interface Project {
  slug: string;
  title: string;
  year: number;
  role: string;
  /** the film's running time: read from the file, shown nowhere (owner, 2026-11-24: "Remove runtime from all sections
   *  on the website") */
  runtime: string;
  /** commissioning client — a CLIENT row on the spec sheet when set */
  client: string;
  /** the performing artist, the production house that made the film and the film's director: an ARTIST, a DIRECTOR
   *  and a PRODUCTION HOUSE row on the spec sheet, each when set (owner 2026-11-24, of XIÊU LÒNG: "I need the following
   *  info: Artist … Production House", then "write Director", then the rows' order: "ARTIST - DIRECTOR - PRODUCTION
   *  HOUSE - GENRE - ROLE") */
  artist: string;
  productionHouse: string;
  director: string;
  /** short display name for the floor pane's hover label — the dossier
   *  always carries the full title */
  short: string;
  tags: string[];
  accent: string;
  tileSize: 'normal' | 'large';
  /** picture aspect of the pane and all dossier media (default 16:9); 9:16 is vertical footage, shown vertical
   *  everywhere (owner 2026-09-28: "whenever I bring you vertical footage, you gonna make a special vertical pane");
   *  3:2 stands in its own ratio too (owner 2026-11-24: "Keep 3:2, add that pane"); 4:5 is portrait footage shown whole in
   *  its own shape, vertical like 9:16 everywhere (owner 2026-12-17: "A: 4:5 whole"). Every surface that stands a film
   *  upright asks `aspectRatio(aspect) < 1`, never a list of the portrait keys */
  aspect: '16:9' | '4:3' | '3:2' | '2.39:1' | '9:16' | '4:5';
  /** which works channel the film broadcasts on (default "human") */
  category: 'human' | 'machine';
  credits: Credit[];
  /** the film, or its first part */
  film: FilmRef | null;
  /** every part, in order: one for a film, two or more for a film in parts (owner 2026-09-28, GALAXY Z FOLD 8
   *  ULTRA: "one watch will spawn two embed YouTube videos at once"); none without a film */
  films: FilmRef[];
  /** film not linkable yet — the dossier says FILM LINK COMING SOON where the player will stand */
  filmPending: boolean;
  /** a real film that will never be online (owner 2026-09-28, MIEN VIEN) — no player; the dossier says so instead */
  filmPrivate: boolean;
  stills: string[];
  /** the stills that take a full row each on the film's wall, by their number in it, from 1 (owner, 2026-11-24, on
   *  DEATHMAN's main pictures: "they are meant to be place in big pictures"); none: the 2-2-1 rhythm */
  bigStills: number[];
  /** the film's place on a phone's rolling strip, from 1, among its chapter's films; the films without one follow in
   *  the file's order (owner, 2026-11-25, on their phone: "the first films for the viewers that they will see are:
   *  1. Temptation 2. Philia ... then the rest"). Only the strip reads it (works/reel.ts: stripFilms): the floor
   *  and the next-film chain keep the file's order, and THE LIST stands A to Z (works/index-list.ts). null: none */
  phoneOrder: number | null;
  position: GridPos | null;
  /** where the picture's subject sits, "X% Y%" across then down (default "50% 50%", the middle): a phone's
   *  whole-screen pane crops the film around it (owner, 2026-10-20, on a focus point per film: "yes please") */
  focus: string;
}

/** A held place on the works floor: an unlit screen keeping a spot for a film
 *  to come (owner 2026-09-27: "leave the original panes as they left blank, i am
 *  about to fill in two more to those two positions"). In projects.json it is
 *  `{ "blank": true, "category": …, "tileSize": … }`; filling it is replacing
 *  that line with the film's entry, which then lands in the very same spot.
 *  Its sibling, the open gap — `{ "gap": true, "category": …, "tileSize": … }` —
 *  keeps its place the same way but draws nothing: open floor where a pane was
 *  removed (owner 2026-09-27: "remove the pane where MISTCHILD once stood"). */
export interface FloorBlank {
  blank: true;
  /** true: an open gap, nothing drawn; false: an unlit screen */
  gap: boolean;
  /** internal key, `blank-<json index>` or `gap-<json index>` — never a page, never a count */
  slug: string;
  category: Project['category'];
  tileSize: Project['tileSize'];
  position: GridPos | null;
}

/** The works floor's stream, in json order: films and held places. */
export type FloorItem = Project | FloorBlank;

export function isBlank(it: FloorItem): it is FloorBlank {
  return (it as FloorBlank).blank === true;
}

/** A placeholder pane: no film and none on its way (a film awaiting its link is `filmPending`, a film kept off the
 *  public web is `filmPrivate` — both films). Owner's testers, 2026-09-27: a pane that stands in for a film to come
 *  now says so, on the floor and in its dossier. */
export function isPlaceholder(p: Pick<Project, 'film' | 'filmPending' | 'filmPrivate'>): boolean {
  return !p.film && !p.filmPending && !p.filmPrivate;
}

export class ContentError extends Error {
  constructor(public file: string, public detail: string) {
    super(`[${file}] ${detail}`);
    this.name = 'ContentError';
  }
}

const HEX = /^#[0-9a-fA-F]{6}$/;
const SLUG = /^[a-z0-9-]+$/;

function fail(file: string, msg: string): never {
  throw new ContentError(file, msg);
}

function str(v: unknown, file: string, name: string, fallback?: string): string {
  if (v === undefined || v === null) {
    if (fallback !== undefined) return fallback;
    fail(file, `"${name}" is required`);
  }
  if (typeof v !== 'string') fail(file, `"${name}" must be a string`);
  return v;
}

/** A link a visitor can press: a path on this site, an https address or mailto:. Any other scheme (javascript:,
 *  data:, http:) is refused, and so is any space or control character, which a browser strips before it reads the
 *  scheme (security review 2026-10-07: the links were escaped but never checked). */
const LINK = /^(\/(?![/\\])|https:\/\/|mailto:)[^\s\u0000-\u001f\u007f]*$/i;

function link(v: unknown, file: string, name: string): string {
  const href = str(v, file, name);
  if (!LINK.test(href)) fail(file, `"${name}" must start with "/", "https://" or "mailto:", with no spaces in it`);
  return href;
}

function obj(v: unknown, file: string, name: string): Record<string, unknown> {
  if (typeof v !== 'object' || v === null || Array.isArray(v)) fail(file, `${name} must be an object`);
  return v as Record<string, unknown>;
}

export function parseJson(text: string, file: string): unknown {
  try {
    return JSON.parse(text);
  } catch (e) {
    fail(file, `broken JSON — ${(e as Error).message}`);
  }
}

export function parseSite(raw: unknown): SiteContent {
  const file = 'site.json';
  const r = obj(raw, file, 'root');
  const name = str(r.name, file, 'name');
  if (!name.trim()) fail(file, '"name" must not be empty');
  if (!Array.isArray(r.nav) || r.nav.length === 0) fail(file, '"nav" must be a non-empty array');
  const nav = r.nav.map((n, i) => {
    const o = obj(n, file, `nav[${i}]`);
    return { label: str(o.label, file, `nav[${i}].label`), href: link(o.href, file, `nav[${i}].href`) };
  });
  const socialsRaw = r.socials ?? [];
  if (!Array.isArray(socialsRaw)) fail(file, '"socials" must be an array');
  const socials = socialsRaw.map((s, i) => {
    const o = obj(s, file, `socials[${i}]`);
    return { label: str(o.label, file, `socials[${i}].label`), href: link(o.href, file, `socials[${i}].href`) };
  });
  return {
    name,
    tagline: str(r.tagline, file, 'tagline', ''),
    email: str(r.email, file, 'email', ''),
    nav,
    socials,
  };
}

export function parseProject(raw: unknown, i: number): Project {
  const file = 'projects.json';
  const r = obj(raw, file, `projects[${i}]`);
  const slug = str(r.slug, file, `projects[${i}].slug`);
  if (!SLUG.test(slug)) fail(file, `projects[${i}].slug "${slug}" must be lowercase letters, digits and hyphens only`);
  const where = `project "${slug}"`;

  const title = str(r.title, file, `${where} title`);
  if (!title.trim()) fail(file, `${where} title must not be empty`);

  if (typeof r.year !== 'number' || !Number.isInteger(r.year) || r.year < 1900 || r.year > 2100)
    fail(file, `${where} year must be an integer between 1900 and 2100`);

  const accent = r.accent === undefined ? '#C8FF00' : str(r.accent, file, `${where} accent`);
  if (!HEX.test(accent)) fail(file, `${where} accent must look like "#C8FF00"`);

  const tileSize = tileSizeOf(r.tileSize, file, where);

  const aspect = r.aspect === undefined ? '16:9' : r.aspect;
  if (aspect !== '16:9' && aspect !== '4:3' && aspect !== '3:2' && aspect !== '2.39:1' && aspect !== '9:16' && aspect !== '4:5')
    fail(file, `${where} aspect must be "16:9", "4:3", "3:2", "2.39:1", "9:16" or "4:5"`);

  const category = categoryOf(r.category, file, where);

  const tags = r.tags ?? [];
  if (!Array.isArray(tags) || tags.some((t) => typeof t !== 'string'))
    fail(file, `${where} tags must be an array of strings`);

  const stills = r.stills ?? [];
  if (!Array.isArray(stills) || stills.some((s) => typeof s !== 'string'))
    fail(file, `${where} stills must be an array of file names`);

  const bigStills = r.bigStills ?? [];
  if (!Array.isArray(bigStills) || bigStills.some((b) => typeof b !== 'number' || !Number.isInteger(b) || b < 1))
    fail(file, `${where} bigStills must be an array of still numbers (1 is the first still)`);

  const phoneOrder = r.phoneOrder ?? null;
  if (phoneOrder !== null && (typeof phoneOrder !== 'number' || !Number.isInteger(phoneOrder) || phoneOrder < 1))
    fail(file, `${where} phoneOrder must be a whole number from 1: the film's place on a phone's strip (leave it out for none)`);

  const creditsRaw = r.credits ?? [];
  if (!Array.isArray(creditsRaw)) fail(file, `${where} credits must be an array`);
  const credits = creditsRaw.map((c, ci) => {
    const o = obj(c, file, `${where} credits[${ci}]`);
    return {
      role: str(o.role, file, `${where} credits[${ci}].role`),
      name: str(o.name, file, `${where} credits[${ci}].name`),
    };
  });

  if (r.filmPending !== undefined && typeof r.filmPending !== 'boolean')
    fail(file, `${where} filmPending must be true or false`);
  const filmPending = r.filmPending === true;
  if (r.filmPrivate !== undefined && typeof r.filmPrivate !== 'boolean')
    fail(file, `${where} filmPrivate must be true or false`);
  const filmPrivate = r.filmPrivate === true;
  if (filmPending && filmPrivate)
    fail(file, `${where} filmPending and filmPrivate cannot both be true (a link on its way, or private for good)`);

  // one film object, or a list of parts standing in one row
  const films: FilmRef[] = [];
  if (r.film !== undefined && r.film !== null) {
    if (Array.isArray(r.film)) {
      if (r.film.length === 0) fail(file, `${where} film list is empty — write null for no film`);
      r.film.forEach((f, fi) => films.push(filmRefOf(f, file, `${where} film[${fi}]`)));
    } else films.push(filmRefOf(r.film, file, `${where} film`));
  }
  const film = films[0] ?? null;
  // A private film has no link: with one, its page played it while THE LIST called it a private film (review,
  // 2026-12-08).
  if (film && filmPrivate)
    fail(file, `${where} has a film link and filmPrivate: true (a private film has "film": null; to show its player, remove filmPrivate)`);

  const position = gridPosOf(r.position, file, where);

  const focus = r.focus === undefined ? '50% 50%' : str(r.focus, file, `${where} focus`).trim().replace(/\s+/g, ' ');
  const fm = FOCUS.exec(focus);
  if (!fm || Number(fm[1]) > 100 || Number(fm[2]) > 100)
    fail(file, `${where} focus must look like "35% 50%": how far across, then how far down, each from 0% to 100%`);

  return {
    slug,
    title,
    year: r.year,
    role: str(r.role, file, `${where} role`, ''),
    runtime: str(r.runtime, file, `${where} runtime`, ''),
    client: str(r.client, file, `${where} client`, ''),
    artist: str(r.artist, file, `${where} artist`, ''),
    productionHouse: str(r.productionHouse, file, `${where} productionHouse`, ''),
    director: str(r.director, file, `${where} director`, ''),
    short: str(r.short, file, `${where} short`, ''),
    tags: tags as string[],
    accent,
    tileSize,
    aspect,
    category,
    credits,
    film,
    films,
    filmPending,
    filmPrivate,
    stills: stills as string[],
    bigStills: bigStills as number[],
    phoneOrder: phoneOrder as number | null,
    position,
    focus,
  };
}

function filmRefOf(v: unknown, file: string, name: string): FilmRef {
  const f = obj(v, file, name);
  if (f.type !== 'vimeo' && f.type !== 'youtube' && f.type !== 'local' && f.type !== 'embed')
    fail(file, `${name}.type must be "vimeo", "youtube", "local" or "embed"`);
  const ref: FilmRef = { type: f.type, src: str(f.src, file, `${name}.src`) };
  if (f.label !== undefined && f.label !== null) ref.label = str(f.label, file, `${name}.label`);
  // The film page makes its player from the link with embedSrc, and a link it cannot read left the player's box empty
  // and silent while the hero still said PLAY (review, 2026-12-08). The same reading refuses it here, so the file is
  // fixed before a visitor meets the empty box. The owner's own file is a name in the film's folder, not an address.
  if (ref.type !== 'local' && embedSrc(ref) === null) fail(file, `${name}.src: ${UNREADABLE[ref.type]}`);
  return ref;
}

/** What to write instead, per platform, when the page cannot read a film's link: the forms lib/embeds.ts reads. */
const UNREADABLE: Record<Exclude<FilmRef['type'], 'local'>, string> = {
  youtube:
    'no YouTube video can be read from this link. Use the youtu.be link from Share, a youtube.com/watch?v= link, ' +
    'an /embed/ or /shorts/ address, or the Share ▸ Embed code with privacy-enhanced mode off',
  vimeo: 'no Vimeo video can be read from this link. Use vimeo.com/ and the video\'s number, or the Share ▸ Embed code',
  embed:
    'no player can be taken from this. Paste the Share ▸ Embed code, or its https player address, from a platform ' +
    'listed in src/lib/embeds.ts (EMBED_HOSTS)',
};

function tileSizeOf(v: unknown, file: string, where: string): Project['tileSize'] {
  const t = v === undefined ? 'normal' : v;
  if (t !== 'normal' && t !== 'large') fail(file, `${where} tileSize must be "normal" or "large"`);
  return t;
}

function categoryOf(v: unknown, file: string, where: string): Project['category'] {
  const c = v === undefined ? 'human' : v;
  if (c !== 'human' && c !== 'machine') fail(file, `${where} category must be "human" or "machine"`);
  return c;
}

function gridPosOf(v: unknown, file: string, where: string): GridPos | null {
  if (v === undefined || v === null) return null;
  const p = obj(v, file, `${where} position`);
  if (
    typeof p.col !== 'number' || !Number.isInteger(p.col) ||
    typeof p.row !== 'number' || !Number.isInteger(p.row)
  )
    fail(file, `${where} position needs integer "col" and "row"`);
  return { col: p.col, row: p.row };
}

const BLANK_KEY = /^(blank|gap)-\d+$/;
/** a focus point: "X% Y%", each a number of percent (the range is checked apart, for a plain message) */
const FOCUS = /^(\d{1,3}(?:\.\d+)?)% (\d{1,3}(?:\.\d+)?)%$/;

function parseBlank(r: Record<string, unknown>, i: number): FloorBlank {
  const file = 'projects.json';
  const gap = r.gap === true;
  const where = `${gap ? 'open gap' : 'held place'} #${i}`;
  return {
    blank: true,
    gap,
    slug: `${gap ? 'gap' : 'blank'}-${i}`,
    category: categoryOf(r.category, file, where),
    tileSize: tileSizeOf(r.tileSize, file, where),
    position: gridPosOf(r.position, file, where),
  };
}

/** The works floor's stream: every film AND every held place and open gap, in
 *  json order — a pane's place on the floor is fixed by its json index and its size. */
export function parseFloor(raw: unknown): FloorItem[] {
  const file = 'projects.json';
  if (!Array.isArray(raw)) fail(file, 'root must be an array of projects');
  const out: FloorItem[] = raw.map((r, i) =>
    r !== null && typeof r === 'object' &&
    ((r as { blank?: unknown }).blank === true || (r as { gap?: unknown }).gap === true)
      ? parseBlank(r as Record<string, unknown>, i)
      : parseProject(r, i),
  );
  if (!out.some((it) => !isBlank(it))) fail(file, 'add at least one project');
  const seen = new Set<string>();
  for (const it of out) {
    if (!isBlank(it) && BLANK_KEY.test(it.slug))
      fail(file, `slug "${it.slug}" is reserved for the floor's held places and gaps — pick another`);
    if (seen.has(it.slug)) fail(file, `duplicate slug "${it.slug}" — slugs must be unique`);
    seen.add(it.slug);
  }
  // a place on a phone's strip is one film's among the films of its kind (`category`): a strip shows one kind's
  // numbers first, then the other's (works/reel.ts stripFilms)
  const placed = new Map<string, string>();
  for (const it of out) {
    if (isBlank(it) || it.phoneOrder === null) continue;
    const key = `${it.category} ${it.phoneOrder}`, first = placed.get(key);
    if (first !== undefined)
      fail(file, `phoneOrder ${it.phoneOrder} is given to both "${first}" and "${it.slug}" — among the films of one category ("${it.category}") each number is one film's`);
    placed.set(key, it.slug);
  }
  return out;
}

/** The films alone — what every page but the floor reads: no held place is a
 *  dossier, a count or a stop on the prev/next chain. */
export function parseProjects(raw: unknown): Project[] {
  return parseFloor(raw).filter((it): it is Project => !isBlank(it));
}

const CONTENT_BASE = '/content';

export function projectAssetUrl(slug: string, file: string): string {
  return `${CONTENT_BASE}/projects/${slug}/${file}`;
}

/** Numeric ratio for an aspect key — the single source the pane width, the
 *  dossier hero fit and the stills wall all derive from. */
export function aspectRatio(a: Project['aspect']): number {
  if (a === '4:3') return 4 / 3;
  if (a === '3:2') return 3 / 2;
  if (a === '2.39:1') return 2.39;
  if (a === '9:16') return 9 / 16;
  if (a === '4:5') return 4 / 5;
  return 16 / 9;
}

let loopManifest: Record<string, string[]> | null | undefined; // undefined = not fetched yet

/** Fetch the per-project loop listing once. The dev server answers it live
 *  from the folders; builds bake it into dist. Quiet when absent — the
 *  canonical name chain below still works without it. */
let homeManifest: string[] | null | undefined;
let stillsManifest: Record<string, string[]> | null | undefined;
/** each still's own size, by film and file name (the build's `stillSizes`): empty until a manifest lists them */
let stillSizesManifest: Record<string, Record<string, [number, number]>> = {};
/** each chapter's wall video, and the films that have a hover clip: empty until a manifest lists them */
let wallsManifest: Record<string, WallEntry> = {};
let hoverManifest: string[] = [];
let smallManifest: Record<string, SmallEntry[]> = {};
/** each film's thread pictures (npm run threads): empty until a manifest lists them */
let threadsManifest: Record<string, ThreadEntry[]> = {};
/** ABOUT's portrait as the manifest lists it (the build's `about.portrait`): undefined until a manifest says */
let aboutListing: unknown;

const PORTRAIT_FILE = /^portrait\.(jpe?g|png|webp)$/i;
/** ABOUT's portrait address from the manifest's listing: the listed file; null when the build looked and found none
 *  (the frame says AWAITING SUBJECT at once); the canonical portrait.jpg without a listing (no manifest, an older one,
 *  anything that is not a portrait's name). The page asks for it straight away: it never probes (the rulebook's
 *  content law; a dropped HEAD once left the frame black until a reload). */
export function portraitUrl(listed: unknown): string | null {
  if (listed === null) return null;
  return `${CONTENT_BASE}/about/${typeof listed === 'string' && PORTRAIT_FILE.test(listed) ? listed : 'portrait.jpg'}`;
}

/** ABOUT's portrait address, once loadLoopManifest has run (portraitUrl). */
export function aboutPortrait(): string | null {
  return portraitUrl(aboutListing);
}

/** The manifest's thread pictures as the page may use them: per film, the entries that are a still's code (digits,
 *  with a part before a hyphen), a width and a height. Anything else is dropped; a film left with none is not listed. */
export function readThreads(raw: unknown): Record<string, ThreadEntry[]> {
  const out: Record<string, ThreadEntry[]> = {};
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  for (const [slug, list] of Object.entries(raw as Record<string, unknown>)) {
    if (!Array.isArray(list)) continue;
    const good = list.filter(
      (e): e is ThreadEntry =>
        Array.isArray(e) && e.length === 3 && typeof e[0] === 'string' && /^\d+(-\d+)?$/.test(e[0]) &&
        typeof e[1] === 'number' && typeof e[2] === 'number' && e[1] > 0 && e[2] > 0,
    );
    if (good.length) out[slug] = good;
  }
  return out;
}

/** A film's thread pictures as the manifest lists them: each still's code, its small copy's address and its own size,
 *  in order. Empty when the manifest lists none: the film's thread is then drawn without frames (project/thread.ts). */
export function threadFrames(slug: string): { code: string; url: string; w: number; h: number }[] {
  return (threadsManifest[slug] ?? []).map(([code, w, h]) => ({ code, url: projectAssetUrl(slug, `${THREAD_DIR}/${code}.jpg`), w, h }));
}

/** The homepage reel's files as the manifest lists them (slot order), or
 *  null when no manifest is available — callers fall back to probing. */
export function homeLoopFiles(): string[] | null {
  return homeManifest ?? null;
}

/** A homepage reel file's address, as the reel and its preload both ask for it (one string, so the preload's element is
 *  the reel's: shell/preload.ts takeVideo). */
export const homeLoopUrl = (file: string): string => `/content/home/${encodeURIComponent(file)}`;

/** The manifest's still sizes as the page may use them (owner, 2026-12-17: a still wider than its film stands whole on
 *  a row of its own, its slot in its own shape before the picture arrives): per film, a still's file name and a whole
 *  positive width and height. Anything else is dropped; a film left with none is not listed. */
export function readStillSizes(raw: unknown): Record<string, Record<string, [number, number]>> {
  const out: Record<string, Record<string, [number, number]>> = {};
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  for (const [slug, files] of Object.entries(raw as Record<string, unknown>)) {
    if (!files || typeof files !== 'object' || Array.isArray(files)) continue;
    const good: Record<string, [number, number]> = {};
    for (const [file, size] of Object.entries(files as Record<string, unknown>)) {
      if (Array.isArray(size) && size.length === 2 && size.every((v) => typeof v === 'number' && Number.isInteger(v) && v > 0))
        good[file] = [size[0], size[1]];
    }
    if (Object.keys(good).length) out[slug] = good;
  }
  return out;
}

/** A still's own size as the manifest lists it, by its film and its address (the last part of it, the file's name);
 *  null where the manifest does not say (the still's slot then keeps the film's shape, as before). */
export function stillSize(slug: string, url: string): [number, number] | null {
  let file = url.slice(url.lastIndexOf('/') + 1);
  try {
    file = decodeURIComponent(file);
  } catch { /* a name with a stray %: as written */ }
  return stillSizesManifest[slug]?.[file] ?? null;
}

/** A project's stills wall as the manifest lists it (full urls, wall order),
 *  or null when no manifest is available — callers fall back to probing.
 *  Listing beats probing hard on phones: the probe path reads one dropped
 *  HEAD as "numbering gap" and strands the wall at a single still. */
export function manifestStills(slug: string): string[] | null {
  const list = stillsManifest?.[slug];
  if (!list || list.length === 0) return null;
  return list.map((f) => projectAssetUrl(slug, `stills/${encodeURIComponent(f)}`));
}

export async function loadLoopManifest(): Promise<void> {
  if (loopManifest !== undefined) return;
  try {
    // default cache mode on purpose: the old homepage's head preloads this very address (vite.config.ts gives its link
    // the version too), and no-store would refetch it
    const res = await fetch(versioned(MEDIA_FILE, headVersions()[MEDIA_KEY]));
    if (!res.ok || (res.headers.get('content-type') ?? '').includes('text/html')) {
      loopManifest = null;
      homeManifest = null;
      stillsManifest = null;
      return;
    }
    const data = (await res.json()) as {
      projects?: Record<string, string[]>;
      home?: string[];
      stills?: Record<string, string[]>;
      stillSizes?: unknown;
      walls?: unknown;
      hover?: unknown;
      small?: unknown;
      threads?: unknown;
      about?: unknown;
    };
    loopManifest = data.projects ?? null;
    homeManifest = Array.isArray(data.home) ? data.home : null;
    stillsManifest = data.stills ?? null;
    stillSizesManifest = readStillSizes(data.stillSizes);
    wallsManifest = readWalls(data.walls);
    hoverManifest = Array.isArray(data.hover) ? data.hover.filter((s): s is string => typeof s === 'string') : [];
    smallManifest = readSmall(data.small);
    threadsManifest = readThreads(data.threads);
    aboutListing = data.about && typeof data.about === 'object' ? (data.about as { portrait?: unknown }).portrait : undefined;
  } catch {
    loopManifest = null;
    homeManifest = null;
    stillsManifest = null;
  }
}

/** A chapter's wall video as the manifest lists it (one video that plays every pane's loop as a tile: lib/wall-files.ts,
 *  works/wall.ts), with only the tiles that are still good. Null without a manifest, without a built wall, or with no
 *  good tile left. The floor reads walls only from here and never probes for a file. There are two walls: EDITOR and
 *  FILMMAKER borrow COLORIST's (`human`), which holds their films too; a pane whose film has no tile in it plays its
 *  own loop. */
export function wallFor(chapter: string): WallEntry | null {
  return wallsManifest[chapter === 'editor' || chapter === 'filmmaker' ? 'human' : chapter] ?? null;
}

/** A wall video's address, with a version made from its layout as the manifest lists it: the files keep fixed names, so
 *  after a publish a browser could lay the new layout over a video it had kept from before (GitHub Pages: ten minutes).
 *  A wall built anew with the same layout keeps its address: each pane still shows its own film. */
export function wallAssetUrl(file: string): string {
  const e = Object.values(wallsManifest).find((w) => w.file === file || w.small === file);
  let h = 0x811c9dc5; // (FNV-1a: a short name for a layout, nothing more)
  for (const c of e ? JSON.stringify([e.width, e.height, e.frames, e.tiles]) : '') h = Math.imul(h ^ c.charCodeAt(0), 0x01000193);
  return versioned(`walls/${encodeURIComponent(file)}`, e && (h >>> 0).toString(16).padStart(8, '0'));
}

/** Whether a film has a hover clip (`hover.mp4`), as the manifest lists it. Without a manifest none is listed, and a
 *  pane asks for none: an unlisted clip used to cost every pane's first hover a failed request and a reloaded loop. */
export function hasHoverClip(slug: string): boolean {
  return hoverManifest.includes(slug);
}

/** A film's small loops as the manifest lists them (lib/small-loops.ts): what WORK's floor opens with on a PC. None without a
 *  manifest. Each address carries its file's own version, so a copy is never played beside another publish's loop. */
export function smallLoops(slug: string): SmallCopy[] {
  return (smallManifest[slug] ?? []).map(([rows, v]) => ({ rows, url: versioned(`small/${encodeURIComponent(smallName(slug, rows))}`, v) }));
}

/** Candidate urls for a project's loop clip, in probe order: every video the
 *  manifest lists in the folder (ANY filename), then the canonical names as
 *  the no-manifest fallback. The floor pane and the dossier hero walk this
 *  same chain on error, so one clip drives both and the owner can swap or
 *  rename the file at any time. */
export function loopSrcChain(slug: string): string[] {
  const listed = (loopManifest?.[slug] ?? []).map((f) => projectAssetUrl(slug, encodeURIComponent(f)));
  const canon = ['preview.mp4', 'loop.mp4', 'loop_1.mp4', 'loop-1.mp4'].map((f) => projectAssetUrl(slug, f));
  return [...new Set([...listed, ...canon])];
}

export function getSlugFromSearch(search: string): string | null {
  return new URLSearchParams(search).get('p');
}

/* THE CONTENT FILES' VERSIONS. GitHub Pages serves every file for ten minutes under its own name, and Chrome's normal
 * reload revalidates the page but not the JSON it fetches: after a publish the new code ran on the old content until a
 * hard reload. The build writes each file's version (the first 8 hex of the sha256 of its text) into every page's
 * head, `<meta name="rvl-data" content="site:…,projects:…,about:…">` (vite.config.ts, contentVersion), and the page
 * asks for `<file>?v=<version>`, so the page and its content always come from the same publish. Without the meta (the
 * dev server, the archived ABOUT, the build itself reading projects.json in node) a file keeps its plain name. */
export const DATA_META = 'rvl-data';
/** The content files the pages fetch by name, by the key the meta uses: one list for the build and the page. */
export const DATA_FILES = { site: 'site.json', projects: 'projects.json', about: 'about/about.json' } as const;
/** The media manifest rides in the same meta (`media:…`): the build writes that file itself, so its version is taken from
 *  what the build lists (vite.config.ts mediaVersion), not from a file on disk. */
export const MEDIA_KEY = 'media';
export const MEDIA_FILE = 'media-manifest.json';
export type DataKey = keyof typeof DATA_FILES | typeof MEDIA_KEY;

/** The meta's `key:version` pairs: only the files listed above, only 8 lower-case hex; anything else is left out
 *  (that file is then asked for by its plain name, never refused). */
export function readDataVersions(meta: string | null | undefined): Partial<Record<DataKey, string>> {
  const out: Partial<Record<DataKey, string>> = {};
  for (const pair of (meta ?? '').split(',')) {
    const [key, version] = pair.trim().split(':');
    if ((key === MEDIA_KEY || Object.keys(DATA_FILES).includes(key)) && /^[0-9a-f]{8}$/.test(version ?? '')) out[key as DataKey] = version;
  }
  return out;
}

/** The versions this page's head names. */
const headVersions = () =>
  readDataVersions(typeof document === 'undefined' ? null : document.querySelector?.(`meta[name="${DATA_META}"]`)?.getAttribute('content'));

/** A file under /content at a version (none: its plain name). */
const versioned = (file: string, version: string | undefined): string => `${CONTENT_BASE}/${file}${version ? `?v=${version}` : ''}`;

/** A content file's address, with the version this page's head names for it. */
const dataUrl = (key: keyof typeof DATA_FILES): string => versioned(DATA_FILES[key], headVersions()[key]);

async function fetchParsed(path: string, file: string): Promise<unknown> {
  const res = await fetch(path);
  if (!res.ok) fail(file, `could not load (HTTP ${res.status})`);
  return parseJson(await res.text(), file);
}

let sitePromise: Promise<SiteContent> | null = null;
export function loadSite(): Promise<SiteContent> {
  return (sitePromise ??= fetchParsed(dataUrl('site'), 'site.json').then(parseSite));
}

let projectsRaw: Promise<unknown> | null = null;
const rawProjects = () => (projectsRaw ??= fetchParsed(dataUrl('projects'), 'projects.json'));

let projectsPromise: Promise<Project[]> | null = null;
export function loadProjects(): Promise<Project[]> {
  return (projectsPromise ??= rawProjects().then(parseProjects));
}

let floorPromise: Promise<FloorItem[]> | null = null;
export function loadFloor(): Promise<FloorItem[]> {
  return (floorPromise ??= rawProjects().then(parseFloor));
}

/* ------------------------------------------------ about (operator file) -- */

export interface AboutFact { k: string; v: string }
export interface AboutContent {
  statement: string;
  bio: string[];
  facts: AboutFact[];
  capabilities: string[];
  /** the CAP skill board's two banks; both empty = legacy chip fallback */
  skills: { creative: string[]; technical: string[] };
  film: AboutFilm;
}
/** The words only the film has (src/about/film/); the rest of its words are the fields above and site.json's name. */
export interface AboutFilm {
  /** the two boards on the building, over the rooms of the two banks */
  banks: { creative: string; technical: string };
  /** the way on into CONTACT, a word to a line */
  signal: string[];
  /** what the cue at the foot of the screen asks for: of a mouse, and of a finger */
  cue: string;
  tap: string;
  /** on the cursor over the film, and on the button a stop back; the arrows are the code's */
  next: string;
  back: string;
  /** the subtitles stop by stop, where the owner cuts them; without it `bio` is cut (src/about/film/plan.ts) */
  lines?: string[];
}
/** The most that stands in each of its places, in letters: the boards and the signal have a fixed size, a subtitle has two lines. */
export const FILM_MOST = { bank: 14, signal: 12, signalWords: 2, cue: 32, mark: 14, line: 170, lines: 4 } as const;

export const ABOUT_FALLBACK: AboutContent = {
  statement: 'THE EYE BEHIND THE MACHINE',
  bio: [],
  facts: [],
  capabilities: [],
  skills: { creative: [], technical: [] },
  film: { banks: { creative: 'CREATIVE', technical: 'TECHNICAL' }, signal: ['INITIATE', 'CONTACT?'], cue: 'CLICK TO TRAVEL', tap: 'TAP TO TRAVEL', next: 'NEXT', back: 'BACK' },
};

/** `film` in about.json: every field may be left out; one that is there must fit its place, and says so by name. */
function parseAboutFilm(raw: unknown, file: string): AboutFilm {
  const had = ABOUT_FALLBACK.film;
  if (raw === undefined) return had;
  const r = obj(raw, file, '"film"');
  const word = (v: unknown, name: string, most: number, fallback?: string): string => {
    const s = str(v, file, name, fallback).normalize('NFC').trim();
    if (!s) fail(file, `"${name}" must not be empty`);
    if ([...s].length > most) fail(file, `"${name}" is too long for its place: ${[...s].length} letters, at most ${most}`);
    return s;
  };
  const list = (v: unknown, name: string, most: number): unknown[] => {
    if (!Array.isArray(v)) fail(file, `"${name}" must be an array of strings`);
    if (v.length > most) fail(file, `"${name}" has ${v.length} entries, at most ${most}`);
    return v;
  };
  const banks = r.banks === undefined ? {} : obj(r.banks, file, '"film.banks"');
  const signal = r.signal === undefined ? had.signal : list(r.signal, 'film.signal', FILM_MOST.signalWords).map((v, i) => word(v, `film.signal[${i}]`, FILM_MOST.signal));
  if (!signal.length) fail(file, '"film.signal" must have at least one word');
  // (an empty line is a stop without a subtitle)
  const lines = r.lines === undefined ? undefined : list(r.lines, 'film.lines', FILM_MOST.lines).map((v, i) => (v === '' ? '' : word(v, `film.lines[${i}]`, FILM_MOST.line)));
  return {
    banks: {
      creative: word(banks.creative, 'film.banks.creative', FILM_MOST.bank, had.banks.creative),
      technical: word(banks.technical, 'film.banks.technical', FILM_MOST.bank, had.banks.technical),
    },
    signal,
    cue: word(r.cue, 'film.cue', FILM_MOST.cue, had.cue),
    tap: word(r.tap, 'film.tap', FILM_MOST.cue, had.tap),
    next: word(r.next, 'film.next', FILM_MOST.mark, had.next),
    back: word(r.back, 'film.back', FILM_MOST.mark, had.back),
    ...(lines ? { lines } : {}),
  };
}

/** Strict: the tests refuse a bad file before it is published. With `refused`, a bad `film` word is told to it and the film's
 *  words of today are used: only the film needs them, and the page on a phone must still open. */
export function parseAbout(raw: unknown, refused?: (why: unknown) => void): AboutContent {
  const file = 'about.json';
  const r = obj(raw, file, 'root');
  const statement = str(r.statement, file, 'statement', ABOUT_FALLBACK.statement);
  const bio = r.bio ?? [];
  if (!Array.isArray(bio) || bio.some((b) => typeof b !== 'string'))
    fail(file, '"bio" must be an array of strings');
  const factsRaw = r.facts ?? [];
  if (!Array.isArray(factsRaw)) fail(file, '"facts" must be an array');
  const facts = factsRaw.map((f, i) => {
    const o = obj(f, file, `facts[${i}]`);
    return { k: str(o.k, file, `facts[${i}].k`), v: str(o.v, file, `facts[${i}].v`) };
  });
  const caps = r.capabilities ?? [];
  if (!Array.isArray(caps) || caps.some((c) => typeof c !== 'string'))
    fail(file, '"capabilities" must be an array of strings');
  const bank = (v: unknown, where: string): string[] => {
    if (v === undefined) return [];
    if (!Array.isArray(v) || v.some((s) => typeof s !== 'string'))
      fail(file, `"${where}" must be an array of strings`);
    return v as string[];
  };
  const skillsRaw = r.skills === undefined ? {} : obj(r.skills, file, 'skills');
  return {
    statement,
    bio: bio as string[],
    facts,
    capabilities: (caps as string[]).map((c) => c.toUpperCase()),
    skills: {
      creative: bank((skillsRaw as Record<string, unknown>).creative, 'skills.creative'),
      technical: bank((skillsRaw as Record<string, unknown>).technical, 'skills.technical'),
    },
    film: filmOrToday(r.film, file, refused),
  };
}

function filmOrToday(raw: unknown, file: string, refused?: (why: unknown) => void): AboutFilm {
  try {
    return parseAboutFilm(raw, file);
  } catch (why) {
    if (!refused) throw why;
    refused(why);
    return ABOUT_FALLBACK.film;
  }
}

let aboutPromise: Promise<AboutContent> | null = null;
/** about.json is OPTIONAL: a missing file falls back quietly (the page has
 *  designed defaults), but a malformed file that actually exists stays loud. */
export function loadAbout(): Promise<AboutContent> {
  return (aboutPromise ??= (async () => {
    const res = await fetch(dataUrl('about')).catch(() => null);
    if (!res || !res.ok) return ABOUT_FALLBACK;
    // dev servers answer missing files with the SPA's index.html — that is
    // an absent file, not a broken one
    if ((res.headers.get('content-type') ?? '').includes('text/html')) return ABOUT_FALLBACK;
    // (the error names the field)
    return parseAbout(parseJson(await res.text(), 'about.json'), (why) => console.error('[revachol] the film says its own words instead:', why));
  })());
}
