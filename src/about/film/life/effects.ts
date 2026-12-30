/** EFFECTS: the workshop where motion is made. One number rules the room: the playhead's place s (0..1). The shape on the path, the point on
 *  the ease curve, the keys that flash and the burst are all read from it, forwards and (when the lever goes over) backwards.
 *  Colours have jobs: orange the layer that travels, lime the keys, pink time, blue the bar the crab is trimming, violet the rest.
 *  Drawn in the bench (rooms/effects.js); its still parts are baked from there. */
import { clamp, hash, lerp, mod, ss, type Live } from './live';
import { air, cB, cBone, cG, cK, cP, cU, cW, type RoomLife } from './room';

// ---- time
// (it plays, rests, runs back, and waits for the lever)
const LOOP = 7.2, PLAY = 5.7, BACK = 6, HOME = 6.9, S0 = 0.03, S2 = 0.6, S3 = 0.97;
const head = (q: number): number => (q < PLAY ? q / PLAY : q < BACK ? 1 : q < HOME ? 1 - ss(BACK, HOME, q) : 0);
const ease = (p: number): number => (p < 0.5 ? Math.pow(2 * p, 2.3) / 2 : 1 - Math.pow(2 - 2 * p, 2.3) / 2);
/** the timeline runs from the left to the right of the picture: from high u to low u */
const uT = (s: number): number => Math.round(56 - 51 * s);
/** the ease curve on the side wall, by its columns */
const CURVE = Array.from({ length: 24 }, (_, c) => Math.round(ease(c / 23) * 23));

// ---- the beetle hauls the second key to and fro, in five heaves
const HAUL = 4.7, U0 = 30, U1 = 54, haul = { u: 0, out: true, rest: false };
function hauled(t: number): typeof haul {
  const q = mod(t + 1.2, 2 * HAUL), out = q < HAUL, x = clamp((out ? q : q - HAUL) / (HAUL - 0.8)) * 5, n = Math.floor(x), f = Math.min(1, (n + ss(0.1, 0.85, x - n)) / 5);
  haul.u = lerp(U0, U1, out ? f : 1 - f); haul.out = out; haul.rest = x >= 5;
  return haul;
}

// ---- the path: four keys, level tangents (long out of the first, so that it goes over the crab)
const HA = [32, 12, 7] as const, HB = [9, 11, 8] as const, WIDE = [4, 8, 12, 8] as const, TURN = [0, 1.57, 3.14, 4.71] as const;
/** the keys' places, three numbers each, and when the playhead meets them */
const PATH = new Float64Array([87, 27, 47, 0, 27, 22, 18, 16, 49, 10, 27, 22]), WHEN = new Float64Array([S0, 0, S2, S3]);
const bez = (a: number, b: number, c: number, d: number, e: number): number => { const f = 1 - e; return f * f * f * a + 3 * f * f * e * b + 3 * f * e * e * c + e * e * e * d; };
interface Spot { u: number; v: number; z: number }
const place: Spot = { u: 0, v: 0, z: 0 }, step: Spot = { u: 0, v: 0, z: 0 };
function spot(n: number, e: number, o: Spot): void {
  const a = n * 3, b = a + 3;
  o.u = bez(PATH[a], PATH[a] - HA[n], PATH[b] + HB[n], PATH[b], e); o.v = bez(PATH[a + 1], PATH[a + 1], PATH[b + 1], PATH[b + 1], e); o.z = bez(PATH[a + 2], PATH[a + 2], PATH[b + 2], PATH[b + 2], e);
}
/** the segments measured, as they are seen in the picture: how far along the curve each of 24 steps is, so that the easing alone decides the speed */
const PARTS = 24, FAR = new Float64Array(3 * (PARTS + 1));
function layKeys(t: number): void {
  const u = hauled(t - 0.3).u;
  PATH[3] = u; WHEN[1] = 0.26 + 0.14 * (1 - (u - U0) / (U1 - U0));
  for (let n = 0; n < 3; n++) {
    let a = PATH[n * 3], b = PATH[n * 3 + 1], c = PATH[n * 3 + 2];
    for (let i = 1, at = n * (PARTS + 1); i <= PARTS; i++) {
      spot(n, i / PARTS, step);
      const du = step.u - a, dv = step.v - b;
      FAR[at + i] = FAR[at + i - 1] + Math.hypot(dv - du, (du + dv) / 2 - step.z + c);
      a = step.u; b = step.v; c = step.z;
    }
  }
}
function along(n: number, e: number, o: Spot): void {
  const at = n * (PARTS + 1), x = e * FAR[at + PARTS];
  let i = 1;
  while (i < PARTS && FAR[at + i] < x) i++;
  spot(n, (i - 1 + (x - FAR[at + i - 1]) / (FAR[at + i] - FAR[at + i - 1] || 1)) / PARTS, o);
}
/** what the layer is at the playhead's place s: how far through its segment, its place, its size, its turn, its form */
interface Layer extends Spot { p: number; r: number; a: number; f: number }
const layer = (): Layer => ({ p: 0, u: 0, v: 0, z: 0, r: 0, a: 0, f: 0 });
const main = layer(), echo = layer(), before = layer();
function layerAt(s: number, o: Layer): Layer {
  const n = s < WHEN[1] ? 0 : s < WHEN[2] ? 1 : 2, p = clamp((s - WHEN[n]) / (WHEN[n + 1] - WHEN[n])), e = ease(p);
  along(n, e, o); o.p = p; o.r = lerp(WIDE[n], WIDE[n + 1], e); o.a = lerp(TURN[n], TURN[n + 1], e); o.f = n + e;
  return o;
}

// ---- things that face the lens, put together from small rectangles
/** a key: a diamond of 2r + 1 */
function gem(k: Live, u: number, v: number, z: number, r: number, c: string, push: number): void { for (let q = 0; q <= r; q++) air(k, u, v, z, q - r, -q, c, 2 * (r - q) + 1, 2 * q + 1, push); }
/** the same, flat on the back wall */
function gemB(k: Live, u: number, v: number, z: number, r: number, c: string): void { for (let q = 0; q <= r; q++) k.back(u - r + q, v, z - q, 2 * (r - q) + 1, 2 * q + 1, c); }
// forms as radii round a middle: ball, square, star (every other time a cross), ball
const RI = 0.46, BX = RI * Math.cos(0.6283), BY = RI * Math.sin(0.6283), wrap = (a: number, m: number): number => Math.abs(mod(a + m / 2, m) - m / 2);
const FORM: readonly ((a: number) => number)[] = [
  () => 0.95, (a) => 0.84 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))), (a) => { const f = wrap(a, 1.2566); return BY / (Math.cos(f) * BY - Math.sin(f) * (BX - 1)); }, () => 0.95,
  (a) => { const f = wrap(a, 1.5708); return Math.min(1 / Math.cos(f), 0.4 / Math.max(0.001, Math.sin(f))); },
];
const N = 40, PX = new Float64Array(N), PY = new Float64Array(N), XS = new Float64Array(N);
/** a form in rows of `step` px; rows that are alike are one piece */
function form(k: Live, o: Layer, r: number, cross: boolean, c: string, step: number, push: number): void {
  const n = Math.min(2, Math.floor(o.f)), m = o.f - n, A = FORM[n === 2 && cross ? 4 : n], Z = FORM[n === 1 && cross ? 4 : n + 1], high = Math.ceil(r * 1.2);
  for (let i = 0; i < N; i++) { const h = (i / N) * 6.2832, q = r * lerp(A(h - o.a), Z(h - o.a), m); PX[i] = Math.sin(h) * q; PY[i] = -Math.cos(h) * q; }
  // the run that is being gathered: its left, its width, its first row, its height (0: none)
  let x = 0, w = 0, y0 = 0, h = 0;
  for (let y = -high; y <= high; y += step) {
    const yy = y + step / 2 + 0.01;
    let many = 0;
    for (let i = 0; i < N; i++) {
      const j = (i + 1) % N;
      if (PY[i] <= yy === PY[j] <= yy) continue;
      const at = PX[i] + ((yy - PY[i]) / (PY[j] - PY[i])) * (PX[j] - PX[i]);
      let e = many++;
      while (e > 0 && XS[e - 1] > at) { XS[e] = XS[e - 1]; e--; }
      XS[e] = at;
    }
    if (!many && h) { air(k, o.u, o.v, o.z, x, y0, c, w, h + 1, push); h = 0; }
    for (let i = 0; i + 1 < many; i += 2) {
      const x0 = Math.round(XS[i]), wide = Math.round(XS[i + 1]) - x0;
      if (wide < 1) continue;
      if (many === 2 && h && x === x0 && w === wide && h < 5) { h += step; continue; }
      if (h) air(k, o.u, o.v, o.z, x, y0, c, w, h + 1, push);
      x = x0; w = wide; y0 = y; h = step;
    }
  }
  if (h) air(k, o.u, o.v, o.z, x, y0, c, w, h + 1, push);
}

// ---- the board on the back wall, its rows from the top; the keys that lie still on two of them
const ROW = (n: number): number => 70 - 7 * n;
const KEYS: readonly (readonly [row: number, s: number])[] = [[1, 0.1], [1, 0.26], [1, 0.52], [1, 0.82], [5, 0.12], [5, 0.36], [5, 0.5], [5, 0.74], [5, 0.88]];
/** the bar the crab trims: a step longer with every press, then the next one */
const trim = { u: 0, long: 0, fresh: false };
function trimmed(t: number): typeof trim { const x = t * 3, n = Math.floor(x); trim.long = 6 + (n % 9) * 4; trim.u = 50 - ((hash(Math.floor(n / 9), 3) * 10) | 0) - trim.long; trim.fresh = x - n < 0.45; return trim; }
const TIME = 'rgba(255,46,99,0.2)', UNDER = 'rgba(255,194,150,0.45)', SHADE = 'rgba(5,5,16,0.45)';
/** how many steps of time each segment's dots are apart */
const DOTS = [24, 19, 17] as const;
const SPARKS = [cP[4], cG[5], cBone, cW[6], cP[5]] as const;

export const effects: RoomLife = {
  live(k) {
    const t = k.t, q = mod(t, LOOP), s = head(q);
    layKeys(t);
    const h = hauled(t), c = trimmed(t), L = layerAt(s, main);
    // the shape's shadow on the floor
    if (L.u > 22) k.top(L.u - 5, L.v - 2, 1, 11, 6, SHADE);
    k.back(c.u, 2, ROW(6), c.long, 5, cB[3]); k.back(c.u, 2, ROW(6) + 4, c.long, 1, cB[4]);
    // the moth beside the shape: before it at the start, over it at the second key, behind it from the third
    const sm = head(mod(t - 0.25, LOOP)), m = layerAt(sm, before), back = q > BACK && q < HOME + 0.2, near = Math.abs(s - S2 - 0.04) < 0.09 && !back;
    k.spr('chartmoth', near ? 'act' : back ? 'move.sw' : 'move.ne', clamp(m.u + lerp(-18, 18, ss(0.12, 0.56, sm)), 24, 80), Math.max(12, m.v - 5), clamp(m.z - 11 + 12 * Math.sin(clamp(sm / 0.6) * Math.PI) + 2.5 * Math.sin(t * 2.6), 6, 54), 0, near || back ? 16 : 12);
    // the crab at the desk; the lever goes over when the play is done, and back for the next
    k.spr('ballcrab', 'act', 65, 18, 14, 0, q > 5.4 && q < 6.2 ? 18 : 12);
    const over = q > BACK - 0.3 && q < HOME + 0.05;
    k.back(over ? 43 : 46, 18, 16, 2, 8, cK[7]); k.back(over ? 42 : 45, 18, 23, 4, 4, over ? cP[4] : cG[5]);
    // the beetle on its track, and the rope it pulls
    for (let x = 0; x < 6; x++) k.dot(lerp(h.u, PATH[3], x / 6), 27, lerp(11, PATH[5] - 2, x / 6), cBone, 1, 3);
    k.spr('beetle', h.rest ? 'act' : h.out ? 'move.sw' : 'move.ne', h.u, 28, 0, 0, h.rest ? 14 : 12);
  },
  glow(k) {
    const t = k.t, q = mod(t, LOOP), s = head(q), turn = Math.floor(t / LOOP), cross = (turn & 1) === 1, fwd = q < BACK, puff = s > S3 ? 1.4 * Math.abs(Math.sin((q - S3 * PLAY) * 7)) : 0;
    const hit = (x: number): boolean => fwd && s >= x && s < x + 0.05;
    layKeys(t);
    const L = layerAt(s, main), c = trimmed(t);
    // ---- the board: the second key goes where the beetle takes it; keys flash as the playhead passes; the playhead
    const up = uT(s);
    for (let n = 0; n < 4; n++) if (n === 1 || hit(WHEN[n])) gemB(k, uT(WHEN[n]), 3, ROW(4) + 2, 3, hit(WHEN[n]) ? cBone : cG[5]);
    gemB(k, uT(WHEN[1]), 4, ROW(4) + 2, 1, cG[2]);
    for (const [row, x] of KEYS) if (hit(x)) gemB(k, uT(x), 3, ROW(row) + 2, 2, cBone);
    if (c.fresh) k.back(c.u, 3, ROW(6) - 1, 2, 7, cBone);
    k.back(fwd ? up + 1 : Math.max(1, up - 6), 3, 22, 6, 56, TIME); k.back(up, 3, 18, 1, 62, cP[4]); k.back(up - 2, 3, 79, 5, 5, cP[4]); k.back(up - 3, 3, 16, 7, 4, cP[4]); k.back(up - 1, 3, 17, 3, 2, cP[6]);
    // the lever's word runs up the cable
    const go = q > BACK - 0.3 && q < BACK ? (q - BACK + 0.3) / 0.3 : q > LOOP - 0.25 ? (q - LOOP + 0.25) / 0.25 : -1;
    if (go >= 0.5) k.back(38, 3, 1 + (go - 0.5) * 24, 2, 5, cP[5]); else if (go >= 0) k.top(38, 22 - go * 36, 1, 2, 4, cP[5]);
    // ---- the graph: the part of the curve that is done, the point in step with the shape
    const x1 = Math.round(L.p * 23);
    for (let x = 0; x < x1; x += 2) k.side(3, 6 + x, 25 + CURVE[x], 2, Math.max(2, CURVE[Math.min(23, x + 2)] - CURVE[x] + 1), cU[10]);
    k.side(3, 6 + x1, 21, 1, 4 + CURVE[x1], UNDER); k.side(4, 4 + x1, 23 + CURVE[x1], 5, 5, cW[5]); k.side(4, 5 + x1, 24 + CURVE[x1], 3, 3, cW[7]);
    // ---- the path: a dot for every even step of time, so they crowd where the move is slow; what is done is orange (they lie behind the keys)
    for (let n = 0; n < 3; n++) for (let x = 2; x < DOTS[n] - 1; x++) { const p = x / DOTS[n]; along(n, ease(p), place); air(k, place.u, place.v, place.z, -1, -1, s >= lerp(WHEN[n], WHEN[n + 1], p) ? cW[6] : cBone, 2, 2, 0.1); }
    const gu = Math.round(PATH[3]) - 4, gz = PATH[5] - 4;
    k.back(gu - 12, 23, gz, 25, 1, cU[9]); k.back(gu - 13, 23, gz - 1, 3, 3, cU[10]); k.back(gu + 11, 23, gz - 1, 3, 3, cU[10]);
    for (let n = 0; n < 4; n++) gem(k, PATH[n * 3], PATH[n * 3 + 1], PATH[n * 3 + 2], n === 1 ? 6 : 4, hit(WHEN[n]) ? cBone : cG[5], 0.2);
    gem(k, PATH[3], PATH[4], PATH[5], 3, cG[2], 0.6);
    // ---- the layer that travels: its echoes, its edge, itself
    for (let n = 2; n > 0; n--) {
      const e = layerAt(head(mod(t - n * 0.22, LOOP)), echo), r = e.r * (1 - n * 0.1);
      if (Math.hypot(e.u - L.u, e.z - L.z) > 3 && q > n * 0.22) { form(k, e, r + 1.4, cross, cW[1], 2, 2 - n * 0.6); form(k, e, r, cross, cW[5 - n], 2, 2.3 - n * 0.6); }
    }
    form(k, L, L.r + puff + 1.6, cross, cW[1], 2, 2.2); form(k, L, L.r + puff, cross, cW[5], 1, 2.8); form(k, L, L.r * 0.6 + puff, cross, cW[7], 1, 3.4);
    // ---- the third key bursts when the playhead passes it
    const age = q - S2 * PLAY;
    if (age > 0 && age < 1.3) {
      const far = 1 - Math.pow(1 - Math.min(1, age / 0.9), 3), w = age < 0.4 ? 3 : age < 0.9 ? 2 : 1;
      for (let n = 0; n < 14; n++) {
        const a = (n / 14) * 6.283 + hash(n, turn), r = (11 + 17 * hash(n, turn + 5)) * far, u = PATH[6] + Math.cos(a) * r, z = PATH[8] + Math.sin(a) * r - 14 * age * age;
        if (u > 1 && u < 103 && z > 1 && z < 88) k.dot(u, PATH[7] + 9 * hash(n, turn + 9) * Math.min(1, age * 2), z, SPARKS[n % 5], w, w);
      }
    }
    // the pad lights when the shape stands on it
    if (s > S3 - 0.02) { k.top(4, 25, 6, 12, 6, cW[6]); k.top(7, 22, 6, 6, 12, cW[6]); }
  },
};
