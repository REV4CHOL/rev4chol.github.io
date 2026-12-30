// THE MEADOW'S GROUND, every pixel worked out from its place on the slab: the grass, its path and its bank, the clear
// lake with its bed, the lip under its front, the two lines the slab always had, the soft shadows of what stands on it; and over
// all of it the black hole's light (lit.mjs).
// Two pictures come out: the ground as it rests, and a sheet of numbers from which the shader (src/works/meadow/light.ts)
// moves the light on the water and the wind over the grass.
const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const dither = (x, y) => BAYER[(y & 3) * 4 + (x & 3)];
const mix = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const four = (v, b) => Math.max(0, Math.min(3, Math.floor(v * 3 + b)));

// the greens come out of the site's own lime; the lake keeps the slab's ultramarine
const GRASS = ['#2c3f0a', '#41590a', '#5f7f08', '#7fa80a'].map(hex), BLADE = ['#94c200', '#94c200', '#C8FF00'].map(hex), SPECKS = ['#EDEDE6', '#FF2E63', '#B79CFF'].map(hex);
const SOIL = ['#1d1408', '#4a3320', '#7a5638'].map(hex), SAND = ['#a08a6a', '#d8c8a4', '#EDEDE6'].map(hex), STONE = ['#8e8e9e', '#c4c4bc', '#EDEDE6'].map(hex);
const WATER = ['#58d0ee', '#2c8cfb', '#1f55f2', '#1b2ad0'].map(hex), BED = ['#9fe8d8', '#4cc0e8'].map(hex), WEED = hex('#1f8f6a'), FOAM = hex('#EDEDE6');
const LIME = [180, 230, 0], BONE = [225, 225, 218], VOID = [6, 6, 6];

/** What a pixel is, in the low three bits of the sheet's red: the shader's own list (light.ts) is the same. */
import { litGround } from './lit.mjs';
export const NOTHING = 0, MEADOW = 1, SOLID = 2, LAKE = 4, FACE_RIGHT = 5, FACE_LEFT = 6;

/** `shape`: a figure's first frame, to lay its shadow by (lit.mjs) */
export function layGround(M, shape) {
  const { W, H, OX, OY, LP, LQ, BANK, LIP, hash, noise, shore, pathP, PATH_FROM } = M, N = W * H;
  const many = (x, y, s) => 0.55 * noise(x, y, s) + 0.3 * noise(x * 2.1, y * 2.1, s + 1) + 0.15 * noise(x * 4.3, y * 4.3, s + 2);
  const rgb = new Float32Array(N * 3), kind = new Uint8Array(N), depth = new Float32Array(N), off = new Float32Array(N), P = new Float32Array(N);
  const lay = (i, k, c) => { kind[i] = k; rgb[i * 3] = c[0]; rgb[i * 3 + 1] = c[1]; rgb[i * 3 + 2] = c[2]; };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, dx = (x + 0.5 - OX) / 2, dy = y + 0.5 - OY, p = dx + dy, q = dy - dx;
    if (p < 0 || q < 0 || p >= LP || q >= LQ) continue;
    P[i] = p;
    const b = (dither(x, y) + 0.5) / 16, pu = p + BANK, qu = q + BANK; // (the meadow's point under this pixel, up on the bank)
    if (qu < shore(pu)) {
      const edge = shore(pu) - qu, v = 0.18 + 0.75 * many(pu / 34, qu / 34, 1) + 0.16 * (noise(pu / 5, qu / 5, 4) - 0.5) + (edge < 7 ? 0.22 : 0);
      let c = GRASS[four(v, b * 0.95)];
      // blades: small upright marks, one to a cell
      const cx = Math.floor(x / 5), cy = Math.floor(y / 4), h = hash(cx, cy, 21), bx = Math.floor(hash(cx, cy, 22) * 4), tall = h < 0.12 ? 3 : 2, ly = y - cy * 4, lx = x - cx * 5;
      if (h < 0.42 && lx === bx && ly >= 4 - tall) c = BLADE[h < 0.035 ? 2 : h < 0.2 ? 1 : 0];
      if (h > 0.42 && h < 0.5 && lx === bx && ly === 3) c = GRASS[0];
      // tiny flowers, in drifts
      const drift = noise(pu / 26, qu / 26, 31);
      if (drift > 0.6 && hash(x, y, 33) < 0.03 * (drift - 0.5) * 4) c = SPECKS[Math.floor(hash(cx >> 2, cy >> 2, 34) * 3)];
      // the path: flat stones
      const wide = 9 + 2 * noise(qu / 6, 0, 41), aside = Math.abs(pu - pathP(qu));
      if (qu > PATH_FROM && aside < wide) {
        const row = Math.floor(qu / 6), shift = row % 2 ? 4 : 0, e = hash(Math.floor((pu + shift) / 8), row, 43);
        const joint = ((qu % 6) + 6) % 6 < 1.1 || (((pu + shift) % 8) + 8) % 8 < 1.1;
        if (e > 0.05 && aside < wide - 1) c = joint ? GRASS[1] : STONE[e > 0.72 ? 2 : e > 0.36 ? 1 : 0];
      }
      lay(i, MEADOW, c);
      continue;
    }
    // the bank's wall, up from the water
    let wall = -1;
    for (let h = BANK - 1; h >= 1; h--) if (q + h < shore(p + h)) { wall = h; break; }
    if (wall > 0) { lay(i, SOLID, SOIL[wall >= BANK - 1 ? 2 : hash(Math.floor(x / 2), wall, 51) + b * 0.4 > 0.6 ? 1 : 0]); continue; }
    const d = q - shore(p);
    if (d < 5 + 3 * noise(p / 11, 9, 61)) { lay(i, SOLID, hash(x, y, 63) < 0.05 ? SAND[0] : SAND[four(0.35 + 0.5 * noise(p / 4, q / 4, 62), b) > 1 ? 2 : 1]); continue; }
    // clear water: the bed shows near the shore, the deep in the middle
    const deep = Math.min(1, Math.max(0, (d - 6) / (LQ * 0.3))), near = Math.min(1, Math.max(0, Math.min(p, LP - p, LQ - q) / 26));
    const v = Math.pow(deep, 0.9) * (0.5 + 0.5 * near) * 0.74 + 0.2 * (many(p / 30, q / 30, 71) - 0.5) + 0.04;
    let c = WATER[four(v + 0.09 * (noise(p / 7, q / 7, 76) - 0.5), 0.5 + (b - 0.5) * 0.34)]; // (narrow dithered seams: wide ones read as a screen door)
    const st = noise(p / 3.4, q / 3.4, 72), big = noise(p / 10, q / 7, 77); // (stones, and the bed all the way down, fainter with the depth)
    if (v < 0.5 && st > 0.76) c = mix(c, BED[0], 0.55); else if (v < 0.62 && st < 0.2) c = mix(c, WATER[3], 0.35);
    else if (big > 0.7) c = mix(c, BED[1], (st > 0.5 ? 0.3 : 0.17) * (1.15 - v * 0.7)); else if (big < 0.24) c = mix(c, WATER[3], 0.4);
    const wv = Math.floor(x + 1.4 * Math.sin(y * 0.8)); // weed: upright strands in beds, near the shore only
    if (v < 0.42 && noise(p / 11, q / 11, 73) > 0.66 && hash(wv >> 1, Math.floor(y / 6), 74) < 0.42) c = mix(c, WEED, 0.6 - v * 0.7);
    lay(i, LAKE, c); depth[i] = v; off[i] = d;
  }

  // the lip under its two front edges: the meadow's turf and earth, the lake's side
  const face = (x, y0, along, wet, left) => {
    for (let h = 0; h <= LIP; h++) {
      const y = y0 + h, i = y * W + x, b = (dither(x, y) + 0.5) / 16;
      if (x < 0 || y < 0 || x >= W || y >= H || kind[i]) continue;
      if (h === LIP) { lay(i, SOLID, VOID); continue; }
      if (wet) {
        const v = h / LIP; let c = v + b * 0.3 < 0.3 ? WATER[0] : v + b * 0.3 < 0.62 ? WATER[1] : WATER[2];
        if (left) c = mix(c, WATER[3], 0.35);
        if (h > LIP - 2) lay(i, SOLID, WATER[3]); else if (h < 1 && !left) lay(i, SOLID, FOAM); else lay(i, left ? FACE_LEFT : FACE_RIGHT, c);
      } else {
        let c = h < 2 ? GRASS[h ? 1 : 2] : h < 2 + hash(x, 1) * 2 ? GRASS[0] : h < 5 ? SOIL[2] : SOIL[1];
        if (h > 6 && hash(x >> 1, y >> 1, 5) < 0.05) c = STONE[0];
        lay(i, SOLID, left ? mix(c, VOID, 0.25) : c);
      }
    }
  };
  for (let q = LQ - 1; q >= 0; q--) face(Math.round(OX + LP - 1 - q), Math.floor(OY + (LP + q) / 2), q, q > shore(LP - 1) + 2, false);
  for (let p = 0; p < LP; p++) face(Math.round(OX + p - LQ), Math.floor(OY + (p + LQ) / 2), p, true, true);
  // the slab's own two lines stay: lime on its upper left edge, bone on the edge toward the films
  for (let q = 0; q < LQ; q++) { const x = Math.round(OX - q), y = Math.round(OY + q / 2); if (kind[(y + 1) * W + x + 1]) { lay(y * W + x, SOLID, LIME); lay((y - 1) * W + x, SOLID, LIME); } }
  for (let p = 0; p < LP; p++) lay(Math.round(OY + (p + LQ - 1) / 2) * W + Math.round(OX + p - (LQ - 1)), SOLID, BONE);

  // the soft shadows of what stands: on the ground itself, and marked, for the wind and the lake over them
  const shaded = new Uint8Array(N);
  for (const { x, y, shade } of M.standing()) if (shade) for (let j = -shade[1]; j <= shade[1]; j++) for (let k = -shade[0]; k <= shade[0]; k++) {
    const r = (k / shade[0]) ** 2 + (j / shade[1]) ** 2, X = x + k + 2, Y = y + j, i = Y * W + X;
    if (r > 1 || X < 0 || Y < 0 || X >= W || Y >= H || !kind[i] || (dither(X, Y) + 0.5) / 16 > 0.85 - r * 0.6) continue;
    shaded[i] = 1;
    if (kind[i] !== LAKE) for (let c = 0; c < 3; c++) rgb[i * 3 + c] *= 0.5;
  }

  const { glitter } = litGround(M, { rgb, kind, depth, SOLID, LAKE, FACE_RIGHT, FACE_LEFT }, shape);
  const ground = new Uint8Array(N * 4), light = new Uint8Array(N * 2 * 4).fill(255);
  for (let i = 0; i < N; i++) {
    const x = i % W, y = (i / W) | 0, k = kind[i], low = (N + i) * 4;
    if (k) { for (let c = 0; c < 3; c++) ground[i * 4 + c] = rgb[i * 3 + c]; ground[i * 4 + 3] = 255; }
    let flags = k | (shaded[i] << 6), turn = 0, more = dither(x, y);
    if (k === MEADOW && hash(Math.floor(x / 5), Math.floor(y / 4), 21) < 0.42) flags |= 32; // (a blade's cell: the wind tips it)
    if (k === LAKE) {
      if (hash(Math.floor(P[i] / 4), 5, 91) > 0.25) flags |= 8; // (the lap's line is broken here and there)
      if (hash(Math.floor(P[i] / 7), 6, 92) > 0.45) flags |= 16;
      const h = hash(Math.floor((x + (y >> 1) * 7) / 13), y >> 1, 81); // glints: many on the road of the hole's light, few beside it, each with its own time, pace and length
      if (!(y & 1) && h < 0.025 + glitter[i] * 0.6) { flags |= 128; turn = Math.floor(((h * 977) % 12) * 12); more |= ((Math.floor(h * 3000) % 3) << 4) | (Math.floor(h * 40) << 6); }
    }
    light.set([flags, turn, more, 255], i * 4);
    light.set([Math.max(0, Math.min(255, Math.round(depth[i] * 255))), Math.min(255, Math.round(off[i] * 8)), 0, 255], low);
  }
  light.set(M.MARK, 0);
  return { ground: { w: W, h: H, data: ground }, light: { w: W, h: H * 2, data: light }, kind };
}
