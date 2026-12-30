import { aspectRatio, isBlank, type FloorItem } from '../lib/content';
import { CARD_H, CARD_W, cardSize, SEAM, SIZE_MUL_LARGE } from './constants';

/** A film (or a held place) as the wall takes it: its ratio, and whether it is featured. */
export interface WallItem { slug: string; ratio: number; large: boolean }
/** A pane's place on the wall: its middle and its size in floor units (u along the rows, v across them), how many times
 *  its card (constants.ts `cardSize`) that is, its row from the back, its place in the row, and whether it stands two rows high. */
export interface Berth { slug: string; u: number; v: number; w: number; h: number; mul: number; row: number; col: number; tall: boolean }

/** The air between two panes, floor units. */
export const AIR = 2 * SEAM;
/** A 16:9 pane as it always lay: 800 x 450. The wall keeps the panes' area about this on the average. */
const FULL = CARD_W * CARD_H * SIZE_MUL_LARGE ** 2;
/** How much more room a wide picture gets than a 4:3 one: 0 gives every film the same area, 1 the same height (which is
 *  how they stood until 2026-12-29: a 4:3 film had 56% of a scope film's area). */
const WIDE_GETS = 0.1;
/** ...and how much worse a film under its share is than one over it. */
const SMALL_COSTS = 3;
/** The wall's proportions (along the rows to across them) that fill a computer's screen and a tablet's best between the
 *  header and the tabs (measured over windows of 1440 to 2560 px and an iPad), and how dearly it leaves them. */
const SHAPE = 1.45, SHAPE_COSTS = 0.12;

/** The wall's own box, floor units. */
export function wallBox(placed: readonly Berth[]): { u0: number; u1: number; v0: number; v1: number } {
  const all = { u0: Infinity, u1: -Infinity, v0: Infinity, v1: -Infinity };
  for (const b of placed) { all.u0 = Math.min(all.u0, b.u - b.w / 2); all.u1 = Math.max(all.u1, b.u + b.w / 2); all.v0 = Math.min(all.v0, b.v - b.h / 2); all.v1 = Math.max(all.v1, b.v + b.h / 2); }
  return all;
}

/** WHERE THE WALL HAS FILMS, as whole boxes laid over one another. A vertical film stands beside two rows, so the wall's other rows
 *  end short of it and the wall's own box has empty floor in it: each box here runs from the rows' left end to where a row ends,
 *  through every row beside it that goes at least as far. What lies under the films is cut to these, never to `wallBox` (owner,
 *  2026-12-31, of the AI wall: a black slab stood where no film does). */
export function wallSheets(placed: readonly Berth[]): { u0: number; u1: number; v0: number; v1: number }[] {
  const all = wallBox(placed), byRow = new Map<number, Berth[]>();
  for (const b of placed) if (!b.tall) byRow.set(b.row, [...(byRow.get(b.row) ?? []), b]);
  if (!byRow.size) return placed.length ? [all] : [];
  const rows = [...byRow.values()].map((films) => {
    const { v0, v1 } = wallBox(films), mid = (v0 + v1) / 2;
    return { v0, v1, u1: wallBox(placed.filter((b) => Math.abs(b.v - mid) < b.h / 2)).u1 };
  }).sort((a, b) => a.v0 - b.v0);
  const out = new Map<string, { u0: number; u1: number; v0: number; v1: number }>();
  rows.forEach((r, i) => {
    let a = i, b = i;
    while (a > 0 && rows[a - 1].u1 > r.u1 - 1) a--;
    while (b < rows.length - 1 && rows[b + 1].u1 > r.u1 - 1) b++;
    out.set(`${a}-${b}`, { u0: all.u0, u1: r.u1, v0: rows[a].v0, v1: rows[b].v1 });
  });
  return [...out.values()];
}

/** Two rows after film `i` of row `a` went to row `b`, in the place of its film `j` (or beside its films, `j` under 0). */
function trade(rows: readonly number[][], a: number, i: number, b: number, j: number): number[][] {
  const x = rows[a][i], y = j < 0 ? null : rows[b][j];
  return rows.map((r, k) => (k === a ? [...r.filter((_, q) => q !== i), ...(y === null ? [] : [y])] : k === b ? [...r.filter((_, q) => q !== j), x] : r));
}

/** THE WALL (owner, 2026-12-29: "I want all panes' size bigger, cuz right now 4:3 get hit the hardest (too small from the
 *  other ratios)"). Every row runs from one side of the wall to the other: the films in it share its width by their
 *  ratios, so a row of 4:3 films stands taller than a row of scope films, no row sticks out (one ran into the lake), and
 *  no film is cut or stretched. Which films share a row is what brings every film's area nearest to its
 *  share. The rows with the most featured films lie at the wall's middle, and in its row a featured film
 *  stands inside. A vertical film stands two rows high at the rows' right end, beside the two with the most featured.
 *  The wall's middle is the floor's origin. Deterministic. */
export function wallPlan(items: readonly WallItem[]): Berth[] {
  const wide = items.filter((it) => it.ratio >= 1), talls = items.filter((it) => it.ratio < 1);
  if (!items.length) return [];
  const card = (it: WallItem): { cw: number; ch: number } => cardSize(it.ratio, it.ratio < 1);
  const sorted = wide.map((it, i) => ({ it, i })).sort((a, b) => b.it.ratio - a.it.ratio || a.i - b.i).map(({ it }) => it), n = sorted.length;
  /** how well a wall of these rows shares its room, at the width where the films come out at their usual size */
  const judge = (rows: readonly number[][]): { total: number; w: number; hs: number[] } => {
    const sums = rows.map((r) => r.reduce((t, k) => t + shape[k], 0));
    let w = 2600, hs: number[] = [], off: number[] = [];
    for (let turn = 0; turn < 4; turn++) {
      hs = rows.map((r, i) => Math.max(1, w - AIR * (r.length - 1)) / sums[i]);
      off = rows.flatMap((r, i) => r.map((k) => Math.log((shape[k] * hs[i] ** 2) / FULL) - WIDE_GETS * Math.log(shape[k] / (16 / 9))));
      if (turn < 3) w *= Math.exp(-off.reduce((t, x) => t + x, 0) / n / 2);
    }
    const v = hs.reduce((t, h) => t + h, 0) + AIR * (hs.length - 1), tall = hs.length > 1 ? (2 * v) / hs.length : v;
    const u = w + talls.reduce((t, it) => t + AIR + tall * it.ratio, 0);
    const total = off.reduce((t, x) => t + (x < 0 ? SMALL_COSTS : 1) * x * x, 0) / n + SHAPE_COSTS * Math.log(u / v / SHAPE) ** 2 + (talls.length && hs.length < 2 ? 9 : 0);
    return { total, w, hs };
  };
  // for every count of rows: the films dealt out by shape, then moved and swapped between rows while that makes it fairer
  const shape = sorted.map((it) => card(it).cw / CARD_H);
  let best: { rows: number[][]; total: number; w: number; hs: number[] } | null = null;
  for (let m = 1; m <= Math.min(n, Math.ceil(Math.sqrt(n)) + 2); m++) {
    const rows: number[][] = Array.from({ length: m }, () => []), full = shape.reduce((t, x) => t + x, 0) / m;
    let sum = 0;
    for (let k = 0; k < n; k++) { rows[Math.min(m - 1, Math.floor((sum + shape[k] / 2) / full))].push(k); sum += shape[k]; }
    if (rows.some((r) => !r.length)) continue;
    let now = judge(rows);
    for (let better = true, turn = 0; better && turn < 60; turn++) {
      better = false;
      let pick: { a: number; i: number; b: number; j: number; total: number } | null = null;
      for (let a = 0; a < m; a++) for (let b = 0; b < m; b++) for (let i = 0; a !== b && i < rows[a].length; i++) for (let j = -1; j < rows[b].length; j++) {
        if (j < 0 ? rows[a].length < 2 : b < a || shape[rows[a][i]] === shape[rows[b][j]]) continue;
        const next = trade(rows, a, i, b, j), t = judge(next).total;
        if (t < (pick?.total ?? now.total) - 1e-9) pick = { a, i, b, j, total: t };
      }
      if (pick) { const next = trade(rows, pick.a, pick.i, pick.b, pick.j); rows.splice(0, m, ...next); now = judge(rows); better = true; }
    }
    if (!best || now.total < best.total) best = { rows: rows.map((r) => [...r].sort((x, y) => x - y)), ...now };
  }
  // the rows from the back of the wall to its front: the most featured in the middle, the least at the ends, front first
  const rows = (best?.hs ?? []).map((h, i) => ({ h, films: best!.rows[i].map((k) => sorted[k]) })), order: typeof rows = [];
  const featured = (r: (typeof rows)[number]): number => r.films.filter((it) => it.large).length;
  const byFew = [...rows].sort((a, b) => featured(a) - featured(b)), front: typeof rows = [];
  byFew.forEach((r, k) => (k % 2 ? order : front).push(r));
  order.push(...front.reverse());
  const out: Berth[] = [], tops: number[] = [];
  let v = 0;
  order.forEach((r, row) => {
    tops.push(v);
    // (the featured inside: the others stand by turns at the row's ends)
    const plain = r.films.filter((it) => !it.large), line = [...plain.filter((_, k) => k % 2 === 0), ...r.films.filter((it) => it.large), ...plain.filter((_, k) => k % 2 === 1)];
    const mul = r.h / CARD_H;
    let u = 0;
    line.forEach((it, col) => {
      const w = card(it).cw * mul;
      out.push({ slug: it.slug, u: u + w / 2, v: v + r.h / 2, w, h: r.h, mul, row, col, tall: false });
      u += w + AIR;
    });
    v += r.h + AIR;
  });
  const deep = v - (order.length ? AIR : 0);
  if (talls.length) { // two rows high, beside the two rows (one behind the other) with the most featured
    let at = 0;
    for (let k = 1; k + 1 < order.length; k++) if (featured(order[k]) + featured(order[k + 1]) > featured(order[at]) + featured(order[at + 1])) at = k;
    const h = order.length > 1 ? order[at].h + AIR + order[at + 1].h : order.length ? deep : FULL ** 0.5, top = order.length ? tops[at] : 0;
    let u = order.length ? best!.w + AIR : 0;
    talls.forEach((it, k) => {
      const c = card(it), mul = h / c.ch, w = c.cw * mul;
      out.push({ slug: it.slug, u: u + w / 2, v: top + h / 2, w, h, mul, row: at, col: 90 + k, tall: true });
      u += w + AIR;
    });
  }
  // the wall's middle on the floor's origin, in the films' own order
  const { u0, u1, v0, v1 } = wallBox(out);
  const place = new Map(out.map((b) => [b.slug, { ...b, u: b.u - (u0 + u1) / 2, v: b.v - (v0 + v1) / 2 }]));
  return items.map((it) => place.get(it.slug)!);
}

/** A category's films (and held places) on its wall. A held place stands as a 16:9 pane. */
export function floorLayout(stream: readonly FloorItem[]): Berth[] {
  return wallPlan(stream.map((it) => ({ slug: it.slug, ratio: isBlank(it) ? 16 / 9 : aspectRatio(it.aspect), large: it.tileSize === 'large' })));
}
