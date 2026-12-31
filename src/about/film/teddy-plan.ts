/** THE BEAR ON THE GOD'S METAL HEAD: where he is on its roof and what he does there, at any moment (owner, 2026-12-31: "I want my Teddy to be 2.5D, playing
 *  on GOD's atenna", then: "just to be clear, the bear is moving and playing at the BASE of the antenna, and GOD's metal head. Bear never play on the other
 *  head"). Pure; no DOM.
 *
 *  THE ROOF is the slab on the metal head. Its own two ways: `a` towards where his face looks, `l` along his shoulders; dots from the slab's middle. The
 *  mast stands towards one side of it. Most cameras look at the roof from a little below, and its edge then hides what stands far back on it: so what he
 *  does is tied to the train's lap, and he always plays at the edge the train sees; close to the mast's foot while the lens is as high as the roof is
 *  (from about 4 to 25 s of a lap). Three quiet rounds of about 22 s make a lap, and no act comes twice running. */
import { LAP_SECS } from './story';

/** how tall he sits, dots of the world (the mast is 74 with its lamp). ONE NUMBER: all else follows it */
export const TALL = 38;
/** ...and the same in his own dots */
export const SITS = 107;
/** his pictures a second, as on WORK */
export const RATE = 12;
export type At = readonly [a: number, l: number];
/** the slab, half its two sides; the mast's foot on it */
export const ROOF: At = [73.1, 50], MAST: At = [-7.6, 26.2];

export type Clip = 'waddle' | 'run' | 'down' | 'up' | 'peek' | 'wave' | 'roll' | 'doze' | 'reach' | 'giggle' | 'hug';
/** One thing he does: walking to a place by some corners, or an act of so many frames where he stands. `skip` leaves frames of the act out */
interface Beat { clip: Clip; way?: readonly At[]; n?: number; skip?: readonly [from: number, by: number]; toy?: true }
/** the frames of each act; how many of his dots a step's frame carries him (works/teddy/plan.ts, PACE) */
const LONG: Record<Clip, number> = { waddle: 10, run: 6, down: 6, up: 5, peek: 56, wave: 60, roll: 72, doze: 90, reach: 20, giggle: 24, hug: 48 };
export const PACE: Partial<Record<Clip, number>> = { waddle: 2, run: 5 };
/** the round begins at this second of the lap: the film opens on it */
export const FROM = 55;
/** What he does in a lap of the train, one after the other. (The last run takes what time is left.) */
const ROUND: readonly Beat[] = [
  // at the front edge, as the film opens on him from below: well away from the other head; he waves as the hole comes up behind him
  { clip: 'reach', n: 40, toy: true }, { clip: 'waddle', way: [[64, 0]] }, { clip: 'down' }, { clip: 'wave' }, { clip: 'up' },
  // the train comes by as high as the roof: at the mast's foot
  { clip: 'run', way: [[18, 4], [-3.5, 12.3]] }, { clip: 'down' }, { clip: 'peek' }, { clip: 'up' },
  { clip: 'waddle', way: [[-22, 20], [-20, 36]] }, { clip: 'waddle', way: [[-1, 21]] }, { clip: 'down' }, { clip: 'hug' }, { clip: 'up' },
  { clip: 'waddle', way: [[-17, 33]] }, { clip: 'down' }, { clip: 'doze', skip: [30, 36] }, { clip: 'up' },
  // behind him: along the back edge, after the train
  { clip: 'run', way: [[-64, 12]] }, { clip: 'giggle' }, { clip: 'waddle', way: [[-64, -22]] }, { clip: 'reach', n: 40, toy: true },
  { clip: 'run', way: [[-22, -42]] }, { clip: 'down' }, { clip: 'roll' }, { clip: 'up' }, { clip: 'run', way: [[58, -36]] },
];
const START: At = [58, -36];
const steps = (from: At, way: readonly At[]): number => way.reduce<[number, At]>(([d, p], q) => [d + Math.hypot(q[0] - p[0], q[1] - p[1]), q], [0, from])[0];
export interface Timed extends Beat { at: number; long: number; from: At; to: At }
/** the round laid out in frames, from its own beginning */
export const BEATS: readonly Timed[] = (() => {
  const dot = TALL / SITS, all: Timed[] = [], lap = LAP_SECS * RATE;
  let at = 0, p = START;
  for (const b of ROUND) {
    const long = b.way ? Math.round(steps(p, b.way) / (PACE[b.clip]! * dot)) : (b.n ?? LONG[b.clip] - (b.skip?.[1] ?? 0)), to = b.way?.at(-1) ?? p;
    all.push({ ...b, at, long, from: p, to });
    at += long; p = to;
  }
  all[all.length - 1].long += lap - at;
  return all;
})();

export interface Scene {
  clip: Clip; /** which of its frames */ frame: number; at: At;
  /** which way he walks; null in an act: he turns to whoever looks */ heads: At | null;
  /** 0..1 of the act, and its little cube is there */ toy: number;
}
/** What he does when the train has ridden `lap` seconds of its lap. (`size`: how tall he is; his feet never slide whatever it is.) */
export function sceneAt(lap: number, size = TALL): Scene {
  const f = ((((lap - FROM) % LAP_SECS) + LAP_SECS) % LAP_SECS) * RATE;
  let b = BEATS[0];
  for (const q of BEATS) if (q.at <= f) b = q;
  const k = Math.min(Math.floor(f - b.at), Math.ceil(b.long) - 1);
  if (!b.way) { const n = k % LONG[b.clip]; return { clip: b.clip, frame: b.skip && n >= b.skip[0] ? n + b.skip[1] : n, at: b.to, heads: null, toy: b.toy ? Math.min(1, (f - b.at) / b.long) : -1 }; }
  // (he goes by whole pictures, as he does on WORK: a step and its place are one)
  let gone = (steps(b.from, b.way) * (k + 1)) / Math.ceil(b.long), p = b.from;
  const frame = Math.floor(gone / (PACE[b.clip]! * (size / SITS))) % LONG[b.clip];
  for (const q of b.way) {
    const d = Math.hypot(q[0] - p[0], q[1] - p[1]);
    if (gone <= d || q === b.way.at(-1)) { const u = d ? Math.min(1, gone / d) : 1; return { clip: b.clip, frame, at: [p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u], heads: [(q[0] - p[0]) / (d || 1), (q[1] - p[1]) / (d || 1)], toy: -1 }; }
    gone -= d; p = q;
  }
  return { clip: b.clip, frame, at: b.to, heads: null, toy: -1 };
}
/** With MOTION OFF he sits and waves where the train is just now: one picture, no act in the middle of something. */
export const calmAt = (lap: number): Scene => { const s = sceneAt(lap); return { clip: 'wave', frame: 20, at: s.at, heads: null, toy: -1 }; };

/** THE TURNS HE HAS (never from the side: owner, 2026-12-28, "Stop using the side angle in all animations"). `to`: the way to the lens on the roof. Walking he comes
 *  three-quarter towards us or goes three-quarter away, to the left or to the right; in an act he faces the train, and one who looks at him from
 *  behind sees his back. */
export interface Turn { back: boolean; flip: boolean }
export function turnOf(heads: At, to: At): Turn {
  const l = Math.hypot(...to) || 1, near = (heads[0] * to[0] + heads[1] * to[1]) / l, right = (heads[1] * to[0] - heads[0] * to[1]) / l;
  return { back: near < -0.2, flip: right < 0 };
}

/** THE LITTLE CUBE HE BATS AT: it floats in over the roof's edge, he hops for it twice, and the second time it sails off. Sizes of his own height: across to his
 *  raised paw's side, up; and how far it has turned. `u` 0..1 of the act. */
export function toyAt(u: number): { x: number; y: number; turn: number; big: number } {
  const e = (a: number, b: number): number => { const q = Math.min(1, Math.max(0, (u - a) / (b - a))); return q * q * (3 - 2 * q); };
  const HIT = [15.5 / 40, 35.5 / 40], come = e(0, 0.26), up = u > HIT[0] ? Math.sin(Math.min(1, (u - HIT[0]) / 0.36) * Math.PI) : 0, off = u > HIT[1] ? (u - HIT[1]) / (1 - HIT[1]) : 0;
  return { x: 0.36 + 0.75 * (1 - come) + 0.12 * up + 0.9 * off, y: 1.06 + 0.5 * (1 - come) + 0.34 * up + 0.55 * off + 0.02 * Math.sin(u * 19), turn: u * 2.4 + (u > HIT[0] ? 5 * (u - HIT[0]) : 0) + 7 * off, big: Math.min(1, u * 9) * (1 - Math.max(0, off * 1.6 - 0.6)) };
}
