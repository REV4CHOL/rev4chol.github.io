/** THE FACTS AS SOLID LETTERS: cut from the site's own display face into pixels, once, as the film opens (owner, 2026-12-30: "these texts must feel
 *  like 2.5D, and actually came out from the black hole"). Any letters about.json holds, Vietnamese too; the list's slash is the red cross, the slash
 *  of a date a mark of its own. What comes out: one sheet of cells and one mesh, a face and its true sides. */
import type { AboutFact } from '../../lib/content';
import { CAP, type RideGlyph, type RideLine } from './facts-ride';
import { DISPLAY, MICRO } from './painted';

/** what a cell is made of, beside bone (0) */
const RED = 1, LIME = 2;

interface Glyph extends RideGlyph { h: number; /** where it lies on the sheet */ at: number; on: Uint8Array; stuff: Uint8Array }
export interface Line extends RideLine { label: string }
export interface Cut { glyphs: RideGlyph[]; lines: Line[]; sheet: { w: number; h: number; px: Uint8Array }; mesh: { data: Float32Array; quads: number } }

const letters = (s: string): string[] => s.normalize('NFC').match(/\P{M}\p{M}*/gu) ?? [];
const pen = (w: number, h: number): CanvasRenderingContext2D => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c.getContext('2d', { willReadFrequently: true })!; };

/** The two faces they are cut from. Without the display face there is nothing to cut: they are said in plain text then (page.ts). */
export async function factFaces(facts: readonly AboutFact[]): Promise<void> {
  const big = `700 32px ${DISPLAY}`, said = `H0${facts.map((f) => f.v).join('')}`;
  const [came] = await Promise.all([document.fonts.load(big, said), document.fonts.load(`600 32px ${MICRO}`, facts.map((f) => f.k).join('').toUpperCase()).catch(() => [])]);
  if (!came.length || !document.fonts.check(big, 'H0')) throw new Error('the face of the facts has not come');
}

/** a drawing in cells: `hit` says what stands at a place, x to the right and y up, in capital heights */
function drawn(wide: number, low: number, high: number, hit: (x: number, y: number) => number): Omit<Glyph, 'line' | 'x' | 'at' | 'over'> {
  const w = Math.round(wide * CAP), under = Math.round(-low * CAP), h = Math.round(high * CAP) + under, on = new Uint8Array(w * h), stuff = new Uint8Array(w * h);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const v = hit((i + 0.5) / CAP, (h - j - 0.5 - under) / CAP); if (v >= 0) { on[j * w + i] = 1; stuff[j * w + i] = v; } }
  return { w, h, under, on, stuff };
}
const inside = (x: number, y: number, P: readonly (readonly [number, number])[]): boolean => { let is = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if (P[i][1] > y !== P[j][1] > y && x < ((P[j][0] - P[i][0]) * (y - P[i][1])) / (P[j][1] - P[i][1]) + P[i][0]) is = !is; return is; };
/** the cross of the site's lists (.rvl-x): arms 38 % of its box */
const cross = (): ReturnType<typeof drawn> => { const s = 0.86, a = 0.31 * s, b = 0.69 * s, m = 0.5 - s / 2; return drawn(s, 0, 1, (x, y) => { const v = y - m; return v >= 0 && v <= s && ((x > a && x < b) || (v > a && v < b)) ? RED : -1; }); };
/** THE DATE'S SYMBOL (owner, 2026-12-30: 'the"/" can use some kind of customised symbol'; of four they picked the lightning): it leans as a slash does */
const BOLT = [[0.60, 1.14], [0.04, 0.44], [0.33, 0.44], [0.13, -0.14], [0.72, 0.60], [0.42, 0.60], [0.68, 1.14]] as const;
const dateMark = (): ReturnType<typeof drawn> => drawn(0.76, -0.14, 1.14, (x, y) => (inside(x, y, BOLT) ? LIME : -1));

/** A round letter reaches a hair over its line, and in cells that hair is a nib of its own under a 0: a short run at the very top or foot, with a row
 *  three times its width beside it, goes. */
function noNibs(on: Uint8Array, w: number, h: number): void {
  const row = (j: number): [number, number] => { let a = -1, b = -1; for (let i = 0; i < w; i++) if (on[j * w + i]) { if (a < 0) a = i; b = i; } return [a, b]; };
  for (const [from, by] of [[0, 1], [h - 1, -1]] as const) {
    let j = from; while (j >= 0 && j < h && row(j)[0] < 0) j += by;
    if (j < 0 || j >= h || j + by < 0 || j + by >= h) continue;
    const [a, b] = row(j); if (b - a > 3) continue;
    let l = a, r = b; while (l > 0 && on[(j + by) * w + l - 1]) l--; while (r < w - 1 && on[(j + by) * w + r + 1]) r++;
    if (r - l + 1 >= 3 * (b - a + 1)) on.fill(0, j * w, (j + 1) * w);
  }
}

/** cells between two letters, over the face's own */
const AIR = 1;
export function cutFacts(facts: readonly AboutFact[]): Cut {
  const g = pen(8, 8), glyphs: Glyph[] = [], lines: Line[] = [];
  let size = CAP * 2;
  const set = (): void => { g.font = `700 ${size}px ${DISPLAY}`; };
  for (set(); g.measureText('H').actualBoundingBoxAscent > CAP; set()) size -= 0.25;
  facts.forEach((f, line) => {
    const first = glyphs.length, words = f.v.normalize('NFC').split(/( \/ |\/)/), put = (q: ReturnType<typeof drawn>, before: number, after: number): void => { x += before; glyphs.push({ ...q, over: Math.max(0, q.h - q.under - CAP), line, x, at: 0 }); x += q.w + after; };
    let x = 0;
    for (const w of words) {
      if (w === ' / ') put(cross(), Math.round(CAP * 0.62), Math.round(CAP * 0.62));
      else if (w === '/') put(dateMark(), Math.round(CAP * 0.10), Math.round(CAP * 0.10));
      else for (const c of letters(w)) {
        const m = g.measureText(c), wide = m.width;
        if (!c.trim()) { x += Math.round(wide * 1.1); continue; }
        const left = Math.ceil(Math.max(0, m.actualBoundingBoxLeft)) + 1, w1 = left + Math.ceil(m.actualBoundingBoxRight) + 2, over = Math.ceil(m.actualBoundingBoxAscent) + 1, under = Math.ceil(Math.max(0, m.actualBoundingBoxDescent)) + 1, h = over + under;
        g.canvas.width = w1; g.canvas.height = h; set(); g.fillStyle = '#fff'; g.fillText(c, left, over);
        const d = g.getImageData(0, 0, w1, h).data, on = new Uint8Array(w1 * h);
        for (let i = 0; i < on.length; i++) on[i] = d[i * 4 + 3] > 122 ? 1 : 0;
        noNibs(on, w1, h);
        glyphs.push({ line, x: Math.round(x) - left, w: w1, h, over: Math.max(0, over - CAP), under, at: 0, on, stuff: new Uint8Array(w1 * h) });
        x += wide + AIR;
      }
    }
    const mine = glyphs.slice(first), lo = Math.min(...mine.map((q) => q.x)), hi = Math.max(...mine.map((q) => q.x + q.w));
    for (const q of mine) q.x -= lo;
    lines.push({ label: f.k.normalize('NFC').toUpperCase(), wide: hi - lo, first, count: mine.length, word: 0 });
  });

  /* the sheet: how far a cell is from its letter's edge, what it is made of, its own lot */
  let W = 0; for (const q of glyphs) { q.at = W; W += q.w + 1; }
  const H = Math.max(...glyphs.map((q) => q.h)), px = new Uint8Array(W * H * 4);
  const quads: number[] = [];
  const lot = (a: number, b: number): number => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
  glyphs.forEach((q, n) => {
    const { w, h, on, stuff, under } = q, is = (i: number, j: number): number => (i < 0 || j < 0 || i >= w || j >= h ? 0 : on[j * w + i]);
    const quad = (x0: number, y0: number, x1: number, y1: number, nx: number, ny: number, tx: number, ty: number): void => { for (const [x, y, z] of [[x0, y0, 0], [x1, y1, 0], [x1, y1, 1], [x0, y0, 1]]) quads.push(x - w / 2, y - CAP / 2, z, nx, ny, tx + (x === x1 && x1 !== x0 ? 0.999 : 0) * Math.abs(x1 - x0), ty + (y === y1 && y1 !== y0 ? 0.999 : 0) * Math.abs(y1 - y0), n); };
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (is(i, j)) {
      let e = 1; while (e < 6 && is(i - e, j) && is(i + e, j) && is(i, j - e) && is(i, j + e)) e++;
      const o = (j * W + q.at + i) * 4; px[o] = e * 40; px[o + 1] = stuff[j * w + i] * 40; px[o + 2] = Math.floor(lot(i + n * 31, j) * 255); px[o + 3] = 255;
    }
    // (its sides, the cells of one straight edge as one)
    const up = (j: number): number => h - j - under;
    for (let i = 0; i <= w; i++) for (const s of [-1, 1]) for (let j = 0; j < h; j++) {
      const own = s < 0 ? i : i - 1, edge = (k: number): boolean => is(own, k) === 1 && is(own + s, k) === 0; if (!edge(j)) continue;
      let k = j; while (k + 1 < h && edge(k + 1)) k++;
      quad(i, up(k + 1), i, up(j), s, 0, q.at + own + 0.5, h - k - 1); j = k;
    }
    for (let j = 0; j <= h; j++) for (const s of [-1, 1]) for (let i = 0; i < w; i++) {
      const own = s < 0 ? j : j - 1, edge = (k: number): boolean => is(k, own) === 1 && is(k, own + s) === 0; if (!edge(i)) continue;
      let k = i; while (k + 1 < w && edge(k + 1)) k++;
      quad(i, up(j), k + 1, up(j), 0, -s, q.at + i, h - own - 0.5); i = k;
    }
  });
  const faces = glyphs.length, data = new Float32Array(faces * 32 + quads.length);
  glyphs.forEach((q, n) => [[0, 0], [q.w, 0], [q.w, q.h], [0, q.h]].forEach(([x, y], v) => data.set([x - q.w / 2, y - q.under - CAP / 2, 0, 0, 0, q.at + x, y, n], (n * 4 + v) * 8)));
  data.set(quads, faces * 32);
  // (rows of the sheet run up, as y does; every letter begins at its own foot)
  const flip = new Uint8Array(px.length);
  glyphs.forEach((q) => { for (let j = 0; j < q.h; j++) flip.set(px.subarray((j * W + q.at) * 4, (j * W + q.at + q.w) * 4), ((q.h - 1 - j) * W + q.at) * 4); });
  return { glyphs, lines, sheet: { w: W, h: H, px: flip }, mesh: { data, quads: faces + quads.length / 32 } };
}

export interface Labels { canvas: HTMLCanvasElement; /** each one's place on it: x, y, w, h, px; `cap`: a capital's height there */ at: [number, number, number, number][]; cap: number; pad: number }
/** the small words over them, with the dark they stand on; says each line how wide its own is */
export function paintLabels(lines: readonly Line[]): Labels {
  const g = pen(8, 8), size = 44, pad = 26, gap = size * 0.18, font = `600 ${size}px ${MICRO}`;
  g.font = font;
  const wide = lines.map((l) => [...l.label].reduce((s, c) => s + g.measureText(c).width + gap, -gap)), cap = g.measureText('H').actualBoundingBoxAscent, h = Math.ceil(cap * 1.35 + 2 * pad), W = Math.ceil(Math.max(...wide) + 2 * pad);
  lines.forEach((l, i) => { l.word = wide[i] / cap; });
  g.canvas.width = W; g.canvas.height = h * lines.length;
  const write = (): void => lines.forEach((l, i) => { let x = pad; for (const c of l.label) { g.fillText(c, x, i * h + pad + cap * 1.15); x += g.measureText(c).width + gap; } });
  // (the dark first, soft at its edge and close to whole under the letters: they are read over the hole's brightest light too, 4.5 to 1; then the words)
  g.fillStyle = 'rgba(5,4,14,0.88)'; g.shadowColor = 'rgba(5,4,14,0.9)'; g.shadowBlur = 12; lines.forEach((_, i) => g.fillRect(pad - 9, i * h + pad + cap * 0.15 - 9, wide[i] + 18, cap + 18));
  g.font = font; g.fillStyle = 'rgba(5,4,14,0.9)'; g.shadowColor = 'rgba(5,4,14,1)'; g.shadowBlur = 20; write(); write(); g.shadowBlur = 9; write(); g.shadowBlur = 0; g.shadowColor = 'transparent'; g.fillStyle = '#fff'; write();
  return { canvas: g.canvas, at: lines.map((_, i) => [0, i * h, Math.ceil(wide[i] + 2 * pad), h]), cap, pad };
}
