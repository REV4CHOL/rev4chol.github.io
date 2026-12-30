/** THE DISC OF THE BLACK HOLE TURNS (owner, 2026-12-30: "The disc turns: The bright streaks of the black hole slowly travel
 *  round it. A little more work for the graphics card, so weaker devices would keep it still."): how fast, and the numbers it
 *  is drawn from, unpacked. scripts/overseer/disc.py says what they are, overseer/disc.ts draws. Pure; no Pixi. */
import disc from './disc.json';

/** One whole turn, s: slow and quiet. */
export const TURN = 160;
/** Its picture is made this often, a second: a dot in four hundred is another tone from one to the next. */
export const PAINTS = 10;

const [W, H] = disc.size;
const NOISE = disc.noise.reduce((n, [rows, cols]) => n + (rows + 2) * cols, 0);
/** A dot is a texel, and under the dots lie the noise's own numbers, one a texel, an octave beside the other: out along x, round
 *  along y and the first of a round once more after its last. So the card need not divide (that took it twice as long to
 *  make ready). Here each octave begins. */
export const STARTS = disc.noise.map((_, k) => disc.noise.slice(0, k).reduce((n, [rows]) => n + rows + 2, 0));
export const ROWS = H + 1 + Math.max(...disc.noise.map(([, cols]) => cols));

/** What the card reads: a texel a dot, `out / 4`, `wound / 2`, `gain * 4 + out % 4`, `base * 2 + wound % 2`; a gain of 0 is a
 *  dot that never changes. In parts, a few rows at a time, so that no picture of the floor waits for all of it. */
export function* unpack(raw: Uint8Array, rows = 90): Generator<void, Uint8Array> {
  const n = disc.lives, bits = (W * H + 7) >> 3, texels = new Uint8Array(W * ROWS * 4);
  if (raw.length !== disc.bytes || raw.length !== bits + n * 6 + NOISE) throw new Error('not the disc');
  const planes = disc.bits.map((b, k) => ({ low: bits + n * k, high: k < 2 ? bits + n * (4 + k) : -1, many: (1 << b) - 1, half: 1 << (b - 1), up: new Int32Array(W + 1), row: new Int32Array(W + 1) }));
  const now = [0, 0, 0, 0];
  let nth = 0;
  for (let j = 0; j < H; j++) {
    for (const p of planes) p.row[0] = p.up[1];
    for (let i = 0; i < W; i++) {
      const at = j * W + i;
      if (!(raw[at >> 3] & (128 >> (at & 7)))) { for (const p of planes) p.row[i + 1] = p.row[i]; continue; }
      for (let k = 0; k < 4; k++) {
        const { low, high, many, half, up, row } = planes[k], z = raw[low + nth] + (high < 0 ? 0 : raw[high + nth] << 8);
        // (what the dot left of it, the one over it and the one between foretell, round the turn; and how far it is from that)
        const a = ((row[i] - up[i] + half) & many) - half, b = ((up[i + 1] - up[i] + half) & many) - half;
        const p = up[i] + (a <= 0 && b <= 0 ? Math.min(a, b) : a >= 0 && b >= 0 ? Math.max(a, b) : a + b);
        now[k] = row[i + 1] = (p + (z & 1 ? -(z + 1) / 2 : z / 2)) & many;
      }
      const [out, wound, gain, base] = now, to = at * 4;
      texels[to] = out >> 2; texels[to + 1] = wound >> 1; texels[to + 2] = (gain << 2) | (out & 3); texels[to + 3] = (base << 1) | (wound & 1);
      nth++;
    }
    for (const p of planes) [p.up, p.row] = [p.row, p.up];
    if (j % rows === rows - 1) yield;
  }
  let from = raw.length - NOISE;
  disc.noise.forEach(([rows, cols], k) => {
    for (let i = 0; i < rows + 2; i++, from += cols) for (let j = 0; j <= cols; j++) texels[((H + j) * W + STARTS[k] + i) * 4] = raw[from + (j % cols)];
  });
  return texels;
}
