/** THE STORM ROUND THE OVERSEER AND THE RAILWAY IN IT (owner, 2026-12-30: "I want the ring of cloud denser with more volume
 *  and haze. Make it look really cinematic too. / Then in between and on top of the cloud's surface, lay train tracks
 *  encompassing around the cloud rings in a loop (go in front and behind god)"; of the looks shown: the track on his own
 *  stones, "But make the track width larger", the clouds "Darker, stormier"). Here is where every cloud and puff of haze is
 *  and how much light it has; overseer/ring.ts draws it. Pure; no Pixi.
 *
 *  ONE TILTED CIRCLE round his waist, as far off as he is: 0 is its right end, a quarter turn on the middle of its front,
 *  half a turn its left end. Places are dots from his middle, y down. FOUR ROWS of cloud ride it all the way round, two
 *  outside the track and two inside, lower than the rails behind him (the black hole stays open) and lower still before him.
 *  They are painted in FOUR LAYERS, two behind him and two before him, the track between each two. */
import deep from './deep.json';
import { dice } from './deep-plan';

const { ring: R } = deep, TURN = 2 * Math.PI;
const tilt = Math.asin(R.ry / R.rx), roll = (R.roll * Math.PI) / 180;
const [ct, st, cr, sr] = [Math.cos(tilt), Math.sin(tilt), Math.cos(roll), Math.sin(roll)];

export interface Place { x: number; y: number; near: number }
/** A place on the ring: `out` dots outside the track's middle, `up` above the rails; `near`: how far towards us. */
export function onRing(a: number, out = 0, up = 0): Place {
  const c = Math.cos(a) * (R.rx + out), s = Math.sin(a) * (R.rx + out);
  return { x: R.x + cr * c + sr * st * s - sr * ct * up, y: R.y - sr * c + cr * st * s - cr * ct * up, near: ct * s + st * up };
}
const soft = (v: number, lo: number, hi: number): number => { const q = Math.min(1, Math.max(0, (v - lo) / (hi - lo))); return q * q * (3 - 2 * q); };

/** Dots a second along the track: the clouds, the haze over them. */
export const RIDES = 5, DRIFTS = 8;
/** The storm's time as the floor opens, s: what MOTION OFF and LITE show for good. */
export const STILL = 9;
/** Each of its two sides is painted this often, a second, at LITE, BALANCED and FULL (0: once). */
export const DRAWN = [0, 4, 8] as const;

/** A row: how far outside the track, how high its foot before him and behind him, how many, how light there and there, how
 *  far a cloud strays from its line, how much higher every sixth stands before him (over the rails). */
interface Row { out: number; up: readonly [number, number]; n: number; lit: readonly [number, number]; strays: number; odd: number }
export const ROWS: readonly Row[] = [
  { out: 86, up: [-116, -70], n: 41, lit: [0.7, 0.88], strays: 12, odd: 0 },
  { out: 42, up: [-98, -66], n: 43, lit: [0.9, 0.92], strays: 9, odd: 34 },
  { out: -42, up: [-62, -84], n: 39, lit: [0.86, 0.86], strays: 8, odd: 0 },
  { out: -66, up: [-52, -92], n: 34, lit: [0.72, 0.74], strays: 10, odd: 0 },
];
export const KINDS = Object.keys(deep.clouds.pics).length;
export interface Cloud { kind: number; a: number; out: number; up: number; odd: number; lit: number }
/** The clouds of a row, the same every time. */
export function cloudsOf(row: number): Cloud[] {
  const { out, n, strays, odd } = ROWS[row], r = dice(1301 + 97 * row), way = (): number => 2 * r() - 1;
  return Array.from({ length: n }, (_, i) => ({ a: (TURN * (i + 0.35 * way())) / n, out: out + strays * way(), up: strays * way(), lit: 0.08 * way(), odd: i % 6 === 2 ? odd : 0, kind: Math.floor(r() * KINDS) }));
}

/** Round the ring's ends a cloud passes from behind him to before him: this far to either side of them it is both. */
const PASSES = 0.16;
/** `before`: how much of it is before him, 0..1; `lit`: its light */
export interface Seen extends Place { before: number; lit: number }
/** `calm`: no lightning in it */
export function cloudAt(c: Cloud, row: number, t: number, calm = false): Seen {
  const a = c.a + (RIDES * t) / R.rx, s = Math.sin(a), { up, lit } = ROWS[row], f = soft(s, -0.35, 0.55);
  const p = onRing(a, c.out, up[1] + (up[0] - up[1]) * f + c.up + c.odd * soft(s, 0.15, 0.6));
  // (lit most on the black hole's side, in shade at the far left)
  const side = 0.74 + 0.46 * Math.min(1, Math.max(0, (p.x - R.x + R.rx) / (2 * R.rx))) ** 1.3;
  return { ...p, before: soft(s, -PASSES, PASSES), lit: (lit[1] + (lit[0] - lit[1]) * f + c.lit) * side * (calm ? 1 : 1 + 0.8 * strikeAt(t, a)) };
}

/** HAZE between two rows: puffs that ride the ring a little faster than the clouds, `tone` away from the hole and by it. */
export interface Haze { out: number; up: number; n: number; strong: number; tone: readonly [number, number]; seed: number }
const haze = (seed: number, out: number, up: number, n: number, strong: number, away: number, by: number): Haze => ({ seed, out, up, n, strong, tone: [away, by] });
export interface Puff { kind: number; a: number }
export function puffsOf(h: Haze): Puff[] {
  const r = dice(701 + 53 * h.seed);
  return Array.from({ length: h.n }, (_, i) => ({ kind: i % 4, a: (TURN * (i + 0.6 * r() - 0.3)) / h.n }));
}
/** `strong`: how much it covers (0: it is on the other side of him) */
export function puffAt(p: Puff, h: Haze, before: boolean, t: number): Place & { strong: number; tone: number } {
  const a = p.a + (DRIFTS * t) / R.rx, at = onRing(a, h.out, h.up), s = Math.sin(a), sun = Math.exp(-(Math.hypot((at.x - 330) / 420, (at.y + 330) / 260) ** 1.3));
  return { ...at, strong: Math.min(1, h.strong * 1.24) * soft(before ? s : -s, -0.08, 0.25), tone: h.tone[0] + (h.tone[1] - h.tone[0]) * sun };
}

/** FAR LIGHTNING inside the storm, now and then: no bolt, a few clouds light up from within, twice, and are dark again
 *  (two soft beats in a third of a second, then nothing for a quarter of a minute). How much of it a place on the ring has. */
export const STRIKES = { every: 15, first: 6 } as const;
export function strikeAt(t: number, a: number): number {
  const since = t - STILL - STRIKES.first, nth = Math.floor(since / STRIKES.every), p = since - nth * STRIKES.every;
  if (since < 0 || p > 1.6) return 0;
  const beat = 0.7 * Math.exp(-p / 0.14) + (p > 0.3 ? Math.exp(-(p - 0.3) / 0.3) : 0), where = TURN * ((0.14 + nth * 0.382) % 1);
  const off = Math.abs(((((a - where) % TURN) + 1.5 * TURN) % TURN) - Math.PI);
  return beat * Math.exp(-(((off * R.rx) / 110) ** 2));
}

/** Is any of it alight? */
export const striking = (t: number): boolean => { const since = t - STILL - STRIKES.first; return since >= 0 && since % STRIKES.every <= 1.6; };

/** A LAYER: behind him or before him, its paint from the farthest (a number is a row), and what of the picture it takes: x, y, w, h. */
export interface Lay { before: boolean; paint: readonly (number | Haze)[]; box: readonly [number, number, number, number] }
export const LAYS: readonly Lay[] = [
  { before: false, box: [-824, -378, 1455, 408], paint: [haze(1, 70, -30, 24, 0.8, 0.26, 0.6), 0, haze(2, 40, -36, 24, 0.85, 0.3, 0.7), 1] },
  { before: false, box: [-724, -331, 1257, 308], paint: [haze(3, -30, -40, 22, 0.6, 0.34, 0.74), 2, haze(8, -70, -76, 22, 0.6, 0.22, 0.5), 3] },
  { before: true, box: [-705, -291, 1217, 301], paint: [3, haze(4, -50, -30, 22, 0.7, 0.32, 0.64), 2] },
  { before: true, box: [-839, -319, 1507, 427], paint: [haze(5, 16, -40, 24, 0.55, 0.34, 0.7), 1, haze(6, 50, -64, 24, 0.75, 0.26, 0.56), 0, haze(7, 96, -124, 26, 1, 0.06, 0.22)] },
];
/** The two pictures the page shows, behind him and before him: the wider layer of each holds the other and the track. */
const [, , , fore] = LAYS, [aft] = LAYS;
const higher = ([x, y, w, h]: Lay['box'], by: number): Lay['box'] => [x, y - by, w, h + by]; // (the city's towers stand over the storm)
export const SIDES = [higher(aft.box, 104), higher(fore.box, 100)] as const;
/** A cloud's foot is this far down its picture; a puff is four dots a px. */
export const FOOT = 0.72, PUFF = 4;

/** The lamps by the line, and the loose stones that hang under it: which way round they are. */
export const LAMPS: readonly number[] = Array.from({ length: Math.round(360 / R.lamps[1]) }, (_, i) => ((R.lamps[0] + i * R.lamps[1]) * Math.PI) / 180);
export const bobOf = (i: number, t: number): number => Math.round(2 * Math.sin(TURN * (t / 8 + i * 0.37)));
