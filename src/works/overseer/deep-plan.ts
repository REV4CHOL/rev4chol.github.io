/** THE DEEP round the overseer (owner, 2026-12-29: "more cinematic effects, like depth of fields ... to really emphasise the
 *  total immersive monumental scale and the depth of this god sitting against the deepest depths of the universe"; of four
 *  looks shown they took all in one, round him only): a black hole behind his head, clouds he rises out of, blocks nearer than
 *  he is and out of focus, stars, tiny ships, a comet. Here is where each stands and how far it is; overseer/deep.ts draws it.
 *  The hole (owner, the same day: "design the black hole to be more like a black hole. And the comet cannot be seen through
 *  the black hole"; of four they took "Huge, violet") is traced light by light in scripts/overseer/hole.py, and drawn in his
 *  dots, whole tones only (owner: "I want the black hole to be pixelated").
 *  Pure; no Pixi.
 *
 *  Depth is one number, `follows`: how far a thing moves for a floor that moves by one. The stars hardly do, he does by half,
 *  what is nearer than he is by more. Places are dots from his middle, as he stands where the floor ends. */
import type { ViewRect } from '../priority';
import { DOT, FOLLOWS, type Point, type Seat } from './plan';

export interface Layer {
  pic: string;
  at: readonly [number, number];
  follows: number;
  /** dots a px of its picture */
  size: number;
  /** the least quality (lib/quality.ts) it shows at */
  tier: 0 | 1 | 2;
  /** before him, not behind */
  front?: true;
  /** drawn in his dots, on whole ones; else it is out of focus, or light */
  dots?: true;
  add?: true;
  alpha?: number;
  /** how it grows as the visitor zooms: 1 with the floor (the default); a far thing hardly does */
  grows?: number;
  /** its drift: dots along and down, one turn (s), where in it it begins */
  sway?: readonly [number, number, number, number];
  /** one turn round itself, s */
  turn?: number;
  /** how much of its light comes and goes, every 9 s */
  breath?: number;
}

/** From the farthest to the nearest. The storm and the railway that ring him (overseer/ring-plan.ts) are as far as he is: behind
 *  him over the hole, before him over `dark`. */
export const LAYERS: readonly Layer[] = [
  { pic: 'haze', at: [40, -330], follows: 0.24, size: 4.4, tier: 1, add: true, grows: 0.35 },
  { pic: 'hole', at: [128, -322], follows: 0.44, size: 1, tier: 0, dots: true },
  { pic: 'shafts', at: [150, -130], follows: 0.5, size: 3, tier: 1, front: true, dots: true, add: true, alpha: 1, breath: 0.36 }, // (the hole's light in the air, slowly swelling and thinning)
  { pic: 'dark', at: [-10, 92], follows: 0.55, size: 4.6, tier: 0, front: true },
  { pic: 'blockA', at: [-322, -122], follows: 0.7, size: 1.9, tier: 1, front: true, sway: [6, 5, 26, 0] },
  { pic: 'blockC', at: [-640, -400], follows: 0.74, size: 2.4, tier: 1, front: true, sway: [9, 8, 36, 0.62] },
  { pic: 'blockB', at: [292, -138], follows: 0.76, size: 1.7, tier: 1, front: true, sway: [8, 6, 31, 0.31] },
];

/** How much of his own wide light stays before the black hole's. */
export const HIS_LIGHT = 0.18;
/** The blur, screen px of a window 900 high: him as WORK opens, and all of the deep behind a film that is awake. */
export const SOFT = { open: 2, film: 9 };
export const COUNT = { stars: [110, 220, 460], lenses: [0, 12, 34], ships: 3 } as const;

/** Where a picture stands: world px, and how much larger than its dots it is drawn. `open`: the scale the floor opened at. */
export function placeOf(s: Seat, view: ViewRect, scale: number, open: number, at: readonly [number, number], follows: number, grows = 1): Point & { by: number } {
  const dot = DOT * s.k, by = (scale / open) ** (grows - 1), v = { x: view.x + view.w / 2, y: view.y + view.h / 2 };
  // (his middle from the window's, where the floor ends)
  const him = { x: s.x + (1 - FOLLOWS) * (s.far - s.from.x) - s.far, y: s.y - s.from.y };
  return { x: v.x + (him.x + at[0] * dot - follows * (v.x - s.far)) * by, y: v.y + (him.y + at[1] * dot - follows * (v.y - s.from.y)) * by, by };
}

/** How much out of focus he is for a visitor who looks here, 0..1: whole over the films, gone where the house is. `mid`: the
 *  middle of the films, world px. */
export function awayFrom(s: Seat, view: ViewRect, mid: number): number {
  const t = Math.min(1, Math.max(0, (s.from.x - (view.x + view.w / 2)) / (s.from.x - mid)));
  return t * t * (3 - 2 * t);
}

/** A drift, dots. */
export function swayAt(l: Layer, t: number): [number, number] {
  if (!l.sway) return [0, 0];
  const [x, y, turn, from] = l.sway, v = Math.sin(2 * Math.PI * (t / turn + from));
  return [x * v, y * v];
}

/** the same numbers every time */
export function dice(seed: number): () => number {
  let v = seed;
  return () => { v = (v * 16807) % 2147483647; return v / 2147483647; };
}

export interface Star { x: number; y: number; follows: number; light: number; from: number; big: boolean; small: boolean; colour: number }
const STARLIGHT = [0xf1ebff, 0xd9cbff, 0x9fe8d8, 0xb79cff, 0x8a73e6];
export function starsOf(n: number): Star[] {
  const r = dice(77);
  return Array.from({ length: n }, () => {
    const big = r() > 0.93, follows = 0.05 + 0.17 * r(), colour = STARLIGHT[Math.floor(r() * STARLIGHT.length)];
    return { big, follows, colour, x: r(), y: r(), light: big ? 0.95 : 0.25 + 0.65 * r() * r(), from: r(), small: !big && r() < 0.8 };
  });
}
/** Past the window's edge a star comes in again on the other side; px. */
const PAST = 24, SKY = { w: 4000, h: 3000 }, FARGROWS = 0.3;
/** Where a star is in the window, whole screen px. */
export function starAt(q: Pick<Star, 'x' | 'y' | 'follows'>, view: ViewRect, scale: number, open: number): Point {
  const m = open * (scale / open) ** FARGROWS;
  const wrap = (v: number, long: number): number => { const all = long + 2 * PAST; return Math.round((((v % all) + all) % all) - PAST); };
  return { x: wrap(q.x * SKY.w - q.follows * (view.x + view.w / 2) * m, view.w * scale), y: wrap(q.y * SKY.h - q.follows * (view.y + view.h / 2) * m, view.h * scale) };
}

/** The far lights out of focus: on his side of the floor, behind him. */
export function lensesOf(n: number): Layer[] {
  const r = dice(41), colours = [0xb79cff, 0x7f6bff, 0x58d0ee, 0xff5c8a, 0xf1ebff, 0x7f6bff];
  return Array.from({ length: n }, (_, i) => {
    const q = r(), pink = i % colours.length === 3;
    return { pic: 'lens', at: [-560 + 1000 * r(), -620 + 640 * r()] as const, follows: 0.14 + 0.2 * r(), size: 0.09 + 0.3 * q * q, tier: 1 as const, add: true as const, grows: 0.4,
      alpha: (0.1 + 0.3 * r() * (1 - q * 0.6)) * (pink ? 0.6 : 1), sway: [4, 3, 30 + 30 * r(), r()] as const, colour: colours[i % colours.length] };
  });
}

/** A ship, before him: dots from his middle, and which way it goes. */
export function shipAt(i: number, t: number): { x: number; y: number; back: boolean } {
  const p = (t / (46 + 9 * i) + 0.32 + i * 0.21) % 1, back = i % 2 === 1;
  return { x: Math.round(-560 + 980 * (back ? 1 - p : p)), y: Math.round(-196 + 62 * i - 26 * Math.sin(p * 4)), back };
}

/** THE COMET, as far off as the black hole and behind it. Its way is one line through that sky, in dots from his middle, and
 *  stays there: the visitor looks elsewhere or comes nearer, and it goes by with the hole (owner, 2026-12-29: "the comet
 *  should not move with the camera, but rather stay fixed to its movement and trajectory in the background"; it was given in
 *  heights of the window until then, and hung in it). From past the right edge of the farthest look at him, over the hole, down
 *  through the open sky at his left, and on behind the films until its tail too is past the left edge of the floor. The first
 *  sets out a little after the floor stands, then one about every minute; `takes` s for the whole way. */
export const COMET = { first: 5, every: 64, takes: 30, from: [560, -740], by: [-1800, 792], size: 0.72 } as const;
/** The comet now: its head, dots from his middle, how it lies (radians) and how bright it is; null: none. */
export function cometAt(t: number): { x: number; y: number; lies: number; light: number } | null {
  const since = t - COMET.first, nth = Math.floor(since / COMET.every), p = (since - nth * COMET.every) / COMET.takes;
  if (since < 0 || p >= 1) return null;
  const { from: [x, y], by: [along, down] } = COMET;
  // (each a little lower than the line, never by as much as the last)
  return { x: x + along * p, y: y + down * p + 25 * ((nth * 0.618) % 1), lies: Math.atan2(down, along), light: Math.min(1, 20 * p, 20 * (1 - p)) };
}
/** ...and where that is on the floor, world px, for a visitor who sees this much of it. */
export function cometIn(s: Seat, view: ViewRect, scale: number, open: number, t: number): (Point & { by: number; lies: number; light: number }) | null {
  const c = cometAt(t), hole = LAYERS.find((l) => l.pic === 'hole')!;
  return c && { ...placeOf(s, view, scale, open, [c.x, c.y], hole.follows, hole.grows), lies: c.lies, light: c.light };
}
