/** THE FILM FRAMED FOR A TABLET (owner, 2026-12-31: "start adapting About page + transformation to Contact onto Tablet"; spec:
 *  docs/superpowers/specs/2026-12-31-about-film-tablet-design.md). The stops keep their places, their words and their order: the camera's eye is never
 *  moved, so all that is proven of its way (it goes through nothing) holds here too. Only the lens is told what must be in the picture: each stop names a
 *  box, and where the window is too narrow for it the lens takes in more, and swings a little, until the box is whole.
 *  A window on its side is wide enough for every one of them and sees what a PC's sees. A PC (a fine pointer) has nothing to do with any of this.
 *  A PHONE (owner, 2026-12-31: "start adapting About page onto Phone"; spec: ...-about-film-phone-design.md) is framed by the same boxes. Upright it is narrower than any
 *  tablet's window, on its side lower: there the header and the row of the stops take half of its height, so the boxes are kept between those two as well.
 *  Pure; no DOM. */
import { SMALL, LENS } from './facts-ride';
import { eased as smooth, FACE_DOTS, faceShift, filmFrame, shiftOn, SUB_LINE, type Frame, type Way } from './plan';
import { lookOf, STORY, type Shot, type V3 } from './story';

/** The tangent of half the height the film's lens sees (stage.ts, TALL). */
export const HALF = 0.421875;
/** What a stop's lens does here: how many times as much it takes in, and how far it swings, degrees to the right and up. */
export interface Fit { wide: number; yaw: number; pitch: number }
export const PLAIN: Fit = { wide: 1, yaw: 0, pitch: 0 };

/** Left, right, foot, top, in the stop's own lens: tangents from the middle of the picture as it was composed (a 16:9 one ends at 0.75 and 0.42). */
type Box = readonly [l: number, r: number, b: number, t: number];
/** `edge`: the air kept to the window's sides, px, the hand's sway among it; `words`: a line of the bio stands under it; `cue`: the invitation to travel
 *  does; `ahead`: the lens looks where it looked, for what is laid out about its middle (the facts); `roof`: as high as the window shows under its header,
 *  where a wider lens would come to see something cut (the back of the sign on the roof). `upright`, `side`: the box in a phone's window held so, where another is meant:
 *  without what is only the picture's foot, or its air. */
interface Kept { box: Box; edge: number; words?: true; cue?: true; ahead?: true; roof?: number; upright?: Box; side?: Box }
/** WHAT IS WHOLE AT EACH STOP. Measured from the building, him and the hole themselves; tests/about-film-framing.test.ts looks that the things named are in
 *  their boxes, and the boxes in every window, all the way round the lap. */
export const KEPT: readonly Kept[] = [
  /* his face as the film opens on it, the photo, the sign */ { box: [-0.41, 0.356, -0.42, 0.143], edge: 36, cue: true, upright: [-0.41, 0.332, -0.462, 0.143], side: [-0.41, 0.64, -0.316, 0.143] },
  /* the building down to its foot, its sign, the photo, his great eye over them */ { box: [-0.361, 0.236, -0.417, 0.39], edge: 40, cue: true, upright: [-0.361, 0.215, -0.417, 0.47], side: [-0.361, 0.236, -0.417, 0.29] },
  /* the dark room, from the long picture to the wall's end */ { box: [-0.42, 0.335, -0.154, 0.29], edge: 20, words: true, roof: 0.335 },
  /* the cutting room */ { box: [-0.373, 0.39, -0.188, 0.197], edge: 20, words: true },
  /* the hall of the eye, and the board under it */ { box: [-0.373, 0.385, -0.229, 0.136], edge: 20, words: true },
  /* his face, the photo, the sign */ { box: [-0.246, 0.53, -0.432, 0.1], edge: 40, words: true, side: [-0.246, 0.53, -0.322, 0.1] },
  /* CREATIVE and its four rooms */ { box: [-0.379, 0.372, -0.27, 0.32], edge: 36 },
  /* TECHNICAL and its four rooms */ { box: [-0.334, 0.314, -0.274, 0.286], edge: 36 },
  /* the hole's black and the ring round it, the facts on its disc before it (they are laid out for the lens it has here: facts-ride.ts) */ { box: [-0.2, 0.462, -0.28, 0.33], edge: 8, ahead: true, side: [-0.2, 0.462, -0.32, 0.33] },
  /* the hole, the photo wherever the roof turns it, the house down to its last floor */ { box: [-0.362, 0.29, -0.5, 0.41], edge: 40, side: [-0.362, 0.29, -0.28, 0.4] },
];
/** The lens never takes in more than this: a sliver of a window beside another app shows the middle of the box. */
export const MOST_WIDE = 2.6;

const RAD = Math.PI / 180, clamp = (v: number, a = 0, b = 1): number => Math.min(b, Math.max(a, v)), mix = (a: number, b: number, t: number): number => a + (b - a) * t;
const dot = (a: ArrayLike<number>, b: ArrayLike<number>): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
/** a look's own three ways: ahead, right, up */
function ways(yaw: number, pitch: number): [V3, V3, V3] {
  const f = lookOf(yaw, pitch), l = Math.hypot(f[0], f[2]), r: V3 = [-f[2] / l, 0, f[0] / l];
  return [f, r, [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]]];
}
/** A box as it stands when the lens has swung: the corners go through the lens again, for a swing is no slide. */
export function seenAs(s: Pick<Shot, 'yaw' | 'pitch'>, [l, r, b, t]: Box, yaw: number, pitch: number): [number, number, number, number] {
  const [f, R, U] = ways(s.yaw, s.pitch), [F2, R2, U2] = ways(s.yaw + yaw, s.pitch + pitch), out: [number, number, number, number] = [9, -9, 9, -9];
  for (const [x, y] of [[l, b], [l, t], [r, b], [r, t], [(l + r) / 2, b], [(l + r) / 2, t]]) {
    const d = [0, 1, 2].map((i) => f[i] + R[i] * x + U[i] * y), z = dot(d, F2), X = dot(d, R2) / z, Y = dot(d, U2) / z;
    out[0] = Math.min(out[0], X); out[1] = Math.max(out[1], X); out[2] = Math.min(out[2], Y); out[3] = Math.max(out[3], Y);
  }
  return out;
}

/** The part of the window a stop's box may have, tangents from its middle, for a lens as wide as composed: an upright window keeps it from under the
 *  header and over what is read; one on its side has only its sides to keep, as on a PC. */
function room(q: Kept, w: number, h: number, f: Frame): Box {
  const px = (2 * HALF) / h, side = (w / 2 - q.edge) * px;
  if (w >= h) return [-side, side, -9, 9];
  return [-side, side, -(h / 2 - (q.words ? f.low : q.cue ? f.foot + 5 * f.sub : f.foot)) * px, (h / 2 - f.head) * px];
}
/** The same in a phone's window: off its rounded ends, under its header, over the row and over all that is read at that stop, `said` px of it (a bio of five lines where
 *  a tablet has two). The hand's sway is a third of a tablet's there, and so is the air for it; it is an angle, so in a
 *  window larger than a phone's (a seven-inch tablet's, an unfolded one's) it takes as many px more. */
const AIR = 0.42, OVER_WORDS = 10, OVER_ROW = 6;
function roomIn(q: Kept, w: number, h: number, f: Frame, said: number): Box {
  const px = (2 * HALF) / h, { ends } = f.phone!, more = Math.max(1, Math.min(w, h) / 430), edge = Math.max(8 * more, q.edge * AIR * more, ends + 4);
  return [-(w / 2 - edge) * px, (w / 2 - edge) * px, -(h / 2 - f.foot - (said ? said + OVER_WORDS * more : OVER_ROW * more)) * px, (h / 2 - f.head) * px];
}
/** The lens for stop `n` in a window of w x h: as little wider as will do, then as small a swing. (`said`: the height of what is read there, a phone's only) */
export function fitFor(n: number, w: number, h: number, f: Frame, said = 0): Fit {
  const q = KEPT[n], s = STORY[n], phone = f.phone, kept = (phone && (phone.side ? q.side : q.upright)) || q.box, [L, R, B, T] = phone ? roomIn(q, w, h, f, said) : room(q, w, h, f), span = (v: number, all: number): number => (all > 0 ? v / all : MOST_WIDE);
  // (what is laid out about its middle stays in the middle of the window's width; up and down the lens may go to it)
  if (q.ahead && phone) {
    const [l, r, b, t] = kept, wide = clamp(Math.max(span(-l, -L), span(r, R), span(t - b, T - B)), 1, MOST_WIDE);
    return { wide, yaw: 0, pitch: Math.atan(Math.max(0, t - T * wide) + Math.min(0, b - B * wide)) / RAD };
  }
  if (q.ahead) return { wide: clamp(Math.max(span(-q.box[0], -L), span(q.box[1], R)), 1, MOST_WIDE), yaw: 0, pitch: 0 };
  let wide = 1, yaw = 0, pitch = 0;
  for (let i = 0; i < 12; i++) {
    const [l, r, b, t] = seenAs(s, kept, yaw, pitch), off = (lo: number, hi: number, a: number, z: number): number => (hi - lo > z - a ? (lo + hi - a - z) / 2 : Math.max(0, hi - z) + Math.min(0, lo - a));
    wide = clamp(Math.max(span(r - l, R - L), span(t - b, T - B)), 1, MOST_WIDE);
    yaw += Math.atan(off(l, r, L * wide, R * wide)) / RAD; pitch += Math.atan(off(b, t, B * wide, T * wide)) / RAD;
    if (w < h && q.roof) pitch = Math.min(pitch, (Math.atan(q.roof) - Math.atan(T * wide)) / RAD);
  }
  return { wide, yaw, pitch };
}
export const fitsFor = (w: number, h: number, f: Frame, said: readonly number[] = []): Fit[] => KEPT.map((_, n) => fitFor(n, w, h, f, said[n]));

const between = (a: Fit, b: Fit, t: number): Fit => ({ wide: Math.exp(mix(Math.log(a.wide), Math.log(b.wide), t)), yaw: mix(a.yaw, b.yaw, t), pitch: mix(a.pitch, b.pitch, t) });
/** Between two stops it goes over as the camera does (story.ts, shotAt). */
export function fitAt(fits: readonly Fit[], place: number): Fit {
  const p = clamp(place, 0, fits.length - 1), i = Math.min(fits.length - 2, Math.floor(p));
  return between(fits[i], fits[i + 1], smooth(p - i));
}
/** The same on any way: on a leap straight from what it was to the stop's own, as the camera goes (story.ts, shotOn). */
export const fitOn = (fits: readonly Fit[], w: Way): Fit => (w.leap ? between(fitOn(fits, w.leap.from), fits[w.to], smooth(w.leap.t)) : fitAt(fits, w.at));
/** A shot with its lens swung: as sharp on its own thing as before, however far that is ahead of it now. */
export function swung(s: Shot, yaw: number, pitch: number): Shot {
  if (!yaw && !pitch) return s;
  const d = [0, 1, 2].map((i) => s.aim[i] - s.eye[i]), away = (y: number, p: number): number => Math.max(9, dot(lookOf(y, p), d));
  return { ...s, yaw: s.yaw + yaw, pitch: s.pitch + pitch, sharp: (s.sharp * away(s.yaw + yaw, s.pitch + pitch)) / away(s.yaw, s.pitch) };
}

/** WHERE THE PHOTO HANGS (plan.ts, shiftOn): never before his great eye, which looks straight at the camera as the film opens.
 *   - A window wider than high: in the open sky on the sign's other side, over the roof it comes from; the nearer to the sign, and the higher over its last letters, the narrower the window: so both are whole.
 *   - An upright one (or one hardly wider than high, on a PC too) has no room there: at the first stop it hangs lower, beside the building and under the eye (on a phone, where it is larger beside the eye, a little
 *     lower still), and goes up on the way to the second. */
const LOWER = 14.5, LOWER_YET = 22, /** and so much of that a phone keeps at the second stop, clear of his eye there */ STAYS = 0.3, /** on the other side: so far from the mark over the roof; and on a phone, whose header is near, so much lower at the second stop */ ACROSS = 33.5, SINKS = 10, /** and so much nearer in the least wide window */ NEARER_BY = 7;
const across = (sinks: number, near: number) => (place: number): readonly [number, number, number] => (place < 3 ? [ACROSS - near, -2 - near + sinks * smooth(clamp(place)), 1] : faceShift(place));
const lowered = (w: Way, stays: number): number => (w.leap ? mix(lowered(w.leap.from, stays), lowered({ ...w, at: w.to, leap: null }, stays), smooth(w.leap.t)) : w.at < 1 ? mix(stays, 1, smooth(1 - clamp(w.at))) : stays * smooth(1 - clamp(w.at - 1)));
/** a window less wide than so many times its height is an upright one to the photo */
export const TALL = 1.13;
/** (`wide`: the window's width over its height) */
export function hangsOn(w: Way, upright: boolean, phone?: Frame['phone'], wide = 2): readonly [number, number, number] {
  if (!upright) return shiftOn(w, across(phone ? SINKS : 0, NEARER_BY * clamp((1.6 - wide) / (1.6 - TALL))));
  const [right, down, end] = shiftOn(w);
  return [right, down + (phone ? LOWER_YET : LOWER) * lowered(w, phone ? STAYS : 0), end];
}

/* ------------------------------------------------------------------------------------ the lens as it is now -- */

/** A turn of the screen takes this long to glide to the other framing, s (at once with MOTION OFF). */
export const GLIDE = 0.6;
export interface Lens { /** px of the window a unit of its tangent */ focal: number; yaw: number; pitch: number }
export interface Framing {
  /** The stops' lenses for the window as it is now; null: as composed (a PC). What stood until now glides over from `clock`, s. */
  set(fits: readonly Fit[] | null, clock: number): void;
  /** The lens at `place`, or on a leap at `leapt` (fitOn), `whole` being the composed one's `focal`; `gone`, 0..1, is how far it is on its way into the
   *  hole, which it goes to as composed. */
  at(place: number, whole: number, gone: number, clock: number, leapt?: Fit | null): Lens | null;
  /** How much more than composed stop `n` takes in. */
  wide(n: number): number;
  /** No glide: what is asked for is there (the checks' own pictures). */
  settle(): void;
}
export function openFraming(calm: boolean): Framing {
  let fits: readonly Fit[] | null = null, from: Lens | null = null, began = 0, last: Lens | null = null;
  return {
    set(list, clock) { from = list && last && !calm ? last : null; began = clock; fits = list; if (!list) last = null; },
    at(place, whole, gone, clock, leapt) {
      if (!fits) return null;
      const out = smooth(clamp(gone * 2)), f = between(leapt ?? fitAt(fits, place), PLAIN, out);
      let { yaw, pitch } = f, focal = whole / f.wide;
      const t = (clock - began) / GLIDE;
      if (from && (t < 0 || t >= 1)) from = null;
      if (from) { const e = smooth(t); focal = Math.exp(mix(Math.log(from.focal), Math.log(focal), e)); yaw = mix(from.yaw, yaw, e); pitch = mix(from.pitch, pitch, e); }
      return (last = { focal, yaw, pitch });
    },
    wide: (n) => fits?.[n].wide ?? 1,
    settle() { from = null; },
  };
}

/* ----------------------------------------------------------------------------------------- the page's frame -- */

/** What a finger presses is this large, px; the row of the stops, its cars and the 2 dots one of them stands up, is this high; and it stands this far over
 *  the window's foot, where a tablet draws its home bar (film.css says the same). */
export const PRESS = 44, ROW = 58, HOME = 22;
/** ALL TEN STOPS IN ONE ROW ON AN UPRIGHT PHONE (owner, 2026-12-31, of three rows on pictures: "A: All ten in one row"): how large a dot of theirs is in a window `w` wide, whole
 *  px of the screen, and how wide each is to press (film.css). `CAR` is a car's width in dots, EDGE what is left free at either side. */
const CAR = 22, EDGE = 8;
export function rowOf(w: number, dpr: number): { dot: number; press: number; left: number } {
  const wide = (w - 2 * EDGE) / 10, dot = Math.min(2, Math.max(1, Math.floor((wide / CAR) * dpr + 1e-6)) / dpr);
  const press = Math.floor(wide / dot + 1e-6) * dot;
  return { dot, press, left: Math.floor(((w - 10 * press) / 2) * dpr + 1e-6) / dpr };
}
/** The frame's sizes in a tablet's window (plan.ts, filmFrame): the words end over the row of the stops, which is a finger's here; an upright window's words
 *  are of the picture's own scale, for by its width alone they would be the least there is. */
export function tabletFrame(w: number, h: number, head: number): Frame {
  const f = filmFrame(w, h, head), sub = w < h ? clamp(30 * f.u, 20, 42) : f.sub, foot = Math.max(f.foot, HOME + ROW + 4);
  return { ...f, sub, subW: Math.min(w * 0.9, sub * 42), foot, low: foot + 2 * SUB_LINE * sub };
}

/** what the glass takes of the window: its rounded ends at either side, the home bar's strip at the foot, px */
export interface Rim { ends: number; bar: number }
/** It is held nearer than a tablet: what is measured by the picture's scale (the photo, its corners, the board, the hand) is so much larger than that scale has it. */
export const NEARER = 1.3;
/** ...and the photo on its side, where the whole house has only half of so low a window, is so many of the train's dots wide */
const SIDE_DOTS = 40;
/** The header's shade in a low window has run out so far under its one row, px (film.css, .nav::before there). */
export const SHADE = 10;
/** TAP TO TRAVEL and the hand under it, over the row at the first stop of an upright phone, px */
export const CUE = 88;
/** The frame's sizes in a phone's window. The words are a subtitle's on a phone; what they take is said by the page, which has counted their lines. */
export function phoneFrame(w: number, h: number, head: number, side: boolean, rim: Rim = { ends: 0, bar: 0 }): Frame {
  const f = filmFrame(w, h, head), u = f.u * NEARER, sub = side ? clamp(0.05 * h, 15, 18) : clamp(0.047 * w, 16.5, 20), foot = Math.round(Math.max(HOME, rim.bar) + ROW + 4), ends = side ? rim.ends : 0;
  return { h, head: Math.min(head, 0.34 * h), top: side ? Math.min(head + SHADE, 0.34 * h) : Math.min(Math.max(head, f.top), 0.34 * h), u, sub, subW: Math.min(w - 2 * Math.max(18, ends + 12), sub * 42), foot, low: foot + 6, phone: { side, ends, dots: side ? SIDE_DOTS : FACE_DOTS } };
}
/** The frame of any touch screen's window. `small`: the screen is less than a tablet's (tablet.ts, smallScreen; html.rvl-rim in film.css), a phone's, a folding one's or a
 *  seven-inch tablet's. It goes by the screen and not by the window, so that a tablet's is framed as it was in every window it has the film in. */
export const handFrame = (w: number, h: number, head: number, small: boolean, rim?: Rim): Frame => (small ? phoneFrame(w, h, head, w >= h, rim) : tabletFrame(w, h, head));

/** THE LEAST THAT IS READ ON A PHONE: capitals of so many px. The small words over the facts (BORN, BASE) would have 5; they are made so much larger there. */
export const READ = 11.5;
export const saysFor = (fits: readonly Fit[], f: Frame, n: number): number => (f.phone ? Math.max(1, (READ * LENS * 2 * HALF * fits[n].wide) / (SMALL * f.h)) : 1);
