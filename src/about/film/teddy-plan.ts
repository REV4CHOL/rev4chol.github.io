/** THE BEAR ON THE GOD'S METAL HEAD: where he is on its roof and what he does there, at any moment (owner, 2026-12-31: "I want my Teddy to be 2.5D, playing
 *  on GOD's atenna", then: "just to be clear, the bear is moving and playing at the BASE of the antenna, and GOD's metal head. Bear never play on the other
 *  head"). Pure; no DOM.
 *
 *  THE ROOF is the slab on the metal head. Its own two ways: `a` towards where his face looks, `l` along his shoulders; dots from the slab's middle. The
 *  mast stands towards one side of it. Most cameras look at the roof from a little below, and its edge then hides what stands far back on it: so what he
 *  does is tied to the train's lap, and he always plays at the edge the train sees; by the mast while the lens is as high as the roof is
 *  (from about 3 to 20 s of a lap). Where nobody can see him (21 to 31 s he is out at the left, 44 to 54 s the black head stands before him) he only gets
 *  from one place to the next. Three laps take turns, so that he is not found at the same thing each time round; no act comes twice running.
 *
 *  SIX OF HIS ACTS ARE FOR THIS ROOF ALONE (owner, 2026-12-31: "give the bear some 3 special cute animations inside About page", and then ticked all six): he catches a spark of the
 *  god, plays little god, flies a kite, hops as an astronaut, listens to the mast in his headphones, toasts a bit of cloud at the hole. What he has about him there reaches far out,
 *  up to a whole one of him to a side: so these he does at the edge, or OUT by the mast, a good way from it, never at its foot (`clear`). */
import { LAP_SECS } from './story';

/** how tall he sits, dots of the world; the mast is 74 with its lamp (owner, 2026-12-31, of three sizes on pictures: "A: Small"). The places and the times below
 *  are laid out for his step at this size */
export const TALL = 26;
/** ...and the same in his own dots */
export const SITS = 107;
/** his pictures a second, as on WORK */
export const RATE = 12;
export type At = readonly [a: number, l: number];
/** the slab, half its two sides; the mast's foot on it */
export const ROOF: At = [73.1, 50], MAST: At = [-7.6, 26.2];
/** the mast is a square post, this far from its middle to a side. HE NEVER GOES INTO IT (owner, 2026-12-31: "bruh I see in the picture my bear is clipping thru the damn
 *  antenna ... please dont let my bear no-clip pls"): his picture turns with whoever looks, so wherever he is, half of his width is free all round him (`clear`, held by the
 *  test at every picture of all laps). Beside it, before it, behind it; never through it, and nothing of him is painted over it from behind */
export const POST = 3.6;
export const clear = (at: At): number => Math.hypot(Math.max(0, Math.abs(at[0] - MAST[0]) - POST), Math.max(0, Math.abs(at[1] - MAST[1]) - POST));

export type Clip = 'waddle' | 'run' | 'down' | 'up' | 'peek' | 'wave' | 'roll' | 'doze' | 'reach' | 'giggle' | 'hug' | 'catch' | 'little' | 'kite' | 'moon' | 'music' | 'toast';
/** One thing he does: walking to a place by some corners, or an act of so many frames where he stands. */
interface Beat { clip: Clip; way?: readonly At[]; n?: number; toy?: true }
/** the frames of each act; how many of his dots a step's frame carries him (works/teddy/plan.ts, PACE) */
const LONG: Record<Clip, number> = { waddle: 10, run: 6, down: 6, up: 5, peek: 56, wave: 60, roll: 72, doze: 90, reach: 20, giggle: 24, hug: 48, catch: 96, little: 96, kite: 96, moon: 96, music: 96, toast: 96 };
/** the acts he does on his feet; for all the others he sits down */
export const STANDS: ReadonlySet<Clip> = new Set<Clip>(['reach', 'giggle', 'moon', 'kite']);
export const PACE: Partial<Record<Clip, number>> = { waddle: 2, run: 5 };
/** the round begins at this second of the lap: the film opens on it */
export const FROM = 55;
const act = (clip: Clip, more: Partial<Beat> = {}): Beat => ({ clip, ...more }), go = (clip: 'waddle' | 'run', ...way: At[]): Beat => ({ clip, way });
/** he sits down for it and gets up again */
const sits = (clip: Clip, more: Partial<Beat> = {}): Beat[] => [act('down'), act(clip, more), act('up')];
/** HIS PLACES. The lens goes round the mast once a lap, and in an act the mast is to be beside him, not straight behind his head, where it looks as if it grew out of him: so
 *  each place is a good way off the line from the mast to the lens while he is at it, and he crosses that line between two of them.
 *  The front edge, where the film opens on him from below, and farther along it, well away from the black head, on which he never plays; the edge behind, once before the lens
 *  has come round and once after; and by the mast's far side, where he is out of every lens while the black head goes by before him */
const START: At = [68.7, 26], FRONT: At = [68, -19.5], LEADS: At = [-64, -19], TRAILS: At = [-67, 16], AWAY: At = [-30, 32];
/** at the mast's foot, each with room for him all round: beside it as the train comes, and beyond it as it goes */
const BESIDE: At = [3, 13.5], BEYOND: At = [-22, 15];
/** by the mast for the wide acts: before it and past it, with twice that room and more */
const OUT1: At = [14, 0], OUT2: At = [-32, 8];
/** the way from one side of it to the other, behind it as the lens stands then; and back to the front */
const BEHIND: At = [-8, 11.5], HOME: readonly At[] = [[-25, 14], [-8, 9.5], [16, 6], START];
const bats = act('reach', { n: 40, toy: true }), hugs = sits('hug', { toy: true });
/** What he does in a lap, one after the other, by turns. (The last run takes what time is left.) */
const ROUNDS: readonly (readonly Beat[])[] = [
  [
    // a spark of the god falls to him as the film opens, and he lets it go again
    ...sits('catch'),
    // the train comes by as high as the roof is: long slow hops before the mast, and past it he plays little god
    go('run', OUT1), act('moon'), go('run', OUT2), ...sits('little'),
    // the back edge, after the train: the wind takes his kite, and him; then he hugs his little cube
    go('run', LEADS), act('kite'), go('run', TRAILS), ...hugs, bats, go('run', AWAY), go('run', ...HOME),
  ],
  [
    // a bit of cloud, toasted at the hole as it comes up behind him
    ...sits('toast'),
    // the mast in his headphones, and peek-a-boo past it
    go('run', OUT1), ...sits('music'), go('run', OUT2), ...sits('peek'), act('giggle'),
    go('run', LEADS), ...sits('wave'), go('run', TRAILS), ...sits('roll'), bats, act('giggle'), go('run', AWAY), go('run', ...HOME),
  ],
  [
    act('kite'), go('run', FRONT), bats,
    // he hugs his little cube by the mast, goes behind it, and out on its other side he sits down for a long nap at its foot
    go('run', [24, 4], BESIDE), ...hugs, go('waddle', BEHIND, BEYOND), ...sits('doze'), act('giggle'),
    go('run', LEADS), go('run', TRAILS), ...sits('little'), go('run', AWAY), go('run', ...HOME),
  ],
];
const steps = (from: At, way: readonly At[]): number => way.reduce<[number, At]>(([d, p], q) => [d + Math.hypot(q[0] - p[0], q[1] - p[1]), q], [0, from])[0];
export interface Timed extends Beat { at: number; long: number; from: At; to: At }
/** the rounds laid out in frames, each from its own beginning */
export const BEATS: readonly (readonly Timed[])[] = ROUNDS.map((round) => {
  const all: Timed[] = [];
  let at = 0, p = START;
  for (const b of round) {
    const long = b.way ? Math.round(steps(p, b.way) / (PACE[b.clip]! * (TALL / SITS))) : (b.n ?? LONG[b.clip]), to = b.way?.at(-1) ?? p;
    all.push({ ...b, at, long, from: p, to });
    at += long; p = to;
  }
  all[all.length - 1].long += LAP_SECS * RATE - at;
  return all;
});

export interface Scene {
  clip: Clip; /** which of its frames */ frame: number; at: At;
  /** which way he walks; null in an act: he turns to whoever looks */ heads: At | null;
  /** 0..1 of the act, and its little cube is there */ toy: number;
}
/** What he does when the train has ridden for `secs` seconds. (`size`: how tall he is; his feet never slide whatever it is.) */
export function sceneAt(secs: number, size = TALL): Scene {
  const laps = Math.floor((secs - FROM) / LAP_SECS), f = (secs - FROM - laps * LAP_SECS) * RATE, round = BEATS[((laps % BEATS.length) + BEATS.length) % BEATS.length];
  let b = round[0];
  for (const q of round) if (q.at <= f) b = q;
  const k = Math.min(Math.floor(f - b.at), Math.ceil(b.long) - 1);
  if (!b.way) return { clip: b.clip, frame: k % LONG[b.clip], at: b.to, heads: null, toy: b.toy ? Math.min(1, (f - b.at) / b.long) : -1 };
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
/** With MOTION OFF he sits and waves at the edge the train sees just there, or before the mast: one picture, no act in the middle of something. */
export function calmAt(secs: number): Scene {
  const t = ((secs % LAP_SECS) + LAP_SECS) % LAP_SECS, at: At = t < 3 || t > 60 ? FRONT : t < 12 ? BESIDE : t < 21 ? BEYOND : t < 31 ? LEADS : t < 48 ? TRAILS : START;
  return { clip: 'wave', frame: 20, at, heads: null, toy: -1 };
}

/** THE TURNS HE HAS (never from the side: owner, 2026-12-28, "Stop using the side angle in all animations"). `to`: the way to the lens on the roof. Walking he comes
 *  three-quarter towards us or goes three-quarter away, to the left or to the right; in an act he turns to whoever looks at him: no
 *  lens of the film ever stands behind him then. */
export interface Turn { back: boolean; flip: boolean }
export function turnOf(heads: At, to: At): Turn {
  const l = Math.hypot(...to) || 1, near = (heads[0] * to[0] + heads[1] * to[1]) / l, right = (heads[1] * to[0] - heads[0] * to[1]) / l;
  return { back: near < -0.2, flip: right < 0 };
}

/** ...AND HUGS: it comes to him out of nothing and goes back into it, held between his tummy and his paws, and sways as he does. Sizes of his own height: how high its middle
 *  is, how far before him, how large; `sway` in radians. His paws go round it: nothing on the roof is thin enough for so short arms. `u` 0..1 of the act. */
export const HELD = { y: 0.37, near: 0.18, big: 0.25 } as const;
export function heldAt(u: number): { big: number; sway: number } {
  const e = (a: number, b: number): number => { const q = Math.min(1, Math.max(0, (u - a) / (b - a))); return q * q * (3 - 2 * q); };
  return { big: e(0, 0.12) * (1 - e(0.9, 1)), sway: 0.5 + 0.14 * Math.sin(u * 4 * Math.PI) };
}

/** THE LITTLE CUBE HE BATS AT: it floats in over the roof's edge, he hops for it twice, and the second time it sails off. Sizes of his own height: across to his
 *  raised paw's side, up; and how far it has turned. `u` 0..1 of the act. */
export function toyAt(u: number): { x: number; y: number; turn: number; big: number } {
  const e = (a: number, b: number): number => { const q = Math.min(1, Math.max(0, (u - a) / (b - a))); return q * q * (3 - 2 * q); };
  const HIT = [15.5 / 40, 35.5 / 40], come = e(0, 0.26), up = u > HIT[0] ? Math.sin(Math.min(1, (u - HIT[0]) / 0.36) * Math.PI) : 0, off = u > HIT[1] ? (u - HIT[1]) / (1 - HIT[1]) : 0;
  return { x: 0.36 + 0.75 * (1 - come) + 0.12 * up + 0.9 * off, y: 1.06 + 0.5 * (1 - come) + 0.34 * up + 0.55 * off + 0.02 * Math.sin(u * 19), turn: u * 2.4 + (u > HIT[0] ? 5 * (u - HIT[0]) : 0) + 7 * off, big: Math.min(1, u * 9) * (1 - Math.max(0, off * 1.6 - 0.6)) };
}
