/** DIRECTING: a small set at work. A crab in the pink chair calls the takes through his megaphone; the slatebird claps them; a crowned frog
 *  and a caped beetle play the scene in the pool of light; the storyboard's frames light as the scene goes on. At the end of every take
 *  somebody misses the mark, the crab jumps in, shows the way along the floor, and they go again. A take is 12 s; two of them make the loop.
 *  Drawn in the bench (rooms/directing.js); its still parts are baked from there. */
import { clamp, lerp, type Live } from './live';
import { air, cBone, cG, cK, cP, cU, cW, tints, type RoomLife } from './room';

const LOOP = 12, R = Math.round;
/** where somebody is at a moment of the take, s, and the clip while they stand there */
type Key = readonly [at: number, u: number, v: number, z: number, clip?: string];
interface Take {
  crab: readonly Key[]; frog: readonly Key[]; beetle: readonly Key[];
  /** which way the crab turns his megaphone when he is down on the set */
  face: 1 | -1;
  /** where the lost one stands, where the mark is, and when the crab shows the way */
  lost: readonly [number, number]; mark: readonly [number, number]; show: readonly [number, number];
  /** when the frog turns after the other, and when a heart goes up */
  turn: readonly [number, number]; heart: readonly [number, number];
  /** when the storyboard goes on by a frame */
  beats: readonly number[];
}
/** up from the chair, into the set, and back */
const jump = (u: number, v: number): readonly Key[] => [[0, 14, 20, 20, 'idle'], [6.6, 14, 20, 20, 'act'], [6.85, 21, 17, 28], [7.2, 32, 13, 0], [7.8, u, v, 0, 'act'], [10.1, u, v, 0, 'act'], [10.75, 32, 13, 0], [11.05, 21, 17, 28], [11.3, 14, 20, 20, 'act'], [12, 14, 20, 20, 'act']];
const BIRD: readonly Key[] = [[0, 43, 28, 0, 'act'], [1.05, 43, 28, 0, 'act'], [1.5, 38, 18, 12], [1.95, 36, 10, 0, 'idle'], [10.9, 36, 10, 0, 'idle'], [11.3, 38, 18, 10], [11.7, 43, 28, 0, 'idle'], [12, 43, 28, 0, 'idle']];
const TAKES: readonly Take[] = [
  { // the knight runs to the frog queen, dances round her, wins her heart, and runs out of the light
    crab: jump(46, 28), face: 1,
    frog: [[0, 52, 16, 0, 'idle'], [7.2, 52, 16, 0, 'idle'], [7.8, 58, 12, 0, 'idle'], [10.2, 58, 12, 0, 'idle'], [10.9, 52, 16, 0, 'idle'], [12, 52, 16, 0, 'idle']],
    beetle: [[0, 74, 20, 0, 'idle'], [1.5, 74, 20, 0, 'idle'], [2.3, 62, 30, 0], [2.8, 40, 25, 0], [3.2, 36, 15, 0], [3.6, 46, 9, 0], [4.1, 62, 10, 0], [4.4, 70, 19, 0], [4.8, 67, 28, 0, 'act'], [5.7, 67, 28, 0, 'act'], [6.5, 83, 29, 0, 'idle'], [8.7, 83, 29, 0, 'idle'], [9.6, 67, 28, 0, 'act'], [10.5, 67, 28, 0, 'act'], [11.4, 74, 20, 0, 'idle'], [12, 74, 20, 0, 'idle']],
    lost: [83, 29], mark: [67, 28], show: [8.1, 9.6], turn: [2.4, 4.8], heart: [4.8, 6.1], beats: [1.3, 2.4, 3.5, 4.8, 5.8] },
  { // the queen comes down to the knight, he leaps over her, and she hops off the wrong way
    crab: jump(54, 14), face: -1,
    frog: [[0, 52, 16, 0, 'idle'], [1.6, 52, 16, 0, 'idle'], [2.9, 64, 24, 0, 'act'], [5.1, 64, 24, 0, 'act'], [6.5, 36, 26, 0, 'move.sw'], [8.6, 36, 26, 0, 'move.se'], [9.8, 60, 27, 0, 'act'], [10.6, 60, 27, 0, 'act'], [11.2, 52, 16, 0, 'idle'], [12, 52, 16, 0, 'idle']],
    beetle: [[0, 74, 20, 0, 'idle'], [1.6, 74, 20, 0, 'act'], [2.6, 81, 28, 0, 'move.nw'], [3.4, 81, 28, 0, 'move.nw'], [3.8, 72, 27, 20], [4.2, 58, 25, 20], [4.6, 48, 22, 0, 'act'], [5.6, 48, 22, 0, 'act'], [6.6, 80, 26, 0, 'move.nw'], [10.4, 80, 26, 0, 'move.nw'], [11.2, 74, 20, 0, 'idle'], [12, 74, 20, 0, 'idle']],
    lost: [36, 26], mark: [60, 27], show: [8.1, 9.8], turn: [9, 9], heart: [4.6, 5.5], beats: [1.3, 3.1, 4.4, 5.3] },
];
/** where the frog's crown sits, picture by picture: dx, dy of the top of the head from the feet */
const HEAD: Readonly<Record<string, readonly number[]>> = {
  idle: [-3, -15], act: [-3, -15, -3, -15, -3, -15, -3, -15, -5, -17, -7, -19, -7, -21, -7, -22, -7, -21, -7, -20, -7, -18, -3, -15, -3, -15, -3, -15],
  'move.sw': [-3, -15, -3, -14, -3, -20, -3, -24, -3, -25, -3, -24, -3, -20, -3, -14, -3, -14, -3, -15], 'move.se': [3, -16, 1, -14, 3, -20, 1, -24, 1, -25, 1, -24, 3, -21, 1, -14, 2, -15, 3, -16],
  'move.ne': [-1, -19, -1, -17, -1, -23, -1, -27, -1, -28, -1, -27, -1, -23, -1, -17, -1, -18, -1, -19], 'move.nw': [-3, -18, 0, -17, 0, -23, 0, -27, 0, -28, 0, -27, 0, -23, 0, -17, -3, -17, -3, -18],
};
const ROUND = ['move.sw', 'move.nw', 'move.ne', 'move.se'] as const;
/** the storyboard's frames in the order of the scene: on the side wall or the back wall, along it, its foot */
const HANG: readonly (readonly [side: boolean, a: number, z: number])[] = [[true, 20, 43], [true, 4, 43], [false, 4, 43], [false, 21, 43], [false, 38, 43], [false, 55, 29], [false, 38, 29], [false, 21, 29], [false, 4, 29]];

// ---- where the take is, and where everybody is in it (the same few objects for ever)
const now = { n: 0, q: 0, m: 0, S: TAKES[0], cut: false, roll: false, frame: 0 };
function beat(t: number): typeof now {
  const n = Math.floor(t / LOOP), q = t - n * LOOP, m = ((n % 2) + 2) % 2, S = TAKES[m];
  let b = 0;
  while (b < S.beats.length - 1 && q >= S.beats[b + 1]) b++;
  now.n = n; now.q = q; now.m = m; now.S = S; now.cut = q >= 6.5 && q < 10.2; now.roll = q >= 0.45 && q < 6.5;
  now.frame = q >= 10.2 ? (m ? 0 : 5) : (m ? 5 : 0) + b;
  return now;
}
interface Spot { u: number; v: number; z: number; go: boolean; clip: string }
const spot = (): Spot => ({ u: 0, v: 0, z: 0, go: false, clip: 'idle' });
const frog = spot(), beetle = spot(), bird = spot(), crab = spot();
function along(keys: readonly Key[], q: number, o: Spot): Spot {
  let n = 0;
  while (n < keys.length - 2 && q >= keys[n + 1][0]) n++;
  const a = keys[n], b = keys[n + 1], f = clamp((q - a[0]) / (b[0] - a[0])), du = b[1] - a[1], dv = b[2] - a[2];
  o.u = R(lerp(a[1], b[1], f)); o.v = R(lerp(a[2], b[2], f)); o.z = R(lerp(a[3], b[3], f)); o.go = Math.abs(du) + Math.abs(dv) > 3;
  o.clip = !o.go ? a[4] ?? 'idle' : Math.abs(du) >= Math.abs(dv) ? (du > 0 ? 'move.se' : 'move.nw') : dv > 0 ? 'move.sw' : 'move.ne';
  return o;
}
/** (in his chair he rocks) */
function director(S: Take, q: number): Spot { along(S.crab, q, crab); if (!crab.go && crab.z > 9) crab.u += R(Math.sin(q * 5.2)); return crab; }

const breath = tints('255,240,218', 0.04, 0.25, 8), beam = tints('255,194,150', 0.044, 0.16, 8);
const SHADE = 'rgba(5,5,16,0.42)', PAPER = 'rgba(255,240,218,0.14)', VEIL = 'rgba(10,9,34,0.27)';
function shade(k: Live, o: Spot, w: number, d: number): void { k.top(o.u - (w >> 1), clamp(o.v - (d >> 1), 0, 35 - d), 2, w, d, SHADE); }
/** a crown, from its left end */
function crown(k: Live, o: Spot, x: number, y: number): void {
  const { u, v, z } = o;
  k.bit(u, v, z, x - 1, y - 2, cU[0], 11, 5);
  k.bit(u, v, z, x, y, cW[6], 9, 2, 1.5); k.bit(u, v, z, x, y - 2, cW[6], 2, 2, 1.5); k.bit(u, v, z, x + 3, y - 2, cW[6], 3, 2, 1.5); k.bit(u, v, z, x + 7, y - 2, cW[6], 2, 2, 1.5);
  k.bit(u, v, z, x, y - 3, cW[7], 1, 1, 1.5); k.bit(u, v, z, x + 4, y - 4, cW[7], 1, 2, 1.5); k.bit(u, v, z, x + 8, y - 3, cW[7], 1, 1, 1.5);
  k.bit(u, v, z, x + 4, y - 1, cP[4], 1, 2, 2);
}
/** his megaphone and a heart, piece by piece: right and down, its colour, how wide, how high (the heart's colour last, a step of the ramp) */
const HORN: readonly (readonly [number, number, string, number, number])[] = [[7, 4, cP[4], 3, 4], [9, 3, cK[7], 3, 4], [12, 2, cBone, 3, 6], [15, 1, cBone, 3, 8], [18, -1, cBone, 3, 12], [21, -2, cP[4], 2, 14]];
const HEART: readonly (readonly [number, number, number, number, number])[] = [[-4, 0, 3, 2, 4], [1, 0, 3, 2, 4], [-5, 2, 10, 2, 4], [-4, 4, 8, 1, 4], [-3, 5, 6, 1, 3], [-1, 6, 2, 1, 3], [-3, 1, 1, 2, 6]];
const BARS = [cBone, cG[5], cP[4], cU[6]] as const;
/** a rectangle on a frame of the storyboard */
function onFrame(k: Live, n: number, x: number, y: number, w: number, h: number, c: string): void { const [side, a, z] = HANG[n]; if (side) k.side(2, a + x, z + y, w, h, c); else k.back(a + x, 2, z + y, w, h, c); }

export const directing: RoomLife = {
  live(k) {
    const { n, q, S, m, roll, frame } = beat(k.t), late = -n * LOOP;
    // the light's breath, on the floor under everybody
    const lit = breath(roll ? 0.2 + 0.05 * Math.sin(k.t * 5) : 0.04);
    k.top(40, 11, 1, 34, 14, lit); k.top(45, 6, 1, 24, 5, lit); k.top(45, 25, 1, 24, 5, lit); k.top(50, 1, 1, 14, 5, lit); k.top(50, 30, 1, 14, 5, lit);
    // the storyboard: a veil on every frame but the one that is being played
    for (let j = 0; j < HANG.length; j++) if (j !== frame) onFrame(k, j, 0, 1, 14, 11, VEIL);
    // the way back to the mark, shown on the floor before the one who lost it
    if (q > S.show[0] && q < S.show[1]) {
      const who = along(m ? S.frog : S.beetle, q, m ? frog : beetle), r = Math.floor((q - S.show[0]) * 10);
      for (let s = 0; s <= Math.min(7, r); s++) {
        const u = lerp(S.lost[0], S.mark[0], s / 7), v = lerp(S.lost[1], S.mark[1], s / 7);
        if (Math.hypot(u - who.u, v - who.v) > 7) k.top(R(u) - 1, clamp(R(v) - 1, 0, 33), 3, 3, 2, (r - s) % 4 === 0 ? cBone : cG[6]);
      }
    }
    // the frog queen and her crown
    const s = along(S.frog, q, frog), clip = q > S.turn[0] && q < S.turn[1] ? ROUND[Math.floor(((q - S.turn[0]) / (S.turn[1] - S.turn[0])) * 4)] : s.clip === 'idle' && q % 3 > 1.7 ? 'move.sw' : s.clip;
    const rate = clip === 'idle' || clip === 'act' ? 12 : 14, head = HEAD[clip], i = (Math.floor(q * rate + 1e-6) % (head.length / 2)) * 2;
    shade(k, s, 18, 11); k.spr('faderfrog', clip, s.u, s.v, s.z, late, rate); crown(k, s, head[i] - 4, head[i + 1] + 1);
    // the knight and his cape, which flutters behind him
    const b = along(S.beetle, q, beetle);
    if (!b.go && b.z < 1) b.z += R(3 * Math.abs(Math.sin(q * 6)));
    shade(k, b, 14, 9); k.spr('beetle', b.clip, b.u, b.v, b.z, late + 3.2);
    if (b.clip !== 'act') {
      const left = b.clip === 'move.se' || b.clip === 'move.ne', f = R(1.2 * Math.sin(q * 14));
      k.bit(b.u, b.v, b.z, left ? -5 : 1, -9, cP[5], 5, 2); k.bit(b.u, b.v, b.z, left ? -7 : 2, -7, cP[4], 6, 3, 1.5); k.bit(b.u, b.v, b.z, left ? -10 : 5, f - 4, cP[3], 6, 3, 2);
    }
    // the clapper: claps the take, then hops to the wall and pecks about
    const c = along(BIRD, q, bird), peck = !c.go && c.v < 11 && (q + 0.3) % 1.9 > 0.95;
    shade(k, c, 16, 9); k.spr('slatebird', peck ? 'move.ne' : c.clip, c.u, c.v, c.z + (peck ? 4 : 0), late);
    // the director and his megaphone
    const e = director(S, q), call = (q > 0.95 && q < 2.1) || (q > 6 && q < 6.7) || (q > 8 && q < 9.4);
    if (e.z < 9) shade(k, e, 22, 12);
    k.spr('ballcrab', e.go ? e.clip : call || (q % 2.4 > 1.1 && q > 2.2) ? 'act' : 'idle', e.u, e.v, e.z);
    const y = call && e.z > 9 ? -15 : call ? -9 : -5 + R(Math.sin(q * 5)), left = S.face < 0 && e.z < 9 && !e.go;
    for (const [x, dy, colour, w, h] of HORN) k.bit(e.u, e.v, e.z, left ? 1 - x - w : x, y + dy, colour, w, h, 1.5);
    // the near arm of his chair, the monitor beside it
    k.back(19, 29, 19, 2, 5, cW[4]); k.back(4, 30, 24, 18, 2, cW[5]); k.top(4, 28, 26, 18, 3, cW[6]);
    k.back(7, 31, 0, 2, 9, cK[4]); k.back(3, 32, 0, 10, 1, cK[4]); k.top(1, 28, 21, 14, 5, cK[5]); k.side(14, 28, 9, 5, 12, cK[2]); k.back(1, 32, 9, 14, 11, cK[1]); k.back(1, 32, 20, 14, 1, cK[7]);
  },
  glow(k) {
    const t = k.t, { q, S, cut, roll, frame } = beat(t), on = roll ? 0.16 : 0.088;
    // the lamp, and its light behind the actors (before them it would lie over them like fog)
    k.back(79, 24, 68, 7, 5, cW[7]); k.back(81, 24, 66, 3, 9, cW[7]);
    for (let s = 0; s < 6; s++) { const f = s / 5, w = R(lerp(10, 30, f)); k.back(R(lerp(74, 58, f) - w / 2), 6, 54 - s * 9, w, 9, beam(on * (1 - f * 0.5))); }
    for (let s = 0; s < 6; s++) k.dot(R(60 + 10 * Math.sin(s * 2.1 + t * 0.4)), 18, R(58 - ((t * 5 + s * 11) % 52)), cW[6], 1, 1);
    // the frame that is being played: red when the take went wrong
    const bad = cut && t % 0.6 < 0.3, c = cut ? (bad ? cP[4] : cP[3]) : cG[5];
    onFrame(k, frame, 1, 1, 12, 11, PAPER); onFrame(k, frame, -1, -1, 16, 2, c); onFrame(k, frame, -1, 12, 16, 2, c); onFrame(k, frame, -1, 1, 2, 11, c); onFrame(k, frame, 13, 1, 2, 11, c);
    // "quiet, please": lit while the take runs
    k.side(3, 23, 66, 11, 6, roll ? cP[4] : cP[1]);
    if (roll) k.side(4, 25, 68, 7, 2, cP[6]);
    // the shout: action, cut, and what went wrong
    const e = director(S, q), go = q > 1 && q < 2.1 ? 1 : q > 6 && q < 6.7 ? 2 : q > 8 && q < 9.4 ? 3 : 0;
    if (go) {
      const near = go === 3, many = near ? 2 : 3, left = near && S.face < 0, colour = go === 1 ? cG[5] : cP[4];
      for (let s = 0; s < many; s++) {
        const f = (t * 1.8 + s / many) % 1;
        if (f > 0.85) continue;
        const x = R(26 + f * (near ? 9 : 12)), h = R(3 + f * (near ? 5 : 9)), y = R((near ? -4 : -10) - h / 2);
        k.bit(e.u, e.v, e.z, left ? -1 - x : x, y, colour, 2, h, 2); k.bit(e.u, e.v, e.z, left ? 1 - x : x - 2, y - 2, colour, 2, 2, 2); k.bit(e.u, e.v, e.z, left ? 1 - x : x - 2, y + h, colour, 2, 2, 2);
      }
    }
    // a heart
    if (q > S.heart[0] && q < S.heart[1]) { const z = 38 + R(((q - S.heart[0]) / (S.heart[1] - S.heart[0])) * 12); for (const [x, y, w, h, n] of HEART) air(k, 59, 27, z, x, y, cP[n], w, h, n > 5 ? 2 : 1.5); }
    // the monitor: the colour bars before the take, then the very scene, small
    k.back(2, 33, 13, 11, 6, cut ? cU[2] : cW[3]); k.back(2, 33, 11, 11, 2, cut ? cU[4] : cW[5]);
    if (q < 1.1) for (let s = 0; s < 4; s++) k.back(2 + s * 3, 34, 11, s < 3 ? 3 : 2, 8, BARS[s]);
    else {
      const s = along(S.frog, q, frog), b = along(S.beetle, q, beetle), x = clamp(R(2 + (s.u - s.v - 30) / 5), 2, 9), y = clamp(R(2 + (b.u - b.v - 24) / 5), 2, 10);
      k.back(x, 34, 12, 4, 3, cBone); k.back(x + 1, 34, 15, 2, 1, cW[7]); k.back(y, 35, 12 + R(b.z / 8), 2, 2, cP[4]);
    }
    if (cut) k.back(2, 34, 17, 11, 2, bad ? cP[4] : cP[2]); else if (roll && q > 1.1 && t % 1 < 0.6) k.back(11, 34, 17, 1, 1, cP[4]);
  },
};
