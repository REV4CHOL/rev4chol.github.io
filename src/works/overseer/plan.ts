/** THE OVERSEER: a giant beyond the house, half machine, half night sky, sitting afloat (owner, 2026-12-29: "an impossible
 *  giant pixelated blocky", "half robot- half something else that is incomprehensible to our universe god"). Here is where he
 *  sits, how his parts drift, where his eyes turn; overseer/view.ts draws it. Pure; no Pixi.
 *
 *  HIS PLACE (owner: "more to the far right, like away from the panes … imagine his head on the right of the house by the
 *  lake, by some distance, from our viewpoint"): everything is measured from the middle of the lake's slab, in the world px
 *  of a wall of radius 994 (COLORIST), and grows and shrinks with the wall. */
import type { TileRect, ViewRect } from '../priority';
import { radiusOf, slabPlace, type Carpet } from '../slab';
import god from './god.json';

/** A picture: its place in the sheet, its size, its place among his dots. */
export type Spot = readonly number[];
export interface Eye { white: Spot; iris: Spot; at: number[]; u: number[]; v: number[]; rx: number; ry: number; lens?: boolean }
export interface Part { name: string; pic: Spot; eyes?: Eye[] }
export const PARTS = god.parts as Part[];
/** World px a dot, and the dot his place is given for (between his hips). */
export const DOT = god.dot, MID = { x: god.middle[0], y: god.middle[1] };

/** How far he moves for a floor that moves by one: he is far away. */
export const FOLLOWS = 0.5;
const RADIUS = 994;
/** The visitor looks at the house from here... */
const FROM = { x: 504, y: -831 };
/** ...and then he sits here; the house itself; and how far right the floor goes for him. */
const SEAT = { x: 2254, y: 639 }, HOUSE = { x: 662, y: -488 }, FAR = 3740;
/** His body without the ring and the strays, dots from his middle: what counts as "he is in view". */
const BODY = { x: -90, y: -130, hw: 400, hh: 420 };

export interface Point { x: number; y: number }
export interface Seat { x: number; y: number; from: Point; house: Point; k: number; far: number }

export function seatOf(c: Carpet): Seat {
  const s = slabPlace(c), k = radiusOf(c) / RADIUS, mid = { x: s.x + (s.w - s.h) / 2, y: s.y + (s.w + s.h) / 4 };
  const off = (p: Point): Point => ({ x: mid.x + p.x * k, y: mid.y + p.y * k });
  return { ...off(SEAT), from: off(FROM), house: off(HOUSE), k, far: mid.x + FAR * k };
}

/** Where his middle stands, world px, for a visitor who sees this much of the floor. */
export function standAt(s: Seat, view: ViewRect): Point {
  const by = 1 - FOLLOWS;
  return { x: s.x + by * (view.x + view.w / 2 - s.from.x), y: s.y + by * (view.y + view.h / 2 - s.from.y) };
}

/** Does the plane of the films' wall (`wall`: its corners, one after the other) hold the whole window, `by` world px in from
 *  its edge? Then the plate under the films hides him altogether, and nothing of him need be drawn. */
export function hiddenBy(wall: readonly Point[], v: ViewRect, by: number): boolean {
  let least = Infinity, most = -Infinity;
  wall.forEach((a, i) => {
    const b = wall[(i + 1) % wall.length], dx = b.x - a.x, dy = b.y - a.y, long = Math.hypot(dx, dy);
    for (const x of [v.x, v.x + v.w]) for (const y of [v.y, v.y + v.h]) {
      const off = (dx * (y - a.y) - dy * (x - a.x)) / long; // (how far this corner of the window is from that side, and on which hand)
      least = Math.min(least, off); most = Math.max(most, off);
    }
  });
  return least >= by || most <= -by;
}

/** What a visitor may rest on besides the films: the lake with its house, and him. */
export function restsOf(c: Carpet, s: Seat, view: ViewRect): TileRect[] {
  const p = slabPlace(c), at = standAt(s, view), d = DOT * s.k;
  return [
    { slug: 'lake', cx: p.x + (p.w - p.h) / 2, cy: p.y + (p.w + p.h) / 4, hw: (p.w + p.h) / 2, hh: (p.w + p.h) / 4 },
    { slug: 'overseer', cx: at.x + BODY.x * d, cy: at.y + BODY.y * d, hw: BODY.hw * d, hh: BODY.hh * d },
  ];
}

/** A part's drift: how far (dots), when in its turn it begins, how long a turn takes (s). What belongs together drifts together. */
const DRIFT: Record<string, Wave> = {
  trunk: [1, 0.1, 8], legs: [0.8, 0.2, 9], machinearm: [1.8, 0.22, 9], machinehand: [1.2, 0.3, 9], machinehead: [1.4, 0, 8], crown: [2.4, 0.93, 8],
  nighthead: [2, 0.22, 9], cubeA: [4, 0.5, 7], cubeB: [3.6, 0.75, 7.5], cubeC: [4, 0.1, 6.5], cubeD: [4, 0.35, 8.5], nightarm: [2.4, 0.55, 10.5], palm: [3.6, 0.62, 10.5],
};
type Wave = readonly [number, number, number];
/** What a part of this name goes by: asked once a part, never at a frame. */
export function wavesOf(name: string): readonly Wave[] {
  if (DRIFT[name]) return [DRIFT[name]];
  const i = Number(name.replace(/\D/g, '')) || 0;
  if (name.startsWith('stray')) return [[4, (i * 0.37) % 1, 9 + (i % 4)]];
  return [DRIFT.palm, [1.2, 0.15 * i, 6]]; // (his fingers go with the palm, and a little on their own)
}
export function driftBy(waves: readonly Wave[], t: number): number {
  let by = 0;
  for (const [far, from, turn] of waves) by += far * Math.sin(2 * Math.PI * (t / turn + from));
  return by;
}
export const driftOf = (name: string, t: number): number => driftBy(wavesOf(name), t);

/** A block of the ring: where it is, which of its turns it shows, and how bright it is (the nearer the hole's brightest, the more:
 *  HOLE, dots from his middle, and how far off its light no longer tells). */
export const RING = { blocks: 24, turn: 64 };
const HOLE = { x: 300, y: -400, far: 575 } as const;
export function ringAt(i: number, t: number): { x: number; y: number; roll: number; bright: number } {
  const { at, u, v, r, rolls } = god.ring, a = 2 * Math.PI * (i / RING.blocks + t / RING.turn), c = Math.cos(a), s = Math.sin(a);
  const q = r / Math.max(Math.abs(c), Math.abs(s)) ** 0.55, along = q * c, up = q * s * 0.98;
  const turned = ((((a * 180) / Math.PI + 45 * (i % 2)) % 90) + 90) % 90;
  const x = at[0] + along * u[0] + up * v[0], y = at[1] + along * u[1] + up * v[1];
  return { x, y, roll: Math.round((turned / 90) * rolls.length) % rolls.length, bright: Math.min(1, 1.25 * Math.max(0, 1 - Math.hypot(x - god.middle[0] - HOLE.x, y - god.middle[1] - HOLE.y) / HOLE.far)) };
}

/** How far an iris reaches, as a share of its eye, along and across: an almond's, a lens's. */
const ALMOND = [0.42, 0.34] as const, LENS = [0.24, 0.24] as const;
/** From this far (dots) an eye is turned all the way. */
const NEAR = 130;
/** Where the iris goes (dots from the eye's middle) to look at what lies (dx, dy) dots away from it, in the plane of the face
 *  it looks out of. */
export function lookAt(e: Pick<Eye, 'u' | 'v' | 'rx' | 'ry' | 'lens'>, dx: number, dy: number): Point {
  const { u, v } = e, det = u[0] * v[1] - u[1] * v[0], a = (dx * v[1] - dy * v[0]) / det, b = (u[0] * dy - u[1] * dx) / det;
  const long = Math.hypot(a, b);
  if (!long) return { x: 0, y: 0 };
  const [along, across] = e.lens ? LENS : ALMOND, far = Math.min(1, long / NEAR) / long, x = a * far * along * e.rx, y = b * far * across * e.ry;
  return { x: u[0] * x + v[0] * y, y: u[1] * x + v[1] * y };
}

/** The colour that lets this much of a picture's own light through: 1 all of it. */
export function grey(light: number): number {
  const v = Math.round(255 * Math.min(1, Math.max(0, light)));
  return v * 0x10101;
}
