/** WHAT THE SOUND HEARS (owner, 2026-12-30: "this entire about section to have cinematic SFX Hollywood sound design, environmental
 *  too"): where things stand round the lens, as the stage last drew them. The stage owns one `Heard` and writes it anew at each
 *  frame (openEars, earAt, eclipseOf: nothing is made there); the sound (sound.ts) reads it about 15 times a second. Pure; no DOM. */

/** Where a thing stands round the lens as of the last frame. */
export interface Ear {
  /** -1 left .. 1 right */ pan: number;
  /** 1 dead ahead .. -1 behind */ ahead: number;
  /** 1 overhead .. -1 under us */ up: number;
  /** 0 far .. 1 as near as it comes */ near: number;
}
/** One turn of his head: from which moment of the train's clock to which it is seen to move, and how fast it goes at its fastest, 0..1 (his-moves.ts). */
export interface Turn { from: number; to: number; might: number }
/** What the facts' letters do (facts-ride.ts): all of their sounds are timed by it. */
export interface Lines {
  /** s since they were called, or -1 */ u: number;
  /** how far they are out again, 0..1 */ q: number;
  many: number;
  /** a line: 1 where it stands in the open, less while it comes, goes, leaps or is behind him */ near: ArrayLike<number>;
  /** how far his face still has to go until they are half-way over his head, radians; NaN: no leap is coming */ over: number;
}
export interface Heard {
  him: Ear; hole: Ear; house: Ear;
  /** where the line that speaks stands: the one that comes next to its place; all of them once they stand */ line: Ear;
  facts: Lines;
  /** the turns of his head that are under way or coming, for a few s ahead */ turns: readonly Turn[];
  /** the train's clock, s: a wheel meets a joint at every whole BEAT */ clock: number;
  /** 0..9 with fractions */ place: number;
  /** 0..1 how fast the camera goes */ rush: number;
  /** s since the press, or -1 */ flying: number;
  /** how lit each of the 14 rooms is */ rooms: readonly number[];
  /** 0..1 how much he stands before the hole */ eclipse: number;
  /** 0..1 how fast his head turns */ turning: number;
}
/** The joints of the rails are 31 dots apart and the train goes 50 a second; the second pair of wheels comes AXLE s later (handheld() in story.ts shakes to the same). */
export const BEAT = 31 / 50, AXLE = 0.13;

const ear = (): Ear => ({ pan: 0, ahead: 1, up: 0, near: 0 });
/** What the stage fills. Before its first frame: the first stop, everything far. */
export const openEars = (): Heard => ({ him: ear(), hole: ear(), house: ear(), line: ear(), facts: { u: -1, q: 0, many: 0, near: [], over: NaN }, turns: [], clock: 0, place: 0, rush: 0, flying: -1, rooms: [], eclipse: 0, turning: 0 });

type Three = ArrayLike<number>;
const clamp = (v: number): number => Math.min(1, Math.max(0, v));

const OVER_US: Three = [0, 1, 0];
/** Writes where a thing `d` away from the lens stands, by the lens's own `right`, `fwd` and `up` (each of length 1). How far off it is, `off` (the
 *  length of `d`, where nothing else is said), says how near it is: by how often that halves between `far` (0) and `close` (1). */
export function earAt(to: Ear, d: Three, right: Three, fwd: Three, close: number, far: number, up: Three = OVER_US, off = 0): void {
  const l = Math.hypot(d[0], d[1], d[2]) || 1;
  to.pan = (d[0] * right[0] + d[1] * right[1] + d[2] * right[2]) / l;
  to.ahead = (d[0] * fwd[0] + d[1] * fwd[1] + d[2] * fwd[2]) / l;
  to.up = (d[0] * up[0] + d[1] * up[1] + d[2] * up[2]) / l;
  to.near = clamp(Math.log(far / (off || l)) / Math.log(far / close));
}

/** HOW FAR OFF HE IS is how far off the nearest of him is, not his middle: he is 500 dots across, and his middle is never even twice as far as at its
 *  nearest (377 to 793 dots over a lap), while the nearest of his body goes from about 50 to 530, as a mountain does for whoever drives past it.
 *  `body`: a middle and a half width for each of his blocks. */
export function nearestOf(body: Float32Array, eye: Three): number {
  let n = Infinity;
  for (let i = 0; i < body.length; i += 4) n = Math.min(n, Math.hypot(body[i] - eye[0], body[i + 1] - eye[1], body[i + 2] - eye[2]) - body[i + 3]);
  return Math.max(1, n);
}
/** as near as he comes is this near, and as far this far, dots */
export const HIS_CLOSE = 80, HIS_FAR = 560;

/** How much he stands before the hole: `d` the way to him, `hole` the way to it (length 1). His middle passes 7 degrees over it; it begins
 *  12 degrees before that, about 3 s of the train's ride, which is how long the swell of his eclipse takes to its height. */
export function eclipseOf(d: Three, hole: Three): number {
  const l = Math.hypot(d[0], d[1], d[2]) || 1, c = (d[0] * hole[0] + d[1] * hole[1] + d[2] * hole[2]) / l;
  const t = clamp((19 - (Math.acos(Math.min(1, Math.max(-1, c))) * 180) / Math.PI) / 12);
  return t * t * (3 - 2 * t);
}
