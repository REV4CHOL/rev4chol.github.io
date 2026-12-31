/** HOW HE MOVES (owner, 2026-12-30: "Make sure our god is animated too"; of three ways "slow and huge", and: "his chest only breathing on the energy
 *  black mass particle side of his body. His other side is robotic metal, so it cannot be breathing ... more like energy pulsing, not normal human
 *  breathing. he is a god beyond our comprehension").
 *  - THE BLACK MASS: fronts of energy set out from deep in his chest, at uneven times, and run outwards through its blocks. A block swells as a front
 *    passes and sinks back; the light in it is the shader's (GODF), by the same fronts. No in and out, no rhythm of lungs.
 *  - THE METAL never swells. His head turns, both halves about one neck, after what his eyes follow; the metal half a moment later.
 *  - The raised arm drifts, its fingers close and open one after the other, the ring of blocks goes round his head, what is loose floats.
 *  All of it is a function of the time alone. Pure; no DOM. */
import type { V3 } from './story';

/** his own three ways, in the world's dots */
const ALONG: V3 = [0.70711, -0.35355, 0.61237], UP: V3 = [0, 0.86603, 0.5], AHEAD: V3 = [-0.70711, -0.35355, 0.61237];
/** the blocks of the black mass, by their number in his mesh (24 corners each); the others are metal and lamps */
const RUNS: readonly (readonly [number, number])[] = [[0, 5], [11, 26], [28, 28], [30, 30], [32, 32], [34, 34], [39, 39], [49, 54], [71, 76]];
export const isMass = (block: number): boolean => RUNS.some(([a, b]) => block >= a && block <= b);
/** One block of his: 24 corners of his mesh, one after the other. */
export interface Block { bone: number; mass: boolean; mid: V3; half: number }
/** His blocks as they lie in his mesh, and the middle of each of his bones. */
export function blocksOf(P: Float32Array, B: Uint16Array, bones: number): { blocks: Block[]; mids: V3[] } {
  const mids = Array.from({ length: bones }, () => [0, 0, 0, 0]), blocks: Block[] = [];
  for (let b = 0; b < P.length / 72; b++) {
    const mid: [number, number, number] = [0, 0, 0], bone = B[b * 48], own = mids[bone];
    for (let v = b * 24; v < b * 24 + 24; v++) for (let r = 0; r < 3; r++) { mid[r] += P[v * 3 + r] / 24; own[r] += P[v * 3 + r]; }
    own[3] += 24;
    blocks.push({ bone, mass: isMass(b), mid, half: Math.hypot(P[b * 72] - mid[0], P[b * 72 + 1] - mid[1], P[b * 72 + 2] - mid[2]) });
  }
  return { blocks, mids: mids.map((m) => [m[0] / m[3], m[1] / m[3], m[2] / m[3]] as V3) };
}
/** For the card: every corner's block, its middle, and 1 where it is of the black mass. */
export function middles(blocks: readonly Block[]): Float32Array {
  const a = new Float32Array(blocks.length * 96);
  blocks.forEach((q, b) => { for (let v = 0; v < 24; v++) a.set([...q.mid, q.mass ? 1 : 0], (b * 24 + v) * 4); });
  return a;
}
/** HIS FACE: the two boxes that carry its eyes, eight corners each as they are cut, and the bones that move them */
export const FACE_BONES = ['nighthead', 'machinehead'] as const;
export function faceBoxes(names: readonly string[], blocks: readonly Block[], P: Float32Array): { bones: number[]; at: Float32Array } {
  const bones = FACE_BONES.map((q) => names.indexOf(q)), at = new Float32Array(48);
  bones.forEach((bone, b) => {
    const box = blocks.reduce((most, q, i) => (q.bone === bone && (most < 0 || q.half > blocks[most].half) ? i : most), -1), seen = new Set<string>();
    for (let v = box * 24; v < box * 24 + 24 && seen.size < 8; v++) { const p = P.subarray(v * 3, v * 3 + 3), key = p.join(); if (!seen.has(key)) { at.set(p, (b * 8 + seen.size) * 3); seen.add(key); } }
  });
  return { bones, at };
}

/** Which block of his carries a thing that lies on him: the one with a face in its plane that reaches round its place. */
export function carrierOf(at: ArrayLike<number>, n: ArrayLike<number>, P: Float32Array): number {
  let best = Infinity, block = -1;
  for (let q = 0; q < P.length / 12; q++) {
    const c = [0, 1, 2].map((r) => (P[q * 12 + r] + P[q * 12 + 3 + r] + P[q * 12 + 6 + r] + P[q * 12 + 9 + r]) / 4), to = [0, 1, 2].map((r) => at[r] - c[r]), off = Math.abs(dot(to, n)), corner = [0, 1, 2].map((r) => P[q * 12 + r] - c[r]);
    if (Math.abs(dot(corner, n)) > 0.05 * Math.hypot(...corner) || off > 4 || Math.hypot(...to) > Math.hypot(...corner)) continue;
    const far = off + Math.hypot(...to) * 1e-3;
    if (far < best) { best = far; block = Math.floor(q / 6); }
  }
  return block;
}
/** how much bigger a block is than at rest */
export const swell = (q: Block, fronts: Float32Array): number => (q.mass ? SWELL * energy(Math.hypot(q.mid[0] - CORE[0], q.mid[1] - CORE[1], q.mid[2] - CORE[2]), fronts) : 0);

/* ------------------------------------------------------------------------------------------------- the fronts */
/** where they set out, how fast they run (dots a second), how fast one fades behind its edge (1/s) and how much a block swells in a whole one */
export const CORE: V3 = [-66, 190, 20], SPEED = 150, FADES = 1.35, SWELL = 0.035;
/** how many are told to the shader at once, and how often one sets out, about */
export const FRONTS = 4;
const EVERY = 6.6, ECHO = 0.85, WEAKER = 0.65;
const hash = (n: number): number => { const v = Math.sin(n * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };
const sets = (k: number): number => (k + 0.5 * hash(k)) * EVERY, might = (k: number): number => 0.6 + 0.4 * hash(k + 71);
/** how many have set out by now */
export const pulses = (t: number): number => { const k = Math.floor(t / EVERY); return k + (sets(k) <= t ? 1 : 0); };
/** The last fronts, the newest first: how long each has run, s, and its might. Every third has an echo close behind it. */
export function frontsAt(t: number, to: Float32Array): void {
  to.fill(0);
  let n = 0;
  const put = (at: number, s: number): void => { if (n < FRONTS && t >= at) { to[n * 2] = t - at; to[n * 2 + 1] = s; n++; } };
  for (let k = pulses(t) - 1; k >= -2 && n < FRONTS; k--) { if (Math.abs(k) % 3 === 1) put(sets(k) + ECHO, might(k) * WEAKER); put(sets(k), might(k)); }
}
/** THE SOUND HAS TO KNOW BEFORE THEY SET OUT (it charges for a second first): the first front after `t`, an echo being one too. When, and its might, written
 *  into `to`. */
export function nextFront(t: number, to: { at: number; might: number }): number {
  to.at = Infinity;
  for (let k = Math.floor(t / EVERY) - 1; to.at === Infinity; k++) {
    if (sets(k) > t) { to.at = sets(k); to.might = might(k); } else if (Math.abs(k) % 3 === 1 && sets(k) + ECHO > t) { to.at = sets(k) + ECHO; to.might = might(k) * WEAKER; }
  }
  return to.at;
}
/** how much of them is at a place so far from the core, 0..1 and a little over (GODV says the same) */
export function energy(far: number, fronts: Float32Array): number {
  let e = 0;
  for (let i = 0; i < FRONTS; i++) { const x = fronts[i * 2] - far / SPEED; if (x > 0) { const r = Math.min(1, x / 0.3); e += fronts[i * 2 + 1] * r * r * (3 - 2 * r) * Math.exp(-FADES * Math.max(0, x - 0.3)); } }
  return Math.min(1.2, e);
}

/* ------------------------------------------------------------------------------------------------- the body */
/** three rows of four: a turn and a place */
export type Move = Float32Array;
const still = (): Move => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0]);
/** Turns by `a` about `u` through `p`, then goes `by`. */
function turn(to: Move, u: ArrayLike<number>, a: number, p: ArrayLike<number>, by: ArrayLike<number> = ZERO): Move {
  const c = Math.cos(a), s = Math.sin(a), k = 1 - c, [x, y, z] = [u[0], u[1], u[2]];
  to[0] = c + x * x * k; to[1] = x * y * k - z * s; to[2] = x * z * k + y * s;
  to[4] = y * x * k + z * s; to[5] = c + y * y * k; to[6] = y * z * k - x * s;
  to[8] = z * x * k - y * s; to[9] = z * y * k + x * s; to[10] = c + z * z * k;
  for (let r = 0; r < 3; r++) to[r * 4 + 3] = p[r] + by[r] - (to[r * 4] * p[0] + to[r * 4 + 1] * p[1] + to[r * 4 + 2] * p[2]);
  return to;
}
const ZERO: V3 = [0, 0, 0];
/** first `b`, then `a` */
function after(to: Move, a: Move, b: Move): Move {
  for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) SUM[r * 4 + c] = a[r * 4] * b[c] + a[r * 4 + 1] * b[4 + c] + a[r * 4 + 2] * b[8 + c] + (c === 3 ? a[r * 4 + 3] : 0);
  to.set(SUM);
  return to;
}
const SUM = new Float32Array(12), dot = (a: ArrayLike<number>, b: ArrayLike<number>): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (v: number[]): V3 => { const l = Math.hypot(...v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const cross = (a: ArrayLike<number>, b: ArrayLike<number>): V3 => unit([a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]);
const DEG = Math.PI / 180, wave = (t: number, secs: number, at = 0): number => Math.sin((t / secs + at) * 2 * Math.PI);

/** the neck, the shoulder and the wrist; how far his head goes after his eyes, degrees */
const NECK: V3 = [0, 222, 128], SHOULDER: V3 = [-112, 262, 6], WRIST: V3 = [-436, 296, -104], TURNS = 13, NODS = 6;
/** the palm looks this way: the fingers close over it */
const PALM: V3 = [-0.7618, -0.2291, 0.6059];
/** each finger: its knuckle, the way it points, how far it closes (degrees) */
const FINGERS: Record<string, readonly [V3, V3, number]> = {
  finger0: [[-478, 402, -78], [-14, 72, 38], 20], finger1: [[-458, 392, -64], [-7, 74, 46], 24], finger2: [[-438, 380, -47], [-3, 72, 47], 25], finger3: [[-420, 368, -28], [3, 60, 43], 21], thumb: [[-412, 312, -38], [34, 26, 55], 12],
};
/** the ring round his head: its middle, its half width, and where on it its first block stood when he was made; once round in so many s. Its path is
 *  drawn in on the side where the cameras of the last two stops pass (`tests/about-film-way.test.ts`). */
const RING = { mid: [84.146, 335.48, 96.53] as V3, r: 246.4, from: 2 * Math.PI * (0.013 + 0.55 / 24), secs: 150 }, IN = { at: 2 * Math.PI * (0.013 + 0.55 / 24), by: [-43, -11, -33] as V3, wide: 0.24 };
function onRing(a: number, to: number[]): number[] {
  const c = Math.cos(a), s = Math.sin(a), q = RING.r / Math.pow(Math.max(Math.abs(c), Math.abs(s)), 0.55), off = Math.atan2(Math.sin(a - IN.at), Math.cos(a - IN.at)) / IN.wide, k = Math.exp(-0.5 * off * off);
  for (let i = 0; i < 3; i++) to[i] = RING.mid[i] + ALONG[i] * q * c + UP[i] * q * s * 0.98 + IN.by[i] * k;
  return to;
}

/** How far round and how far down his head is when his eyes draw it to `d`, degrees. */
const aim = (d: ArrayLike<number>): [number, number] => { const on = dot(d, AHEAD); return [TURNS * Math.tanh(Math.atan2(dot(d, ALONG), Math.max(0.05, on)) / 0.9), NODS * Math.tanh(Math.asin(Math.max(-1, Math.min(1, dot(d, UP)))) / 0.7)]; };
/** the metal half of his head comes this much after the other, s; how fast a turn of his is called his fastest, degrees a second */
const AFTER = 0.35, FASTEST = 5;
const fast = (now: readonly number[], was: readonly number[]): number => Math.min(1, Math.hypot(now[0] - was[0], now[1] - was[1]) / AFTER / FASTEST);
/** 0..1 how fast his head turns at any moment: the sound looks ahead with it */
export const turningAt = (t: number, look: (t: number) => ArrayLike<number>): number => fast(aim(look(t)), aim(look(t - AFTER)));
/** The raised arm about its shoulder and the hand about its wrist, two ways each, degrees. */
export const armAt = (t: number): readonly [number, number] => [1.5 * wave(t, 23), 1.3 * wave(t, 31, 0.3)], handAt = (t: number): readonly [number, number] => [4 * wave(t, 17, 0.1), 3 * wave(t, 27, 0.6)];
/** His fingers stay open for a while, close slowly over the eye in his palm, and open again: once in so many s, one after the other. 0 open .. 1 shut. */
export const GRIP = 19, LATE: Readonly<Record<string, number>> = { finger0: 0, finger1: 0.085, finger2: 0.17, finger3: 0.255, thumb: 0.62 };
export const shutAt = (t: number, late: number): number => Math.pow(0.5 - 0.5 * Math.cos((t / GRIP - late) * 2 * Math.PI), 2.2);

export interface Rig {
  /** a move for each of his bones, by `names` */ readonly moves: readonly Move[];
  readonly fronts: Float32Array;
  /** 0..1 how fast his head turns */ readonly turning: number;
  /** `look`: the way his eyes draw his head, at any moment */
  pose(t: number, look: (t: number) => ArrayLike<number>, calm: boolean): void;
}
export function openRig(names: readonly string[], mids: readonly (readonly number[])[]): Rig {
  const moves = names.map(still), fronts = new Float32Array(FRONTS * 2), first = names.indexOf('ring'), a = still(), b = still(), arm = still(), palm = still(), night = still(), metal = still(), spot = [0, 0, 0], by = [0, 0, 0];
  let turning = 0;
  const head = (to: Move, [yaw, nod]: readonly [number, number], tilt: number): Move => after(to, turn(a, UP, yaw * DEG, NECK), after(b, turn(b, ALONG, -nod * DEG, NECK), turn(spare, AHEAD, tilt * DEG, NECK)));
  const spare = still();
  return {
    moves, fronts,
    get turning() { return turning; },
    pose(t, look, calm) {
      if (calm) fronts.fill(0); else frontsAt(t, fronts);
      const now = aim(look(t)), was = aim(look(t - AFTER)), tilt = calm ? 0 : 1.4 * wave(t, 41);
      turning = calm ? 0 : fast(now, was);
      head(night, now, tilt);
      head(metal, was, tilt * 0.6);
      const on = calm ? 0 : 1, raised = armAt(t), hand = handAt(t);
      after(arm, turn(a, AHEAD, on * DEG * raised[0], SHOULDER), turn(b, ALONG, on * DEG * raised[1], SHOULDER));
      after(palm, arm, after(b, turn(a, UP, on * DEG * hand[0], WRIST), turn(b, AHEAD, on * DEG * hand[1], WRIST)));
      names.forEach((n, i) => {
        const to = moves[i], p = i * 1.7;
        if (n === 'ring') {
          const at = RING.from + (2 * Math.PI * (i - first)) / 24, go = on * (t / RING.secs) * 2 * Math.PI, m = mids[i];
          onRing(at + go, spot);
          for (let r = 0; r < 3; r++) by[r] = spot[r] - m[r] + (r === 1 ? on * 1.8 * Math.sin(t * 0.45 + p) : 0);
          turn(to, AHEAD, go, m, by);
        } else if (n.startsWith('stray')) {
          // (the black ones are pushed off as a front reaches them)
          const e = i < 6 ? energy(Math.hypot(mids[i][0] - CORE[0], mids[i][1] - CORE[1], mids[i][2] - CORE[2]), fronts) : 0, m = mids[i];
          by[0] = on * 1.6 * Math.sin(t * 0.147 + p) + (e * 7 * (m[0] - CORE[0])) / 400; by[1] = on * 3.4 * Math.sin(t * 0.21 + p) + (e * 7 * (m[1] - CORE[1])) / 400; by[2] = (e * 7 * (m[2] - CORE[2])) / 400;
          turn(to, UP, i < 6 ? on * 0.16 * Math.sin(t * 0.11 + p) : 0, m, by);
        } else if (n.startsWith('cube')) {
          by[0] = on * 0.8 * Math.sin(t * 0.189 + p); by[1] = on * 2.2 * Math.sin(t * 0.27 + p); by[2] = 0;
          after(to, night, turn(b, UP, 0, ZERO, by));
        } else if (n === 'nighthead') to.set(night);
        else if (n === 'machinehead' || n === 'crown') to.set(metal);
        else if (n === 'nightarm') to.set(arm);
        else if (n === 'palm') to.set(palm);
        else if (FINGERS[n]) {
          const [knuckle, way, most] = FINGERS[n], shut = on * shutAt(t, LATE[n]);
          after(to, palm, turn(b, cross(way, PALM), shut * most * DEG, knuckle));
        }
      });
    },
  };
}
