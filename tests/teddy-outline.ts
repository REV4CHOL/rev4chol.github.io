import { readFileSync } from 'node:fs';
import { toFloor, toWorld } from '../src/works/life-plan';
import { K } from '../src/works/life-cast';
import type { Den } from '../src/works/teddy/plan';
import sheet from '../src/works/teddy/sheet.json';
// @ts-expect-error (the baker's own reader: plain JavaScript)
import { readPng } from '../scripts/meadow/png.mjs';

/** THE TEDDY AS HE IS DRAWN: the edge of each of his pictures, read back from the sheets, so that a test can say of any moment what part
 *  of him lies where. What flies off him (hearts, a Z, a butterfly, crumbs) is told from himself: it hangs on nothing. */
const clips = sheet.clips as Record<string, number[]>, frames = sheet.frames as number[][];
const sheets = new Map<number, { w: number; data: Uint8Array }>();
const sheetOf = (i: number): { w: number; data: Uint8Array } => { let s = sheets.get(i); if (!s) sheets.set(i, s = readPng(readFileSync(`public/content/teddy/${sheet.files[i].split('?')[0]}`)) as { w: number; data: Uint8Array }); return s; };
/** Every fourth row's first and last dot of himself, from his foot: dots to the right, dots up. */
const edges = new Map<number, [number, number][]>();
export function edgeOf(clip: string, n: number): [number, number][] {
  const id = clips[clip][n % clips[clip].length], known = edges.get(id);
  if (known) return known;
  const [s, x0, y0, w, h, ax, ay] = frames[id], { data, w: W } = sheetOf(s), seen = new Uint8Array(w * h), on = (i: number): boolean => data[((y0 + Math.floor(i / w)) * W + x0 + (i % w)) * 4 + 3] > 0;
  let body: number[] = [];
  for (let i = 0; i < w * h; i++) {
    if (seen[i] || !on(i)) continue;
    const piece: number[] = [], todo = [i]; seen[i] = 1;
    while (todo.length) { const j = todo.pop()!, x = j % w; piece.push(j); for (const k of [x > 0 ? j - 1 : -1, x < w - 1 ? j + 1 : -1, j - w, j + w]) if (k >= 0 && k < w * h && !seen[k] && on(k)) { seen[k] = 1; todo.push(k); } }
    if (piece.length > body.length) body = piece;
  }
  const rows = new Map<number, [number, number]>();
  for (const i of body) { const y = Math.floor(i / w), x = i % w, r = rows.get(y); if (!r) rows.set(y, [x, x + 1]); else { r[0] = Math.min(r[0], x); r[1] = Math.max(r[1], x + 1); } }
  const ys = [...rows.keys()].sort((a, b) => a - b), out: [number, number][] = [];
  for (const y of ys) if (y === ys[0] || y === ys.at(-1) || y % 4 === 0) { const [a, b] = rows.get(y)!; out.push([a - ax, ay - y], [b - ax, ay - y]); }
  edges.set(id, out);
  return out;
}
/** Is he, as he is drawn just now, over a film by more than `by` floor units? (Cut away at a film's edge, that part is not drawn.) */
export function overFilm(d: Den, by: number): boolean {
  const b = d.bear, m = b.fx.mask, dot = K * d.z, w = toWorld(b.u, b.v);
  return edgeOf(b.clip, b.frame).some(([dx, up]) => {
    const p = toFloor(w.x + (b.flip ? -dx : dx) * dot, w.y - (up - b.sunk) * dot);
    return !(m && (p[m.axis] - m.at) * m.sign < 0) && d.panes.some((q) => p.u > q.u0 + by && p.u < q.u1 - by && p.v > q.v0 + by && p.v < q.v1 - by);
  });
}
/** How far below a film's front edge his foot must be for this picture to be clear of it, dots; and how far behind one's back edge. */
export const needs = (clip: string, n: number): { front: number; back: number } => { const e = edgeOf(clip, n); return { front: Math.max(...e.map(([x, up]) => up + Math.abs(x) / 2)), back: Math.max(...e.map(([x, up]) => Math.abs(x) / 2 - up)) }; };
/** The mischiefs he does at a film's far edge, and the box while it flies up over his head: every film lies over him. */
export const EDGE = new Set(['under', 'pop', 'tug', 'film']), LIFTED = /^box/;
