/** CLAUDE: a bridge full of screens round a core that thinks, and its helpers at work side by side.
 *  The story, once in 12 s: the crab's machine makes a blue block; the carrier takes it along the front and throws it into the core; the core
 *  flares, its pulses run through the cables, the big tree of branches is finished, the watcher goes wild; the core throws an answer back
 *  (orange), and it is carried home. Drawn in the bench (rooms/claude.js); its still parts are baked from there. */
import { clamp, hash, lerp, mod, ss, type Live } from './live';
import { air, cB, cBone, cG, cT, cU, cW, tints, type RoomLife } from './room';

const LOOP = 12, FLARE = 5.5, DONE = 7, R = Math.round, F = Math.floor, CU = 44, CV = 14, CZ = 27;

// ---- the screens: along their wall, their foot, how wide, how high
type Place = readonly [at: number, z: number, w: number, h: number];
const BACK = {
  tree: [47, 27, 21, 26], code: [47, 10, 21, 13], wave: [28, 42, 14, 11], build: [28, 27, 14, 12], wins: [11, 40, 12, 13], bars: [11, 27, 12, 10], meter: [3, 27, 5, 26], scan: [3, 10, 19, 13],
  big: [73, 27, 29, 26], low: [73, 10, 29, 13], wide: [28, 58, 41, 26], tiles: [73, 58, 29, 26], top: [3, 58, 21, 26],
} satisfies Record<string, Place>;
const SIDE = { map: [4, 27, 13, 13], eq: [4, 43, 13, 14], keys: [20, 28, 13, 16], list: [20, 47, 13, 26], hi: [4, 61, 13, 23], hi2: [20, 77, 13, 8] } satisfies Record<string, Place>;
const BLUE = 'rgba(42,134,245,0.2)', TEAL = 'rgba(28,144,136,0.24)', VIOLET = 'rgba(86,72,238,0.24)', WARM = 'rgba(230,134,86,0.24)', HALO = 'rgba(230,134,86,0.13)';
/** one screen to draw on: x from its left, y from its foot, cut at its edges */
class Pane {
  private k!: Live; private place: Place = [0, 0, 1, 1]; private side = false;
  on(k: Live, place: Place, tint: string, side = false): void { this.k = k; this.place = place; this.side = side; this.put(0, 0, place[2], place[3], tint); }
  put(x: number, y: number, w: number, h: number, c: string): void {
    const { k, place } = this;
    x = R(x); y = R(y); w = R(w); h = R(h);
    if (x < 0) { w += x; x = 0; }
    if (y < 0) { h += y; y = 0; }
    w = Math.min(w, place[2] - x); h = Math.min(h, place[3] - y);
    if (w < 1 || h < 1) return;
    if (this.side) k.side(2, place[0] + x, place[1] + y, w, h, c); else k.back(place[0] + place[2] - x - w, 2, place[1] + y, w, h, c);
  }
}
const p = new Pane();
/** lines being typed: the lowest grows, the others have gone up */
function typed(w: number, h: number, t: number, rate: number, colours: readonly string[], seed: number): void {
  const n = F(t * rate), f = t * rate - n, rows = F((h - 1) / 3);
  for (let r = 0; r < rows; r++) {
    const id = n - r, y = 1 + r * 3, x = 1 + F(hash(id, seed) * 3) * 2, l = 3 + hash(id, seed + 1) * (w - x - 5);
    p.put(x, y, r ? l : Math.max(1, l * f), 2, r ? colours[F(hash(id, seed + 2) * colours.length)] : cBone);
    if (r && r % 2 === 0 && l < w * 0.5) p.put(x + l + 2, y, w - x - l - 4, 2, colours[(id & 1) + 1]);
  }
}
/** the tree of branches on the big screen: g 0..1 how far it has grown; every other one the other way round */
const W = 21, MID = 10, Y1 = 7, Y2 = 14, Y3 = 21, LIMBS: readonly (readonly [x: number, tips: readonly number[]])[] = [[4, [1, 6]], [15, [11, 15, 19]]];
const part = (g: number, a: number, b: number): number => clamp((g - a) / (b - a));
function bar(flip: boolean, x0: number, x1: number, y: number, k: number, c: string): void { const a = flip ? W - 1 - x0 : x0, b = flip ? W - 1 - x1 : x1, l = Math.max(1, Math.abs(b - a) * k); p.put(b < a ? a - l : a, y, l + 1, 1, c); }
function tree(g: number, hot: boolean, n: number): void {
  const c1 = hot ? cW[5] : cB[3], c2 = hot ? cW[6] : cT[4], c3 = hot ? cW[7] : cB[5], flip = (n & 1) === 1;
  p.put(MID, 1, 1, (Y1 - 1) * part(g, 0, 0.12), c1);
  if (g > 0.02) p.put(MID - 1, 1, 3, 2, c3);
  for (let s = 0; s < 2; s++) {
    const o = s * 0.08, [x, tips] = LIMBS[s];
    if (g > 0.12 + o) bar(flip, MID, x, Y1, part(g, 0.12 + o, 0.25 + o), c1);
    if (g > 0.25 + o) p.put(flip ? W - 1 - x : x, Y1, 1, (Y2 - Y1) * part(g, 0.25 + o, 0.4 + o), c1);
    for (let e = 0; e < tips.length; e++) {
      const tx = tips[e], q = 0.4 + o + e * 0.09, at = flip ? W - 1 - tx : tx, top = Y3 - ((tx * 5 + n * 3) % 5);
      if (tx !== x && g > q) bar(flip, x, tx, Y2, part(g, q, q + 0.1), c2);
      if (g > q + 0.1) p.put(at, Y2, 1, (top - Y2) * part(g, q + 0.1, q + 0.28), c2);
      if (g > q + 0.28) p.put(at - 1, top, 3, 3, c3);
    }
  }
}

// ---- the cables: ways from the core to its screens and stations
type Point = readonly [u: number, v: number, z: number];
const WAYS = ([
  [[44, 5, 1], [44, 2, 1], [44, 2, 55]], [[35, 12, 1], [25, 12, 1], [25, 2, 1], [25, 2, 55]], [[35, 16, 1], [27, 16, 1]], [[53, 4, 1], [70, 4, 1], [70, 2, 1], [70, 2, 86]], [[53, 12, 1], [63, 12, 1]],
] as readonly (readonly Point[])[]).map((points) => {
  let long = 0;
  const parts = points.slice(1).map((b, i) => { const a = points[i], l = Math.abs(b[0] - a[0]) + Math.abs(b[1] - a[1]) + Math.abs(b[2] - a[2]), from = long; long += l; return { a, b, l, from }; });
  return { parts, long };
});
/** the console's curved edge */
const front = (u: number): number => 30 - R(5 * ((u - 46) / 20) ** 2);

// ---- who is where at t
/** one that types: dashes to a key, hammers it, dashes on. How far over the keys, towards more u or less, its hop, whether it hammers, and the lines it has typed */
interface Typist { u: number; on: boolean; hop: number; hit: boolean; lines: number }
const atConsole: Typist = { u: 0, on: false, hop: 0, hit: false, lines: 0 }, atDesk: Typist = { ...atConsole };
/** which of four keys is its n-th: never the same twice running */
const key = (n: number, seed: number): number => { const q = F(hash(n, seed) * 4); return q === F(hash(n - 1, seed) * 4) ? (q + 2) % 4 : q; };
function types(o: Typist, t: number, a: number, b: number, secs: number, seed: number): void {
  const n = F(t / secs), f = t / secs - n, x = a + ((b - a) * key(n - 1, seed)) / 3, y = a + ((b - a) * key(n, seed)) / 3;
  o.u = R(lerp(x, y, ss(0, 0.4, f))); o.on = y > x; o.hit = f > 0.4; o.hop = o.hit ? R(2 * Math.abs(Math.sin((f - 0.4) * 21))) : 0; o.lines = n + ss(0.35, 1, f);
}
const at = {
  /** the time round and how far into it */ n: 0, q: 0, /** the carrier */ cu: 0, cc: '', /** who has the console, and who the desk at the back: each hammers its keys and has a screen that follows it */ d: atConsole, b: atDesk,
  /** the crab that makes the blocks */ au: 0, act: false, /** the watcher */ wu: 0, wz: 0, wc: '', wild: false, /** the core fed, the tree growing (whole at DONE) */ flare: 0, grow: 0,
};
function who(t: number): typeof at {
  const o = at, q = mod(t, LOOP), w = t * 1.1;
  o.n = F(t / LOOP); o.q = q;
  o.cu = R(q < 1.2 ? 21 : q < 3.6 ? lerp(21, 52, (q - 1.2) / 2.4) : q < 6.6 ? 52 : q < 9 ? lerp(52, 21, (q - 6.6) / 2.4) : 21);
  o.cc = q > 1.2 && q < 3.6 ? 'move.sw' : (q > 4.8 && q < 5.7) || q > 10.2 ? 'act' : 'move.ne';
  types(o.d, t, 33, 60, 1.15, 7); types(o.b, t + 0.5, 66, 79, 0.95, 12);
  o.au = R(14 + 2 * Math.sin(t * 0.9)); o.act = mod(t, 4.4) < 3.7;
  // (he paces before the big screen, and goes wild when the tree is done)
  o.wild = q > DONE && q < DONE + 2.2; o.wu = R(87 + (o.wild ? 0 : 3.4 * Math.sin(w))); o.wz = o.wild ? R(5 * Math.abs(Math.sin((q - DONE) * 5.7))) : 0;
  o.wc = o.wild && q < DONE + 1.15 ? 'act' : o.wild || Math.cos(w) <= 0 ? 'move.ne' : 'move.sw';
  o.flare = q > FLARE ? Math.exp(-(q - FLARE) * 0.9) : 0; o.grow = clamp(mod(q - DONE - 2, LOOP) / (LOOP - 2));
  return o;
}

// ---- the core and the blocks
const warmth = tints('255,160,90', 0.08, 0.47, 8);
/** a round light that faces the lens: rectangles round one middle, so that no lens finds a gap between them */
function ball(k: Live, r: number, c: string, push: number): void {
  r = Math.max(2, r);
  for (let a = R(r / 2); a > 0; a--) { const h = R(Math.sqrt(Math.max(0, r * r - (2 * a - 1) ** 2))); if (h > 0) air(k, CU, CV, CZ, -2 * a, -h, c, 4 * a, 2 * h, push); }
}
/** a small light that goes round the core, before it and behind it */
function mote(k: Live, t: number, e: number): void {
  const an = t * 1.5 + e * 1.5708, a = 20 * Math.cos(an), y = Math.sin(an), near = y >= 0;
  k.dot(CU - a / 2 + 5 * y, CV + a / 2 + 5 * y, CZ + y + (e % 2 ? 1 : -1) * a * 0.38, near ? cW[7] : cW[4], near ? 3 : 2, 2);
}
/** a block, 5 units a side: its back, its side, its top */
const COLD = [cB[3], cB[2], cB[5]] as const, ANSWER = [cW[5], cW[4], cW[7]] as const;
function cube(k: Live, u: number, v: number, z: number, c: readonly [string, string, string], h = 5): void { u = R(u); v = R(v); z = R(z); h = R(h); if (h < 1) return; k.side(u + 4, v, z, 5, h, c[1]); k.back(u, v + 4, z, 5, h, c[0]); k.top(u, v, z + h, 5, 5, c[2]); }
const HOME: Point = [12, 24, 6], HEART: Point = [CU - 2, CV + 2, CZ - 2];
/** one that is thrown from one place to another, `high` units over the straight way at its middle */
function thrown(k: Live, a: Point, u: number, v: number, z: number, f: number, high: number, c: readonly [string, string, string]): void { cube(k, lerp(a[0], u, f), lerp(a[1], v, f), lerp(a[2], z, f) + high * Math.sin(Math.PI * f), c); }

/** the screens whose upper edge burns when the tree is whole */
const RIMS: readonly Place[] = [BACK.tree, BACK.wave, BACK.wins, BACK.big, BACK.wide];
const CODE = [cU[8], cB[4], cU[7], cT[4]], BIG = [cU[8], cB[4], cT[4], cU[7]], LIST = [cB[4], cT[4], cU[8]];
const NODES = [1, 3, 5, 10, 8, 4, 11, 9], SPEED = [0.31, 0.17, 0.23], LOADS = [cW[6], cW[5], cU[8]], WINDOWS = [cB[2], cU[5], cB[3]], HEADS = [cB[4], cU[8], cW[6]], SCANNED = [cB[3], cT[3], cU[7], cB[4]], TILES = [cT[3], cB[3], cT[4], cU[7], cT[2], cB[2], cT[3]], BUILT = [cU[7], cU[8], cB[3]];
function farWall(k: Live, t: number, o: typeof at): void {
  const { q, n, grow, d, b } = o, done = q > DONE && q < DONE + 1.8;
  p.on(k, BACK.tree, done && (q * 5) % 2 < 1.2 ? cW[2] : BLUE); tree(grow, done, n + (q > DONE + 2 ? 1 : 0));
  p.on(k, BACK.code, VIOLET); typed(21, 13, b.lines, 1, CODE, 3);
  p.on(k, BACK.wave, TEAL); for (let x = 0; x < 7; x++) { const far = Math.abs(x - ((60 - d.u) / 27) * 6); p.put(x * 2, 3 + 2.4 * Math.sin(x * 0.8 - t * 3.2) + (far < 1.6 ? (d.hit ? 5 : 2) * (1 - far / 1.8) : 0), 2, 3, far < 0.6 ? (d.hit ? cBone : cW[6]) : cT[4]); }
  // (blocks that fall into their places)
  const g = mod(t * 1.4, 7), m = F(g);
  p.on(k, BACK.build, VIOLET); for (let e = 0; e < Math.min(m, 6); e++) p.put(1 + (e % 3) * 4, 1 + F(e / 3) * 4, 3, 3, BUILT[e % 3]);
  if (m < 6) p.put(1 + (m % 3) * 4, lerp(10, 1 + F(m / 3) * 4, g - m), 3, 3, cW[6]);
  p.on(k, BACK.wins, BLUE); for (let e = 0; e < 3; e++) { const f = clamp(mod(t * 0.5, 2) * 3 - e * 1.4), x = e * 2, y = 5 - e * 2; if (f > 0) p.put(x, y, 8, 7 * f, WINDOWS[e]); if (f > 0.8) p.put(x, y + 6, 8, 1, HEADS[e]); }
  p.on(k, BACK.bars, WARM); for (let e = 0; e < 3; e++) { const f = mod(t * SPEED[e] + e * 0.37, 1.12); p.put(1, 1 + e * 3, 10 * clamp(f), 2, f > 1 ? cBone : LOADS[e]); }
  const l = 13 + 6 * Math.sin(t * 1.9) + 4 * Math.sin(t * 4.3);
  p.on(k, BACK.meter, TEAL); p.put(1, 1, 3, l, cT[3]); p.put(1, l + 1, 3, 2, cT[5]); p.put(1, Math.max(l + 4, 20 + 3 * Math.sin(t * 0.8)), 3, 1, cW[6]);
  const x = mod(t * 7, 22), first = F((t * 7) / 22) * 7;
  p.on(k, BACK.scan, BLUE); for (let e = 0; e < 4; e++) if (1 + e * 4.6 < x) p.put(1 + e * 4.6, 1 + F(hash(first + e, 5) * 6), 4, 2 + F(hash(first + e, 9) * 5), SCANNED[F(hash(first + e, 3) * 4)]);
  p.put(x, 0, 1, 13, cB[5]);
  // (what only the lens in front sees: the wall's left end and its upper row)
  p.on(k, BACK.big, done ? WARM : VIOLET); typed(29, 26, t, 1.7, BIG, 21);
  p.on(k, BACK.low, BLUE); for (let e = 0; e < 6; e++) p.put(1 + e * 5, 1, 3, 2 + 9 * hash(F(t * 2.5 + e * 0.4), e + 60), e === mod(F(t * 2), 6) ? cW[6] : cB[3]);
  p.on(k, BACK.wide, BLUE); for (let e = 0; e < 14; e++) { const y = 13 + 9 * Math.sin(e * 0.55 + t * 1.5) * Math.cos(e * 0.2 - t * 0.6); p.put(e * 3, y, 3, 3, e === mod(F(t * 5), 14) ? cBone : cB[4]); if (e % 2) p.put(e * 3, 1, 3, 1 + y * 0.35, cU[6]); }
  p.on(k, BACK.tiles, TEAL); for (let e = 0; e < 7; e++) { const f = F(t * 1.6 + e * 0.3) + e * 9; p.put(1 + F(hash(f, 1) * 4) * 7, 1 + F(hash(f, 2) * 3) * 8, 6, 7, TILES[e]); }
  p.on(k, BACK.top, VIOLET); p.put(1, 2, 19 * mod(t * 0.21, 1), 4, cW[5]); p.put(1, 9, 19 * mod(t * 0.13, 1), 4, cU[7]); p.put(1, 16, 19 * mod(t * 0.34, 1), 4, cU[8]);
}
function sideWall(k: Live, t: number, q: number, act: boolean): void {
  p.on(k, SIDE.eq, BLUE, true); for (let e = 0; e < 4; e++) p.put(1 + e * 3, 1, 2, 3 + 9 * Math.abs(Math.sin(t * (1.3 + e * 0.37) + e)), e === 2 ? cW[5] : cB[4]);
  p.on(k, SIDE.list, BLUE, true); typed(13, 26, t, 3.1, LIST, 40);
  // (a way found from node to node)
  p.on(k, SIDE.map, VIOLET, true);
  const g = mod(t * 0.42, 1.25) * 3;
  for (let e = 0; e < 3; e++) {
    const x0 = NODES[e * 2], y0 = NODES[e * 2 + 1], x1 = NODES[e * 2 + 2], y1 = NODES[e * 2 + 3], a = clamp(g - e) * 2;
    if (a > 0) p.put(x0, y0, (x1 - x0) * clamp(a) + 1, 1, cU[8]);
    if (a > 1) p.put(x1, Math.min(y0, y0 + (y1 - y0) * (a - 1)), 1, Math.abs(y1 - y0) * (a - 1) + 1, cU[8]);
  }
  for (let e = 0; e < 4; e++) p.put(NODES[e * 2] - 1, NODES[e * 2 + 1] - 1, 3, 3, g > e ? cW[6] : cU[7]);
  p.on(k, SIDE.keys, q > 9.6 && q < 11 ? WARM : TEAL, true); for (let e = 0; e < 4; e++) { const f = act ? hash(F(t * 6.5 + e * 0.6), e + 2) : 0.08; p.put(1 + e * 3, 1, 2, 2 + 12 * f, f > 0.75 ? cBone : cT[4]); }
  p.on(k, SIDE.hi, TEAL, true); p.put(1, mod(t * 5, 26) - 3, 11, 4, cT[3]);
  p.on(k, SIDE.hi2, WARM, true); p.put(1, 1, 11 * mod(t * 0.3, 1.1), 3, cW[5]);
}

export const claude: RoomLife = {
  live(k) {
    const t = k.t, o = who(t), warm = 1 + 0.35 * Math.sin(t * 1.7) + 1.6 * o.flare;
    // (the core's light on the floor, where it is free)
    k.top(53, 4, 1, 10, 7, warmth(0.16 * warm)); k.top(24, 4, 1, 11, 7, warmth(0.16 * warm)); k.top(30, 31, 1, 32, 5, warmth(0.12 * warm));
    k.spr('beetle', o.b.on ? 'move.sw' : 'move.ne', o.b.u, 10, 6 + o.b.hop, 0, 14);
    k.spr('ballcrab', o.act ? 'act' : 'idle', o.au, 19, 6, 0, 13);
    k.spr('beetle', o.d.on ? 'move.sw' : 'move.ne', o.d.u, front(o.d.u) - 4, 7 + o.d.hop, 0.4, 15);
    k.spr('faderfrog', o.wc, o.wu, 32, o.wz, 0, o.wild ? 12 : 9);
    k.spr('beetle', o.cc, o.cu, 33, 0, 0.2, o.q > 1.2 && o.q < 9.2 && o.cc !== 'act' ? 16 : 8);
  },
  glow(k) {
    const t = k.t, o = who(t), { q, d, b: desk } = o, F7 = F(t * 7);
    farWall(k, t, o); sideWall(k, t, q, o.act);
    if (q > DONE && q < DONE + 1.8) for (const [u, z, w, h] of RIMS) k.back(u - 1, 3, z + h, w + 2, 1, cW[6]);
    // -- the pulses in the cables; after the flare they run thicker
    const big = o.flare > 0.25 ? 2 : 0;
    for (let e = 0; e < WAYS.length; e++) {
      const { parts, long } = WAYS[e], many = long > 40 ? 2 : 1;
      for (let j = 0; j < many; j++) {
        const s = mod(t * 22 + (j * long) / many + e * 13, long);
        let i = 0;
        while (i < parts.length - 1 && s >= parts[i].from + parts[i].l) i++;
        const { a, b, l, from } = parts[i], f = (s - from) / l, u = R(lerp(a[0], b[0], f)), v = R(lerp(a[1], b[1], f));
        if (a[2] !== b[2]) { const z = R(lerp(a[2], b[2], f)); k.back(u, 2, z, 2, Math.min(4 + big * 2, 88 - z), cW[6]); } else if (a[0] !== b[0]) k.top(u, v, 2, 5 + big, 2, cW[6]); else k.top(u, v, 2, 2, 4, cW[6]);
      }
    }
    // -- the core: it breathes, it flares when it is fed
    const r = 10.4 + 0.8 * Math.sin(t * 1.7) + 2.6 * o.flare;
    for (let e = 0; e < 2; e++) { const f = mod(t * 1.6 + e * 0.5, 1); air(k, CU, CV, 12 + R(5 * f), e ? -2 : -4, 0, f < 0.5 ? cW[7] : cW[6], e ? 4 : 8, 1, 0.5); }
    for (let e = 0; e < 4; e++) { const an = -t * 1.3 + e * 1.5708; k.back(R(CU - 1 + 15 * Math.cos(an)), CV + 1, R(CZ - 1 + 15 * Math.sin(an)), 3, 3, e & 1 ? cW[6] : cBone); }
    for (let e = 0; e < 4; e++) mote(k, t, e);
    ball(k, r + 4, HALO, 0.5); ball(k, r, cW[5], 1); ball(k, r - 2.8 + o.flare, cW[6], 1.5); ball(k, r - 6.4 + 2 * o.flare, cW[7], 2);
    for (let e = 0; e < 3; e++) { const an = t * (0.9 + e * 0.3) + e * 2.1; air(k, CU, CV, CZ, -2 * R(2.6 * Math.cos(an)), -R(4.5 * Math.sin(an * 1.3)), e ? cW[7] : cW[5], 3, 2, 2.5); }
    // -- the keys that answer to who presses them, and a light that runs along the console's edge
    for (let e = -1; e < 2; e++) { const u = d.u + e * 5; if (u > 27 && u < 63) k.top(u, front(u) - 3, 8, 3, 2, d.hit ? (e ? cW[6] : cBone) : cW[5]); }
    for (let e = 0; e < 3; e++) {
      const f = F7 + e * 31, x = 28 + F(hash(f, 1) * 34), u = desk.u - 5 + e * 5;
      k.top(x, front(x) - 6, 8, 2, 2, e ? cB[4] : cG[5]);
      if (o.act) k.top(4 + F(hash(f, 4) * 7) * 3, 23 + F(hash(f, 5) * 2) * 2, 7, 2, 2, e ? cT[4] : cBone);
      if (u > 63 && u < 82) k.top(u, 11, 7, 3, 2, desk.hit ? (e === 1 ? cBone : cB[4]) : cB[3]);
    }
    const edge = 26 + F(mod(t * 16, 40) / 2) * 2;
    k.back(edge, front(edge + 0.5), 3, 4, 1, cW[7]);
    // -- the block, from hand to hand: made, carried, thrown in; the answer thrown back, carried home, taken in
    const hu = o.cu - 2;
    if (q < 0.8) cube(k, ...HOME, COLD); else if (q < 1.2) thrown(k, HOME, hu, 30, 9, (q - 0.8) / 0.4, 5, COLD); else if (q < 4.7) cube(k, hu, 30, 9, COLD); else if (q < FLARE) thrown(k, HEART, hu, 30, 9, 1 - (q - 4.7) / 0.8, 9, COLD);
    else if (q > 5.7 && q < 6.4) thrown(k, HEART, hu, 30, 9, (q - 5.7) / 0.7, 9, ANSWER); else if (q >= 6.4 && q < 9.4) cube(k, hu, 30, 9, ANSWER); else if (q >= 9.4 && q < 9.8) thrown(k, HOME, hu, 30, 9, 1 - (q - 9.4) / 0.4, 5, ANSWER);
    else if (q >= 9.8 && q < 10.6) cube(k, ...HOME, ANSWER, 5 - (q - 9.8) * 6); else if (q > 11) cube(k, ...HOME, COLD, 1 + (q - 11) * 4);
  },
};
