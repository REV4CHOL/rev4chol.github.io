/** THE FACTS COME OUT OF THE BLACK HOLE (owner, 2026-12-30). A PROTOTYPE of three ways, behind `window.FACTS` = 'A' | 'B' | 'C' (`window.FACTS_T`:
 *  seconds since the camera came to rest; `window.FACTS_MARK`: the date's symbol, 1 to 4):
 *   A  THROWN OUT: solid letters flung at the lens; they stand in the air at three depths, their sides and their wakes run back into the hole
 *   B  ON THE DISC: three curved lines ride out on the turning disc and stand in its fire
 *   C  BORN OF ENERGY: blocks stream out of the hole and lock into letters, inside its ring
 *  All places are in the lens's own space at rest at this stop: right, up, ahead, in the film's dots; `h` is the way to the hole's middle. Written
 *  once at load: the cut letters, one sheet, one mesh; per picture only a small table of where each letter is. */
import type { AboutFact } from '../../lib/content';
import { BONE, CAP, cutFacts, factFaces, paintLabels, type Cut, type MarkKind } from './facts-cut';
import * as S from './facts-shaders';
import { QUAD } from './shaders';
import { HOLE, STORY, stop, type Shot, type V3 } from './story';

void QUAD; void BONE;
type Values = Record<string, number | ArrayLike<number> | WebGLTexture>;
export type Way = 'A' | 'B' | 'C';
export const factPrograms = { letter: [S.LETTERV, S.LETTERF], block: [S.BLOCKV, S.BLOCKF], wake: [S.WAKEV, S.WAKEF], bolt: [S.BOLTV, S.BOLTF], ring: [S.RINGV, S.RINGF], spark: [S.SPARKV, S.SPARKF], fire: [S.FIREV, S.FIREF], label: [S.LABELV, S.LABELF] };
export interface Kit {
  gl: WebGL2RenderingContext;
  set(name: string, v: Values): void;
  table(rows: number, data: Float32Array): WebGLTexture;
  cells(w: number, h: number, px: Uint8Array): WebGLTexture;
  smooth(c: HTMLCanvasElement): WebGLTexture;
  quads: WebGLBuffer;
}
const MOST = 48, RAD = Math.PI / 180, clamp = (v: number, a = 0, b = 1): number => Math.min(b, Math.max(a, v)), ease = (t: number): number => { const q = clamp(t); return q * q * (3 - 2 * q); };
const lot = (n: number): number => { const s = Math.sin(n * 91.345 + 7.13) * 47453.55; return s - Math.floor(s); };
type V = [number, number, number];
const add = (a: ArrayLike<number>, b: ArrayLike<number>, k = 1): V => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], times = (a: ArrayLike<number>, k: number): V => [a[0] * k, a[1] * k, a[2] * k];
const dot = (a: ArrayLike<number>, b: ArrayLike<number>): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a: ArrayLike<number>, b: ArrayLike<number>): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a: ArrayLike<number>): V => times(a, 1 / Math.max(1e-9, Math.hypot(a[0], a[1], a[2])));
const turn = (v: ArrayLike<number>, about: ArrayLike<number>, a: number): V => add(add(times(v, Math.cos(a)), cross(about, v), Math.sin(a)), about, dot(about, v) * (1 - Math.cos(a)));

/** the lens of 1920 x 1080: px a unit of its tangent */
const LENS = 1280;
/** a place of the composed picture, so far away */
const at = (x: number, y: number, z: number): V => [((x - 960) / LENS) * z, ((540 - y) / LENS) * z, z];

const E8 = STORY[8].eye, own = { lap: 352, hold: 1, facts: 1, his: 1, soft: 5 } as const;
const HY = Math.atan2(HOLE[2], HOLE[0]) / RAD, HP = Math.asin(HOLE[1]) / RAD;
/** looks so that the hole's middle stands at a place of the composed picture */
const facing = (x: number, y: number, up: number): V3 => { const yaw = HY - Math.atan((x - 960) / LENS) / RAD, pitch = HP - Math.atan((540 - y) / LENS) / RAD; const a = yaw * RAD, b = pitch * RAD; return [E8[0] + 100 * Math.cos(b) * Math.cos(a), up + 100 * Math.sin(b), E8[2] + 100 * Math.cos(b) * Math.sin(a)]; };
const tan = (deg: number): number => Math.tan(deg * RAD);
export const SHOTS: Record<Way, Shot> = {
  A: stop({ ...own, eye: [E8[0], 128, E8[2]], look: facing(1262, 566, 128), focus: 88, hole: 0.50, wide: tan(35) }),
  B: stop({ ...own, eye: [E8[0], 168, E8[2]], look: facing(1250, 404, 168), focus: 124, hole: 0.46, wide: tan(33) }),
  C: stop({ ...own, eye: [E8[0], 128, E8[2]], look: facing(960, 566, 128), focus: 100, hole: 0.44, wide: tan(47) }),
};
/** the place in the picture of the hole's middle, as a way through the lens */
const TO: Record<Way, V> = { A: norm(at(1262, 566, 1)), B: norm(at(1250, 404, 1)), C: norm(at(960, 566, 1)) };

const VIOLET = 0, LIME = 1, BLUE = 2, FAINT = 4;

export interface Facts {
  shot: Shot;
  /** where everything is, `u` seconds after the camera came to rest */
  pose(t: number, u: number): void;
  solid(common: Values): void;
  /** what the letters do to the sky behind them, in px of the picture */
  bend(w: number, h: number, px: number): Values;
  light(common: Values, w: number, h: number): void;
  cost: { letters: number; triangles: number; blocks: number; sheet: string };
}

export async function openFacts(kit: Kit, facts: readonly AboutFact[], way: Way, mark: MarkKind): Promise<Facts> {
  await factFaces(facts);
  const { gl, set } = kit, cut: Cut = cutFacts(facts, mark, way === 'C' ? 1.5 : 1), { glyphs, lines, mesh, blocks } = cut, n = glyphs.length, H = TO[way];
  if (n > MOST) throw new Error('the facts are longer than their table');
  const sheet = kit.cells(cut.sheet.w, cut.sheet.h, cut.sheet.px), small = paintLabels(lines), smallT = kit.smooth(small.canvas);
  const buffer = (d: Float32Array): void => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW); };
  const solidA = gl.createVertexArray()!, blockA = gl.createVertexArray()!, none = gl.createVertexArray()!;
  gl.bindVertexArray(solidA); buffer(mesh.data); [[3, 0], [2, 3], [2, 5], [1, 7]].forEach(([k, o], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, k, gl.FLOAT, false, 32, o * 4); }); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, kit.quads);
  gl.bindVertexArray(blockA); buffer(blocks.data); [0, 1].forEach((i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 32, i * 16); gl.vertexAttribDivisor(i, 1); });
  gl.bindVertexArray(null);

  const bones = new Float32Array(MOST * 12), bonesT = kit.table(MOST, bones), heat = new Float32Array(MOST), fly = new Float32Array(MOST), wake = new Float32Array(MOST), half = Float32Array.from({ length: MOST }, (_, i) => (glyphs[i]?.w ?? 0) / 2), lineOf = Float32Array.from({ length: MOST }, (_, i) => glyphs[i]?.line ?? 0);
  const boltA = new Float32Array(S.BOLTS * 4), boltB = new Float32Array(S.BOLTS * 4), boltC = new Float32Array(S.BOLTS * 3), boltW = new Float32Array(S.BOLTS * 2), ring = new Float32Array(24), ringK = new Float32Array(12), ringX = new Float32Array(18), ringY = new Float32Array(18), tile = new Float32Array(12), labelAt = new Float32Array(9), labelX = new Float32Array(9), labelY = new Float32Array(9), labelK = new Float32Array(3);
  const flight = new Float32Array(32), aura = new Float32Array(12), auraK = new Float32Array(3), shock = new Float32Array(12), arc = new Float32Array(12);
  let bolts = 0, time = 0, since = 0;
  const put = (i: number, X: ArrayLike<number>, Y: ArrayLike<number>, Z: ArrayLike<number>, P: ArrayLike<number>, k: number): void => { for (let r = 0; r < 3; r++) { const o = i * 12 + r * 4; bones[o] = X[r] * k; bones[o + 1] = Y[r] * k; bones[o + 2] = Z[r] * k; bones[o + 3] = P[r]; } };
  /** HE MAY STAND BEFORE THE HOLE: what flies out of it does so on this side of him. A place far off is brought nearer along its own line of sight and
   *  made smaller by as much, which looks the same and goes through nobody. How much nearer. */
  const nearer = (z: number): number => (z <= 130 ? 1 : (130 + 70 * (1 - Math.exp(-(z - 130) / 150))) / z);
  /** a place of a letter's: cells from its middle */
  const on = (i: number, x: number, y: number): V => { const o = i * 12; return [0, 1, 2].map((r) => bones[o + r * 4] * x + bones[o + r * 4 + 1] * y + bones[o + r * 4 + 3]) as V; };
  const bolt = (a: ArrayLike<number>, b: ArrayLike<number>, k: number, wild: number, width: number, colour: number, by?: ArrayLike<number>): void => { if (bolts >= S.BOLTS || k <= 0.01) return; const i = bolts++; boltA.set([a[0], a[1], a[2], k], i * 4); boltB.set([b[0], b[1], b[2], wild], i * 4); boltC.set((by ?? times(add(a, b), 0.5)) as number[], i * 3); boltW.set([width, colour], i * 2); };
  /** the same place, a little deeper: a bolt that leaps behind the faces */
  const behind = (p: V, d: number): V => add(p, H, d);
  const blast = (i: number, mid: ArrayLike<number>, X: ArrayLike<number>, Y: ArrayLike<number>, r: number, k: number, thick: number): void => { ring.set([mid[0], mid[1], mid[2], r], i * 4); ringK.set([k, thick], i * 2); ringX.set(X as number[], i * 3); ringY.set(Y as number[], i * 3); };
  const label = (i: number, P: ArrayLike<number>, X: ArrayLike<number>, Y: ArrayLike<number>, cap: number, k: number): void => { const s = cap / small.cap, q = small.at[i]; tile.set(q, i * 4); labelAt.set(add(add(P, X, -small.pad * s), Y, -small.pad * s), i * 3); labelX.set(times(X, s), i * 3); labelY.set(times(Y, s), i * 3); labelK[i] = k; };
  /** leaps between the letters of a line, each for a moment: `hop` letters far */
  const leaps = (l: number, many: number, t: number, k: number, cell: number, under = false): void => { const q = lines[l]; if (k <= 0 || q.count < 2) return; for (let j = 0; j < many; j++) { const beat = Math.floor(t * 2.6 + j * 0.37 + l * 0.21), v = lot(beat * 7 + j * 13 + l * 3); if (v < 0.36) continue; const a = q.first + Math.floor(lot(beat + j * 31 + l) * (q.count - 1)), b = Math.min(q.first + q.count - 1, a + 1 + Math.floor(lot(beat + j * 5) * 2.4)), top = !under && lot(beat * 3 + j) > 0.45 ? 1 : -1, h = CAP / 2; const p = behind(on(a, half[a] * 0.2, h * top), 1.4), e = behind(on(b, -half[b] * 0.2, h * top), 1.4), arch = add(times(add(p, e), 0.5), [0, top, 0], cell * (6 + 16 * v)); bolt(p, e, k * (0.6 + 0.4 * v), cell * (3 + 5 * v), 1, v > 0.86 ? LIME : v > 0.58 ? BLUE : VIOLET, arch); } };

  /* ------------------------------------------------------------------------------------------------ A: thrown out */
  interface Stand { x: number; y: number; z: number; cap: number; yaw: number; pitch: number; t0: number }
  const A: Stand[] = [{ x: 92, y: 322, z: 84, cap: 76, yaw: 17, pitch: -3, t0: 0.10 }, { x: 92, y: 832, z: 72, cap: 102, yaw: 21, pitch: 5, t0: 0.72 }, { x: 1436, y: 934, z: 98, cap: 80, yaw: -20, pitch: 6, t0: 1.34 }];
  const DUR = 0.78, STEP = 0.045, landed = (l: number): number => A[l].t0 + DUR * 0.72 + STEP * lines[l].count * 0.7;
  function poseA(t: number, u: number): void {
    lines.forEach((q, l) => {
      const c = A[l] ?? A[2], cell = (c.cap * c.z) / LENS / CAP, foot = at(c.x, c.y, c.z), X0: V = [Math.cos(c.yaw * RAD), 0, Math.sin(c.yaw * RAD)], Y0 = norm(turn([0, 1, 0], X0, c.pitch * RAD)), Z0 = cross(X0, Y0).map((v) => -v) as V, float = 0.10 * Math.sin(t * 0.9 + l * 2);
      for (let i = q.first; i < q.first + q.count; i++) {
        const g = glyphs[i], j = i - q.first, s = clamp((u - c.t0 - j * STEP) / DUR), w = s - 1, e = 1 + w * w * w, near = 9 * Math.sin(Math.PI * clamp((s - 0.45) / 0.55)), P = add(add(foot, X0, (g.x + g.w / 2) * cell), Y0, (CAP / 2) * cell + float + 0.06 * Math.sin(t * 1.7 + i));
        const depth = P[2] / H[2], off = add(P, H, -depth), far = 470 * (1 - e) - near, pos = add(times(H, depth + far), off, 0.18 + 0.82 * e), k = 1 - s, a = (lot(i + 3) - 0.5) * 5 * k * k, b = (lot(i + 9) - 0.5) * 3.4 * k * k;
        const X = turn(turn(X0, Y0, b), Z0, a * 0.5), Y = turn(turn(Y0, Z0, a * 0.5), X0, a);
        const m = nearer(pos[2]); put(i, X, Y, cross(X, Y).map((v) => -v), times(pos, m), s <= 0 ? 0 : cell * m); fly[i] = s < 0.96 ? 1 : 0;
        const rest = u - c.t0 - j * STEP - DUR; heat[i] = s >= 1 ? 0.55 * Math.exp(-rest * 3.4) : 0.75 - 0.2 * s; wake[i] = s <= 0 ? 0 : s < 1 ? 1.5 : 0.40 + 1.0 * Math.exp(-rest * 1.8) + 0.07 * Math.sin(t * 1.3 + i);
      }
      const mid = add(add(foot, X0, (q.wide * cell) / 2), Y0, (CAP * cell) / 2), after = u - landed(l), there = ease((u - landed(l) + 0.1) / 0.35), end = q.first + q.count - 1;
      label(l, add(add(foot, Y0, (CAP + (l === 2 ? 11 : 5.5)) * cell), X0, 0.6 * cell), X0, Y0, (16.5 * c.z) / LENS, there);
      if (after > 0) { const r = 66 * (1 - Math.exp(-after * 1.7)) + 5; blast(l, mid, [1, 0, 0], [0, 1, 0], r, 1.35 * Math.exp(-after * 1.75), 1.2 + after * 0.7); } else blast(l, mid, [1, 0, 0], [0, 1, 0], 1, 0, 1);
      leaps(l, l === 2 ? 3 : 5, t, there, cell);
      // (what ties it to the hole: two smooth streams, and now and then a bolt)
      const deepAt = times(H, 420);
      bolt(on(q.first + 1, 0, -2), deepAt, there * 0.55, -9, 1.5, VIOLET); bolt(on(end, 0, 3), deepAt, there * 0.45, -6, 1, BLUE); bolt(on(Math.floor((q.first + end) / 2), 0, 0), deepAt, there * 0.35, -13, 1, FAINT);
      const beat = Math.floor(t * 1.4 + l * 0.33); if (lot(beat + l * 17) > 0.42) bolt(on(q.first + Math.floor(lot(beat) * q.count), 0, CAP / 2), times(H, 330), there * 0.9, 16, 1.2, BLUE);
    });
    // (the hole's own beat, for as long as they stand)
    const p = (t % 4.6) / 4.6; blast(3, times(H, 240), [1, 0, 0], [0, 1, 0], 26 + 150 * p, u > 3.5 ? 0.35 * Math.sin(Math.PI * p) * (1 - p) : 0, 3.2);
  }

  /* ------------------------------------------------------------------------------------------------ B: on the disc */
  const MID = times(H, 240), tilt = (() => { let up: V = turn([0, 1, 0], [1, 0, 0], -27 * RAD); up = turn(up, H, 7 * RAD); const e1 = norm(add(times(H, -1), up, dot(H, up))); return { up: norm(up), e1, e2: norm(cross(up, e1)) }; })();
  // (from the far line to the near one: the shortest on the smallest round; they leave in the file's own order)
  const B: { r: number; cap: number; a: number; t0: number }[] = [{ r: 134, cap: 92, a: -8, t0: 0.1 }, { r: 110, cap: 78, a: -14, t0: 0.6 }, { r: 80, cap: 64, a: -34, t0: 1.1 }];
  if (dot(tilt.e2, [1, 0, 0]) < 0) tilt.e2 = times(tilt.e2, -1);
  const rim = (r: number, a: number): V => add(add(MID, tilt.e1, r * Math.cos(a)), tilt.e2, r * Math.sin(a));
  const RIDE = 1.5, LOOKS = 0.30, rest = new Float32Array(MOST), reach = lines.map(() => [0, 0]);
  /** where each letter stands on its round: they are turned towards the lens, so that far round to the side they need more of the round each */
  if (way === 'B') lines.forEach((q, l) => {
    const c = B[l] ?? B[2], cell = (c.cap * rim(c.r, c.a * RAD)[2]) / LENS / CAP, step = (from: number, by: number): number => { let a = from; for (let i = 0; i < 24; i++) a += ((by / 24) * cell * Math.cos(a * LOOKS)) / (c.r * Math.max(0.35, Math.cos(a))); return a; };
    for (let i = q.first; i < q.first + q.count; i++) rest[i] = step(c.a * RAD, glyphs[i].x + glyphs[i].w / 2 - q.wide / 2);
    reach[l] = [step(c.a * RAD, -q.wide / 2), step(c.a * RAD, q.wide / 2)];
  });
  function poseB(t: number, u: number): void {
    lines.forEach((q, l) => {
      const c = B[l] ?? B[2], front = rim(c.r, c.a * RAD), cell = (c.cap * front[2]) / LENS / CAP, s = clamp((u - c.t0) / RIDE), e = 1 - Math.pow(1 - s, 3), k = 1 - e, r = c.r - (c.r - 50) * k * 0.9, back = -2.5 * k, there = ease((u - c.t0 - RIDE * 0.8) / 0.4), after = u - c.t0 - RIDE * 0.86, sway = 0.004 * Math.sin(t * 0.7 + l);
      for (let i = q.first; i < q.first + q.count; i++) {
        const a = c.a * RAD + ((rest[i] - c.a * RAD) * c.r) / r + back + sway, f = a * (LOOKS + (1 - LOOKS) * k), out = add(times(tilt.e1, Math.cos(f)), tilt.e2, Math.sin(f)), X = norm(add(times(tilt.e2, Math.cos(f)), tilt.e1, -Math.sin(f))), rise = 0.35 + 0.25 * Math.sin(t * 1.1 + i * 0.8);
        // (they lean back a little from the lens, as a sign that stands in the wind)
        const Y = norm(add(tilt.up, out, -0.06)), P = add(rim(r, a), Y, (CAP / 2) * cell + rise);
        put(i, X, Y, times(out, -1), P, s <= 0 ? 0 : cell); heat[i] = s < 1 ? 0.55 * k + 0.25 * (1 - s) : 0; fly[i] = s < 0.8 ? 1 : 0; wake[i] = 0;
      }
      const fl = c.a * RAD * LOOKS, X = add(times(tilt.e2, Math.cos(fl)), tilt.e1, -Math.sin(fl)), lift = add(front, tilt.up, (CAP + (l === 2 ? 15 : 12)) * cell), wide = (small.at[l][2] - 2 * small.pad) * ((16.5 * front[2]) / LENS / small.cap);
      label(l, add(add(lift, X, -wide / 2), H, -2.5), X, tilt.up, (16.5 * front[2]) / LENS, there);
      if (after > 0) blast(l, add(rim(c.r * 0.98, c.a * RAD), tilt.up, 0.4), tilt.e2, tilt.e1, 12 + 95 * (1 - Math.exp(-after * 1.7)), 1.1 * Math.exp(-after * 1.1), 2.2 + after * 1.4); else blast(l, front, tilt.e2, tilt.e1, 1, 0, 1);
      arc.set([r, (reach[l][1] - reach[l][0]) / 2, (reach[l][0] + reach[l][1]) / 2 + back, s <= 0 ? 0 : 0.55 + 0.45 * e], l * 4);
      leaps(l, 4, t, there, cell, true);
      // (bolts climb out of the disc into the letters)
      for (let j = 0; j < 3; j++) { const beat = Math.floor(t * 2.1 + j * 0.31 + l * 0.17), v = lot(beat * 3 + j * 7 + l * 11); if (v < 0.45) continue; const i = q.first + Math.floor(lot(beat + j) * q.count), foot = on(i, 0, -CAP / 2), a = rest[i] + (lot(beat + j * 3) - 0.5) * 0.22; bolt(rim(c.r - 14 - 14 * v, a), foot, there * 0.85, 5, 1.1, v > 0.85 ? LIME : v > 0.65 ? BLUE : VIOLET); }
    });
    const p = (t % 5.2) / 5.2; blast(3, MID, tilt.e2, tilt.e1, 60 + 150 * p, u > 3 ? 0.5 * Math.sin(Math.PI * p) : 0, 2.6);
  }

  /* ------------------------------------------------------------------------------------------------ C: born of energy */
  const C: { y: number; cap: number; z: number; t0: number }[] = [{ y: 288, cap: 60, z: 96, t0: 0.1 }, { y: 444, cap: 86, z: 86, t0: 0.8 }, { y: 928, cap: 70, z: 92, t0: 1.5 }];
  const GO = 1.05, EYE = 446, mids = new Float32Array(24), deepC: V = times(H, 1);
  /** a place on the hole's own thin ring, at a line's distance */
  const onRing = (a: number, z: number): V => at(960 + EYE * Math.cos(a), 566 + EYE * Math.sin(a), z);
  function poseC(t: number, u: number): void {
    let whole = 0;
    lines.forEach((q, l) => {
      const c = C[l] ?? C[2], cell = (c.cap * c.z) / LENS / CAP, mid = at(960, c.y - c.cap / 2, c.z), breath = 0.08 * Math.sin(t * 0.8 + l * 1.7);
      for (let i = q.first; i < q.first + q.count; i++) { const g = glyphs[i]; put(i, [1, 0, 0], [0, 1, 0], deepC, add(mid, [(g.x + g.w / 2 - q.wide / 2) * cell, breath, 0]), cell); heat[i] = 0; wake[i] = 0; }
      const w = (q.wide * cell) / 2, h = (CAP * cell) / 2, wide = (small.at[l][2] - 2 * small.pad) * ((16.5 * c.z) / LENS / small.cap);
      whole = c.t0 + 0.55 + 0.42 + GO; const after = u - whole + 0.12, there = ease(after / 0.35);
      flight.set([c.t0, 0.55 / q.wide, w, cell], l * 4); mids.set(mid, l * 3);
      label(l, add(mid, [-wide / 2, h + (c.y > 566 ? 13 : 6.5) * cell, 0]), [1, 0, 0], [0, 1, 0], (16.5 * c.z) / LENS, there);
      if (after > 0) blast(l, times(H, c.z + 4), [1, 0, 0], [0, 1, 0], 20 + 74 * (1 - Math.exp(-after * 1.7)), 1.3 * Math.exp(-after * 1.3), 1.5 + after * 0.9); else blast(l, mid, [1, 0, 0], [0, 1, 0], 1, 0, 1);
      if (l) leaps(l, 3, t, there, cell, true);
    });
    // THE CAGE: thin lightning from the hole's own ring to the nearest letter, all round, never still; and a charge that runs along the ring
    const k = ease((u - 0.2) / 0.6);
    for (let j = 0; j < 17; j++) {
      const beat = Math.floor(t * 2.7 + j * 0.23), v = lot(beat * 5 + j * 3); if (v < 0.30) continue;
      const a = ((j + 0.7 * (lot(beat + j * 7) - 0.5)) / 17) * 2 * Math.PI, X = 960 + EYE * Math.cos(a), Yp = 566 + EYE * Math.sin(a); let best = 1e9, hit = -1, side = 1;
      for (let i = 0; i < n; i++) { const c = C[glyphs[i].line] ?? C[2]; if (u < c.t0 + 1.2) continue; for (const s of [-1, 1]) { const o = i * 12, z = bones[o + 11], x = 960 + (bones[o + 3] / z) * LENS, y = 540 - ((bones[o + 7] + (s * c.cap * z) / LENS / 2) / z) * LENS, d = Math.hypot(x - X, y - Yp) + 60 * lot(i + beat); if (d < best) { best = d; hit = i; side = s; } } }
      if (hit >= 0 && side > 0 && Math.abs(bones[hit * 12 + 3]) < 9) continue; // (the small words stand there)
      if (best < 95) continue; // (too near for a bolt: it would tie itself in a knot)
      if (hit < 0 || best > 330) { bolt(onRing(a, 150), onRing(a + 0.30 + 0.25 * v, 150), k * 0.8, 4.5, 1, BLUE, onRing(a + 0.2, 150)); continue; }
      bolt(onRing(a, 150), behind(on(hit, 0, (side * CAP) / 2), 1.6), k * (0.35 + 0.65 * v), 7, v > 0.8 ? 1.4 : 1, v > 0.93 ? LIME : v > 0.66 ? BLUE : VIOLET);
    }
    blast(3, times(H, 200), [1, 0, 0], [0, 1, 0], 1, 0, 1);
  }

  const pose = way === 'A' ? poseA : way === 'B' ? poseB : poseC, SIDES = [0.030, 0.014, 0.22, 0.15, 0.055, 0.95, 0.46, 0.22, 1.7, 1.05, 0.85, 2.0];
  const verts = mesh.quads * 6, from = times(H, way === 'A' ? 430 : way === 'B' ? 250 : 150), deepDots = way === 'A' ? 9.5 : 0;
  return {
    shot: SHOTS[way],
    cost: { letters: n, triangles: way === 'C' ? blocks.count * 10 : mesh.quads * 2, blocks: blocks.count, sheet: `${cut.sheet.w}x${cut.sheet.h}` },
    pose(t, u) { bolts = 0; boltA.fill(0); auraK.fill(0); time = t; since = u; pose(t, u); gl.bindTexture(gl.TEXTURE_2D, bonesT); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 3, MOST, gl.RGBA, gl.FLOAT, bones); },
    solid(common) {
      if (way === 'C') { set('block', { ...common, uBones: bonesT, uT: since, uDeep: 46, uFlight: GO, uLine: flight, uMid: mids, uOrbit: time, uFrom: from, uLetterLine: lineOf, uCap: CAP, uSide: SIDES }); gl.bindVertexArray(blockA); gl.drawArraysInstanced(gl.TRIANGLES, 0, 30, blocks.count); return; }
      set('letter', { ...common, uBones: bonesT, uSheet: sheet, uT: time, uHeat: heat, uFly: fly, uCap: CAP, uFoot: way === 'B' ? 0.85 : 0, uSide: SIDES, uDeep: way === 'B' ? 11 : 0, uTo: [...times(H, deepDots), way === 'A' ? 1 : 0] });
      gl.bindVertexArray(solidA); gl.drawElements(gl.TRIANGLES, verts, gl.UNSIGNED_SHORT, 0);
    },
    bend(w, h, px) {
      // (each line stands on a dark of its own making, and the light behind it wavers as over a fire)
      const to = (p: ArrayLike<number>): [number, number] => [w / 2 + (p[0] / p[2]) * px, h / 2 + (p[1] / p[2]) * px], U = px / LENS;
      lines.forEach((q, l) => {
        let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, seen = 0;
        for (let i = q.first; i < q.first + q.count; i++) { if (!bones[i * 12]) continue; seen++; for (const s of [-1, 1]) { const [x, y] = to(on(i, half[i] * s, (CAP / 2) * s)); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } }
        aura.set([(x0 + x1) / 2, (y0 + y1) / 2 + 18 * U, (x1 - x0) / 2 + 60 * U, (y1 - y0) / 2 + 62 * U], l * 4); auraK[l] = seen ? labelK[l] * (way === 'B' ? 0.72 : 0.66) : 0;
        const [cx, cy] = to(ring.subarray(l * 4, l * 4 + 3)); shock.set([cx, cy, (ring[l * 4 + 3] / Math.max(1, ring[l * 4 + 2])) * px, way === 'B' ? 0 : ringK[l * 2] * 26 * U], l * 4);
      });
      return { uAuraOn: 1, uAura: aura, uAuraK: auraK, uAuraT: time, uAuraU: U, uShock: shock };
    },
    light(common, w, h) {
      const c: Values = { ...common, uBones: bonesT, uSize: [w, h], uT: time, uCell: Math.max(1.5, (3 * h) / 1080) };
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.bindVertexArray(none);
      if (way === 'B') { set('fire', { ...c, uMid: MID, uE1: tilt.e1, uE2: tilt.e2, uSpan: [44, 186, -1.75, 1.45], uArc: arc, uFireK: 1.25, uFeet: [0, 0, 0] }); gl.drawArrays(gl.TRIANGLES, 0, 72 * 6); }
      if (way === 'A') { set('wake', { ...c, uTo: times(H, 210), uWake: wake }); gl.bindVertexArray(solidA); gl.drawElements(gl.TRIANGLES, verts - mesh.faces * 6, gl.UNSIGNED_SHORT, mesh.faces * 12); gl.bindVertexArray(none); }
      set('ring', { ...c, uRing: ring, uRingK: ringK, uRingX: ringX, uRingY: ringY, uFarCut: way === 'B' ? MID[2] * 0.94 : 9999 }); gl.drawArrays(gl.TRIANGLES, 0, 24);
      set('bolt', { ...c, uA: boltA, uB: boltB, uC: boltC, uW: boltW }); gl.drawArrays(gl.TRIANGLES, 0, bolts * S.SEGS * 6);
      set('spark', { ...c, uFrom: from, uCap: CAP, uHalf: half, uLetters: n, uSpark: [labelK[0] > 0 || since > 0.5 ? 1 : 0, way === 'A' ? 0.5 : 0.22, way === 'C' ? 13 : 8] }); gl.drawArrays(gl.TRIANGLES, 0, 420 * 6);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      set('label', { ...c, uSheet: smallT, uTile: tile, uAt: labelAt, uLx: labelX, uLy: labelY, uLabelK: labelK, uSheetSize: [small.canvas.width, small.canvas.height] }); gl.drawArrays(gl.TRIANGLES, 0, 18);
      gl.disable(gl.BLEND);
    },
  };
}
