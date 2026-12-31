// CONTACT'S METER AS NUMBERS (owner, 2026-12-23: "more animated motions and stuff"): how high each bar stands at a step.
// Pure: the page's loop (src/contact/mount.ts) hands in the step and how loud the page is, and draws what comes back.
import { mulberry32 } from '../lib/rng';
import { hashSlug } from '../project/dossier';

export const METER_BARS = 24;
/** Steps a second. */
export const METER_FPS = 12;
export const METER_SEED = hashSlug('uplink-revachol');

/** 0 to 1, the same for the same three numbers. */
function noise(seed: number, i: number, k: number): number {
  let h = (seed ^ Math.imul(i + 1, 0x9e3779b1) ^ Math.imul(k + 1, 0x85ebca6b)) >>> 0;
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
}

/** `n` levels, 0 to 7, at a step: a carrier wave walking along the bars with a slower one against it and a little seeded
 *  noise that is dealt again every third step. `push` (0 to 1: how loud the page is) raises them, each bar by its own
 *  share. Silent, no bar passes 5: a sound always has somewhere to go. `out` is filled when it is handed in. */
export function meterLevels(step: number, seed: number, n: number, push: number, out: Uint8Array = new Uint8Array(n)): Uint8Array {
  const p = Math.min(1, Math.max(0, push)), deal = Math.floor(step / 3);
  for (let i = 0; i < n; i++) {
    const carrier = 2.2 + 1.7 * Math.sin(i * 0.55 - step * 0.32) + 0.6 * Math.sin(i * 1.35 + step * 0.17);
    const v = Math.min(5, carrier + noise(seed, i, deal) * 1.2 - 0.6) + p * (2.5 + 3.5 * noise(seed, i, -7));
    out[i] = Math.round(Math.min(7, Math.max(0, v)));
  }
  return out;
}

/** The meter at rest (until it first comes into view): the seeded skyline the page has always had, on the eight levels. The same
 *  draws as before: the four that used to scatter the plus marks, then two a bar, the first its height. */
export function restLevels(n: number): Uint8Array {
  const rand = mulberry32(METER_SEED), out = new Uint8Array(n);
  for (let i = 0; i < 4; i++) rand();
  for (let i = 0; i < n; i++) {
    out[i] = Math.max(0, Math.round((0.12 + rand() * 0.5) * 8) - 1);
    rand();
  }
  return out;
}

/** A bar's height for a level, as a share of the meter: a level is one more of its eight lamps. */
export const meterScale = (level: number): number => (level + 1) / 8;
