/** PIECES OF THE HOUSE that are not baked: what lives in its rooms and the words painted on it. The same five vertex
 *  attributes as the building's own mesh (`solidV(true)` in shaders.ts), four vertices a piece, in order round it.
 *
 *  The buffers are made once and written over: nothing is allocated while the film runs. */
import { SIZE, type V3 } from '../story';
import type { Head } from '../world';

/** THE FILM THAT HANGS DOWN BOTH WALLS beside the lift: where it begins along the wall and how wide it is, units. What is drawn on a wall keeps clear of it. */
export const BELT = { at: 205, wide: 11 } as const;
export interface Pieces {
  /** place in the world at lap 0, 3 a vertex */ P: Float32Array;
  /** the way it looks (127ths), then its type: 0 a plane, 1 a board that turns to the lens, 2 a line; +4 read smoothly */ N: Int8Array;
  /** texels of its sheet, 2 a vertex */ T: Float32Array;
  /** a board's corner, dots right and up of its place, and how far it is pushed towards the lens */ A: Float32Array;
  /** its class (0 outside, 1 inside a room, 2 shines) and its body (5000 + group) */ B: Uint16Array;
  quads: number;
}
export const PLANE = 0, BOARD = 1, LINE = 2, SMOOTH = 4;
/** heights are drawn this much shorter in space than on pitch C's flat picture; a px of that picture, in units */
export const FLAT = Math.sqrt(2 / 3), PX = Math.SQRT1_2;

export const makePieces = (most: number): Pieces => ({
  P: new Float32Array(most * 12), N: new Int8Array(most * 16), T: new Float32Array(most * 8), A: new Float32Array(most * 12), B: new Uint16Array(most * 8), quads: 0,
});
/** the triangles of `most` pieces, the same for ever: 0 1 2, 0 2 3 */
export function triangles(most: number): Uint16Array {
  const I = new Uint16Array(most * 6);
  for (let q = 0; q < most; q++) I.set([q * 4, q * 4 + 1, q * 4 + 2, q * 4, q * 4 + 2, q * 4 + 3], q * 6);
  return I;
}

/** Writes pieces given in the house's own units (x out, y back along the train, z up). */
export class Writer {
  /** the house's three ways in the world, a unit long, and where its corner 0,0,0 stands */
  private readonly m = new Float64Array(9);
  private readonly o = new Float64Array(3);
  /** what the next pieces are: their class and body */
  cls = 1; body = 5010;

  constructor(readonly to: Pieces, head: Pick<Head, 'base' | 'fr'>) {
    const { out, ahead, up } = head.fr, m = this.m;
    for (let i = 0; i < 3; i++) {
      m[i] = out[i] * SIZE; m[3 + i] = -ahead[i] * SIZE; m[6 + i] = up[i] * SIZE * FLAT;
      this.o[i] = head.base[i] - 130 * (m[i] + m[3 + i]) + 40 * m[6 + i];
    }
  }
  get room(): number { return this.to.P.length / 12 - this.to.quads; }

  private place(at: number, x: number, y: number, z: number): void {
    const { m, o } = this, P = this.to.P;
    for (let i = 0; i < 3; i++) P[at + i] = o[i] + m[i] * x + m[3 + i] * y + m[6 + i] * z;
  }
  private rest(q: number, nx: number, ny: number, nz: number, type: number, x0: number, y0: number, x1: number, y1: number): void {
    const { N, T, B } = this.to, m = this.m;
    // (the ways are square to each other: the normal needs their directions only)
    const a = nx / SIZE, b = ny / SIZE, c = nz / (SIZE * FLAT), ex = x1 > x0 ? 0.001 : -0.001, ey = y1 > y0 ? 0.001 : -0.001;
    for (let v = 0; v < 4; v++) {
      const n = (q * 4 + v) * 4, t = (q * 4 + v) * 2;
      for (let i = 0; i < 3; i++) N[n + i] = Math.round((m[i] * a + m[3 + i] * b + m[6 + i] * c) * 127);
      N[n + 3] = type;
      T[t] = v === 1 || v === 2 ? x1 - ex : x0 + ex;
      T[t + 1] = v > 1 ? y1 - ey : y0 + ey;
      B[t] = this.cls; B[t + 1] = this.body;
    }
  }
  /** a plane: its corner, its two sides, the way it looks; texels x0,y0 at the corner to x1,y1 at the far one (a sheet's rows run down: give the foot's row first, y0 > y1) */
  plane(ox: number, oy: number, oz: number, ax: number, ay: number, az: number, bx: number, by: number, bz: number, nx: number, ny: number, nz: number, x0: number, y0: number, x1: number, y1: number, type = PLANE): boolean {
    const q = this.to.quads;
    if (this.room < 1) return false;
    this.place(q * 12, ox, oy, oz);
    this.place(q * 12 + 3, ox + ax, oy + ay, oz + az);
    this.place(q * 12 + 6, ox + ax + bx, oy + ay + by, oz + az + bz);
    this.place(q * 12 + 9, ox + bx, oy + by, oz + bz);
    this.to.A.fill(0, q * 12, q * 12 + 12);
    this.rest(q, nx, ny, nz, type, x0, y0, x1, y1);
    this.to.quads = q + 1;
    return true;
  }
  /** a board that turns to the lens: its place, its lower left corner `r`,`u` from there and its size, in px of pitch C's flat picture; its foot and its
   *  head are pushed `low` and `high` units towards the lens */
  board(x: number, y: number, z: number, r: number, u: number, w: number, h: number, low: number, high: number, x0: number, y0: number, x1: number, y1: number, type = BOARD): boolean {
    const q = this.to.quads, A = this.to.A, k = PX * SIZE;
    if (this.room < 1) return false;
    for (let v = 0; v < 4; v++) {
      this.place(q * 12 + v * 3, x, y, z);
      const a = q * 12 + v * 3;
      A[a] = (r + (v === 1 || v === 2 ? w : 0)) * k; A[a + 1] = (u + (v > 1 ? h : 0)) * k; A[a + 2] = (v > 1 ? high : low) * SIZE;
    }
    this.rest(q, 0.577, 0.577, 0.577, type, x0, y0, x1, y1);
    this.to.quads = q + 1;
    return true;
  }
  /** a line from one place to another, `half` units to each side, always seen broad */
  line(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, half: number, tx: number, ty: number): boolean {
    const q = this.to.quads, A = this.to.A;
    if (this.room < 1) return false;
    const dx = x1 - x0, dy = y1 - y0, dz = (z1 - z0) * FLAT, l = Math.hypot(dx, dy, dz) || 1;
    this.place(q * 12, x0, y0, z0); this.place(q * 12 + 3, x0, y0, z0); this.place(q * 12 + 6, x1, y1, z1); this.place(q * 12 + 9, x1, y1, z1);
    for (let v = 0; v < 4; v++) { const a = q * 12 + v * 3; A[a] = (v === 1 || v === 2 ? half : -half) * SIZE; A[a + 1] = 0; A[a + 2] = 0.3 * SIZE; }
    this.rest(q, dx / l, dy / l, dz / l, LINE, tx, ty, tx + 1, ty + 1);
    this.to.quads = q + 1;
    return true;
  }
}
/** how it is seen, for the tests: a place of the house in the world at lap 0 */
export const inWorld = (head: Pick<Head, 'base' | 'fr'>, [x, y, z]: V3): V3 => {
  const { out, ahead, up } = head.fr, at = [0, 1, 2].map((i) => head.base[i] + SIZE * (out[i] * (x - 130) - ahead[i] * (y - 130) + up[i] * (z + 40) * FLAT));
  return at as unknown as V3;
};
