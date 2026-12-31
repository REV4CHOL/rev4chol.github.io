/** THE FILM'S PAGE AS NUMBERS: the frame's sizes in the window, the travel from stop to stop, a turn of the wheel, when a line
 *  is up, how large the photo is. Pure: nothing here knows the document. Everything is in the window's own px (the film
 *  stands outside the poster lock's zoom); `k` is that zoom, for what the header takes and for the least sizes, so that
 *  browser zoom changes nothing here either (lib/poster-lock.ts). */
import { STOPS } from './contract';

export const LAST = STOPS - 1;
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
/** how a leap sets out and comes to rest: the camera (story.ts) and what stands on the picture go by the same */
export const eased = (t: number): number => t * t * (3 - 2 * t);

/* ------------------------------------------------------------------------------------------------ the frame -- */

/** The stage sees the same height of the world in every window (stage.ts): its picture's shape as it was composed. */
const SHAPE = 16 / 9;
/** A subtitle's line, in ems of its size. */
export const SUB_LINE = 1.4;

/** How far down the header's shade reaches, in the poster's px (film.css, .nav::before). */
export const VEIL = 150;

export interface Frame {
  /** the picture is the whole window: its height, how much of that the header takes, and where the header's shade has run out:
   *  what is read stands under that, for the shade is over everything */
  h: number; head: number; top: number;
  /** the picture's own scale: 1 at 1920 x 1080 */
  u: number;
  /** the subtitle's size, the widest its lines may be, how far over the window's foot they end, and what two lines take from there up */
  sub: number; subW: number; foot: number; low: number;
  /** a phone's window, upright or on its side (framing.ts, phoneFrame): what its rounded ends take of either side, px, and how wide the photo is there, in the train's dots */
  phone?: { side: boolean; ends: number; dots: number };
}

/** What stands on a picture that is the whole window of w x h, under a header that takes `head` px (owner, 2026-12-30: "I
 *  prefer full screen, no black bar for the animation"). */
export function filmFrame(w: number, h: number, head: number, k = 1): Frame {
  // (a tall window shows as much of the height and less of the sides: what stands on the picture keeps to its width too)
  const u = Math.min(h / 1080, w / 1350), sub = clamp(30 * Math.min(w / 1920, h / 1080), 19 * k, 42);
  const foot = Math.round(Math.max(88 * u, 74 * k));
  return { h, head: Math.min(head, 0.3 * h), top: Math.min(Math.max(head, VEIL * k), 0.3 * h), u, sub, subW: Math.min(w * 0.9, sub * 42), foot, low: foot + 2 * SUB_LINE * sub };
}

/* ----------------------------------------------------------------------------------------------- the travel -- */

/** The camera's way (owner, 2026-12-30: "Clicking auto travel the camera to the next point where text appear"). `at` is the
 *  story's place, whole at a stop, `to` the stop it goes to. `v` is how fast it goes, 1 being the way's own time; the camera
 *  eases itself out of a stop and into the next (story.ts), so the place moves evenly. */
export interface Way { at: number; to: number; v: number; fast: boolean; leap: Leap | null }
/** STRAIGHT THERE (owner, 2026-12-31: "Whenever the user press a button to go back to a specific scene, just bring the camera
 *  straight to that scene, no need to go through each scene in backward fashion again"). Only the way ON, from a stop to the
 *  next one, is the film's own; every other is a leap: `t` 0..1 of it in `secs`, past no other scene. The way it was on, `from`,
 *  runs on underneath and is left bit by bit, so that a leap in mid-way is no jolt. `at` is beside the stop it goes to. */
export interface Leap { from: Way; t: number; secs: number }
/** A click under way: about three times as fast, to the same stop. */
export const HURRY = 3;
/** How fast the speed itself changes, 1/s: a hurry is no jolt. */
const PULL = 6;
/** The longest a frame may count for, s: after a hold-up the camera goes on from where it was seen last. */
export const LONGEST = 0.1;

export const still = (n: number): Way => ({ at: clamp(Math.round(n), 0, LAST), to: clamp(Math.round(n), 0, LAST), v: 0, fast: false, leap: null });
export const resting = (w: Way): boolean => w.at === w.to;

/** Sets out for stop `n`, straight there in `secs` where the film has no way of its own. The stop it goes to already is a hurry. */
export function setOut(w: Way, n: number, secs = 2.4): Way {
  const to = clamp(Math.round(n), 0, LAST);
  if (to === w.to) return hurry(w);
  if (resting(w) && to === w.at + 1) return { at: w.at, to, v: 1, fast: false, leap: null };
  return { at: to + (to < w.to ? 1 : -1), to, v: 1, fast: false, leap: { from: w, t: 0, secs } };
}
/** where the way began, as the sound counts it */
export const leftAt = (w: Way): number => (w.leap ? w.leap.from.at : w.at);
export const hurry = (w: Way): Way => (resting(w) || w.fast ? w : { ...w, fast: true });

/** `dt` seconds on. `secs` says how long the film's own way between two neighbouring stops takes. */
export function advance(w: Way, dt: number, secs: (from: number, to: number) => number): Way {
  if (resting(w)) return w;
  const goal = w.fast ? HURRY : 1, off = goal - w.v, ramp = Math.min(dt, Math.abs(off) / PULL), v = ramp < dt ? goal : w.v + Math.sign(off) * PULL * dt;
  // (the way gone in this time: evenly up to the new speed, then at it)
  const gone = ((w.v + v) / 2) * ramp + v * (dt - ramp), dir = Math.sign(w.to - w.at), leap = w.leap;
  const t = leap ? leap.t + gone / leap.secs : 1 - (w.to - w.at) + gone / secs(w.to - 1, w.to);
  // (a hair short is there: sums of small steps)
  if (t >= 1 - 1e-9) return still(w.to);
  return { ...w, v, at: w.to - dir * (1 - t), leap: leap && { ...leap, t, from: advance(leap.from, dt, secs) } };
}

/** How long it still takes, s: the sound of a move must land as the camera does. */
export function secsLeft(w: Way, secs: (from: number, to: number) => number): number {
  let t = 0;
  for (; !resting(w) && t < 60; t += 1 / 30) w = advance(w, 1 / 30, secs);
  return t;
}

/** Clicks come in rows from one in a hurry, and the last of a row may land just after the camera does: for this long, ms, at a stop
 *  it has travelled to, a click is still the hurry's. Nobody has read anything yet. */
export const SOON = 450;

/** The stop whose words are up, or -1: they come as the camera comes to rest there, and go as it sets out for another. */
const COMES = 0.08;
export const wordsAt = (w: Way): number => (Math.abs(w.to - w.at) <= COMES ? w.to : -1);

/* ------------------------------------------------------------------------------------- the visitor's hands -- */

export type Ask = 'on' | 'back' | 'first' | 'last';
/** What a key asks of the film, or null for one that is not the film's. */
export function asked(key: string, shift: boolean): Ask | null {
  if (key === ' ') return shift ? 'back' : 'on';
  if (shift) return null;
  if (key === 'Enter' || key === 'ArrowDown' || key === 'ArrowRight' || key === 'PageDown') return 'on';
  if (key === 'ArrowUp' || key === 'ArrowLeft' || key === 'PageUp') return 'back';
  return key === 'Home' ? 'first' : key === 'End' ? 'last' : null;
}
/** The stop that is asked for. On the way, the way's own direction is its own stop (a hurry: no text is ever skipped), and
 *  the other is the stop it has just left, which after a leap may be far. */
export function stopFor(ask: Ask, w: Way): number {
  if (ask === 'first' || ask === 'last') return ask === 'first' ? 0 : LAST;
  const dir = ask === 'on' ? 1 : -1;
  if (resting(w)) return clamp(w.to + dir, 0, LAST);
  return Math.sign(w.to - w.at) === dir ? w.to : w.leap ? w.leap.from.to : w.to - 1;
}

/** ONE TURN OF THE WHEEL IS ONE STOP. Its steps, however small, are one turn until the wheel has stood still for WHEEL_REST ms;
 *  a turn that has moved the film, or was made while it travelled, is spent. */
export interface Wheel { at: number; began: number; sum: number; spent: boolean }
export const WHEEL_REST = 220, WHEEL_STEP = 40;
export const WHEEL: Wheel = { at: -Infinity, began: -Infinity, sum: 0, spent: false };
export function turnWheel(w: Wheel, now: number, by: number, travelling: boolean): { wheel: Wheel; go: -1 | 0 | 1 } {
  const fresh = now - w.at > WHEEL_REST, sum = (fresh || Math.sign(by) !== Math.sign(w.sum) ? 0 : w.sum) + by;
  const spent = travelling || (!fresh && w.spent), go = !spent && Math.abs(sum) >= WHEEL_STEP ? (sum > 0 ? 1 : -1) : 0;
  return { wheel: { at: now, began: fresh ? now : w.began, sum, spent: spent || go !== 0 }, go };
}

/** WHEN THE CUE COMES at a stop, ms after the camera has come to rest: at the start soon and in words, until the visitor has
 *  travelled once; after that only for one who has stood a while, and the sign alone. Never at the last stop: the signal has it. */
export function cueAfter(stop: number, travelled: boolean): { ms: number; words: boolean } | null {
  if (stop === LAST) return null;
  return stop === 0 && !travelled ? { ms: 1200, words: true } : { ms: 5000, words: false };
}

/* ------------------------------------------------------------------------------------------ the stop kept -- */

const KEY = 'rvlStop';
/** The stop a history entry holds, so that a reload, or Back to it, opens the film where it was; null in a new one. */
export function stopIn(state: unknown): number | null {
  const n = state && typeof state === 'object' ? (state as Record<string, unknown>)[KEY] : null;
  return typeof n === 'number' && Number.isInteger(n) && n >= 0 && n <= LAST ? n : null;
}
/** The entry's state with the stop written in, beside what it held. */
export const withStop = (state: unknown, n: number): Record<string, unknown> => ({ ...(state && typeof state === 'object' ? (state as Record<string, unknown>) : {}), [KEY]: n });

/* ------------------------------------------------------------------------------------------------ the words -- */

/** ABOUT's paragraphs as `n` lines, one to a stop: the longest that holds more than one sentence is parted after its first,
 *  until there are enough; too many run together at the end. */
export function bioLines(bio: readonly string[], n = 4): string[] {
  const out = bio.map((p) => p.trim()).filter(Boolean);
  const cut = /[.!?]\s+(?=\S)/;
  while (out.length && out.length < n) {
    const i = out.reduce((a, p, j) => (cut.test(p) && (a < 0 || p.length > out[a].length) ? j : a), -1);
    if (i < 0) break;
    const at = cut.exec(out[i])!.index + 1;
    out.splice(i, 1, out[i].slice(0, at), out[i].slice(at).trim());
  }
  while (out.length > n) out.splice(n - 1, 2, `${out[n - 1]} ${out[n]}`);
  return out;
}

/* ------------------------------------------------------------------------------------------- the two holograms -- */

/** The photo's width in the train's dots, its widest at 1920, the room its brackets take round it. */
export const FACE_DOTS = 30, FACE_MOST = 250, FACE_EDGE = 14;
/** How wide the photo is (its height is 5/4 of it): as the building's distance has it (`k` px a dot), never so tall that its
 *  brackets reach into the header: `room` is what there is from the header down to its foot. */
export function faceWidth(k: number, room: number, u: number, dots = FACE_DOTS): number {
  return Math.max(0, Math.min(dots * k, FACE_MOST * u, (room - (FACE_EDGE + 4) * u) / 1.25));
}

/** Where the photo hangs from the mark over the roof, dots to the right and down, and what of it stands there: its middle (0), or its
 *  right edge (-1): at the first two stops it ends where the sign's first letter begins, however large it is. (It is dark between
 *  these stops, so it is never seen to go from one to the next.) */
export const faceShift = (place: number): readonly [number, number, number] => (place < 3 ? [-8.8, 7.6, -1] : place < 7 ? [15.4, -2.4, 0] : [-0.8, 0, 0]);
/** The same on any way: on a leap from one scene that has the photo to another it glides from its one place to the other. */
export function shiftOn(w: Way, shift = faceShift): readonly [number, number, number] {
  if (!w.leap) return shift(w.at);
  const a = shiftOn(w.leap.from, shift), b = shift(w.to), k = eased(w.leap.t);
  return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
}

/** The photo's foot, and the lowest it may be: it comes to rest there softly, over the last `soft` px, so that it still sways a little with its roof. */
export function footRests(foot: number, low: number, soft: number): number {
  const near = Math.max(0, 1 - Math.abs(foot - low) / soft);
  return Math.min(foot, low) - near * near * soft / 4;
}

/** THE BOARD (INITIATE CONTACT?) against its first size (owner, 2026-12-31: "The initiate contact board must be smaller"): its words, its room (film.css, --b) and its hand. */
export const BOARD = 0.65;
/** The words' size, px: as the building's distance has it, within a tenth of that size. */
export function signalSize(k: number, u: number): number {
  return BOARD * clamp(9.2 * k, 84 * u, 100 * u);
}

/** The photo's and the signal's laid-out size, px: the one they have while the wanted one stays near it (the rest is a scale,
 *  so a sway lays nothing out again); 0 lays anew. The photo's is laid larger than wanted, so that it stays sharp. */
export const FACE_SLACK = 0.12, FACE_AHEAD = 1.1, SIGNAL_SLACK = 1.5;
export const faceLaid = (laid: number, w: number): number => (laid && Math.abs(w / laid - 1) <= FACE_SLACK ? laid : Math.ceil(w * FACE_AHEAD));
export const signalLaid = (laid: number, s: number): number => (laid && Math.abs(s - laid) <= SIGNAL_SLACK ? laid : Math.round(s));

/** Kept inside `lo..hi` with half its length on either side; the middle where it cannot fit. */
export function within(mid: number, half: number, lo: number, hi: number): number {
  return hi - lo < 2 * half ? (lo + hi) / 2 : clamp(mid, lo + half, hi - half);
}

export interface Rect { l: number; t: number; r: number; b: number }
/** Where a place of the composed picture (0..1 across and down) stands in a window of w x h: the height is all there, the
 *  sides are cut or there is more of them. */
export const onPicture = (x: number, y: number, w: number, h: number): [number, number] => [w / 2 + (x - 0.5) * SHAPE * h, y * h];

/** The beam's far end: the two corners of `q` that hold the whole of it between them, seen from the projector. */
export function beamEnds(x: number, y: number, q: Rect): [number, number, number, number] {
  const cx = (q.l + q.r) / 2 - x, cy = (q.t + q.b) / 2 - y;
  let a = 0, b = 0, A = [q.l, q.b], B = [q.r, q.b];
  for (const c of [[q.l, q.t], [q.r, q.t], [q.r, q.b], [q.l, q.b]]) {
    const dx = c[0] - x, dy = c[1] - y, turn = Math.atan2(cx * dy - cy * dx, cx * dx + cy * dy);
    if (turn < a) { a = turn; A = c; }
    if (turn > b) { b = turn; B = c; }
  }
  return [A[0], A[1], B[0], B[1]];
}
