/** THE FILM'S PAGE AS NUMBERS: the frame's place in the window, the scroll as the story's place, the spring the camera
 *  follows it by, when a line is up, how large the photo is. Pure: nothing here knows the document. Everything is in the
 *  window's own px (the film stands outside the poster lock's zoom); `k` is that zoom, for what the header takes and
 *  for the least sizes, so that browser zoom changes nothing here either (lib/poster-lock.ts). */
import { STOPS } from './contract';

export const LAST = STOPS - 1;
/** The picture as it was designed, px: every size on it is given for this one. */
const PIC_W = 1920, PIC_H = 804;
const RATIO = 2.39;
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

/* ------------------------------------------------------------------------------------------------ the frame -- */

/** A subtitle's line, and the air over and under its lines, in ems of its size. */
export const SUB_LINE = 1.42;
const SUB_AIR = 0.55;
/** The longest line of the four in ems of this face, with the room a balanced break wants. */
const SUB_LONG = 74;

export interface Frame {
  /** the picture's top and height; it is as wide as the window */
  y: number; h: number;
  /** the picture's own scale: 1 at 1920 x 804 */
  u: number;
  /** the subtitle's size and the widest its lines may be */
  sub: number; subW: number;
  /** the facts' own scale, never too small to read, and how far left that takes them, px: they stay in the hole's black */
  facts: number; back: number;
}

/** Where the picture stands in a window of w x h: 2.39 to 1 across it, black over and under it. The header stands in the
 *  upper bar (`head`: what it takes), the subtitle in the lower one, and neither bar is ever less than its words need: a
 *  very wide, short window gets a wider picture. A narrow, tall one keeps 46 % of its height for it: its sides are cut. */
export function filmFrame(w: number, h: number, head: number, k = 1): Frame {
  const sub = clamp(27 * Math.min(w / 1920, h / 1080), 17 * k, 36), subW = Math.min(w * 0.88, sub * 46);
  const foot = Math.max(2, Math.ceil((SUB_LONG * sub) / subW)) * SUB_LINE * sub + 2 * SUB_AIR * sub;
  const most = Math.max(120, h - head - foot);
  const H = Math.round(Math.min(Math.max(w / RATIO, 0.46 * h), most));
  const y = Math.round(clamp((h - H) / 2, Math.min(head, h - H), Math.max(head, h - foot - H)));
  const u = Math.min(w / PIC_W, H / PIC_H), facts = Math.max(u, 0.64 * k);
  return { y, h: H, u, sub, subW, facts, back: Math.max(0, facts - H / PIC_H) * 260 };
}

/* ----------------------------------------------------------------------------------------------- the scroll -- */

/** The share of the way from stop to stop that is rest, half of it at either end. */
export const REST = 0.4;

/** The story's place for a scroll of `r` stops: whole at a stop and round it, and an even way between two rests (the camera
 *  eases it: story.ts). */
export function placeOf(r: number): number {
  const c = clamp(r, 0, LAST), n = Math.floor(c);
  return n + clamp((c - n - REST / 2) / (1 - REST), 0, 1);
}

/** The scroll as stops: `y` of the `max` px the page can scroll. */
export const stopsAt = (y: number, max: number): number => (max > 0 ? clamp((y / max) * LAST, 0, LAST) : 0);
/** And back: where stop `n` stands. */
export const scrollOf = (n: number, max: number): number => (clamp(n, 0, LAST) / LAST) * max;

/** The stop a key goes to from a scroll of `r` stops, or null for a key that is not the film's. From between two stops an
 *  arrow first goes to the one that lies its way. */
export function keyStop(key: string, shift: boolean, r: number): number | null {
  const near = Math.round(r), off = REST / 2;
  const on = clamp(r < near - off ? near : near + 1, 0, LAST), back = clamp(r > near + off ? near : near - 1, 0, LAST);
  if (key === ' ') return shift ? back : on;
  if (shift) return null;
  if (key === 'ArrowDown' || key === 'ArrowRight' || key === 'PageDown') return on;
  if (key === 'ArrowUp' || key === 'ArrowLeft' || key === 'PageUp') return back;
  return key === 'Home' ? 0 : key === 'End' ? LAST : null;
}

/* ----------------------------------------------------------------------------------------------- the camera -- */

export interface Motion { x: number; v: number }
/** How stiff the camera's spring is, 1/s: a stop's way is done in a little over a second. */
export const STIFF = 4.6;
/** One step of `dt` seconds of a critically damped spring towards `to`, worked out whole: the same path at any frame rate,
 *  and no step, however long, goes past its end. */
export function follow(m: Motion, to: number, dt: number, w = STIFF): Motion {
  const d = m.x - to, b = m.v + w * d, e = Math.exp(-w * dt);
  const x = to + (d + b * dt) * e, v = (m.v - w * b * dt) * e;
  return Math.abs(x - to) < 1e-3 && Math.abs(v) < 6e-3 ? { x: to, v: 0 } : { x, v };
}

/** The stop whose words are up, or -1, for a scroll of `r` stops and the camera at `place`. They come as the camera comes to
 *  rest, and go as it sets out: at 3 % of the way it has eased through 3 thousandths of its move (story.ts). */
export function wordsAt(r: number, place: number): number {
  const n = Math.round(place), off = place - n, to = placeOf(r) - n;
  return Math.abs(off) <= (off * to > 0 ? 0.03 : 0.08) ? n : -1;
}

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
 *  brackets leave the picture's top, its foot at `foot`. */
export function faceWidth(k: number, foot: number, u: number): number {
  return Math.max(0, Math.min(FACE_DOTS * k, FACE_MOST * u, (foot - (FACE_EDGE + 4) * u) / 1.25));
}

/** Where the photo hangs from the mark over the roof, dots to the right and down: beside the sign, clear of his eye, and with
 *  the room over it that its size wants. (It is dark between these stops, so it is never seen to go from one to the next.) */
export const faceShift = (place: number): readonly [number, number] => (place < 3 ? [-17.5, 8.7] : place < 7 ? [15.4, -2.4] : [-0.8, 0]);

/** The words' size, px: as the building's distance has it, within a tenth of its size in the approved still. */
export function signalSize(k: number, u: number): number {
  return clamp(9.2 * k, 84 * u, 100 * u);
}

/** Kept inside `lo..hi` with half its length on either side; the middle where it cannot fit. */
export function within(mid: number, half: number, lo: number, hi: number): number {
  return hi - lo < 2 * half ? (lo + hi) / 2 : clamp(mid, lo + half, hi - half);
}

export interface Rect { l: number; t: number; r: number; b: number }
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
