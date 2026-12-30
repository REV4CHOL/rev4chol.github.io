/** What the rooms of the house share: their colours, and what a room is while it lives. */
import type { Live } from './live';

export interface RoomLife {
  /** what the room's light falls on */
  live(k: Live): void;
  /** what shines by itself: screens, lamps, light */
  glow?(k: Live): void;
}

const ramp = (s: string): readonly string[] => s.split(' ').map((c) => `#${c.toLowerCase()}`);
/** the house's seven ramps, dark to bright: violet, lime, pink-red, grey, warm orange, blue, teal */
export const cU = ramp('050510 0a0922 110e3a 1a1558 261e80 382dba 5648ee 8170ff b79cff dccfff f5f0ff');
export const cG = ramp('0f1402 233000 456000 749800 a2d000 c8ff00 e8ff94');
export const cP = ramp('1d030d 47091e 861236 c41e4e ff2e63 ff7f9f ffc6d4');
export const cK = ramp('0b0b16 151524 212136 32324c 4a4a68 6c6c8a 9595b0 c2c2d4 ededE6');
export const cW = ramp('190d0b 361a14 5f2e1e 91462b c5643c e68656 ffc296 fff0da');
export const cB = ramp('050f28 0a245a 1149a8 2a86f5 6accff c8f3ff');
export const cT = ramp('04161a 083238 0f5a5c 1c9088 5fd6bc cdfbe9');
export const cBone = '#ededE6';

/** One see-through colour in a few fixed strengths, made once; the nearest to the one asked for is given back. The sheet holds a fixed list
 *  of colours: one put together while the film runs would not be on it. */
export function tints(rgb: string, from: number, to: number, steps: number): (a: number) => string {
  const all = Array.from({ length: steps }, (_, i) => `rgba(${rgb},${+(from + ((to - from) * i) / Math.max(1, steps - 1)).toFixed(3)})`), per = steps > 1 ? (steps - 1) / (to - from) : 0;
  return (a) => all[Math.max(0, Math.min(steps - 1, Math.round((a - from) * per)))];
}

/** how far below its middle a thing in the air is held, units, and the same way in px of the flat picture */
const LOW = 16, RISE = LOW * 1.1547;
/** A small rectangle of a thing that hangs in the air, dx px right and dy px down from its middle, facing the lens. It is held from below:
 *  what a board shows under its place is taken for feet and brought forward to the floor. `push`: which of its parts lies over which. */
export function air(k: Live, u: number, v: number, z: number, dx: number, dy: number, c: string, w: number, h: number, push = 1): void { k.bit(u, v, z - LOW, dx, dy - RISE, c, w, h, push); }
