/** WHAT THE SOUND HEARS (owner, 2026-12-30: "this entire about section to have cinematic SFX Hollywood sound design, environmental
 *  too"): where things stand round the lens, as the stage last drew them. The stage owns one `Heard` and writes it anew at each
 *  frame (openEars, earAt, eclipseOf: nothing is made there); the sound (sound.ts) reads it about 15 times a second. Pure; no DOM. */

/** Where a thing stands round the lens as of the last frame. */
export interface Ear {
  /** -1 left .. 1 right */ pan: number;
  /** 1 dead ahead .. -1 behind */ ahead: number;
  /** 0 far .. 1 as near as it comes */ near: number;
}
export interface Heard {
  him: Ear; hole: Ear; house: Ear;
  /** the train's clock, s: a wheel meets a joint at every whole BEAT */ clock: number;
  /** 0..9 with fractions */ place: number;
  /** 0..1 how fast the camera goes */ rush: number;
  /** s since the press, or -1 */ flying: number;
  /** how lit each of the 14 rooms is */ rooms: readonly number[];
  /** 0..1 how much he stands before the hole */ eclipse: number;
  /** how many fronts of energy have set out through his black half so far (rig.ts) */ pulse: number;
  /** 0..1 how fast his head turns */ turning: number;
}
/** The joints of the rails are 31 dots apart and the train goes 50 a second; the second pair of wheels comes AXLE s later (handheld() in story.ts shakes to the same). */
export const BEAT = 31 / 50, AXLE = 0.13;

const ear = (): Ear => ({ pan: 0, ahead: 1, near: 0 });
/** What the stage fills. Before its first frame: the first stop, everything far. */
export const openEars = (): Heard => ({ him: ear(), hole: ear(), house: ear(), clock: 0, place: 0, rush: 0, flying: -1, rooms: [], eclipse: 0, pulse: 0, turning: 0 });

type Three = ArrayLike<number>;
const clamp = (v: number): number => Math.min(1, Math.max(0, v));

/** Writes where a thing `d` away from the lens stands, by the lens's own `right` and `fwd` (each of length 1). `d` need not be of length 1:
 *  how long it is says how near it is, by how often it halves between `far` (0) and `close` (1). */
export function earAt(to: Ear, d: Three, right: Three, fwd: Three, close: number, far: number): void {
  const l = Math.hypot(d[0], d[1], d[2]) || 1;
  to.pan = (d[0] * right[0] + d[1] * right[1] + d[2] * right[2]) / l;
  to.ahead = (d[0] * fwd[0] + d[1] * fwd[1] + d[2] * fwd[2]) / l;
  to.near = clamp(Math.log(far / l) / Math.log(far / close));
}

/** How much he stands before the hole: `d` the way to him, `hole` the way to it (length 1). His middle passes 7 degrees over it; it begins
 *  12 degrees before that, about 3 s of the train's ride, which is how long the swell of his eclipse takes to its height. */
export function eclipseOf(d: Three, hole: Three): number {
  const l = Math.hypot(d[0], d[1], d[2]) || 1, c = (d[0] * hole[0] + d[1] * hole[1] + d[2] * hole[2]) / l;
  const t = clamp((19 - (Math.acos(Math.min(1, Math.max(-1, c))) * 180) / Math.PI) / 12);
  return t * t * (3 - 2 * t);
}
