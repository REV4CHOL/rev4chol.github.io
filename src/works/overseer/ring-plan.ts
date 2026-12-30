/** THE CLOUDS ROUND THE OVERSEER AND THE RAILWAY IN THEM (owner, 2026-12-30: "I want the ring of cloud denser with more volume
 *  and haze. Make it look really cinematic too. / Then in between and on top of the cloud's surface, lay train tracks
 *  encompassing around the cloud rings in a loop (go in front and behind god)"; later that day "I want the cloud to feel puffy,
 *  dreamy, ethereal and beautiful, with dreamy haze" and "more pixelated": of the looks shown, MOONLIT clouds, a px of them
 *  three of his dots). Here is where every cloud and puff of haze is and how much light it has; overseer/ring.ts draws it.
 *  Pure; no Pixi.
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
/** The clouds' time as the floor opens, s: what MOTION OFF and LITE show for good. */
export const STILL = 9;
/** Each layer is painted this often, a second, at LITE, BALANCED and FULL (0: once). A cloud steps a whole px of its own, less
 *  than twice a second: more pictures than this would show the same thing again. */
export const DRAWN = [0, 2, 4] as const;

/** A row: how far outside the track, how high its foot before him and behind him, how many, how light there and there, how
 *  far a cloud strays from its line, how much higher every sixth stands before him (over the rails). */
interface Row { out: number; up: readonly [number, number]; n: number; lit: readonly [number, number]; strays: number; odd: number }
const EDGE = 22 * R.wide; // (the bed's own edge: the rows lie as near to it whatever its size)
export const ROWS: readonly Row[] = [
  { out: EDGE + 53, up: [-88, -70], n: 26, lit: [0.8, 0.8], strays: 12, odd: 0 },
  { out: EDGE + 11, up: [-81, -66], n: 28, lit: [1, 0.92], strays: 9, odd: 34 },
  { out: -EDGE - 7, up: [-62, -84], n: 24, lit: [0.96, 0.96], strays: 8, odd: 0 },
  { out: -EDGE - 29, up: [-52, -92], n: 21, lit: [0.86, 0.86], strays: 10, odd: 0 },
];
/** A px of a cloud is this many of his dots (the baker's own: scripts/overseer/clouds.py). */
export const PX = deep.clouds.px;
export const KINDS = Object.keys(deep.clouds.pics).length;
export interface Cloud { kind: number; a: number; out: number; up: number; odd: number; lit: number }
/** The clouds of a row, the same every time. */
export function cloudsOf(row: number): Cloud[] {
  const { out, n, strays, odd } = ROWS[row], r = dice(1301 + 97 * row), way = (): number => 2 * r() - 1;
  return Array.from({ length: n }, (_, i) => ({ a: (TURN * (i + 0.35 * way())) / n, out: out + strays * way(), up: strays * way(), lit: 0.08 * way(), odd: i % 6 === 2 ? odd : 0, kind: Math.floor(r() * KINDS) }));
}

/** Round the ring's ends a cloud passes from behind him to before him: this far to either side of them it is both. */
const PASSES = 0.16;
/** `before`: how much of it is before him, 0..1; `lit`: its light; `hole`: how near the black hole's light is, 0..1 */
export interface Seen extends Place { before: number; lit: number; hole: number }
const holeAt = (x: number, y: number): number => Math.exp(-(Math.hypot((x - 150) / 430, (y + 300) / 300) ** 1.6));
export function cloudAt(c: Cloud, row: number, t: number): Seen {
  const a = c.a + (RIDES * t) / R.rx, s = Math.sin(a), { up, lit } = ROWS[row], f = soft(s, -0.35, 0.55);
  // (within the ring it draws in from the line by the ring's ends: what lies over the far half of the bed would stop where the near half begins)
  const p = onRing(a, c.out < 0 ? c.out - 84 * Math.exp(-((s / 0.4) ** 2)) : c.out, up[1] + (up[0] - up[1]) * f + c.up + c.odd * soft(s, 0.15, 0.6));
  // (lit a little more on the black hole's side)
  const side = 0.88 + 0.18 * Math.min(1, Math.max(0, (p.x - R.x + R.rx) / (2 * R.rx))) ** 1.3;
  return { ...p, hole: holeAt(p.x, p.y - 40), before: soft(s, -PASSES, PASSES), lit: (lit[1] + (lit[0] - lit[1]) * f + c.lit) * side };
}

/** THE FILMS KEEP THE SPOTLIGHT (owner, 2026-12-30: "i want this half of the clouds under the panes here to be of a darker,
 *  dimmer colours. One reason is to not take away the panes' spotlight. Make sure the transition to the brighter clouds are
 *  seamless with gradient"). Dots from his middle along the floor: left of `night`, where the films lie before them, clouds
 *  and haze are at their dimmest; from there it grows lighter with every px of a cloud, and at `day` it is whole moonlight. */
export const SPOTLIGHT = { night: -500, day: 0 } as const;

/** HAZE between two rows: puffs that ride the ring a little faster than the clouds, `tone` away from the hole and by it. */
export interface Haze { out: number; up: number; n: number; strong: number; tone: readonly [number, number]; seed: number; foot?: true }
const haze = (seed: number, out: number, up: number, n: number, strong: number, away: number, by: number): Haze => ({ seed, out, up, n, strong, tone: [away, by] });
/** THE CLOUDS' FEET ARE FLAT, and the nearest row's stand at one height: a ruled line over the open, with him bare under it, wherever a
 *  window reaches so far down (an upright tablet; a PC's wall dragged up). There they stand in haze of their own (`foot`), which
 *  thins out below. A wide window ends over it as it opens (52 dots under his middle at most on a PC, 109 on a tablet): from
 *  `none` on it comes, px by px, and at `whole` it is there. `low`: how far under his middle the window ends, dots. */
export const FEET = { none: 110, whole: 200, steps: 8 } as const;
export const feetAt = (low: number): number => Math.round(FEET.steps * soft(low, FEET.none, FEET.whole)) / FEET.steps;
/** ...and from here down, where no wide window looks as it opens, the last of the haze thins out dot by dot, and ends along no outline. */
export const THINS = [109, 144] as const;
export interface Puff { kind: number; a: number }
export function puffsOf(h: Haze): Puff[] {
  const r = dice(701 + 53 * h.seed);
  return Array.from({ length: h.n }, (_, i) => ({ kind: i % 4, a: (TURN * (i + 0.6 * r() - 0.3)) / h.n }));
}
/** `strong`: how much it covers (0: it is on the other side of him, or at the ring's ends, where the line's two halves meet) */
export function puffAt(p: Puff, h: Haze, before: boolean, t: number): Place & { strong: number; tone: number; hole: number } {
  const a = p.a + (DRIFTS * t) / R.rx, at = onRing(a, h.out, h.up), s = Math.sin(a), sun = Math.exp(-(Math.hypot((at.x - 330) / 420, (at.y + 330) / 260) ** 1.3));
  return { ...at, hole: holeAt(at.x, at.y), strong: h.strong * soft(before ? s : -s, 0.1, 0.4), tone: h.tone[0] + (h.tone[1] - h.tone[0]) * sun };
}

/** A LAYER: behind him or before him, its paint from the farthest (a number is a row), and what of the picture it takes: x, y, w, h, whole px of a cloud every one. */
export interface Lay { before: boolean; paint: readonly (number | Haze)[]; box: readonly [number, number, number, number] }
export const LAYS: readonly Lay[] = [
  { before: false, box: [-825, -378, 1452, 393], paint: [haze(1, 70, -24, 24, 0.71, 0.44, 0.68), 0, haze(2, 40, -46, 24, 0.78, 0.51, 0.73), 1] },
  { before: false, box: [-678, -336, 1176, 309], paint: [2, haze(8, -70, -86, 22, 0.78, 0.51, 0.7), 3] },
  { before: true, box: [-699, -282, 1215, 300], paint: [3, haze(4, -50, -56, 22, 0.51, 0.53, 0.75), 2] },
  { before: true, box: [-852, -321, 1545, 471], paint: [haze(5, 16, -60, 24, 0.31, 0.55, 0.77), 1, haze(6, 60, -104, 24, 0.48, 0.48, 0.66), 0, { ...haze(9, 82, -112, 34, 1, 0.42, 0.6), foot: true }, haze(7, 118, -158, 26, 1, 0.46, 0.57)] },
];
/** The two pictures the page shows, behind him and before him: the wider layer of each holds the other and the track. */
const [, , , fore] = LAYS, [aft] = LAYS;
const higher = ([x, y, w, h]: Lay['box'], by: number): Lay['box'] => [x, y - by, w, h + by]; // (the city's towers stand over the clouds)
export const SIDES = [higher(aft.box, 28), higher(fore.box, 24)] as const;
/** A cloud's foot is this far down its picture; a puff is four dots a px. */
export const FOOT = 0.72, PUFF = 4;

/** The lamps by the line, and the loose stones that hang under it: which way round they are. */
export const LAMPS: readonly number[] = Array.from({ length: Math.round(360 / R.lamps[1]) }, (_, i) => ((R.lamps[0] + i * R.lamps[1]) * Math.PI) / 180);
export const bobOf = (i: number, t: number): number => Math.round(2 * Math.sin(TURN * (t / 8 + i * 0.37)));
