/** THE FACTS COME OUT OF THE BLACK HOLE (owner, 2026-12-30: "these texts must feel like 2.5D, and actually came out from the black hole with cool various
 *  energy effects"; of three ways they picked ON THE DISC): solid letters that ride out on the turning disc and stand in its fire, the longest line
 *  nearest. Where each letter is, when, and how it gives way to his face is facts-ride.ts; here it is drawn. Written once at load (the cut letters, one
 *  sheet, one mesh); a picture costs one small table of where they are, and nothing at all while they are not there. */
import type { AboutFact } from '../../lib/content';
import { cutFacts, factFaces, paintLabels } from './facts-cut';
import { alongWith, CAP, DEEP, DISC, landsAt as landed, lot, MID, MOST_LINES, openRide, RIPPLE, RIPPLES, strikeAt, TO_HOLE, type Ride } from './facts-ride';
import * as S from './facts-shaders';

type Values = Record<string, number | ArrayLike<number> | WebGLTexture>;
export const factPrograms = { letter: [S.LETTERV, S.LETTERF], bolt: [S.BOLTV, S.BOLTF], ring: [S.RINGV, S.RINGF], spark: [S.SPARKV, S.SPARKF], fire: [S.FIREV, S.FIREF], label: [S.LABELV, S.LABELF] };
export interface Kit {
  gl: WebGL2RenderingContext;
  set(name: keyof typeof factPrograms, v: Values): void;
  /** four texels of numbers a row */
  table(rows: number, data: Float32Array): WebGLTexture;
  cells(w: number, h: number, px: Uint8Array): WebGLTexture;
  smooth(c: HTMLCanvasElement): WebGLTexture;
}
export interface Facts {
  ride: Ride;
  /** Where everything is at `t`. `VP`: the lens; `L`: this stop's own space in the world; `eye`: the lens's place in that space; the picture's size, px;
   *  `sparks`: how many. */
  pose(t: number, VP: Float32Array, L: Float32Array, eye: ArrayLike<number>, w: number, h: number, sparks: number): void;
  /** among the solid things */
  solid(): void;
  /** what the letters do to the sky behind them (shaders.ts INKF) */
  aura: Values;
  /** after the lens is focused: their light, then the small words */
  light(depth: WebGLTexture, near: number, far: number, ss: number, calm: boolean): void;
}

/** the letters' sides, from the face to the back */
const SIDES = [0.030, 0.014, 0.22, 0.15, 0.055, 0.95, 0.46, 0.22, 1.7, 1.05, 0.85, 2.0];
const VIOLET = 0, LIME = 1, BLUE = 2;
const clamp = (v: number, a = 0, b = 1): number => Math.min(b, Math.max(a, v));

export async function openFacts(kit: Kit, facts: readonly AboutFact[]): Promise<Facts> {
  if (facts.length > MOST_LINES) throw new Error(`${facts.length} facts: more than stand on the disc`);
  await factFaces(facts);
  const { gl, set } = kit, cut = cutFacts(facts), { glyphs, lines, mesh } = cut, n = glyphs.length, many = lines.length;
  if (mesh.quads * 4 > 65535 || n > (gl.getParameter(gl.MAX_TEXTURE_SIZE) as number)) throw new Error('the facts are longer than their table');
  const words = paintLabels(lines), size = [words.canvas.width, words.canvas.height], ride = openRide(lines, glyphs), { line, small } = ride;
  const sheet = kit.cells(cut.sheet.w, cut.sheet.h, cut.sheet.px), wordsT = kit.smooth(words.canvas), bonesT = kit.table(n, ride.bones), quads = new Uint16Array(mesh.quads * 6);
  words.canvas.width = words.canvas.height = 0; // (the card has it)
  for (let i = 0; i < mesh.quads; i++) quads.set([i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3], i * 6);
  const solidA = gl.createVertexArray()!, none = gl.createVertexArray()!;
  gl.bindVertexArray(solidA);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, mesh.data, gl.STATIC_DRAW);
  [[3, 0], [2, 3], [2, 5], [1, 7]].forEach(([k, o], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, k, gl.FLOAT, false, 32, o * 4); });
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, quads, gl.STATIC_DRAW);
  gl.bindVertexArray(null);

  /* ---- what the shaders are told: made once, written over */
  const f = (k: number): Float32Array => new Float32Array(k), hush = f(MOST_LINES * 4), box = [0, 0], P = f(16), a3 = f(3), b3 = f(3), c3 = f(3);
  const boltA = f(S.BOLTS * 4), boltB = f(S.BOLTS * 4), boltC = f(S.BOLTS * 3), boltW = f(S.BOLTS * 2), rings = f(S.RINGS * 4), ringK = f(S.RINGS * 2), ringX = f(S.RINGS * 3), ringY = f(S.RINGS * 3);
  const aura = f(MOST_LINES * 4), auraK = f(MOST_LINES), span = f(4), arc = f(4), at = f(3), e1 = f(3), e2 = f(3), tiles = f(MOST_LINES * 4), smallAt = f(MOST_LINES * 3), smallX = f(MOST_LINES * 3), smallY = f(MOST_LINES * 3), smallK = f(MOST_LINES);
  words.at.forEach((q, i) => tiles.set(q, i * 4));
  const lit: Values = { uVP: P, uL: P, uDepth: sheet, uNF: [1, 2], uSS: 1, uOnHim: 1, uHush: hush, uLines: many, uT: 0, uCell: 2, uSize: box, uBones: bonesT };
  const letterV: Values = { uVP: P, uL: P, uBones: bonesT, uSheet: sheet, uT: 0, uCap: CAP, uFoot: 0.85, uSide: SIDES, uDeep: DEEP };
  const fireV: Values = { ...lit, uMid: at, uE1: e1, uE2: e2, uSpan: span, uArc: arc, uFireK: 1.25 }, ringV: Values = { ...lit, uRing: rings, uRingK: ringK, uRingX: ringX, uRingY: ringY, uFarCut: MID[2] * 0.94, uOnHim: 0.35 };
  const boltV: Values = { ...lit, uA: boltA, uB: boltB, uC: boltC, uW: boltW, uSeed: 0 }, sparkV: Values = { ...lit, uFrom: f(3), uCap: CAP, uLetters: n, uSpark: [1, 0.22, 8], uOnHim: 0.35 };
  const labelV: Values = { ...lit, uSheet: wordsT, uTile: tiles, uAt: smallAt, uLx: smallX, uLy: smallY, uLabelK: smallK, uSheetSize: size }, all = [fireV, ringV, boltV, sparkV, labelV];
  const strike = { since: -1, n: -1, line: 0 }, auraV: Values = { uAuraOn: 1, uAuraN: many, uAura: aura, uAuraK: auraK, uAuraT: 0, uAuraU: 1 };
  /** the disc's own middle now */
  const mid = f(3);
  let bolts = 0, sparks = 0, there = 0;

  /** a place of the stop's space on the picture, px from its foot */
  function onto(x: number, y: number, z: number, out: number[], w: number, h: number): boolean {
    const d = P[3] * x + P[7] * y + P[11] * z + P[15];
    out[0] = ((P[0] * x + P[4] * y + P[8] * z + P[12]) / d * 0.5 + 0.5) * w; out[1] = ((P[1] * x + P[5] * y + P[9] * z + P[13]) / d * 0.5 + 0.5) * h;
    return d > 2;
  }
  /** a place of a letter's, cells from its middle */
  const on = (out: Float32Array, i: number, x: number, y: number): void => { const b = ride.bones, o = i * 16; for (let r = 0; r < 3; r++) out[r] = b[o + r * 4] * x + b[o + r * 4 + 1] * y + b[o + r * 4 + 3]; };
  function bolt(from: Float32Array, to: Float32Array, by: Float32Array, k: number, wild: number, width: number, colour: number): void {
    if (bolts >= S.BOLTS || k <= 0.01) return;
    const i = bolts++;
    for (let r = 0; r < 3; r++) { boltA[i * 4 + r] = from[r]; boltB[i * 4 + r] = to[r]; boltC[i * 3 + r] = by[r]; }
    boltA[i * 4 + 3] = k; boltB[i * 4 + 3] = wild; boltW[i * 2] = width; boltW[i * 2 + 1] = colour;
  }
  /** WHAT STRIKES, by the one clock (facts-ride.ts `strikeAt`): along a line's feet from letter to letter, and up out of the disc into the letters. It
   *  comes at once and dies away. */
  function strikes(): void {
    bolts = 0;
    strikeAt(ride.u, many, strike);
    const s = strike.since, l = strike.line, q = lines[l], cell = Math.hypot(ride.bones[q.first * 16], ride.bones[q.first * 16 + 4], ride.bones[q.first * 16 + 8]), k = s < 0 || ride.q > 0 || line.near[l] < 0.9 ? 0 : Math.min(1, s / 0.05) * Math.exp(-Math.max(0, s - 0.05) * 7), landing = strike.n < many;
    if (k < 0.03) return;
    const hops = q.count < 2 ? 0 : landing ? 4 : 2;
    for (let j = 0; j < hops; j++) {
      const v = lot(strike.n * 7 + j * 13), from = q.first + Math.floor(lot(strike.n + j * 31) * (q.count - 1)), to = Math.min(q.first + q.count - 1, from + 1 + Math.floor(lot(strike.n + j * 5) * 2.4));
      on(a3, from, glyphs[from].w * 0.1, -CAP / 2); on(b3, to, glyphs[to].w * -0.1, -CAP / 2);
      for (let r = 0; r < 3; r++) { a3[r] += TO_HOLE[r] * 1.4; b3[r] += TO_HOLE[r] * 1.4; c3[r] = (a3[r] + b3[r]) / 2 - (r === 1 ? cell * (6 + 12 * v) : 0); }
      bolt(a3, b3, c3, k * (0.6 + 0.4 * v), cell * (3 + 5 * v), 1, v > 0.8 ? LIME : v > 0.45 ? BLUE : VIOLET);
    }
    for (let j = 0; j < (landing ? 4 : 2); j++) {
      const v = lot(strike.n * 3 + j * 7 + 2), i = q.first + Math.min(q.count - 1, Math.floor(lot(strike.n + j * 11) * q.count)), a = line.from[l] + ((line.to[l] - line.from[l]) * (i - q.first + 0.5)) / q.count;
      on(b3, i, 0, -CAP / 2); ride.rim(a3, l, line.r[l] - 14 - 14 * v, a + (v - 0.5) * 0.22);
      for (let r = 0; r < 3; r++) c3[r] = (a3[r] + b3[r]) / 2;
      bolt(a3, b3, c3, k * 0.9, 5, 1.1, v > 0.8 ? LIME : v > 0.5 ? BLUE : VIOLET);
    }
    boltV.uSeed = strike.n;
  }
  const xy = [0, 0];

  return {
    ride, aura: auraV,
    pose(t, VP, L, eye, w, h, sparks_) {
      ride.pose(t, eye);
      for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) P[c * 4 + r] = VP[r] * L[c * 4] + VP[4 + r] * L[c * 4 + 1] + VP[8 + r] * L[c * 4 + 2] + VP[12 + r] * L[c * 4 + 3];
      const U = h / 1080, X = xy; sparks = sparks_; box[0] = w; box[1] = h;
      there = 0; for (let l = 0; l < many; l++) there = Math.max(there, line.e[l]);
      for (let r = 0; r < 3; r++) { const o = alongWith(1 - there) * eye[r]; mid[r] = MID[r] + o; (sparkV.uFrom as Float32Array)[r] = TO_HOLE[r] * 250 + o; }
      letterV.uVP = VP; letterV.uL = L; letterV.uT = t; auraV.uAuraT = t; auraV.uAuraU = U;
      for (const v of all) { v.uVP = VP; v.uL = L; v.uT = t; v.uCell = Math.max(1.5, 3 * U); }
      /* each line stands on a dark of its own making, and each small word in a stillness of its own */
      for (let l = 0; l < many; l++) {
        const q = lines[l]; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, seen = line.near[l] > 0;
        for (let i = q.first; i < q.first + q.count; i++) for (let s = -1; s < 2; s += 2) { on(a3, i, (glyphs[i].w / 2) * s, (CAP / 2) * s); if (!onto(a3[0], a3[1], a3[2], X, w, h)) seen = false; x0 = Math.min(x0, X[0]); x1 = Math.max(x1, X[0]); y0 = Math.min(y0, X[1]); y1 = Math.max(y1, X[1]); }
        aura[l * 4] = (x0 + x1) / 2; aura[l * 4 + 1] = (y0 + y1) / 2 + 14 * U; aura[l * 4 + 2] = (x1 - x0) / 2 + 36 * U; aura[l * 4 + 3] = (y1 - y0) / 2 + 50 * U; auraK[l] = seen ? line.near[l] * (l === many - 1 && many > 1 ? 0.8 : 0.72) : 0;
        /* (the sheet's own margin round the word) */
        const pad = words.pad / words.cap, wide = words.at[l][2] / words.cap, tall = words.at[l][3] / words.cap;
        for (let r = 0; r < 3; r++) { const o = l * 3 + r; smallX[o] = small.x[o] / words.cap; smallY[o] = small.y[o] / words.cap; smallAt[o] = small.at[o] - (small.x[o] + small.y[o]) * pad; }
        smallK[l] = line.word[l]; const o = l * 3, h_ = l * 4;
        const ok = onto(smallAt[o] + small.x[o] * wide * 0.5 + small.y[o] * tall * 0.5, smallAt[o + 1] + small.x[o + 1] * wide * 0.5 + small.y[o + 1] * tall * 0.5, smallAt[o + 2] + small.x[o + 2] * wide * 0.5 + small.y[o + 2] * tall * 0.5, X, w, h) && smallK[l] > 0;
        hush[h_] = ok ? X[0] : -1e4; hush[h_ + 1] = X[1]; hush[h_ + 2] = (lines[l].word * 8.6 + (ride.stills > 1 ? 2 : 6)) * U * ride.stills; hush[h_ + 3] = (ride.stills > 1 ? 10 : 14) * U * ride.stills;
        /* the shock of its landing, a ripple that runs out over the disc from where it stands */
        const after = Math.max(0, ride.u - landed(l)), k = after > 0 && ride.q === 0 ? 1.3 * Math.exp(-after * 2) : 0;
        for (let r = 0; r < 3; r++) { rings[h_ + r] = line.mid[o + r]; ringX[o + r] = line.e2[o + r]; ringY[o + r] = line.e1[o + r]; }
        rings[h_ + 3] = line.k[l] * (line.r[l] + 4 + 44 * (1 - Math.exp(-after * 2.2))); ringK[l * 2] = k < 0.04 ? 0 : k; ringK[l * 2 + 1] = 3 + after * 3;
      }
      /* and one that goes out over the disc for as long as they stand */
      const p = (t % RIPPLE) / RIPPLE, i = many;
      for (let r = 0; r < 3; r++) { rings[i * 4 + r] = mid[r]; ringX[i * 3 + r] = DISC.e2[r]; ringY[i * 3 + r] = DISC.e1[r]; }
      rings[i * 4 + 3] = 60 + 150 * p; ringK[i * 2] = ride.u > landed(many - 1) + RIPPLES && ride.q === 0 ? 0.5 * Math.sin(Math.PI * p) : 0; ringK[i * 2 + 1] = 2.6;
      strikes();
      gl.bindTexture(gl.TEXTURE_2D, bonesT); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 4, n, gl.RGBA, gl.FLOAT, ride.bones);
    },
    solid() { set('letter', letterV); gl.bindVertexArray(solidA); gl.drawElements(gl.TRIANGLES, mesh.quads * 6, gl.UNSIGNED_SHORT, 0); },
    light(depth, near, far, ss, calm) {
      for (const v of all) { v.uDepth = depth; (v.uNF as number[])[0] = near; (v.uNF as number[])[1] = far; v.uSS = ss; }
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.bindVertexArray(none);
      // (the disc itself, for as long as they are there; then what each line stands on)
      at.set(mid); e1.set(DISC.e1); e2.set(DISC.e2); span[0] = 44; span[1] = 186; span[2] = -1.75; span[3] = 1.45; arc[3] = 0; fireV.uFireK = 1.25 * clamp(there * 1.6); fireV.uOnHim = 0.3;
      if (there > 0) { set('fire', fireV); gl.drawArrays(gl.TRIANGLES, 0, 72 * 6); }
      fireV.uFireK = 1; fireV.uOnHim = 1;
      for (let l = 0; l < many; l++) if (line.near[l] > 0) {
        const o = l * 3, k = line.k[l]; for (let r = 0; r < 3; r++) { at[r] = line.mid[o + r]; e1[r] = line.e1[o + r] * k; e2[r] = line.e2[o + r] * k; }
        arc[0] = line.r[l]; arc[1] = (line.to[l] - line.from[l]) / 2; arc[2] = (line.to[l] + line.from[l]) / 2; arc[3] = line.near[l];
        span[0] = arc[0] - 9; span[1] = arc[0] + 9; span[2] = arc[2] - arc[1] - 0.12; span[3] = arc[2] + arc[1] + 0.12; set('fire', fireV); gl.drawArrays(gl.TRIANGLES, 0, 72 * 6);
      }
      if (!calm) {
        set('ring', ringV); gl.drawArrays(gl.TRIANGLES, 0, (many + 1) * 6);
        if (bolts) { set('bolt', boltV); gl.drawArrays(gl.TRIANGLES, 0, bolts * S.SEGS * 6); }
        set('spark', sparkV); gl.drawArrays(gl.TRIANGLES, 0, sparks * 6);
      }
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); set('label', labelV); gl.drawArrays(gl.TRIANGLES, 0, many * 6); gl.disable(gl.BLEND);
    },
  };
}
