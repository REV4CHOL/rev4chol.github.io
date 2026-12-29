/** THE LOADER'S ENGINE (lazy: it joins the loading screen when it arrives, and the page never waits for it). Plain
 *  canvas 2D, no library, no ctx.filter (Safari): the drafts' kit, made the site's own.
 *  - Pixel art: one art px = U whole device px; figures at whole multiples, quarter turns, mirrored; motion on the
 *    site's 12-step clock. The name and the plate are pictures from the link card (never live web-font text).
 *  - The figures are baked strips of THE LIST's own rigs (npm run figures:loader): each stands where the card has it
 *    (its `card` fit) and plays its clip by itself. They are lit at 0.6, the orbits at 0.55 (the card's numbers); the
 *    lime and the "+" sparks keep full light. */
import cast from './cast.json';
import { NAME, FLAT_URL, type Box } from './name';
import type { Stage } from './layout';

export const C = { void: '#060606', lime: '#C8FF00', pink: '#FF2E63', blue: '#2418FF', lilac: '#B79CFF', bone: '#EDEDE6' } as const;
export type Ink = keyof typeof C;
const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
export const dimC = (h: string, k: number): string => { const [r, g, b] = hex(h); return `rgb(${Math.round(r * k)},${Math.round(g * k)},${Math.round(b * k)})`; };
export const D = Object.fromEntries(Object.entries(C).map(([k, v]) => [k, dimC(v, 0.55)])) as Record<Ink, string>;
export const FPS = 12;
export const step = (t: number): number => Math.floor(t * FPS + 1e-6);
export const rng = (seed: number) => { let s = (Math.abs(seed | 0) % 0x7ffffffe) + 1; return () => (s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff; };
export const hash = (a: number, b = 0): number => { let h = (a * 374761393 + b * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export const clamp01 = (x: number): number => (x < 0 ? 0 : x > 1 ? 1 : x);
export const lerp = (a: number, b: number, u: number): number => a + (b - a) * u;

/* ---------- where the loading stands (boot-plan's beats) */
export interface Beat { start: number; ok: number; fail: boolean }
export interface Sched { first: boolean; tasks: Beat[]; failAt: number | null }
export const okOf = (S: Sched, i: number): number => (S.tasks[i] && !S.tasks[i].fail ? S.tasks[i].ok : Infinity);
/** 0 before t0, then rises to 1 over n steps, on the clock. */
export const rise = (t: number, t0: number, n: number): number => (t0 === Infinity || t < t0 ? 0 : clamp01((step(t) - step(t0)) / n));

/** One frame's state, handed to a scene. t: the picture's time (it stops where a load failed; CALM never reaches
 *  here: MOTION OFF shows the inlined name alone). arrive: when this picture joined (the cast enters from then). */
export interface St { S: Sched; L: Stage; t: number; n: number; first: boolean; arrive: number }

/* ---------- pictures */
interface Fit { w: number; h: number; dx: number; dy: number }
interface BakedFig { w: number; h: number; anchor: [number, number]; clips: Record<string, { x: number; y: number }[]>; card?: Fit }
const MAP = cast as unknown as { file: string; v: string; figures: Record<string, BakedFig> };
let sheet: { lit: CanvasImageSource; dim: HTMLCanvasElement } | null = null;
const extra: Record<string, { img: HTMLImageElement; dim: HTMLCanvasElement } | undefined> = {};
let onAsset: () => void = () => {};
export const setOnAsset = (f: () => void): void => { onAsset = f; };
const decode = (img: HTMLImageElement): Promise<void> => (img.decode ? img.decode() : new Promise((res, rej) => { img.onload = () => res(); img.onerror = rej; }));
/** lit lower (the card: 0.6), baked once */
function dimmed(img: CanvasImageSource, w: number, h: number, k: number): HTMLCanvasElement {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d')!; g.drawImage(img, 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = `rgba(0,0,0,${1 - k})`; g.fillRect(0, 0, w, h);
  return c;
}
/** Raised by releaseName: a picture of the name that decodes after its loader has gone is dropped, not kept. */
let gen = 0;
let BASE = '/content/loader/';
/** Raised by releaseName with `all`: a sheet that decodes after its page has let go of the cast is dropped too. */
let castGen = 0;
export function loadAssets(base: string): void {
  BASE = base;
  const mine = castGen;
  const img = new Image(); img.src = `${base}${MAP.file}?v=${MAP.v}`;
  decode(img).then(() => { if (mine !== castGen) return; sheet = { lit: img, dim: dimmed(img, img.naturalWidth, img.naturalHeight, 0.6) }; onAsset(); }).catch(() => {});
  for (const name of ['moon', 'plus']) {
    const im = new Image(); im.src = `${base}${name}.png`;
    decode(im).then(() => { if (mine !== castGen) return; extra[name] = { img: im, dim: dimmed(im, im.naturalWidth, im.naturalHeight, 0.6) }; onAsset(); }).catch(() => {});
  }
  readMask();
}
/** the small still pictures that are not rigs: their size, as on the card */
const STILL: Record<string, [number, number]> = { moon: [23, 27], plus: [10, 10] };

export const figReady = (name: string): boolean => (name in STILL ? !!extra[name] : !!sheet && !!MAP.figures[name]);
/** a figure's box as the card has it (the drafts' coordinates are this box's top left) */
export const figSize = (name: string): [number, number] => {
  if (name in STILL) return STILL[name];
  const f = MAP.figures[name]; return f ? (f.card ? [f.card.w, f.card.h] : [f.w, f.h]) : [0, 0];
};
/** where a figure meets the ground, inside its card box */
export const figAnchor = (name: string): [number, number] => {
  const f = MAP.figures[name]; if (!f) return [16, 30];
  return [f.anchor[0] + (f.card?.dx ?? 0), f.anchor[1] + (f.card?.dy ?? 0)];
};

/* ---------- the name (the inlined flat picture first; the card's own pictures when they come) */
const IMG: Record<string, { ready: boolean; img: HTMLImageElement }> = {};
function loadImg(key: string, src: string) {
  if (IMG[key]) return IMG[key];
  const o: { ready: boolean; img: HTMLImageElement } = IMG[key] = { ready: false, img: new Image() };
  const mine = gen;
  o.img.src = src; decode(o.img).then(() => { if (mine !== gen) return; o.ready = true; onAsset(); }).catch(() => {});
  return o;
}
let limeAlpha: { a: Uint8Array; w: number; h: number; img: HTMLImageElement } | null = null;
function readMask(): void {
  const mine = gen;
  const img = new Image(); img.src = FLAT_URL;
  decode(img).then(() => {
    if (mine !== gen) return;
    const c = document.createElement('canvas'); c.width = img.naturalWidth; c.height = img.naturalHeight;
    const g = c.getContext('2d')!; g.drawImage(img, 0, 0);
    const d = g.getImageData(0, 0, c.width, c.height).data, a = new Uint8Array(c.width * c.height);
    for (let i = 0; i < a.length; i++) a[i] = d[i * 4 + 3] > 20 ? 1 : 0;
    limeAlpha = { a, w: c.width, h: c.height, img }; onAsset();
  }).catch(() => {});
}
export const nameReady = (): boolean => !!limeAlpha;
/** the figures' sheet has come (the picture waits for it before it plays: no body pops in half way) */
export const sheetReady = (): boolean => !!sheet;

/* ---------- drawing on the grid */
export type G2 = CanvasRenderingContext2D;
export function sq(g: G2, L: Stage, x: number, y: number, n: number, c: string, a = 1): void {
  g.globalAlpha = a; g.fillStyle = c; g.fillRect(L.ox + Math.round(x) * L.U, L.oy + Math.round(y) * L.U, n * L.U, n * L.U); g.globalAlpha = 1;
}
export interface FigOpts { t?: number; rot?: number; flip?: boolean; flipY?: boolean; squash?: number; alpha?: number; lit?: boolean; clip?: string }
let picT = 0;
export const setPicT = (t: number): void => { picT = t; };
/** A figure: x, y = the top left of its card box (art px); rot quarter turns about its middle; flip mirrors; squash
 *  takes whole rows off its height (and adds them to its width), its feet kept. Its clip plays by itself. */
export function fig(g: G2, L: Stage, name: string, x: number, y: number, o: FigOpts = {}): boolean {
  const U = L.U, s = o.squash ? o.squash | 0 : 0;
  let src: CanvasImageSource, sx = 0, sy = 0, fw: number, fh: number, dx = 0, dy = 0;
  const [cw, ch] = figSize(name);
  if (name in STILL) {
    const e = extra[name]; if (!e) return false;
    src = o.lit || name === 'plus' ? e.img : e.dim; fw = cw; fh = ch;
  } else {
    const f = MAP.figures[name]; if (!f || !sheet) return false;
    const clips = f.clips, frames = clips[o.clip ?? ''] ?? clips[Object.keys(clips)[0]];
    const fr = frames[Math.floor((o.t == null ? picT : o.t) * FPS + 1e-6) % frames.length];
    src = o.lit ? sheet.lit : sheet.dim; sx = fr.x; sy = fr.y; fw = f.w; fh = f.h; dx = f.card?.dx ?? 0; dy = f.card?.dy ?? 0;
  }
  const w = cw + s, h = ch - s, kx = w / cw, ky = h / ch;
  const X0 = L.ox + Math.round(x - s / 2) * U, Y0 = L.oy + Math.round(y + s) * U, W = w * U, H = h * U;
  g.save(); g.imageSmoothingEnabled = false; g.globalAlpha = o.alpha == null ? 1 : o.alpha;
  g.translate(X0 + W / 2, Y0 + H / 2);
  if (o.rot) g.rotate(((((o.rot % 4) + 4) % 4) * Math.PI) / 2);
  if (o.flip) g.scale(-1, 1);
  if (o.flipY) g.scale(1, -1);
  g.drawImage(src, sx, sy, fw, fh, Math.round(-W / 2 + dx * U * kx), Math.round(-H / 2 + dy * U * ky), Math.round(fw * U * kx), Math.round(fh * U * ky));
  g.restore();
  return true;
}

type Which = 'lime' | 'twin' | 'plate' | `letter-${number}`;
function namePic(which: Which, dens: number): HTMLImageElement | 'flat' | null {
  const want = dens > 1.05 ? 2 : 1;
  const a = loadImg(which + '@' + want, `${BASE}name/${which}@${want}x.png`);
  if (a.ready) return a.img;
  const b = IMG[which + '@' + (3 - want)]; if (b && b.ready) return b.img;
  if ((which === 'lime' || which.startsWith('letter-')) && limeAlpha) return 'flat';
  return null;
}
/** asks for the name's pictures at once (the picture joins with them when they come) */
export const wantNames = (whichs: Which[], dens: number): void => { for (const w of whichs) namePic(w, dens); };
function boxOf(which: Which): Box | null {
  if (which === 'lime') return NAME.lime; if (which === 'twin') return NAME.twin;
  if (which.startsWith('letter-')) return NAME.letters[+which.slice(7)];
  return null;
}
export interface NameOpts { dx?: number; dy?: number; alpha?: number; rot?: number; sy?: number; mid?: boolean; bands?: [number, number, number][] }
/** The name's pictures. nx, ny: the art px of the card's name canvas (910 x 260 card px) at scale k (art px per
 *  3 card px). bands: [[y0, y1, dx]] in card px, to tear it. */
export function drawName(g: G2, L: Stage, which: Which, nx: number, ny: number, k: number, o: NameOpts = {}): boolean {
  const dens = (L.U * k) / 3;
  const pic = namePic(which, dens);
  let box = boxOf(which)!, src: [number, number, number, number] | null = null;
  if (!pic) return false;
  let img: HTMLImageElement;
  if (pic === 'flat') { img = limeAlpha!.img; const F = NAME.flat; if (which === 'lime') box = F; else src = [box.x - F.x, box.y - F.y, box.w, box.h]; } else img = pic;
  const X = L.ox + nx * L.U + (box.x + (o.dx || 0)) * dens, Y = L.oy + ny * L.U + (box.y + (o.dy || 0)) * dens;
  g.save(); g.imageSmoothingEnabled = true; g.globalAlpha = o.alpha == null ? 1 : o.alpha;
  const sw = img.naturalWidth, fx = sw / box.w;
  if (o.rot || o.sy) { const cx = X + (box.w * dens) / 2, cy = Y + box.h * dens * (o.mid ? 0.5 : 1); g.translate(cx, cy); if (o.rot) g.rotate(o.rot); if (o.sy) g.scale(2 - o.sy, o.sy); g.translate(-cx, -cy); }
  if (src) g.drawImage(img, src[0], src[1], src[2], src[3], X, Y, box.w * dens, box.h * dens);
  else if (!o.bands) g.drawImage(img, X, Y, box.w * dens, box.h * dens);
  else for (const [y0, y1, ddx] of o.bands) {
    const a = Math.max(0, y0 - box.y), b = Math.min(box.h, y1 - box.y); if (b <= a) continue;
    g.drawImage(img, 0, a * fx, sw, (b - a) * fx, Math.round(X + ddx * dens), Y + a * dens, box.w * dens, (b - a) * dens);
  }
  g.restore();
  return true;
}
export function drawPlate(g: G2, L: Stage, ax: number, ay: number, k: number, rot: number, o: { alpha?: number; clip?: number; dx?: number } = {}): boolean {
  const dens = (L.U * k) / 3, img = namePic('plate', dens); if (!img || img === 'flat') return false;
  const P = NAME.plate;
  g.save(); g.imageSmoothingEnabled = true; g.globalAlpha = o.alpha == null ? 1 : o.alpha;
  g.translate(L.ox + ax * L.U, L.oy + ay * L.U); g.rotate(rot);
  if (o.clip != null) { g.beginPath(); g.rect(0, -2, Math.max(0, o.clip) * P.w * dens, P.h * dens + 4); g.clip(); }
  g.drawImage(img, (o.dx || 0) * dens, 0, P.w * dens, P.h * dens);
  g.restore();
  return true;
}
/** Is this art px (with pad art px round it) on the lime's ink? nx, ny, k as drawName. */
export function onLime(ax: number, ay: number, nx: number, ny: number, k: number, pad = 2): boolean {
  if (!limeAlpha) return false;
  const F = NAME.flat, m = limeAlpha, s = 3 / k;
  for (let j = -pad; j <= pad; j++) for (let i = -pad; i <= pad; i++) {
    const u = Math.round((ax + i - nx) * s - F.x), v = Math.round((ay + j - ny) * s - F.y);
    if (u >= 0 && v >= 0 && u < m.w && v < m.h && m.a[v * m.w + u]) return true;
  }
  return false;
}

/* ---------- the card's orrery maths, in art px */
export interface Orbit { cx: number; cy: number; rx: number; ry: number; rot: number; c: Ink; w?: number; ph?: number; thin?: number }
export interface OPt { x: number; y: number; far: boolean; t: number }
const orbitCache = new Map<string, OPt[]>();
/** Points along a tilted, wobbling ellipse, one every gap art px; far = its top half. */
export function orbit(o: Orbit, gap = 3.5): OPt[] {
  const key = JSON.stringify(o) + gap; const hit = orbitCache.get(key); if (hit) return hit;
  const r = (o.rot * Math.PI) / 180, cr = Math.cos(r), sr = Math.sin(r), pts: OPt[] = [];
  let last: OPt | null = null, run = 0;
  for (let k = 0; k <= 3000; k++) {
    const t = (k / 3000) * Math.PI * 2, w = o.w || 0, wob = 1 + w * Math.sin(3 * t + (o.ph || 0)) + w * 0.5 * Math.sin(5 * t + 2);
    const ex = o.rx * wob * Math.cos(t), ey = o.ry * wob * Math.sin(t);
    const p = { x: o.cx + ex * cr - ey * sr, y: o.cy + ex * sr + ey * cr, far: Math.sin(t) < 0, t };
    if (last) run += Math.hypot(p.x - last.x, p.y - last.y);
    if (!last || run >= gap) { pts.push(p); run = 0; }
    last = p;
  }
  orbitCache.set(key, pts); return pts;
}
/** The loader has closed (stage.ts destroy): the name's pictures and its mask are the loader's alone, and it plays once
 *  a page, so they do not stay in memory for the page's life. The sheet and the small pictures STAY, and a load of them
 *  still on its way is kept: the pages' own pixel art (src/lib/pixel-stage.ts) draws from them and asks for them once.
 *  `all`: this page has no such art (WORK), so they go too: 10 MB of decoded pictures that nothing would look at again. */
export function releaseName(all = false): void {
  gen += 1;
  limeAlpha = null;
  for (const key of Object.keys(IMG)) delete IMG[key];
  if (!all) return;
  castGen += 1;
  sheet = null;
  for (const key of Object.keys(extra)) delete extra[key];
}
/** A point on an orbit at fraction u (0..1) of its turn. */
export function onOrbit(o: Orbit, u: number): { x: number; y: number; far: boolean } {
  const r = (o.rot * Math.PI) / 180, t = u * Math.PI * 2, w = o.w || 0, wob = 1 + w * Math.sin(3 * t + (o.ph || 0)) + w * 0.5 * Math.sin(5 * t + 2);
  const ex = o.rx * wob * Math.cos(t), ey = o.ry * wob * Math.sin(t);
  return { x: o.cx + ex * Math.cos(r) - ey * Math.sin(r), y: o.cy + ex * Math.sin(r) + ey * Math.cos(r), far: Math.sin(t) < 0 };
}
export const dimOf = (c: string): string => { for (const k in C) if (C[k as Ink] === c) return D[k as Ink]; return c; };
/** Fading blocks behind a mover along a quadratic curve, oldest first. */
export function trail(g: G2, L: Stage, x0: number, y0: number, cx: number, cy: number, x1: number, y1: number, n: number, cols: string[], lit = false): void {
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1), u = 1 - t, x = u * u * x0 + 2 * u * t * cx + t * t * x1, y = u * u * y0 + 2 * u * t * cy + t * t * y1;
    const c = cols[i % cols.length];
    sq(g, L, x, y, t < 0.25 ? 1 : t > 0.75 ? 2 : 1, lit ? c : dimOf(c), 0.4 + 0.6 * t);
  }
}
/** Dust where something lands: a ring of bone blocks spreading over its steps (age 0, 1, 2). */
export function dust(g: G2, L: Stage, x: number, y: number, w: number, age = 0): void {
  if (age < 0 || age > 2) return;
  const s = 1 + age * 0.6, a = age === 2 ? 0.45 : 0.8;
  for (const [dx, dy, n] of [[-1, 0, 1], [-0.5, -1.5, 1], [0, -2.5, 1], [0.5, -1.5, 1], [1, 0, 1], [-0.8, -3, 1], [0.8, -3, 1]])
    sq(g, L, x + dx * w * s, y + dy * s, n, D.bone, a);
}
/** Sparse stars (the card's night): one art px each, a few blink on the clock. */
export function stars(g: G2, L: Stage, seed: number, n: number, t: number): void {
  const r = rng(seed), s = step(t);
  for (let i = 0; i < n; i++) {
    const x = r() * L.aw, y = r() * L.ah, b = r();
    if (b > 0.8 && hash(i, Math.floor(s / 3)) > 0.6) continue;
    sq(g, L, x, y, 1, b > 0.9 ? '#3a3a52' : '#22222e', 1);
  }
}
