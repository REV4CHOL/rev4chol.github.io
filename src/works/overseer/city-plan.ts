/** THE SHIFTING CITY that rides the god's railway (owner, 2026-12-30: "This train is special cuz it's carrying a whole shfting
 *  city on it", "make it run infinitely in a loop on the tracks", from left to right across his front). Here is where each of
 *  its plates is, how it is turned and where its moving parts are; overseer/city.ts draws it. Pure; no Pixi.
 *
 *  A plate's own axes: x forward, y up from the rails, z to its right hand; dots. The eye's: x right, y up, z towards us. */
import city from './city.json';
import deep from './deep.json';
import { onRing, STILL } from './ring-plan';

const { ring: R } = deep, TURN = 2 * Math.PI;
const tilt = Math.asin(R.ry / R.rx), roll = (R.roll * Math.PI) / 180;
const [ct, st, cr, sr] = [Math.cos(tilt), Math.sin(tilt), Math.cos(roll), Math.sin(roll)];

/** Dots a second along the rails (owner, 2026-12-30: "The train need to go x2.5 faster"; it was 20). */
export const SPEED = 50;
/** It is drawn this often, a second, at LITE, BALANCED and FULL: a dot a picture at FULL, two at BALANCED, five at LITE. */
export const RUNS = [SPEED / 5, SPEED / 2, SPEED] as const;
/** ...but where a floor draws only thirty pictures a second (it rests), at every one of them, by the clock: 25
 *  steps told in thirty pictures were five hitches a second. At LITE a step is three pictures long, and stays. */
export const paceAt = (tier: 0 | 1 | 2, dtMs: number): number => (tier > 0 && dtMs > 25 ? 0 : RUNS[tier]);
/** The last whole step at or before `t`, s, at `rate` steps a second. The city is drawn at its steps alone and stands where the step
 *  is, not where the clock is: every step is as long as the last, whatever the screen's own rate (drawn by a clock of its own it went
 *  1, 0, 1, 1, 0, 2 dots a frame at 60 frames a second). */
export const stepAt = (t: number, rate: number): number => (rate > 0 ? Math.floor(t * rate + 1e-6) / rate : t);
/** Where its front is as the floor opens; four seconds on, all of it stands before him. */
const FRONT = (76 * Math.PI) / 180;
/** The plates glide this far over the rails. */
const OVER = 2;
/** A plate reaches this far from its middle to each side, over the rails and under them. */
export const REACH = { side: 55, up: 68, down: 15 } as const;

export type Three = readonly [number, number, number];
/** The eye's x, y, z of a plate's forward, up and right hand, at a place on the ring. */
export function turnAt(a: number): { ahead: Three; up: Three; side: Three } {
  const c = Math.cos(a), s = Math.sin(a);
  return {
    ahead: [cr * s - sr * st * c, sr * s + cr * st * c, -ct * c],
    up: [-sr * ct, cr * ct, st],
    side: [-(cr * c + sr * st * s), -(sr * c - cr * st * s), -ct * s],
  };
}

export interface Plate { a: number; x: number; y: number; near: number; before: boolean }
/** Where every plate stands at `t` (the storm's own time, s), the first in front; places are dots from his middle, y down. */
export function platesAt(t: number): Plate[] {
  let at = 0;
  return city.plates.map(({ long }) => {
    const a = FRONT + (at + long / 2 - SPEED * (t - STILL)) / R.rx, p = onRing(a, 0, OVER);
    at += long + city.gap;
    return { a, x: Math.round(p.x), y: Math.round(p.y), near: p.near, before: Math.sin(a) >= 0 };
  });
}
/** The least box round plates: x, y, w, h, dots from his middle; and what holds it wherever they are (a test looks): the city is
 *  drawn into a picture no larger than itself, which goes round with it. */
export function roundThem(list: readonly Plate[]): [number, number, number, number] {
  let l = Infinity, t = Infinity, r = -Infinity, b = -Infinity;
  for (const p of list) { l = Math.min(l, p.x - REACH.side); r = Math.max(r, p.x + REACH.side); t = Math.min(t, p.y - REACH.up); b = Math.max(b, p.y + REACH.down); }
  return [l, t, r - l, b - t];
}
export const ROOM = [384, 160] as const;
/** Once round, s. */
export const LAP = (TURN * R.rx) / SPEED;

/** How many moments of a part's way are kept, and the numbers of each: its turn row by row, then its place. */
export const MOMENTS = 64, OF_ONE = 12;
/** A part that moves farther than this between two moments (dots), or turns farther (a third of a right angle; as the sum of a turn's cosines), has
 *  jumped back to where it looks the same (a row of people, one place on; a wheel, some spokes on): it goes on as it went, and is there. (It
 *  held still until 2026-12-30: every row stopped for a quarter of a second, then leapt.) */
const JUMP = 8 * R.size, FLIP = 2.7;
/** How alike two turns are: 3 the same, 1 a right angle apart. */
function alike(poses: Int16Array, a: number, b: number): number {
  let sum = 0;
  for (let n = 0; n < 9; n++) sum += (poses[a + n] / 16384) * (poses[b + n] / 16384);
  return sum;
}
/** Where a moving part is at `t`: three rows of four (turn, place), between the two moments kept nearest to it. */
export function partAt(poses: Int16Array, first: number, t: number, out: Float32Array, to: number): void {
  const u = ((((t / city.period) % 1) + 1) % 1) * MOMENTS, i = Math.floor(u) % MOMENTS;
  const a = (first * MOMENTS + i) * OF_ONE, b = (first * MOMENTS + ((i + 1) % MOMENTS)) * OF_ONE;
  const far = Math.hypot(poses[b + 9] - poses[a + 9], poses[b + 10] - poses[a + 10], poses[b + 11] - poses[a + 11]) / city.unit, k = u - Math.floor(u);
  const o = (first * MOMENTS + ((i + MOMENTS - 1) % MOMENTS)) * OF_ONE, leaps = far > JUMP || alike(poses, a, b) < FLIP;
  // (from the moment before, if it came from there in no leap of its own)
  const goes = leaps && alike(poses, o, a) >= FLIP && Math.hypot(poses[a + 9] - poses[o + 9], poses[a + 10] - poses[o + 10], poses[a + 11] - poses[o + 11]) / city.unit <= JUMP;
  const mix = (n: number): number => (leaps ? poses[a + n] + (goes ? (poses[a + n] - poses[o + n]) * k : 0) : poses[a + n] * (1 - k) + poses[b + n] * k);
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 3; col++) out[to + row * 4 + col] = mix(row * 3 + col) / 16384;
    out[to + row * 4 + 3] = mix(9 + row) / city.unit;
  }
}
