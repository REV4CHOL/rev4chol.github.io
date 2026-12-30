/** THE MEADOW ON THE FLOOR (owner, 2026-12-27: a steampunk house, a beautiful meadow, "a beautiful clear lake with
 *  diverse and lively marine life", "a humanoid robot on a boat in the middle of the lake, fishing for robot fishes, and
 *  periodically catch one"; their pick of three drafts, 2026-12-28: the green meadow with the boiler cottage).
 *
 *  This file is where everything is: the ground's shape, what stands on it, and where whoever moves is at frame f of the
 *  day. Pure, no Pixi and no clock: the baker (scripts/make-meadow.mjs) and the floor (meadow/view.ts) read the same
 *  one. p runs toward the lower right and q toward the lower left, toward the films; one unit of each is one art pixel
 *  along the slab's side. */

/** The slab's two sides, art px, and the picture that holds it: room over it for the trees, a lip under its front. */
export const LP = 347, LQ = 387, W = 782, H = 510, OX = 411, OY = 118;
/** The meadow stands this much over the water; the block's front reaches this far down. */
export const BANK = 5, LIP = 7;
/** The day: 288 frames, twelve a second, and it closes on itself. */
export const DAY = 288, FPS = 12;
/** The frame it stands on with MOTION OFF: the fish is out of the water. */
export const STILL = 99;
/** The first pixel of light.png, where nothing is: three numbers the page reads back to know that the rest came whole.
 *  (The first of them says "nothing" in the shader's list too: its low three bits are 0.) */
export const MARK = [200, 77, 133] as const;

const TAU = Math.PI * 2;
export const hash = (a: number, b: number, s = 0): number => {
  let h = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263) ^ Math.imul(s + 11, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
const smooth = (t: number): number => t * t * (3 - 2 * t);
export function noise(x: number, y: number, s = 0): number {
  const xi = Math.floor(x), yi = Math.floor(y), fx = smooth(x - xi), fy = smooth(y - yi);
  const a = hash(xi, yi, s), b = hash(xi + 1, yi, s), c = hash(xi, yi + 1, s), d = hash(xi + 1, yi + 1, s);
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
}

const P = (x: number): number => x * LP, Q = (y: number): number => y * LQ;
/** Where the cottage's steps meet the grass: the path to the jetty begins here. */
const DOOR = [0.574, 0.293] as const;
/** The shore: how far from the far edge the meadow reaches, along p. */
export function shore(p: number): number {
  const x = p / LP;
  return LQ * (0.5 + 0.055 * Math.sin(x * 6.4 + 0.5) + 0.03 * Math.sin(x * 15 + 2.2)) + 4 * (noise(p / 9, 3.3, 7) - 0.5)
    - LQ * 0.1 * Math.exp(-(((x - 0.5) / 0.11) ** 2));
}
export const pathP = (q: number): number => LP * (DOOR[0] - (DOOR[0] - 0.5) * smooth(Math.min(1, Math.max(0, (q / LQ - DOOR[1]) / 0.075))));
export const PATH_FROM = LQ * (DOOR[1] - 0.015);
/** A point of the slab, h art px over it, as a pixel of the picture. */
export const at = (p: number, q: number, h = 0): [number, number] => [Math.round(OX + p - q), Math.round(OY + (p + q) / 2 - h)];

/** How much of the black hole's light reaches a point of the slab: it stands far behind the meadow and to its right, so 1 at the far
 *  right side, and little by the films. */
export const reaches = (p: number, q: number): number => Math.min(1, Math.max(0, 1.02 - 0.74 * (q / LQ) + 0.16 * (p / LP - 0.5)));

/** Something that stands: its figure, its ground point in the picture, what is drawn over what (the larger over), how
 *  far into its clip it begins, how much of the hole's light there is, and the soft shadow under it (baked into the ground). */
export interface Standing { fig: string; x: number; y: number; z: number; off: number; lit: number; shade?: readonly [number, number] }
/** Where a mover is at one frame: null when it is not there. `fade`: how much of the water lies over it, 0 to 1. */
export interface Pose { x: number; y: number; z: number; clip: string; frame: number; fade?: number }
export interface Mover { fig: string; under: boolean; shade?: readonly [number, number]; at(f: number): Pose | null }
/** A swimmer's loop, found by the baker (scripts/meadow/swims.mjs): an ellipse on the lake, so many laps a day. */
export interface Loop { cp: number; cq: number; rp: number; rq: number; ph: number; dir: number; laps: number }

type Place = readonly [fig: string, x: number, y: number, off?: number];
const HOUSE = [0.62, 0.2] as const, BOAT = [0.5, 0.77] as const;
/** The trees: a frame along the two far edges, and one willow at the water. */
const TREES: Place[] = [
  ['treepine', 0.06, 0.07, 0], ['treeoak', 0.17, 0.09, 9], ['treepine', 0.27, 0.05, 20], ['treeblossom', 0.08, 0.24, 5], ['treeoak', 0.9, 0.08, 30],
  ['treepine', 0.95, 0.2, 12], ['treeblossom', 0.9, 0.33, 22], ['treewillow', 0.2, 0.46, 0], ['treepine', 0.4, 0.04, 33], ['treesapling', 0.02, 0.36, 15],
];
const LOW: Place[] = [
  ['bush', 0.13, 0.17], ['bushberry', 0.33, 0.12], ['bush', 0.83, 0.17], ['fern', 0.3, 0.44], ['bushberry', 0.86, 0.4], ['fern', 0.05, 0.42], ['bush', 0.42, 0.13],
  ['lamppost', 0.42, 0.335], ['mailbox', 0.475, 0.32], ['sunbloom', 0.72, 0.31], ['sunbloom', 0.75, 0.325], ['mushroom', 0.2, 0.18], ['mushroom', 0.96, 0.44],
  ['rocka', 0.69, 0.375], ['rockb', 0.1, 0.41], ['rockc', 0.94, 0.38], ['clockbird', 0.31, 0.2], ['rabbit', 0.35, 0.42], ['rabbit', 0.8, 0.41],
];
/** What the tufts leave free, so that they can be seen. */
const CLEAR = [[0.31, 0.2], [0.35, 0.42], [0.8, 0.41], [0.475, 0.32]] as const;
const FIREFLIES = [[0.36, 0.3], [0.9, 0.27], [0.1, 0.12]] as const;
export const WATER_PLANTS: Place[] = [
  ['reeds', 0.1, 0.56], ['reeds', 0.15, 0.575], ['reeds', 0.9, 0.55], ['reeds', 0.95, 0.56], ['lilypad', 0.06, 0.62], ['lilyflower', 0.12, 0.655],
  ['lilypad', 0.8, 0.585], ['lilyflower', 0.87, 0.62], ['lilypad', 0.94, 0.64],
];
/** Where a fish leaps and at which frame; the whale; the octopus. */
export const LEAPS = [[0.7, 0.945, 150], [0.11, 0.72, 236]] as const, WHALE = [0.73, 0.915, 186] as const, OCTOPUS = [0.9, 0.9] as const;
export const JETTY = [0.5, shore(P(0.5)) - 3] as const; // (its ground point is its shore end, on the bank)

/** Everything that stays where it is, back to front. */
export function standing(): Standing[] {
  const out: Standing[] = [];
  const add = (fig: string, p: number, q: number, o: { off?: number; z?: number; shade?: readonly [number, number]; wet?: boolean } = {}): void => {
    const [x, y] = at(p, q, o.wet ? 0 : BANK);
    out.push({ fig, x, y, z: p + q + (o.z ?? 0), off: o.off ?? 0, lit: reaches(p, q), shade: o.shade });
  };
  const hp = P(HOUSE[0]), hq = Q(HOUSE[1]);
  add('houseboiler', hp, hq, { shade: [58, 30], z: 20 });
  for (const [fig, x, y, off] of TREES) add(fig, P(x), Q(y), { off, shade: [22, 9] });
  for (const [fig, x, y] of LOW) add(fig, P(x), Q(y), { off: Math.floor(hash(x * 100, y * 100) * 48), shade: [8, 3] });
  const fp = P(0.62), fq = Q(0.352);
  for (let i = 0; i < 3; i++) add('fencex', fp + i * 24, fq, { off: i * 7 });
  add('fencepost', fp + 72, fq);
  // tufts and flowers by drifts, clear of the house, the path, the water and the small ones who live there
  for (let i = 0, n = 0; i < 2400 && n < 120; i++) {
    const p = 6 + hash(i, 1, 5) * (LP - 12), q = 6 + hash(i, 2, 5) * (LQ * 0.6);
    if (q > shore(p) - 9) continue;
    if (Math.abs(p - hp) < 62 && Math.abs(q - hq) < 62) continue;
    if (q > PATH_FROM - 8 && Math.abs(p - pathP(q)) < 15) continue;
    if (CLEAR.some(([x, y]) => { const dx = p - q - P(x) + Q(y), dy = (p + q - P(x) - Q(y)) / 2; return Math.abs(dx) < 17 && dy > -8 && dy < 17; })) continue;
    const drift = Math.floor(p / 46) * 7 + Math.floor(q / 40), kind = hash(drift, 3, 5), r = hash(i, 4, 5);
    const fig = r < 0.42 ? 'tuft' : r < 0.6 ? 'tuftlong' : kind < 0.34 ? 'flowerpink' : kind < 0.67 ? 'flowerbone' : 'flowerlav';
    add(fig, p, q, { off: Math.floor((p + q) / 6) });
    n++;
  }
  for (const [x, y] of FIREFLIES) add('firefly', P(x), Q(y), { z: 40 });
  for (const [fig, x, y] of WATER_PLANTS) add(fig, P(x), Q(y), { off: Math.floor(x * 90), z: fig.startsWith('lily') ? -30 : 0, wet: true });
  add('jetty', P(JETTY[0]), JETTY[1], { z: -10 });
  return out.map((s, i) => ({ s, i })).sort((a, b) => a.s.z - b.s.z || a.i - b.i).map((x) => x.s);
}

// ---------------------------------------------------------------- the day

/** THE ROBOT'S DAY, clip by clip: he waits, the strike, the fight, the catch, a rest, a new cast. It adds up to DAY. */
export const FISHING: readonly (readonly [clip: string, frames: number])[] = [
  ['idle', 48], ['strike', 6], ['bite', 36], ['catch', 38], ['idle', 48], ['rest', 48], ['cast', 16], ['idle', 48],
];
/** The strike, and the frame the fish breaks the water (the catch's seventh). */
export const HOOKED = 48, OUT = 48 + 6 + 36 + 6;
const CATCH_FRAMES = 36;
/** The sheep's: it grazes, turns, trots, turns back. A `turn` names the first and the last frame of its quarter. */
const FLOCK: readonly (readonly [clip: string, frames: number, from?: number, to?: number])[] = [
  ['turn', 6, 0, 4], ['move.se', 60], ['turn', 6, 4, 0], ['idle', 72], ['turn', 6, 16, 12], ['move.nw', 60], ['turn', 6, 12, 16], ['idle', 72],
];
/** Which entry of a row of clips plays at frame f, and how far into it. */
export function playing<T extends readonly [string, number, ...unknown[]]>(row: readonly T[], f: number): { now: T; t: number } {
  let t = f;
  for (const now of row) { if (t < now[1]) return { now, t }; t -= now[1]; }
  return { now: row[0], t: 0 };
}
const ease = (x: number): number => smooth(Math.min(1, Math.max(0, x)));

const WAYS = ['se', 's', 'sw', 'w', 'nw', 'n', 'ne', 'e'] as const;
/** The heading of a step on the floor, one of eight. `six`: never straight at the eye or straight away from it, for a
 *  fish that cannot be read from there (the anglerfish). */
export function heading(dp: number, dq: number, six = false): string {
  const a = Math.atan2(dq, dp) / (Math.PI / 4), k = ((Math.round(a) % 8) + 8) % 8;
  return `move.${WAYS[six && (k === 1 || k === 5) ? (a < (k === 1 ? 1 : -3) ? k - 1 : k + 1) : k]}`;
}
/** Where a loop's swimmer is at t, 0 to 1 of the day. */
export function lap(s: Loop, t: number): [number, number] {
  const a = (s.dir * s.laps * t + s.ph) * TAU;
  return [s.cp + s.rp * Math.cos(a), s.cq + s.rq * Math.sin(a)];
}
/** The line's end, where the fish is hooked. */
export const HOOK = [P(BOAT[0]) - 11, Q(BOAT[1]) + 39] as const;
export const BOAT_AT = [P(BOAT[0]), Q(BOAT[1])] as const;

/** Everyone who moves. */
export function movers(loops: Record<string, Loop>): Mover[] {
  const out: Mover[] = [];
  const pose = (p: number, q: number, h: number, clip: string, frame: number, z = 0): Pose => { const [x, y] = at(p, q, h); return { x, y, z: p + q + z, clip, frame }; };

  // on the meadow
  for (const [x, y, r, fig] of [[0.3, 0.2, 14, 'butterfly'], [0.78, 0.3, 18, 'butterflylav'], [0.12, 0.33, 12, 'butterflybone']] as const) {
    out.push({ fig, under: false, at: (f) => {
      const a = (f / DAY) * TAU;
      return pose(P(x) + r * Math.cos(2 * a) + 6 * Math.cos(5 * a), Q(y) + r * Math.sin(3 * a), BANK + 14 + 5 * Math.sin(4 * a), 'idle', f, 30);
    } });
  }
  out.push({ fig: 'sheep', under: false, shade: [12, 5], at: (f) => {
    const { now, t } = playing(FLOCK, f), [clip, , from = 0, to = 0] = now;
    const go = f < 6 ? 0 : f < 66 ? (f - 6) / 60 : f < 150 ? 1 : f < 210 ? 1 - (f - 150) / 60 : 0;
    return pose(P(0.18) + go * P(0.15), Q(0.33), BANK, clip, clip === 'turn' ? Math.round(from + ((to - from) * (t + 1)) / 7) % 16 : t);
  } });

  // the robot, and the fish he is after: out of the deep, along the front, round the hook, taken, and then it fights
  out.push({ fig: 'fisher', under: false, at: (f) => {
    const { now, t } = playing(FISHING, f);
    return pose(BOAT_AT[0], BOAT_AT[1], 0, now[0], now[0] === 'catch' ? Math.min(t, CATCH_FRAMES - 1) : t);
  } });
  const COMES = 84;
  const chased = (t: number): [number, number] => {
    if (t < 60) { const u = ease(t / 60); return [HOOK[0] + 9 + 104 * (1 - u), HOOK[1] + 3 + 13 * Math.sin(u * Math.PI)]; }
    if (t < COMES) { const a = ((t - 60) / 12) * TAU; return [HOOK[0] + 9 * Math.cos(a), HOOK[1] + 3 + 7 * Math.sin(a)]; }
    return [HOOK[0] + 4 + 5 * Math.sin(t * 1.9), HOOK[1] + 3 + 5 * Math.cos(t * 1.3)];
  };
  out.push({ fig: 'robokoi', under: true, at: (f) => {
    const t = (f - (HOOKED - COMES) + DAY) % DAY;
    if (t >= OUT - HOOKED + COMES) return null;
    const [p, q] = chased(t), [a, b] = chased(t + 1), free = t < COMES;
    return { ...pose(p, q, 0, free ? heading(a - p, b - q) : Math.floor(t / 5) % 2 ? 'move.sw' : 'move.w', free ? f : f * 2), fade: Math.max(0.1, 0.96 - t * 0.055) };
  } });

  // the lake
  const swim = (name: string, fig: string, fade: number, o: { off?: number; dp?: number; dq?: number; still?: boolean; six?: boolean } = {}): void => {
    const s = loops[name];
    if (!s) return;
    out.push({ fig, under: true, at: (f) => {
      const [p, q] = lap(s, f / DAY), [a, b] = lap(s, (f + 1) / DAY);
      return { ...pose(p + (o.dp ?? 0), q + (o.dq ?? 0), 0, o.still ? 'idle' : heading(a - p, b - q, o.six), f + (o.off ?? 0)), fade };
    } });
  };
  swim('ray', 'ray', 0.4);
  swim('eel', 'eel', 0.34);
  swim('roboangler', 'roboangler', 0.34, { six: true });
  swim('turtle', 'turtle', 0.1);
  swim('koi', 'koi', 0.1);
  swim('koi2', 'koi', 0.18, { off: 5 });
  swim('robokoi', 'robokoi', 0.14, { off: 3 });
  swim('jelly', 'lakejelly', 0.32, { still: true });
  for (let i = 0; i < 6; i++) swim('sardines', 'robosardine', 0.16 + (i % 3) * 0.06, { off: i * 2, dp: (i % 3) * 14 - 14, dq: Math.floor(i / 3) * 14 - 7 + (i % 3) * 3 });
  for (let i = 0; i < 7; i++) swim('minnows', 'minnow', 0.08 + (i % 3) * 0.05, { off: i * 3, dp: (i % 3) * 10 - 10, dq: Math.floor(i / 3) * 9 - 8 + (i % 2) * 3 });
  out.push({ fig: 'octopus', under: true, at: (f) => ({ ...pose(P(OCTOPUS[0]), Q(OCTOPUS[1]), 0, 'idle', f), fade: 0.26 }) });
  for (const [x, y, from] of LEAPS) out.push({ fig: 'leaper', under: false, at: (f) => (f >= from && f < from + 20 ? pose(P(x), Q(y), 0, 'act', f - from) : null) });
  out.push({ fig: 'whale', under: false, at: (f) => (f >= WHALE[2] && f < WHALE[2] + 40 ? pose(P(WHALE[0]), Q(WHALE[1]), 0, 'act', f - WHALE[2]) : null) });
  for (let i = 0; i < 6; i++) {
    const from = Math.floor(hash(i, 8) * (DAY - 12)), p = P(0.1 + 0.8 * hash(i, 9)), q = Q(0.62 + 0.3 * hash(i, 10));
    out.push({ fig: 'ripple', under: false, at: (f) => (f >= from && f < from + 10 ? pose(p, q, 0, 'act', f - from, -50) : null) });
  }
  return out;
}
