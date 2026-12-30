/** THE FOCUS IN TWO PASSES (owner, 2026-12-30: "Tablet: meadow land is super laggy / And the entire god section too"; "Same look, deeper
 *  fix"). Pixi's blur goes over the whole window seven times, three narrow looks along and three down, each half as wide as the last.
 *  Measured on an integrated card it was three quarters of a tablet's frame at FULL, on the way from the films to the meadow too, where
 *  it is under a px strong. What those three looks do to a px is one sum over its neighbours, always the same one for a strength:
 *  here it is worked out, and one look along and one down give the same picture. Pure; no Pixi. */

/** What Pixi's blur gives a px's own light, its neighbour's and the next one's (its kernel of five), and how strong each look is by the last. */
const KERNEL = [0.153388, 0.221461, 0.250301, 0.221461, 0.153388], LOOKS = [1, 0.5, 0.25] as const;
const FIRST = 1 / Math.sqrt(LOOKS.reduce((s, v) => s + v * v, 0));

/** How much of each neighbour comes to a px, itself in the middle, after a blur `strong` px of the picture wide (or after its first `many` looks). */
export function spread(strong: number, many: number = LOOKS.length): number[] {
  let all = [1];
  for (const look of LOOKS.slice(0, many)) {
    const far = strong * FIRST * look, reach = Math.ceil(2 * far), one = new Array<number>(2 * reach + 1).fill(0);
    KERNEL.forEach((share, i) => { // (a place between two px is a little of each, as the card mixes them)
      const at = (i - 2) * far, low = Math.floor(at), up = at - low;
      one[low + reach] += share * (1 - up);
      if (up) one[low + 1 + reach] += share * up;
    });
    const next = new Array<number>(all.length + one.length - 1).fill(0);
    all.forEach((a, i) => one.forEach((b, j) => { next[i + j] += a * b; }));
    all = next;
  }
  return all;
}

/** The most pairs of neighbours one look may take in; a wider blur is left to Pixi's own. */
export const PAIRS = 8;
/** ...and so it never looks farther than this, px of its picture. */
export const REACH = 2 * PAIRS;
export interface Looks { own: number; pairs: [at: number, share: number][] }
/** The looks for the card: its own share, then a place between two px and the share of both, the same to either side; null: too wide. */
export function looksOf(strong: number, many?: number): Looks | null {
  const all = spread(strong, many), mid = (all.length - 1) / 2;
  return mid > REACH ? null : paired(all.slice(mid));
}
/** `side`: the px itself and what is to one side of it, two and two told as one place between them. */
function paired(side: number[]): Looks {
  const pairs: [number, number][] = [];
  for (let n = 1; n < side.length; n += 2) {
    const a = side[n], b = side[n + 1] ?? 0;
    if (a + b) pairs.push([n + b / (a + b), a + b]);
  }
  return { own: side[0], pairs };
}

/** From here on a blur is worked out on a picture half as fine, for a fifth of the work: nothing as narrow as a px is left in it. Under it
 *  the coarser one would show (2026-12-30: he looked softer as the floor opened). */
export const HALVED = 2.8;
/** ...up to the blur whose light comes from no farther than this, px of the half picture. */
const FAR = 8;
/** The looks along and down on a picture of half the px, each the middle of four, whose result is mixed back between its px: the shares that
 *  come nearest to the blur itself, by least squares, their sum held at one. Null: too slight or too wide. */
export function halfOf(strong: number): Looks | null {
  const many = Math.ceil(1.4 * strong) + 1;
  if (strong < HALVED || many > FAR) return null;
  const want = spread(strong), mid = (want.length - 1) / 2, c = 2 * many + 6;
  // (what a px of the whole picture gets from its neighbours for a share of one at `n` px of the half one, to both sides)
  const gives = Array.from({ length: many + 1 }, (_, n) => {
    const to = new Array<number>(2 * c + 1).fill(0);
    for (const [near, mix] of [[0, 0.75], [1, 0.25]]) for (const side of n ? [n, -n] : [0]) for (const px of [-1, 0]) to[c + 2 * (near + side) + px] += mix / 2;
    return to;
  });
  const dot = (a: number[], b: (i: number) => number): number => a.reduce((s, v, i) => s + v * b(i), 0), sums = gives.map((_, n) => (n ? 2 : 1));
  const rows = [...gives.map((a, n) => [...gives.map((b) => dot(a, (i) => b[i])), sums[n], dot(a, (i) => want[i - c + mid] ?? 0)]), [...sums, 0, 1]];
  const shares = solved(rows).slice(0, many + 1).map((v) => Math.max(0, v)), all = dot(shares, (n) => sums[n]);
  return paired(shares.map((v) => v / all));
}
/** Gauss, the largest first; the last number of a row is what it comes to. */
function solved(rows: number[][]): number[] {
  const n = rows.length;
  for (let i = 0; i < n; i++) {
    const top = rows.reduce((best, r, j) => (j >= i && Math.abs(r[i]) > Math.abs(rows[best][i]) ? j : best), i);
    [rows[i], rows[top]] = [rows[top], rows[i]];
    for (let j = i + 1; j < n; j++) { const f = rows[j][i] / rows[i][i]; for (let k = i; k <= n; k++) rows[j][k] -= f * rows[i][k]; }
  }
  const out = new Array<number>(n).fill(0);
  for (let i = n - 1; i >= 0; i--) out[i] = (rows[i][n] - rows[i].slice(i + 1, n).reduce((s, v, k) => s + v * out[i + 1 + k], 0)) / rows[i][i];
  return out;
}
/** Pixi's last and narrowest look by itself. Where the blur is worked out on a coarser picture than the window's, this one alone falls
 *  between its px, and is taken as Pixi takes it: two px told as one place between them would come out otherwise there. */
export function lastOf(strong: number): Looks {
  const far = strong * FIRST * LOOKS[2];
  return { own: KERNEL[2], pairs: [[far, KERNEL[1]], [2 * far, KERNEL[0]]] };
}
