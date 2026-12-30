/** THE BUILDING'S TWO BACK WALLS (owner, 2026-12-30: "I want our cutscene stops to just keep playing, while the train just keep running on
 *  its own": the last scene sees the house from all sides). The rooms look out of the other two; here is where the house lives: windows that
 *  go on and off, a stair with a crab on it, a neon of simple shapes, and an eye over a strip of film, four floors tall.
 *
 *  Painted by code as the film opens, one texel a unit of the house, in the house's own seven ramps. Two layers: the wall and what stands
 *  off it take the light of the hole (class 0); windows, neon and lamps shine by themselves (class 2). What can change comes first in the
 *  buffer, so that a change sends little.
 *
 *  Each wall has its own three ways: `u` to the right as one looks at it, `o` out of it, `z` up. Heights are drawn FLAT shorter than
 *  widths, so what is to look round is painted taller by TALL. */
import { FLAT, makePieces, Writer, type Pieces } from './life/pieces';
import { cB, cBone, cG, cK, cP, cT, cU, cW } from './life/room';
import type { Head } from './world';

const SHEET = 1024, LONG = 260, HIGH = 518, TALL = 1 / FLAT;
/** the floors stand here, as in front; each has a beam this high at its foot */
const FLOORS = [0, 102, 204, 310, 410] as const, BEAM = 12;
/** how often what lives is looked at, a second */
const BEATS = 6;

const px = (hex: string): number => (0xff000000 | (parseInt(hex.slice(5, 7), 16) << 16) | (parseInt(hex.slice(3, 5), 16) << 8) | parseInt(hex.slice(1, 3), 16)) >>> 0;
const [U, G, P, K, W, B, T] = [cU, cG, cP, cK, cW, cB, cT].map((r) => r.map(px)), BONE = px(cBone), VOID = px('#060606');
/** the city's lamplight, three strengths */
const GOLD = ['#7a4a18', '#d08a2c', '#ffc552'].map(px);
const hash = (x: number, y: number): number => { let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

/* ------------------------------------------------------------------------------------------------- the sheet -- */

interface Tile { x: number; y: number; w: number; h: number }
type Ink = number | ((i: number, j: number) => number);

/** The sheet, and a brush whose rows go up like the wall's. Ink 0 leaves what is there. */
class Paint {
  d = new Uint32Array(SHEET * SHEET);
  /** where the next small picture goes: two fields beside the walls, filled shelf by shelf */
  private readonly fields = [{ x: LONG * 2, y: 0, w: SHEET - LONG * 2, h: SHEET, at: 0, row: 0, high: 0 }, { x: 0, y: HIGH, w: LONG * 2, h: SHEET - HIGH, at: 0, row: 0, high: 0 }];
  tile(w: number, h: number, field = 0): Tile {
    const f = this.fields[field];
    if (f.at + w > f.w) { f.row += f.high + 1; f.at = f.high = 0; }
    if (f.row + h > f.h) throw new Error('the back walls: the sheet is full');
    const t = { x: f.x + f.at, y: f.y + f.row, w, h };
    f.at += w + 1; f.high = Math.max(f.high, h);
    return t;
  }
  dot(t: Tile, u: number, z: number, c: number): void { if (c && u >= 0 && z >= 0 && u < t.w && z < t.h) this.d[(t.y + t.h - 1 - z) * SHEET + t.x + u] = c; }
  box(t: Tile, u: number, z: number, w: number, h: number, c: Ink): void {
    u = Math.round(u); z = Math.round(z);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.dot(t, u + i, z + j, typeof c === 'number' ? c : c(i, j));
  }
  /** a frame: one edge lit, the others not */
  frame(t: Tile, u: number, z: number, w: number, h: number, c: number, lit = c): void { this.box(t, u, z, w, 1, c); this.box(t, u, z, 1, h, c); this.box(t, u + w - 1, z, 1, h, c); this.box(t, u, z + h - 1, w, 1, lit); }
  line(t: Tile, u0: number, z0: number, u1: number, z1: number, c: number, thick = 1): void { const n = Math.max(1, Math.ceil(Math.max(Math.abs(u1 - u0), Math.abs(z1 - z0)))); for (let i = 0; i <= n; i++) this.box(t, u0 + ((u1 - u0) * i) / n, z0 + ((z1 - z0) * i) / n, thick, thick, c); }
  /** what is round to the eye: r to the side, r TALL up */
  disc(t: Tile, u: number, z: number, r: number, c: Ink, inner = 0): void {
    const h = Math.ceil(r * TALL), w = Math.ceil(r);
    for (let j = -h; j <= h; j++) for (let i = -w; i <= w; i++) { const q = Math.hypot(i, j / TALL); if (q < r && q >= inner) this.dot(t, Math.round(u) + i, Math.round(z) + j, typeof c === 'number' ? c : c(i, j)); }
  }
  /** a shape by its corners */
  shape(t: Tile, pts: readonly (readonly [number, number])[], c: number): void {
    for (let z = 0; z < t.h; z++) {
      const xs: number[] = [];
      pts.forEach(([u0, z0], i) => { const [u1, z1] = pts[(i + 1) % pts.length]; if (z0 <= z !== z1 <= z) xs.push(u0 + ((z - z0) / (z1 - z0)) * (u1 - u0)); });
      xs.sort((a, b) => a - b);
      for (let i = 0; i + 1 < xs.length; i += 2) for (let u = Math.round(xs[i]); u < Math.round(xs[i + 1]); u++) this.dot(t, u, z, c);
    }
  }
}

/* ------------------------------------------------------------------------------------------------- the walls -- */

/** a beam goes round the corner at the height it has in front; between two of them plates with their seams; pillars at the corners */
function ground(p: Paint, t: Tile, seed: number): void {
  for (let z = 0, n = 0; z < HIGH; z++) {
    if (z === FLOORS[n + 1]) n++;
    const d = z - FLOORS[n], b = Math.floor((d - BEAM) / 23), seam = (d - BEAM) % 23 === 0;
    const plates = Array.from({ length: 7 }, (_, a) => { const q = hash(a * 7 + seed, n * 9 + b); return q > 0.62 ? U[3] : q < 0.14 ? U[1] : U[2]; });
    for (let u = 0; u < LONG; u++) p.dot(t, u, z,
      z >= HIGH - 3 ? U[8]
      : d < BEAM ? (d === BEAM - 1 ? U[8] : d === 0 ? U[0] : u % 26 === 0 ? U[3] : d > 7 ? U[6] : U[5])
      : u < 7 || u > LONG - 8 ? (u === 0 || u === LONG - 1 ? U[8] : d % 22 < 2 ? U[7] : u === 6 || u === LONG - 7 ? U[1] : U[4])
      : seam || (u - 7) % 41 === 0 ? U[1] : plates[Math.floor((u - 7) / 41)]);
  }
}
/** a pipe up the wall, with its cuffs */
function pipe(p: Paint, t: Tile, u: number, z: number, h: number): void { p.box(t, u, z, 4, h, (i) => [U[4], U[8], U[6], U[3]][i]); for (let q = 14; q < h; q += 34) p.box(t, u - 1, z + q, 6, 3, (_, j) => (j === 2 ? U[9] : U[6])); }
/** a cable that hangs between two nails */
function cable(p: Paint, t: Tile, u0: number, z0: number, u1: number, z1: number, sag: number, c = U[6]): void { let a = z0; for (let u = u0 + 1; u <= u1; u++) { const q = (u - u0) / (u1 - u0), z = Math.round(z0 + (z1 - z0) * q - sag * 4 * q * (1 - q)); p.box(t, u, Math.min(a, z), 1, Math.abs(z - a) + 1, c); a = z; } }

const PANE = { w: 18, h: 28 } as const;
/** the hole a window sits in: a dark reveal, its frame, a sill that catches the light */
function hole(p: Paint, t: Tile, u: number, z: number, w: number, h: number): void { p.box(t, u - 2, z - 2, w + 4, h + 4, U[6]); p.box(t, u - 2, z + h + 1, w + 4, 1, U[8]); p.box(t, u, z, w, h, (i, j) => (i === Math.floor(w / 2) || j === Math.floor(h * 0.6) ? U[4] : j > h - 4 ? U[0] : U[1])); p.box(t, u - 3, z - 4, w + 6, 2, U[8]); }

/* ---------------------------------------------------------------------------------- what stands in the windows -- */

/** those of the cast one can tell by their outline, rows from the top */
const SHADES = {
  crab: ['..##..##..##..', '..##..##..##..', '.############.', '##############', '##############', '#.##.####.##.#', '#.#..#..#..#.#', '..#..#..#..#..'],
  heron: ['..###.###.', '..###.###.', '.#######..', '#########.', '.#######..', '...###....', '...###....', '...###....', '..#...#...', '..#...#...', '.#.....#..', '.#.....#..', '#.......#.', '#.......#.', '#.......#.'],
  snail: ['....#####...', '...#.....#..', '..#..###..#.', '..#.#.#.#.#.', '..#..###..#.', '#..#.....#..', '##..#####...', '.###########', '.##########.'],
  moth: ['##......##', '###....###', '####..####', '.########.', '..######..', '.###..###.', '.##....##.'],
  bird: ['.....######', '.....#.#.#.', '.....######', '....####...', '..#######..', '.########..', '########...', '...#.#.....', '...#.#.....'],
} as const;
type Shade = keyof typeof SHADES;
function shade(p: Paint, t: Tile, who: Shade, u: number, z: number, c: number, k = 1): void { const r = SHADES[who]; r.forEach((row, y) => [...row].forEach((q, x) => { if (q === '#') p.box(t, u + x * k, z + (r.length - 1 - y) * k, k, k, c); })); }

/** The panes that shine, painted once each: what is in the room, then the bars before it. */
function panes(p: Paint) {
  const make = (light: number, low: number, more?: (t: Tile) => void): Tile => {
    const t = p.tile(PANE.w, PANE.h);
    p.box(t, 0, 0, PANE.w, PANE.h, (_, j) => (j < 9 ? low : light));
    more?.(t);
    p.box(t, 9, 0, 1, PANE.h, U[1]); p.box(t, 0, 17, PANE.w, 1, U[1]);
    return t;
  };
  const [dim, mid, full] = GOLD, blind = (n: number, c: number) => (t: Tile): void => { for (let j = PANE.h - 1; j > PANE.h - 1 - n; j--) p.box(t, 0, j, PANE.w, 1, j % 3 ? c : U[1]); };
  const curtain = (c: number) => (t: Tile): void => { for (let j = 0; j < PANE.h; j++) { const w = j < 10 ? 3 : 3 + ((j - 10) >> 2); p.box(t, 0, j, w, 1, c); p.box(t, PANE.w - w, j, w, 1, c); } };
  const who = (n: Shade, u: number, z: number) => (t: Tile): void => shade(p, t, n, u, z, U[1]);
  return {
    gold: [make(full, mid), make(full, mid, blind(11, mid)), make(full, mid, curtain(W[4])), make(mid, dim), make(mid, dim, blind(17, dim)), make(full, mid, (t) => { p.box(t, 12, 0, 4, 7, U[1]); p.disc(t, 14, 9, 3, G[2]); }), make(mid, dim, curtain(U[5]))],
    cast: [make(full, mid, who('crab', 2, 0)), make(full, mid, who('heron', 5, 0)), make(full, mid, who('snail', 3, 0)), make(mid, mid, who('moth', 1, 14)), make(full, mid, who('bird', 4, 0))],
    other: [make(U[8], U[7]), make(U[8], U[7], blind(14, U[6])), make(G[4], G[3]), make(P[4], P[3], curtain(P[2])), make(T[3], T[2])],
    screen: [make(B[4], B[3]), make(B[3], B[2])],
    none: p.tile(PANE.w, PANE.h),
  };
}

/* ------------------------------------------------------------------------------------- the one big thing: an eye -- */

const EYE = { w: 236, h: 158, cu: 118, cz: 70, half: 112, up: 66, down: 58 } as const;
/** An eye wide open, painted over four floors. `look` -1..1 to the side, `open` 0..1. */
function eye(p: Paint, look: number, open: number): Tile {
  const { w, h, cu, cz, half, up, down } = EYE, t = p.tile(w, h, 1), iu = cu + look * 36, iz = cz + 4;
  // the lashes, behind the lid; they come down with it
  for (let n = 0; n < 9; n++) { const q = (n - 4) / 4.6, e = Math.pow(1 - q * q, 0.8), z = cz + up * e * (open > 0.5 ? 1 : 0.1) - (open > 0.5 ? 2 : 20), l = open > 0.5 ? 20 : -20, u = cu + q * half; p.line(t, u - 2, z, u - 2 + q * 16, z + l, U[1], 7); p.line(t, u - 1, z, u - 1 + q * 16, z + l - Math.sign(l) * 2, U[8], 4); }
  for (let u = cu - half - 4; u <= cu + half + 4; u++) {
    const q = Math.min(1, Math.abs(u - cu) / half), e = Math.pow(1 - q * q, 0.8), top = Math.round(cz + up * e), foot = Math.round(cz - down * e), lid = Math.round(foot + (top - foot) * open);
    p.box(t, u, foot - 7, 1, top - foot + 14, U[0]);
    if (Math.abs(u - cu) > half) continue;
    p.box(t, u, foot - 4, 1, 4, U[7]); p.box(t, u, top + 1, 1, 4, U[9]);
    for (let z = foot; z <= top; z++) {
      if (z >= lid) { p.dot(t, u, z, z < lid + 5 ? U[0] : z > top - 3 ? U[5] : (z - lid) % 14 === 13 ? U[5] : U[6]); continue; }
      const du = u - iu, dz = (z - iz) / TALL, r = Math.hypot(du, dz), a = r < 38 ? Math.floor((Math.atan2(dz, du) + 4) * 9) : 0;
      let c = z > lid - 9 ? U[8] : z < foot + 4 ? K[6] : q > 0.86 ? P[5] : K[7];
      if (r < 41) c = U[1];
      if (r < 38) c = hash(a, 3) > 0.5 ? B[3] : B[2];
      if (r < 38 && dz < -8 && hash(a, 5) > 0.35) c = B[4];
      if (r < 24) c = T[4];
      if (r < 21) c = G[5];
      if (r < 18) c = VOID;
      if (du > -20 && du < -7 && dz > 9 && dz < 22) c = BONE;
      if (du > 10 && du < 16 && dz > -17 && dz < -11) c = B[5];
      if (r < 41 && z > lid - 6) c = U[1];
      p.dot(t, u, z, c);
    }
  }
  return t;
}
/** the strip of film it looks out of: holes down both sides, and what was shot */
function film(p: Paint, t: Tile, u: number, z0: number, z1: number): void {
  const w = 100, sky = (r: number[], a: number, b: number, j: number, n: number): number => r[Math.round(a + ((b - a) * j) / n)];
  p.box(t, u - 3, z0, w + 6, z1 - z0, U[0]); p.box(t, u, z0, w, z1 - z0, K[1]); p.box(t, u, z0, 2, z1 - z0, U[8]); p.box(t, u + w - 2, z0, 2, z1 - z0, U[7]);
  for (let z = z0 + 6; z < z1 - 8; z += 18) for (const x of [u + 5, u + w - 13]) p.box(t, x, z, 8, 10, (i, j) => (i === 0 || j === 9 ? K[4] : K[7]));
  const shots: ((i: number, j: number) => number)[] = [
    // the sun goes down in the sea
    (i, j) => { const q = Math.hypot(i - 40, (j - 24) / TALL); return j < 20 ? (j % 5 < 2 && Math.abs(i - 40) < 6 + (20 - j) ? W[6] : j % 5 === 3 ? P[2] : U[4]) : q < 14 ? W[7] : q < 18 ? W[5] : sky(P, 3, 1, j - 20, 40); },
    // the rails and a lamp
    (i, j) => { const e = Math.abs(i - 32), v = 34 - j; return j < 34 ? (Math.abs(e - v * 0.7) < 2 ? BONE : j % 7 < 2 && e < v * 0.8 ? U[6] : U[3]) : Math.hypot(i - 32, (j - 40) / TALL) < 6 ? G[6] : Math.hypot(i - 32, (j - 40) / TALL) < 10 ? G[3] : T[1]; },
    // a town at night
    (i, j) => { const n = Math.floor(i / 9), top = 12 + hash(n, 8) * 34; return j < top ? (i % 9 === 0 ? U[0] : i % 3 && j % 6 < 3 && hash(i / 3, (j / 6) | 0) > 0.5 ? GOLD[2] : U[1]) : Math.hypot(i - 50, (j - 48) / TALL) < 5 ? BONE : B[1]; },
    // the moon over the hills
    (i, j) => { const q = Math.hypot(i - 20, (j - 40) / TALL), m = 18 + 7 * Math.sin(i * 0.13), n = 9 + 5 * Math.sin(i * 0.2 + 2); return j < n ? U[1] : j < m ? U[4] : q < 11 ? BONE : q < 15 ? U[8] : sky(U, 5, 7, 60 - j, 60); },
  ];
  [z0 + 6, z0 + 74, z1 - 142, z1 - 74].forEach((z, n) => { p.box(t, u + 17, z - 1, 66, 64, U[5]); p.box(t, u + 18, z, 64, 62, shots[n]); });
}

/* ------------------------------------------------------------------------------------------ those who live there -- */

/** the crab of the stair with its three balls, in the light of its lamp: 0 and 1 walking, 2 and 3 standing and throwing higher */
function crab(p: Paint, n: number): Tile {
  const t = p.tile(30, 44), step = n & 1, high = n > 1 ? 9 : 0, body = [W[2], W[3], W[4], W[5]];
  for (const [u, d] of [[4, 0], [8, 1], [19, 1], [23, 0]]) p.box(t, u, (d + step) % 2, 3, 6, W[3]);
  p.box(t, 5, 5, 20, 11, (i, j) => ((i === 0 || i === 19) && (j === 0 || j === 10) ? 0 : body[j > 8 ? 3 : j > 5 ? 2 : j > 1 ? 1 : 0]));
  for (const u of [9, 17]) { p.box(t, u, 14, 4, 7, BONE); p.box(t, u + 1 + step, 15, 2, 4, VOID); }
  p.box(t, 12, 7, 6, 2, W[1]);
  for (const [u, up] of [[0, step], [25, 1 - step]]) { p.box(t, u ? 24 : 3, 12, 3, 8 + up * 3, W[3]); p.box(t, u, 19 + up * 3, 5, 6, W[4]); p.box(t, u + 1, 23 + up * 3, 3, 2, W[6]); }
  ([[6, 30, G[5]], [13, 34, P[4]], [21, 29, B[4]]] as const).forEach(([u, z, c], i) => p.box(t, u + (step ? 1 : -1), z + (i === 1 ? high : high >> 1) - (((i + step) & 1) * 3), 4, 5, c));
  return t;
}
/** the pictures of the posters: a face and a shape each, nothing to read */
function posters(p: Paint): Tile[] {
  const sheet = (a: number, b: number, more: (t: Tile) => void): Tile => { const t = p.tile(26, 38); p.box(t, 0, 0, 26, 38, K[7]); p.box(t, 2, 2, 22, 34, (_, j) => (j < 11 ? b : a)); more(t); return t; };
  return [
    sheet(P[3], P[1], (t) => { p.disc(t, 13, 20, 8, GOLD[2]); shade(p, t, 'heron', 8, 3, VOID); }),
    sheet(U[6], U[2], (t) => { p.disc(t, 13, 24, 7, BONE); p.disc(t, 13, 24, 3, VOID); p.shape(t, [[13, 17], [22, 2], [4, 2]], U[8]); }),
    sheet(T[3], T[1], (t) => { shade(p, t, 'moth', 8, 20, BONE); for (let q = 0; q < 3; q++) p.box(t, 5 + q * 3, 5 + q * 4, 16 - q * 6, 2, T[4]); }),
    sheet(W[4], W[1], (t) => { shade(p, t, 'crab', 6, 5, VOID); p.disc(t, 8, 27, 3, G[5]); p.disc(t, 18, 29, 3, BONE); }),
  ];
}

/* --------------------------------------------------------------------------------------------------- the neon -- */

const SIGN = { u: 193, z: 150, w: 46, cell: 45, n: 7 } as const;
/** seven simple shapes in bent tubes, each once lit and once cold */
function tubes(p: Paint): { on: Tile; off: Tile }[] {
  const at = (n: number, r0: number, r1: number, turn = 0): [number, number][] => Array.from({ length: n * 2 }, (_, i) => { const a = turn + (i * Math.PI) / n, r = i % 2 ? r1 : r0; return [19 + Math.sin(a) * r, 21 + Math.cos(a) * r * TALL]; });
  const drawn: [number[], number, (t: Tile, c: number, k: number) => void][] = [
    /* a star */ [[W[5], W[7]], GOLD[2], (t, c, k) => p.shape(t, at(5, 17 - k * 3.4, 7.4 - k * 1.5), c)],
    /* a lens */ [[G[3], G[6]], G[5], (t, c, k) => p.disc(t, 19, 21, 16 - k * 3, c)],
    /* a spark */ [[P[3], P[6]], P[4], (t, c, k) => p.shape(t, k ? [[21, 36], [11, 20], [18, 20], [16, 7], [27, 23], [20, 23]] : [[23, 41], [6, 17], [15, 17], [12, 1], [32, 26], [23, 26]], c)],
    /* the moon, full in the middle and lying on its back: thin and upright it would be a letter */ [[U[6], U[9]], U[8], (t, c, k) => { if (!k) p.disc(t, 19, 21, 17, c); }],
    /* a key */ [[B[3], B[5]], B[4], (t, c, k) => p.shape(t, [[19, 41 - k * 5], [35 - k * 4, 21], [19, 1 + k * 5], [3 + k * 4, 21]], c)],
    /* waves */ [[T[3], T[5]], T[4], (t, c, k) => { if (!k) for (const z of [9, 20, 31]) for (let u = 2; u < 36; u++) p.box(t, u, z + Math.round(3.4 * Math.sin(u * 0.55)), 1, 5, c); }],
    /* a sun */ [[P[4], P[6]], P[5], (t, c, k) => p.shape(t, at(8, 17 - k * 4, 11 - k * 2.6), c)],
  ];
  const hollow = (t: Tile): void => { for (let j = 0; j < t.h; j++) for (let i = 0; i < t.w; i++) { const q = (t.y + j) * SHEET + t.x + i; if (p.d[q] === VOID) p.d[q] = 0; } };
  return drawn.map(([[, bright], glow, draw], n) => {
    const [on, off] = [glow, U[5]].map((c) => { const t = p.tile(38, 43); draw(t, c, 0); draw(t, VOID, 1); if (n === 3) p.disc(t, 24, 30, 13, VOID); if (n === 1 || n === 6) p.disc(t, 19, 21, 4.5, c); return t; });
    // (the middle of a tube is the brightest)
    for (let j = 1; j < on.h - 1; j++) for (let i = 1; i < on.w - 1; i++) { const q = (on.y + j) * SHEET + on.x + i, d = p.d; if (d[q] !== glow) continue; const own = (e: number): boolean => d[q + e] === glow || d[q + e] === bright; if (own(1) && own(-1) && own(SHEET) && own(-SHEET)) d[q] = bright; }
    hollow(on); hollow(off);
    return { on, off };
  });
}

/* ------------------------------------------------------------------------------------------------- the pieces -- */

type V = readonly [u: number, o: number, z: number];
/** a piece on one of the two walls: its corner, its two sides, the way it looks */
interface Spot { wall: 0 | 1; at: V; a: V; b: V; n: V; cls: number }
/** a piece that can change: what it shows, and how far it has gone, at a beat */
interface Alive { spot: Spot; shows: (beat: number) => Tile; gone?: (beat: number) => V }

export interface Backs { sheet: HTMLCanvasElement; pieces: Pieces; solid: number; tick(t: number): number }
/** Paints both walls and answers their pieces, all of them hard-edged. `tick` sets what lives to its time and answers how many of the
 *  first quads are to be sent: nothing changed, 0. It only depends on the time it is given. */
export function paintBacks(head: Pick<Head, 'base' | 'fr'>): Backs {
  const { texels, ...rest } = drawBacks(head), sheet = document.createElement('canvas');
  sheet.width = sheet.height = SHEET;
  sheet.getContext('2d')!.putImageData(new ImageData(new Uint8ClampedArray(texels.buffer as ArrayBuffer), SHEET, SHEET), 0, 0);
  return { sheet, ...rest };
}
/** the same before it is on a canvas */
export function drawBacks(head: Pick<Head, 'base' | 'fr'>): Omit<Backs, 'sheet'> & { texels: Uint32Array } {
  const p = new Paint(), HIM: Tile = { x: 0, y: 0, w: LONG, h: HIGH }, AHEAD: Tile = { x: LONG, y: 0, w: LONG, h: HIGH }, walls = [HIM, AHEAD] as const;
  const pieces = makePieces(260), to = new Writer(pieces, head), live: Alive[] = [], dead: [Spot, Tile][] = [];
  const flats = new Map<number, Tile>(), flat = (c: number): Tile => { let t = flats.get(c); if (!t) { t = p.tile(2, 2); p.box(t, 0, 0, 2, 2, c); flats.set(c, t); } return t; };
  const facing = (wall: 0 | 1, u: number, o: number, z: number, w: number, h: number, cls: number): Spot => ({ wall, at: [u, o, z], a: [w, 0, 0], b: [0, 0, h], n: [0, 1, 0], cls });
  const put = (wall: 0 | 1, u: number, o: number, z: number, t: Tile, cls = 0): void => { dead.push([facing(wall, u, o, z, t.w, t.h, cls), t]); };
  /** a box that stands off the wall: its front, its top, its two sides */
  const block = (wall: 0 | 1, u: number, o: number, z: number, w: number, d: number, h: number, front: Tile, top: Tile, side: Tile, cls = 0): void => {
    dead.push([facing(wall, u, o + d, z, w, h, cls), front], [{ wall, at: [u, o, z + h], a: [w, 0, 0], b: [0, d, 0], n: [0, 0, 1], cls: 0 }, top], [{ wall, at: [u, o, z], a: [0, d, 0], b: [0, 0, h], n: [-1, 0, 0], cls: 0 }, side], [{ wall, at: [u + w, o, z], a: [0, d, 0], b: [0, 0, h], n: [1, 0, 0], cls: 0 }, side]);
  };

  ground(p, HIM, 3); ground(p, AHEAD, 40);
  // the ledges go on round the corner, and leave room for what is painted
  const ledge = (wall: 0 | 1, s: number, from: number, to: number): void => block(wall, from, 0, s + 10, to - from, 6, 2, flat(U[9]), flat(U[8]), flat(U[8]));
  for (const s of FLOORS) { ledge(1, s, 0, LONG); if (!s) ledge(0, s, -6, LONG); else { const gap = s === 310 ? EYE.half + 8 : 54; ledge(0, s, -6, 130 - gap); ledge(0, s, 130 + gap, LONG); } }

  /* ---- windows: every one lives its own evening */
  const lit = panes(p);
  let count = 0;
  const window_ = (wall: 0 | 1, u: number, z: number, mostly?: Tile): void => {
    const id = ++count, every = 150 + Math.floor(hash(id, 1) * 260), from = Math.floor(hash(id, 2) * every);
    hole(p, walls[wall], u, z, PANE.w, PANE.h);
    live.push({ spot: facing(wall, u, 1, z, PANE.w, PANE.h, 2), shows: (beat) => {
      const turn = Math.floor((beat + from) / every), q = hash(id, 10 + turn), r = hash(id, 50 + turn), one = (l: Tile[]): Tile => l[Math.floor(r * l.length)];
      if (mostly && q < 0.8) return mostly;
      return q < 0.40 ? lit.none : q < 0.78 ? one(lit.gold) : q < 0.86 ? one(lit.cast) : q < 0.95 ? one(lit.other) : lit.screen[hash(id, beat >> 1) > 0.6 ? 1 : 0];
    } });
  };
  const rows = (s: number): [number, number] => [s + 20, s + 68];

  /* ---- the wall towards him: the eye over the strip of film */
  film(p, HIM, 80, 114, 515);
  for (const u of [16, 46, 196, 226]) { for (const s of [102, 410]) rows(s).forEach((z) => window_(0, u, z)); window_(0, u, 224); window_(0, u, 378); window_(0, u, 68); }
  for (const u of [76, 106, 136, 166]) window_(0, u, 68);
  pipe(p, HIM, 70, 12, 503); pipe(p, HIM, 186, 12, 503);
  const looks = [eye(p, 0, 1), eye(p, -1, 1), eye(p, 1, 1), eye(p, 0, 0.45), eye(p, 0, 0)];
  live.push({ spot: facing(0, 130 - EYE.cu, 1.5, 308 - EYE.cz, EYE.w, EYE.h, 0), shows: (beat) => {
    // (it looks one way, then another, and blinks before it does)
    const long = 34, q = beat % long, n = Math.floor(beat / long);
    return n > 0 && q < 4 ? looks[[3, 4, 4, 3][q]] : looks[[0, 1, 0, 2][n % 4]];
  } });

  /* ---- the wall ahead: the stair, the neon, the tank, the big studio window */
  for (const u of [22, 62]) for (const s of FLOORS) rows(s).forEach((z, i) => { if (s || i) window_(1, u, z); });
  for (const u of [104, 134, 164]) rows(102).forEach((z) => window_(1, u, z));
  window_(1, 164, 224); window_(1, 164, 272); window_(1, 166, 430); window_(1, 166, 478);
  for (const u of [196, 224]) { window_(1, u, 68); window_(1, u, 118); window_(1, u, 478); }
  pipe(p, AHEAD, 95, 12, 503); pipe(p, AHEAD, 187, 12, 503);
  cable(p, AHEAD, 99, 404, 187, 408, 9);

  // the studio: a wide window with two at work in it
  const studio = p.tile(80, 60);
  p.box(studio, 0, 0, 80, 60, (_, j) => (j < 14 ? GOLD[1] : j > 44 ? W[6] : GOLD[2]));
  p.box(studio, 0, 0, 80, 7, W[2]); shade(p, studio, 'heron', 6, 5, U[1], 3); p.box(studio, 44, 7, 26, 20, U[1]); p.box(studio, 46, 9, 22, 16, T[4]); p.box(studio, 46, 9, 22, 6, B[3]); shade(p, studio, 'crab', 50, 28, U[1], 1); p.box(studio, 54, 0, 5, 7, U[1]); p.line(studio, 66, 59, 66, 50, U[1], 1); p.box(studio, 60, 45, 13, 5, U[1]);
  for (const u of [19, 39, 59]) p.box(studio, u, 0, 2, 60, U[1]); p.box(studio, 0, 39, 80, 2, U[1]);
  hole(p, AHEAD, 103, 334, 80, 60); put(1, 103, 1, 334, studio, 2);

  // the screening room: only the flicker, and the heads before it
  const flicker = [K[7], U[8], B[4], U[7], W[6]].map((c, n) => { const t = p.tile(48, 28); p.box(t, 0, 0, 48, 28, (i, j) => (j > 6 && i > 4 && i < 43 ? c : n === 3 ? U[4] : U[5])); shade(p, t, 'snail', 3, 0, U[0]); shade(p, t, 'crab', 17, 0, U[0]); shade(p, t, 'bird', 34, 0, U[0]); p.box(t, 23, 0, 1, 28, U[1]); return t; });
  hole(p, AHEAD, 104, 224, 48, 28);
  live.push({ spot: facing(1, 104, 1, 224, 48, 28, 2), shows: (beat) => flicker[Math.floor(hash(beat >> 1, 77) * flicker.length)] });

  // fans turn before a warm light
  const fans = [0, 1, 2].map((n) => { const t = p.tile(30, 36); p.box(t, 0, 0, 30, 36, U[6]); p.box(t, 1, 34, 28, 1, U[8]); p.disc(t, 15, 18, 13, (i, j) => { const a = (Math.atan2(j / TALL, i) / 6.2832) * 4 + n / 3 + 8, r = Math.hypot(i, j / TALL); return r < 3.5 ? U[7] : a % 1 < 0.52 ? U[1] : r > 11 ? W[3] : W[4]; }); return t; });
  for (const [wall, u, z] of [[1, 104, 22], [1, 142, 66], [0, 166, 20]] as const) live.push({ spot: facing(wall, u, 1.5, z, 30, 36, 2), shows: (beat) => fans[beat % 3] });

  /* ---- the neon */
  const long = SIGN.cell * SIGN.n + 10, plates = [0, 1].map((n) => { const t = p.tile(SIGN.w, long); p.box(t, 0, 0, SIGN.w, long, U[1]); p.frame(t, 0, 0, SIGN.w, long, U[6], U[8]); for (let z = 3, q = 0; z < long - 4; z += 7, q++) for (const u of [2, SIGN.w - 5]) p.box(t, u, z, 3, 3, (q + n) % 2 ? GOLD[2] : GOLD[0]); return t; });
  live.push({ spot: facing(1, SIGN.u, 14, SIGN.z, SIGN.w, long, 2), shows: (beat) => plates[(beat >> 1) & 1] });
  dead.push([{ wall: 1, at: [SIGN.u, 5, SIGN.z + long], a: [SIGN.w, 0, 0], b: [0, 9, 0], n: [0, 0, 1], cls: 0 }, flat(U[8])], [{ wall: 1, at: [SIGN.u, 0, SIGN.z], a: [0, 14, 0], b: [0, 0, long], n: [-1, 0, 0], cls: 0 }, flat(U[5])], [{ wall: 1, at: [SIGN.u + SIGN.w, 0, SIGN.z], a: [0, 14, 0], b: [0, 0, long], n: [1, 0, 0], cls: 0 }, flat(U[5])]);
  tubes(p).forEach(({ on, off }, i) => {
    const n = SIGN.n - 1 - i; // (the first of them is the highest)
    live.push({ spot: facing(1, SIGN.u + 4, 15, SIGN.z + 6 + n * SIGN.cell, on.w, on.h, 2), shows: (beat) => {
      // down the sign one by one, all together, two blinks, and again; the spark has a loose wire
      const q = beat % 60, all = q >= 21 && !(q === 48 || q === 49 || q === 52 || q === 53) && q < 57;
      return (all || (q < 21 && q >= i * 3)) && !(i === 2 && all && hash(beat, 5) > 0.86) ? on : off;
    } });
  });

  /* ---- the stair: landings with their rails, and a flight from each to the next */
  const LEVELS = FLOORS.flatMap((s) => [s + 17, s + 65]).slice(1), deep = 18, rail = p.tile(82, 19), end = p.tile(deep, 19), grate = p.tile(82, deep);
  p.box(rail, 0, 0, 82, 3, (_, j) => (j === 2 ? U[9] : U[6])); p.box(rail, 0, 16, 82, 2, U[9]); p.box(rail, 0, 9, 82, 1, U[7]); for (let u = 0; u < 82; u += 9) p.box(rail, u, 0, u % 27 ? 1 : 2, 18, U[7]);
  p.box(end, 0, 0, deep, 3, U[6]); p.box(end, 0, 16, deep, 2, U[8]); p.box(end, 0, 9, deep, 1, U[6]); p.box(end, 0, 0, 2, 18, U[7]); p.box(end, deep - 2, 0, 2, 18, U[7]);
  p.box(grate, 0, 0, 82, deep, (i, j) => (i % 4 === 0 || j === 0 || j === deep - 1 ? U[7] : U[3]));
  const banister = p.tile(46, 18), treads = p.tile(46, 9), ladder = p.tile(12, 46);
  p.box(banister, 0, 0, 46, 4, (_, j) => (j === 3 ? U[9] : U[6])); p.box(banister, 0, 15, 46, 2, U[9]); for (let u = 0; u < 46; u += 9) p.box(banister, u, 0, 1, 16, U[7]);
  p.box(treads, 0, 0, 46, 9, (i) => (i % 5 < 2 ? U[8] : U[3]));
  p.box(ladder, 0, 0, 2, 46, U[8]); p.box(ladder, 10, 0, 2, 46, U[7]); for (let z = 3; z < 46; z += 7) p.box(ladder, 0, z, 12, 2, U[8]);
  put(1, 76, deep, 19, ladder);
  LEVELS.forEach((z, n) => {
    dead.push([{ wall: 1, at: [11, 0, z], a: [82, 0, 0], b: [0, deep, 0], n: [0, 0, 1], cls: 0 }, grate], [{ wall: 1, at: [11, 0, z - 2], a: [0, deep, 0], b: [0, 0, 19], n: [-1, 0, 0], cls: 0 }, end], [{ wall: 1, at: [93, 0, z - 2], a: [0, deep, 0], b: [0, 0, 19], n: [1, 0, 0], cls: 0 }, end]);
    put(1, 11, deep, z - 2, rail);
    // its lamp
    dead.push([facing(1, 49, 2, z + 32, 6, 5, 2), flat(GOLD[2])]);
    if (n === LEVELS.length - 1) return;
    const up = LEVELS[n + 1] - z, l = 46, right = n % 2 === 0, u = right ? 28 : 28 + l, d = right ? l : -l;
    dead.push([{ wall: 1, at: [u, 12, z], a: [d, 0, up], b: [0, 0, 18], n: [0, 1, 0], cls: 0 }, banister], [{ wall: 1, at: [u, 3, z], a: [d, 0, up], b: [0, 9, 0], n: [0, 0, 1], cls: 0 }, treads]);
  });
  // somebody lives on it: a crab with its three balls, to and fro on the sixth landing
  const crabs = [0, 1, 2, 3].map((n) => crab(p, n)), WALK = 40, WAIT = 14;
  live.push({ spot: facing(1, 14, 10, LEVELS[5] + 1, crabs[0].w, crabs[0].h, 2), shows: (beat) => { const q = beat % ((WALK + WAIT) * 2) % (WALK + WAIT); return q < WALK ? crabs[beat & 1] : crabs[2 + ((beat >> 1) & 1)]; }, gone: (beat) => { const q = beat % ((WALK + WAIT) * 2), k = Math.min(WALK, q % (WALK + WAIT)) / WALK; return [Math.round((q < WALK + WAIT ? k : 1 - k) * 46), 0, 0]; } });

  /* ---- what else a house has at its back: a tank on its brackets, film hung out to dry, posters, the back door */
  const tank = p.tile(46, 58), lid = p.tile(46, 18), bracket = p.tile(18, 20);
  p.box(tank, 0, 0, 46, 58, (i, j) => { const e = Math.abs(i - 14) / 32; return j % 19 < 2 ? U[8] : i % 6 === 0 ? W[1] : e < 0.16 ? W[5] : e < 0.45 ? W[4] : e < 0.8 ? W[3] : W[2]; });
  p.box(lid, 0, 0, 46, 18, (i, j) => (j === 0 || i % 6 === 0 ? W[3] : W[5])); p.shape(bracket, [[0, 0], [4, 0], [18, 16], [18, 20], [0, 20]], U[7]); p.shape(bracket, [[3, 6], [12, 16], [3, 16]], 0);
  block(1, 106, 0.5, 440, 46, 18, 58, tank, lid, flat(W[2]));
  for (const u of [110, 128, 146]) dead.push([{ wall: 1, at: [u, 0, 420], a: [0, 18, 0], b: [0, 0, 20], n: [-1, 0, 0], cls: 0 }, bracket], [{ wall: 1, at: [u + 2, 0, 420], a: [0, 18, 0], b: [0, 0, 20], n: [1, 0, 0], cls: 0 }, bracket], [facing(1, u, 17, 434, 2, 6, 0), flat(U[8])]);
  pipe(p, AHEAD, 126, 398, 40);

  const strips = [[30, P], [40, W], [24, T], [36, U], [28, B]].map(([h, r]) => { const c = r as number[], t = p.tile(11, h as number); p.box(t, 0, 0, 11, t.h, K[2]); for (let z = 1; z < t.h - 1; z += 4) for (const u of [1, 9]) p.box(t, u, z, 1, 2, K[7]); for (let z = 2, q = 0; z < t.h - 7; z += 9, q++) p.box(t, 3, z, 5, 7, (_, j) => c[(j > 3 ? 4 : 3) - (q & 1)]); p.box(t, 4, t.h - 2, 3, 2, K[8]); return t; });
  const LINE = 74, line = p.tile(LINE, 3); cable(p, line, 0, 2, LINE - 1, 2, 2, U[8]);
  put(1, 99, 9, 303, line); strips.forEach((t, i) => put(1, 103 + i * 13, 9 + (i & 1) * 0.6, 304 - t.h, t));

  const bills = posters(p);
  ([[1, 15, 20, 0], [1, 45, 17, 1], [0, 14, 20, 2], [0, 42, 18, 3], [0, 204, 19, 1], [0, 228, 22, 0]] as const).forEach(([wall, u, z, n]) => put(wall, u, 1, z, bills[n]));

  const door = p.tile(30, 50);
  p.box(door, 0, 0, 30, 50, U[7]); p.box(door, 2, 0, 26, 47, (i, j) => (i === 13 ? U[0] : j > 20 && j < 40 && i % 13 > 3 && i % 13 < 10 ? GOLD[1] : j === 14 ? U[7] : U[3])); p.box(door, 17, 17, 2, 3, G[5]);
  put(0, 114, 1, 12, door); block(0, 108, 0.5, 62, 42, 12, 3, flat(U[9]), flat(U[7]), flat(U[6])); dead.push([facing(0, 126, 2, 55, 6, 5, 2), flat(G[5])]);

  /* ---- everything at once into the buffer, what lives first */
  const write = (s: Spot, t: Tile, by: V = [0, 0, 0]): void => {
    const at = ([u, o, z]: V): V => (s.wall ? [-u, -o, z] : [-o, u, z]), [x, y, z] = at([s.at[0] + by[0], Math.max(0.5, s.at[1]) + by[1], s.at[2] + by[2]]), a = at(s.a), b = at(s.b), n = at(s.n);
    to.cls = s.cls; to.body = s.cls ? 5007 : 5008;
    to.plane(x + (s.wall ? LONG : 0), y, z, ...a, ...b, ...n, t.x, t.y + t.h, t.x + t.w, t.y);
  };
  live.forEach((q) => write(q.spot, q.shows(0), q.gone?.(0)));
  walls.forEach((t, i) => write(facing(i as 0 | 1, 0, 0.5, 0, LONG, HIGH, 0), t));
  dead.forEach(([s, t]) => write(s, t));

  const quads = pieces.quads, shown = live.map((q) => ({ t: q.shows(0), u: q.gone?.(0)[0] ?? 0 }));
  let beat = 0;
  // (what lives keeps this function's own things for as long as the film runs: the sheet's 4 MB are not to be among them)
  const texels = p.d; p.d = new Uint32Array(0);
  return { texels, pieces, solid: quads, tick(t) {
    const now = Math.max(0, Math.floor(t * BEATS));
    if (now === beat) return 0;
    beat = now;
    let most = 0;
    live.forEach((q, i) => {
      const s = q.shows(now), by = q.gone?.(now), was = shown[i];
      if (s === was.t && (by?.[0] ?? 0) === was.u) return;
      was.t = s; was.u = by?.[0] ?? 0;
      pieces.quads = i; write(q.spot, s, by); most = i + 1;
    });
    pieces.quads = quads;
    return most;
  } };
}
