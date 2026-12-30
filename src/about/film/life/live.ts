/** WHAT A ROOM DRAWS WITH WHILE IT LIVES: the calls of pitch C's own rooms (back, side, top, dot, spr, walk, img, simg), each leaving planes
 *  and boards in space instead of px on a flat picture. A room's own ways: u along it, v towards us, z up.
 *
 *  Twelve pictures a second for as long as the film runs, so nothing is made here once it is warm: colours are texels of the
 *  sheet, found by their css name; figures and pictures are places on it. */
import { PX, type Writer } from './pieces';

/** the sheet of life.webp, as the bench's life.mjs and life.py laid it out */
export interface Atlas {
  /** its colours, a texel each, `across` to a row from its corner; the first `opaque` are solid, the rest see-through */
  colours: readonly string[]; opaque: number; across: number;
  /** x, y, w, h, and 1 when it is see-through */
  pics: Readonly<Record<string, readonly number[]>>;
  /** a clip's pictures one after the other, six numbers each: x, y, w, h, and where its top left stands from the foot's place */
  cast: Readonly<Record<string, Readonly<Record<string, readonly number[]>>>>;
}
/** a room's place in the house: `L` the face towards us along the train, `R` the one across it */
export interface Box { face: 'L' | 'R'; u: number; w: number; z: number; h: number; d: number }
export const HOUSE = 260, SLAB = 12;

export const clamp = (v: number, a = 0, b = 1): number => (v < a ? a : v > b ? b : v);
export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
export const ss = (a: number, b: number, v: number): number => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const mod = (a: number, n: number): number => ((a % n) + n) % n;
/** chance without a memory: the same numbers give the same answer */
export const hash = (x: number, y: number): number => {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

const BACK = 0, SIDE = 1, TOP = 2;
/** a plane laid on another stands this far before it, units, and each later one a little more: they never fight for one place */
const OFF = 0.1, EACH = 0.014, MOST = 60;
/** A board leans back with the lens, a figure stands upright: its head is pushed this much of its height towards us, and what of it is
 *  below its foot's place (a foot nearer to us) as far as the floor comes nearer there. */
const UPRIGHT = 0.37, FLOOR = 2.2, pushed = (up: number): number => 1.5 + (up > 0 ? up * PX * UPRIGHT : -up * PX * FLOOR);

/** A board that faces the lens stands aslant to the walls when the house is seen from its corner: near a wall one side of it would sink in. So much
 *  room it needs there, units; what is missing it is brought forward. */
const ROOMY = 15;

/** WHERE SOMEBODY GOES AND WHAT THEY DO, round and round: `to` a place in so many seconds, or `do` a clip for so many ('' and they are not to be seen). */
export type Step = readonly ['to', u: number, v: number, z: number, secs: number] | readonly ['do', clip: string, secs: number];
export class Trip {
  u: number; v: number; z: number;
  /** the step they are in, how far through it (0..1), seconds since it began, and which time round */
  step = 0; f = 0; since = 0; round = 0;
  du = 0; dv = 0;
  readonly long: number;
  private readonly from: Float64Array;
  private readonly at0: Float64Array;
  constructor(readonly who: string, start: readonly [number, number, number], readonly steps: readonly Step[], readonly late = 0) {
    this.from = new Float64Array(steps.length * 3 + 3); this.at0 = new Float64Array(steps.length + 1);
    [this.u, this.v, this.z] = start;
    this.from.set(start);
    let t = 0;
    steps.forEach((s, i) => {
      for (let k = 0; k < 3; k++) this.from[i * 3 + 3 + k] = s[0] === 'to' ? (s[1 + k] as number) : this.from[i * 3 + k];
      this.at0[i] = t; t += s[s.length - 1] as number;
    });
    this.long = this.at0[steps.length] = t;
  }
  at(t: number): this {
    const { from, at0, steps } = this, T = t + this.late, q = mod(T, this.long);
    let i = 0;
    while (i < steps.length - 1 && q >= at0[i + 1]) i++;
    this.round = Math.floor(T / this.long); this.step = i; this.since = q - at0[i];
    const f = (this.f = clamp(this.since / (at0[i + 1] - at0[i]))), e = steps[i][0] === 'to' ? ss(-0.12, 1.12, f) : 0, j = i * 3, k = e <= 0.01 ? 0 : e >= 0.99 ? 1 : e;
    this.du = from[j + 3] - from[j]; this.dv = from[j + 4] - from[j + 1];
    this.u = from[j] + this.du * k; this.v = from[j + 1] + this.dv * k; this.z = from[j + 2] + (from[j + 5] - from[j + 2]) * k;
    return this;
  }
}

export class Live {
  t = 0;
  /** the next figures are brought forward this much more: they swim before a thing that is no wall */
  forth = 0;
  private X = 0; private Y = 0; private Z = 0; private swap = false;
  private w = 0; private d = 0; private h = 0; private boxed = true;
  private readonly laid = new Uint8Array(3 * 256);
  private readonly names = new Map<string, number>();
  /** a colour, a picture or a clip the sheet does not have (the tests want none) */
  readonly missed = new Set<string>();

  constructor(private readonly solid: Writer, private readonly glass: Writer, private readonly atlas: Atlas) {
    atlas.colours.forEach((c, i) => this.names.set(c, i));
  }
  /** into a room: its box and its body (5010 + its number) */
  enter(box: Box, body: number): void {
    const L = box.face === 'L', y = HOUSE - box.d;
    this.swap = !L; this.X = L ? box.u : y; this.Y = L ? y : box.u; this.Z = box.z + SLAB;
    this.w = box.w; this.d = box.d; this.h = box.h; this.boxed = true;
    this.begin(body);
  }
  /** out on the house itself: u is its x, v its y, z its height; nothing is cut off */
  outside(body: number): void { this.swap = false; this.X = this.Y = this.Z = 0; this.boxed = false; this.begin(body); }
  private begin(body: number): void { this.laid.fill(0); this.solid.body = this.glass.body = body; this.shines(false); }
  /** what comes next shines by itself (a screen, a lamp) or is lit by the room */
  shines(on: boolean): void { this.solid.cls = this.glass.cls = on ? 2 : 1; }

  private colour(c: string): number { const i = this.names.get(c); if (i === undefined) { this.missed.add(c); return -1; } return i; }
  private pic(name: string): readonly number[] | undefined { const p = this.atlas.pics[name]; if (!p) this.missed.add(name); return p; }

  /** a plane of one of the three ways: a and b along it, `at` how far out it stands; what leaves the room is cut off, its picture too */
  private lay(way: number, a: number, b: number, at: number, w: number, h: number, x0: number, y0: number, x1: number, y1: number, see: boolean): void {
    if (this.boxed) {
      const A = way === SIDE ? this.d : this.w, B = way === TOP ? this.d : this.h, a1 = Math.min(a + w, A), b1 = Math.min(b + h, B), a0 = Math.max(a, 0), b0 = Math.max(b, 0);
      if (a1 - a0 < 0.05 || b1 - b0 < 0.05) return;
      if (a0 !== a || a1 !== a + w) { const X = x1 - x0; x1 = x0 + (X * (a1 - a)) / w; x0 += (X * (a0 - a)) / w; }
      if (b0 !== b || b1 !== b + h) { const Y = y1 - y0; y1 = y0 + (Y * (b1 - b)) / h; y0 += (Y * (b0 - b)) / h; }
      a = a0; b = b0; w = a1 - a0; h = b1 - b0;
    }
    const key = way * 256 + clamp(Math.round(at), 0, 255), n = this.laid[key];
    if (n < MOST) this.laid[key] = n + 1;
    at += OFF + EACH * n;
    const to = see ? this.glass : this.solid, { X, Y, Z } = this;
    if (way === TOP) { if (this.swap) to.plane(X + b, Y + a, Z + at, 0, w, 0, h, 0, 0, 0, 0, 1, x0, y0, x1, y1); else to.plane(X + a, Y + b, Z + at, w, 0, 0, 0, h, 0, 0, 0, 1, x0, y0, x1, y1); return; }
    // (a back wall runs along u and looks along v, a side wall the other way about; on the right-hand face the house's x and y change places)
    if ((way === BACK) !== this.swap) to.plane(X + a, Y + at, Z + b, w, 0, 0, 0, 0, h, 0, 1, 0, x0, y0, x1, y1);
    else to.plane(X + at, Y + a, Z + b, 0, w, 0, 0, 0, h, 1, 0, 0, x0, y0, x1, y1);
  }
  private plain(way: number, a: number, b: number, at: number, w: number, h: number, c: string): void {
    const i = this.colour(c); if (i < 0) return;
    const n = this.atlas.across, x = i % n, y = (i / n) | 0;
    this.lay(way, a, b, at, w, h, x, y, x + 1, y + 1, i >= this.atlas.opaque);
  }
  back(u: number, v: number, z: number, w: number, h: number, c: string): void { w |= 0; h |= 0; if (w > 0 && h > 0) this.plain(BACK, Math.floor(u), Math.floor(z), Math.floor(v) + 1, w, h, c); }
  side(u: number, v: number, z: number, d: number, h: number, c: string): void { d |= 0; h |= 0; if (d > 0 && h > 0) this.plain(SIDE, Math.floor(v), Math.floor(z), Math.floor(u) + 1, d, h, c); }
  top(u: number, v: number, z: number, w: number, d: number, c: string): void { w |= 0; d |= 0; if (w > 0 && d > 0) this.plain(TOP, Math.round(u), Math.round(v), Math.round(z), w, d, c); }
  /** the three faces of a box that are ever seen */
  box(u: number, v: number, z: number, w: number, d: number, h: number, top: string, back: string, side: string): void { this.top(u, v, z + h, w, d, top); this.back(u, v + d - 1, z, w, h, back); this.side(u + w - 1, v, z, d, h, side); }

  /** a picture on a back wall, a side wall, or lying down; sx, sy: where in it to begin */
  img(name: string, u: number, v: number, z: number, w: number, h: number, sx = 0, sy = 0): void {
    const p = this.pic(name); if (!p) return;
    const x = p[0] + clamp(Math.floor(sx), 0, p[2] - w), y = p[1] + clamp(Math.floor(sy), 0, p[3] - h), m = this.swap;
    this.lay(BACK, Math.floor(u), Math.floor(z), Math.floor(v) + 1, w, h, m ? x + w : x, y + h, m ? x : x + w, y, p[4] === 1);
  }
  simg(name: string, u: number, v: number, z: number, d: number, h: number, sx = 0, sy = 0): void {
    const p = this.pic(name); if (!p) return;
    const x = p[0] + clamp(Math.floor(sx), 0, p[2] - d), y = p[1] + clamp(Math.floor(sy), 0, p[3] - h), m = this.swap;
    this.lay(SIDE, Math.floor(v), Math.floor(z), Math.floor(u) + 1, d, h, m ? x : x + d, y + h, m ? x + d : x, y, p[4] === 1);
  }
  timg(name: string, u: number, v: number, z: number, w = 0, d = 0, sx = 0, sy = 0): void {
    const p = this.pic(name); if (!p) return;
    const x = p[0] + Math.floor(sx), y = p[1] + Math.floor(sy);
    w ||= p[2]; d ||= p[3];
    this.lay(TOP, u, v, z, w, d, x, y, x + w, y + d, p[4] === 1);
  }
  /** a strip that hangs from a rail on a back wall and swings a little: its top left at the place, `angle` out of the plumb */
  sway(name: string, u: number, v: number, z: number, angle: number): void {
    const p = this.pic(name); if (!p) return;
    const { X, Y, Z } = this, w = p[2], l = p[3], s = Math.sin(angle) * l, c = Math.cos(angle) * l, at = v + 1 + OFF, m = this.swap, x0 = m ? p[0] + w : p[0], x1 = m ? p[0] : p[0] + w;
    if (m) this.solid.plane(X + at, Y + u + s, Z + z - c, 0, w, 0, 0, -s, c, 1, 0, 0, x0, p[1] + l, x1, p[1]);
    else this.solid.plane(X + u + s, Y + at, Z + z - c, w, 0, 0, -s, 0, c, 0, 1, 0, x0, p[1] + l, x1, p[1]);
  }
  /** a light on the floor round a place */
  pool(name: string, u: number, v: number, z = 0): void { const p = this.pic(name); if (p) this.lay(TOP, Math.round(u - p[2] / 2), Math.round(v - p[3] / 2), z, p[2], p[3], p[0], p[1], p[0] + p[2], p[1] + p[3], p[4] === 1); }

  /** a round picture that turns: lying down, on a back wall, or on a side wall; r units from its middle to its rim */
  private turn(way: number, name: string, u: number, v: number, z: number, r: number, angle: number): void {
    const p = this.pic(name); if (!p) return;
    const c = Math.cos(angle) * r, s = Math.sin(angle) * r, at = way === TOP ? z : way === BACK ? v + 1 : u + 1, key = way * 256 + clamp(Math.round(at), 0, 255), n = this.laid[key], e = OFF + EACH * n, to = p[4] === 1 ? this.glass : this.solid;
    if (n < MOST) this.laid[key] = n + 1;
    // (its corner is its middle less half of each side)
    const { X, Y, Z } = this, x = X + (this.swap ? v : u), y = Y + (this.swap ? u : v), x0 = p[0], y0 = p[1], x1 = x0 + p[2], y1 = y0 + p[3];
    if (way === TOP) to.plane(x - c + s, y - s - c, Z + z + e, 2 * c, 2 * s, 0, -2 * s, 2 * c, 0, 0, 0, 1, x0, y0, x1, y1);
    else if ((way === BACK) !== this.swap) to.plane(x - c + s, y + 1 + e, Z + z - s - c, 2 * c, 0, 2 * s, -2 * s, 0, 2 * c, 0, 1, 0, x0, y1, x1, y0);
    else to.plane(x + 1 + e, y - c + s, Z + z - s - c, 0, 2 * c, 2 * s, 0, -2 * s, 2 * c, 1, 0, 0, x0, y1, x1, y0);
  }
  disc(name: string, u: number, v: number, z: number, r: number, angle: number): void { this.turn(TOP, name, u, v, z, r, angle); }
  wheel(name: string, u: number, v: number, z: number, r: number, angle: number): void { this.turn(BACK, name, u, v, z, r, angle); }
  swheel(name: string, u: number, v: number, z: number, r: number, angle: number): void { this.turn(SIDE, name, u, v, z, r, angle); }

  /** a small rectangle that faces the lens, w and h in px of the flat picture, its top left at the place */
  dot(u: number, v: number, z: number, c: string, w = 1, h = 1, push = 3): void { this.patch(u, v, z, 0, -h, w, h, push, push, c); }
  /** something worn or carried: dx px right and dy px down of the foot's place, on the very board of a figure that stands there, `push` units before it */
  bit(u: number, v: number, z: number, dx: number, dy: number, c: string, w = 1, h = 1, push = 1): void { push += this.free(u, v); this.patch(u, v, z, dx, -dy - h, w, h, pushed(-dy - h) + push, pushed(-dy) + push, c); }
  private free(u: number, v: number): number { return this.forth + (this.boxed ? Math.max(0, ROOMY - 1.41 * Math.min(u, v, this.w - u)) : 0); }
  private patch(u: number, v: number, z: number, r: number, up: number, w: number, h: number, low: number, high: number, c: string): void {
    const i = this.colour(c); if (i < 0) return;
    const n = this.atlas.across, x = i % n, y = (i / n) | 0, U = Math.round(u) + 0.5, V = Math.round(v) + 0.5, m = this.swap;
    (i >= this.atlas.opaque ? this.glass : this.solid).board(this.X + (m ? V : U), this.Y + (m ? U : V), this.Z + Math.round(z), r, up, w, h, low, high, x, y, x + 1, y + 1);
  }
  /** a picture that faces the lens; ox, oy: its top left from the place, px, down is more */
  card(name: string, u: number, v: number, z: number, ox: number, oy: number, push = 2): void {
    const p = this.pic(name); if (!p) return;
    const m = this.swap;
    (p[4] === 1 ? this.glass : this.solid).board(this.X + (m ? v : u) + 0.5, this.Y + (m ? u : v) + 0.5, this.Z + z, ox, -oy - p[3], p[2], p[3], push, push, p[0], p[1] + p[3], p[0] + p[2], p[1]);
  }
  line(u0: number, v0: number, z0: number, u1: number, v1: number, z1: number, c: string, half = 0.42): void {
    const i = this.colour(c); if (i < 0) return;
    const m = this.swap, { X, Y, Z } = this;
    (i >= this.atlas.opaque ? this.glass : this.solid).line(X + (m ? v0 : u0), Y + (m ? u0 : v0), Z + z0, X + (m ? v1 : u1), Y + (m ? u1 : v1), Z + z1, half, i % this.atlas.across, (i / this.atlas.across) | 0);
  }

  /** one picture of a figure, its foot at the place */
  private figure(who: string, clip: string, n: number, u: number, v: number, z: number): void {
    const c = this.atlas.cast[who]?.[clip];
    if (!c) { this.missed.add(`${who} ${clip}`); return; }
    const i = mod(n, c.length / 6) * 6, x = c[i], y = c[i + 1], w = c[i + 2], h = c[i + 3], left = c[i + 4], high = -c[i + 5], low = high - h, m = this.swap, push = this.free(u, v);
    const U = Math.round(u) + 0.5, V = Math.round(v) + 0.5, px = this.X + (m ? V : U), py = this.Y + (m ? U : V), pz = this.Z + Math.round(z), foot = Math.max(0, low), cut = y + high - foot;
    if (high > 0) this.solid.board(px, py, pz, left, foot, w, high - foot, pushed(foot) + push, pushed(high) + push, x, cut, x + w, y);
    if (low < 0) this.solid.board(px, py, pz, left, low, w, Math.min(high, 0) - low, pushed(low) + push, pushed(Math.min(high, 0)) + push, x, y + h, x + w, high > 0 ? cut : y);
  }
  spr(who: string, clip: string, u: number, v: number, z: number, late = 0, rate = 12): void { this.figure(who, clip, Math.floor((this.t + late) * rate + 1e-6), u, v, z); }
  /** a clip from its first picture on, `since` seconds after it began */
  play(who: string, clip: string, since: number, u: number, v: number, z: number, rate = 12): void { this.figure(who, clip, Math.max(0, Math.floor(since * rate + 1e-6)), u, v, z); }
  /** the clip of somebody who goes that way */
  way(du: number, dv: number): string { const a = this.swap ? dv : du, b = this.swap ? du : dv; return Math.abs(a) >= Math.abs(b) ? (a >= 0 ? 'move.se' : 'move.nw') : b >= 0 ? 'move.sw' : 'move.ne'; }
  /** to and fro along u between a and b, `secs` each way */
  walk(who: string, a: number, b: number, v: number, z: number, secs: number, late = 0): void {
    const q = mod(this.t + late, 2 * secs), on = q < secs, e = ss(0.04, 0.96, on ? q / secs : 2 - q / secs);
    this.spr(who, this.way(on ? b - a : a - b, 0), lerp(a, b, e), v, z, late);
  }
  /** somebody at their trip's place of now; the trip is given back, for what they carry */
  go(trip: Trip): Trip {
    const s = trip.at(this.t).steps[trip.step];
    if (s[0] === 'do') { if (s[1]) this.figure(trip.who, s[1], Math.floor(trip.since * 12 + 1e-6), trip.u, trip.v, trip.z); }
    else this.figure(trip.who, this.way(trip.du, trip.dv), Math.floor((this.t + trip.late) * 12 + 1e-6), trip.u, trip.v, trip.z);
    return trip;
  }
}
