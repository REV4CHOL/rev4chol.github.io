/** WHERE A SOUND STANDS, as numbers (owner, 2026-12-31: "the SFX entire design need to pay attention to spatial awareness. For example, when GOD's energy
 *  pulsing, if its on my left side and from a distance, then it should be appopriately designed. When I get closer, then the SFX get louder, like real
 *  environmental sound"). Four places: him, the hole, the line of letters that speaks, the house. Whatever belongs to one is played into it, and it goes
 *  with the picture: a sound under way comes nearer and passes by with what makes it (sound-strips.ts).
 *   - NEARER IS LOUDER AND CLEARER: the air takes the brightness first, so from afar only the low weight comes; behind the lens it is darker too.
 *   - WHAT IS UNDER 120 Hz HAS NO SIDE, as for our ears: it goes straight to the middle and is never lost.
 *   - THE OPEN SPACE: the farther off, the more of it is the great empty space round us and the less the thing itself.
 *  Pure: no Web Audio, no DOM. */
import type { Ear, Heard } from './heard';

/** What a place's strip is told. */
export interface Place {
  /** the way to it: right, up, and to us (as the listener of Web Audio has them), of length 1 */ x: number; y: number; z: number;
  /** how much of it, over and under 120 Hz */ level: number; low: number;
  /** where the air takes its brightness, Hz */ air: number;
  /** how much of it goes out into the open space, against what comes straight */ send: number;
  /** how much of its near layer: sparks and grain that only somebody close by hears */ close: number;
}
export const PLACES = ['him', 'hole', 'line', 'house'] as const;
export type Where = (typeof PLACES)[number];
export type Places = Record<Where, Place>;
const place = (): Place => ({ x: 0, y: 0, z: -1, level: 0, low: 0, air: OPEN, send: 0, close: 0 });
const OPEN = 18000;
export const newPlaces = (): Places => ({ him: place(), hole: place(), line: place(), house: place() });

const clamp = (v: number, a = 0, b = 1): number => Math.min(b, Math.max(a, v)), db = (v: number): number => Math.pow(10, v / 20);
const smooth = (v: number): number => { const t = clamp(v); return t * t * (3 - 2 * t); };
/** Hz between two ends, evenly to the ear */
const pitch = (lo: number, hi: number, t: number): number => lo * Math.pow(hi / lo, clamp(t));

/** A THING STANDS A LITTLE FARTHER TO ITS SIDE for the ears than for the lens: 30 degrees are heard as 41. Before, beside and behind us stay where they are.
 *  (The picture has him between 12 and 33 degrees to the left at the wide stops, and from there the two ears hardly part.) */
const APART = 0.22;
/** The way to it. `wide`: 1 where it stands; less, and it is drawn towards the middle: what we ride on is round us, not beside us. */
function way(to: Place, e: Ear, wide = 1): void {
  const flat = Math.hypot(e.pan, e.ahead), a = Math.atan2(e.pan, e.ahead), b = wide < 1 ? a : a + APART * Math.sin(2 * a);
  const x = Math.sin(b) * flat * wide, y = e.up * wide, z = -(Math.cos(b) * flat * wide + 1 - wide), l = Math.hypot(x, y, z);
  if (l < 1e-3) { to.x = to.y = 0; to.z = -1; return; }
  to.x = x / l; to.y = y / l; to.z = z / l;
}
/** HE: from as near as he comes to as far, dB. By the law of open air it is 17 from 80 dots to 560; a little more, so that it is felt. */
export const HIS_RANGE = 19.2, HIS_LOW = 18.6;

/** Writes where everything stands. `inside`: how much the lens is before a room (he and the hole go on outside, softly); `led`: how much of all of it the
 *  flight has left. Nothing is made here: it is asked for 15 to 30 times a second. */
export function placesOf(h: Heard, inside: number, led: number, to: Places): Places {
  const back = (e: Ear): number => clamp(-e.ahead);
  { // him
    const q = to.him, n = clamp(h.him.near), b = back(h.him), out = (1 - 0.5 * inside) * led;
    way(q, h.him);
    q.level = db(-HIS_RANGE * (1 - n)) * (1 - 0.3 * b) * out; q.low = db(-HIS_LOW * (1 - n)) * out;
    q.air = pitch(900, OPEN, Math.pow(n, 0.75)) * (1 - 0.6 * b);
    q.send = db(-28 + 20 * (1 - n));
    q.close = Math.pow(smooth((n - 0.35) / 0.55), 2);
  }
  { // the hole is endlessly far: it has a side and its air, and is as loud as we look into it
    const q = to.hole, face = clamp((h.hole.ahead + 1) / 2), out = (1 - 0.45 * inside) * led;
    way(q, h.hole);
    q.level = (0.24 + 0.76 * face * Math.sqrt(face)) * out; q.low = (0.5 + 0.5 * face) * out;
    q.air = pitch(420, OPEN, face * 1.08);
    q.send = db(-17);
  }
  { // the line that speaks rides to us out of the hole
    const q = to.line, n = clamp(h.line.near), b = back(h.line);
    way(q, h.line);
    q.level = db(-24 * (1 - n)) * (1 - 0.3 * b) * led; q.low = db(-18 * (1 - n)) * led;
    q.air = pitch(800, OPEN, Math.pow(n, 0.7)) * (1 - 0.6 * b);
    q.send = db(-19 + 11 * (1 - n));
  }
  { // the house and its city carry us: how loud each of them is, is the mix's own (sound-mix.ts)
    const q = to.house;
    way(q, h.house, 0.5);
    q.level = q.low = led; q.air = OPEN * (1 - 0.4 * back(h.house)); q.send = db(-30);
  }
  return to;
}

/* ------------------------------------------------------------------------------------------------- the open space -- */

/** how long it rings, s; in how many pieces it is handed over (sound-strips.ts, Space) */
export const RINGS = 4.2, PIECES = 3;
/** soft answers from far off: when, how strong, how long each, and how far to the right (-1 .. 1) */
const ANSWERS = [[0.29, 0.5, 0.05, -0.5], [0.53, 0.42, 0.07, 0.6], [0.88, 0.34, 0.09, -0.7], [1.35, 0.26, 0.12, 0.5], [2.02, 0.17, 0.16, -0.3]] as const;
/** THE OPEN SPACE'S OWN ANSWER to one clap, made here and not fetched: a vast place over clouds. Nothing close by throws anything back, so it comes up softly
 *  and late; a few far answers; then it dies away, darker and darker. Nothing in it repeats, so nothing in it rings like metal: it is all noise, another
 *  one for each ear, always the same (its dice have a seed). As loud as what goes in. A slice at a time, for moments the page has free. */
export function* makeSpace(left: Float32Array, right: Float32Array, rate: number): Generator<void, void> {
  const n = left.length, SLICE = 24576;
  for (const [k, out] of [left, right].entries()) {
    let dice = 0x2f6e2b1 + k * 0x51f15e, a = 0, b = 0, low = 0, sum = 0;
    for (let from = 0; from < n; from += SLICE) {
      const to = Math.min(n, from + SLICE);
      let soft = 0, loud = 0;
      for (let i = from; i < to; i++) {
        if ((i & 63) === 0) {
          // (sixty-fourths of its shape at a time: how loud, and how dark by now)
          const t = i / rate, end = clamp((RINGS - t) / 0.6);
          loud = t < 0.07 ? 0 : smooth((t - 0.07) / 0.2) * Math.exp((-6.9 * t) / 4.2) * 0.42;
          for (const [at, g, wide, side] of ANSWERS) { const u = (t - at) / wide; if (u > -3 && u < 3) loud += g * Math.exp(-0.5 * u * u) * (1 + (k ? side : -side)) * 0.7; }
          loud *= smooth(end);
          soft = 1 - Math.exp((-2 * Math.PI * (650 + 3400 * Math.exp(-1.5 * t))) / rate);
        }
        dice ^= dice << 13; dice ^= dice >>> 17; dice ^= dice << 5;
        a += soft * ((dice / 2147483648) * loud - a); b += soft * (a - b); low += 0.02 * (b - low);
        const v = b - low;
        out[i] = v; sum += v * v;
      }
      yield;
    }
    const k1 = 1 / Math.sqrt(sum || 1);
    for (let i = 0; i < n; i++) out[i] *= k1;
    yield;
  }
}
