/** THE MEADOW'S OWN KIT: foliage made of single picture pixels that stand in the rig's 3D space. A leaf, a blade, a
 *  petal is a small stamp of pixels with a place on the screen's grid (x right, y up, whole numbers) and a depth
 *  toward the eye, so clumps overlap and take the family's ink line like any other part, and everything that sways
 *  moves by whole pixels and never shimmers. Every pixel names a tone of its plant's ramp (0 the darkest); a tone
 *  between two whole numbers is dithered by the same 4 x 4 Bayer matrix as the rest of the cast.
 *  Exports no `figure`: the bake passes over this file. */
import { BufferAttribute, BufferGeometry, Mesh, ShaderMaterial } from 'three';
import { RAMPS, ISO } from '../../../src/works/machines';
import { v3, type Kit } from '../../../src/works/list-machines';

/* ---------------------------------------------------------------- ramps -- */

/** leaves: four greens built from the site's lime and the lime itself for the tips */
export const LEAF: string[] = ['#2c3f0a', '#4f6600', '#7fa80a', '#94c200', '#C8FF00'];
/** the darker leaf (the pine, the fern, the undergrowth) */
export const LEAF_DEEP: string[] = ['#2c3f0a', '#2c3f0a', '#4f6600', '#7fa80a', '#C8FF00'];
/** bark: the glass ink's lavender run down into the night blues, the complement of the greens */
export const BARK: string[] = ['#262074', '#3f3589', '#5c4d9e', '#8a73e6'];
export const STONE = [RAMPS.steel[0], RAMPS.steel[1], RAMPS.steel[2], '#EDEDE6'];

/* -------------------------------------------------------------- numbers -- */

export const TAU = Math.PI * 2;
/** a seeded 0 to 1: the same plant every bake */
export function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export const clamp = (x: number, a = 0, b = 1): number => Math.min(b, Math.max(a, x));
export const smooth = (x: number): number => { const c = clamp(x); return c * c * (3 - 2 * c); };
export const mix = (a: number, b: number, u: number): number => a + (b - a) * u;
export const fract = (x: number): number => x - Math.floor(x);
/** the wind at `u` of the loop (0 to 1), `beats` whole swings a loop, `lag` radians late */
export const wind = (u: number, beats: number, lag = 0): number => Math.sin(u * TAU * beats - lag);
/** a gust: rests, leans hard, springs back past rest and settles; 0 at both ends of the loop. `at` where it peaks. */
export function gust(u: number, at: number, len = 0.5): number {
  const x = fract(u - at + 0.25) / len;
  if (x >= 1) return 0;
  const env = Math.sin(x * Math.PI);
  return env * env * (x < 0.45 ? 1 : Math.cos((x - 0.45) / 0.55 * TAU * 0.9));
}

/** a world point of the rig on the screen: pixels right, pixels up, depth toward the eye */
export const scr = (X: number, Y: number, Z: number): [number, number, number] => [
  X * ISO.right[0] + Y * ISO.right[1] + Z * ISO.right[2],
  X * ISO.up[0] + Y * ISO.up[1] + Z * ISO.up[2],
  -(X * ISO.forward[0] + Y * ISO.forward[1] + Z * ISO.forward[2]),
];

/* --------------------------------------------------------------- pixels -- */

const VERT = /* glsl */ `
attribute float aTone;
varying float vTone;
void main() { vTone = aTone; gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.0); }`;
const FRAG = /* glsl */ `
uniform vec3 uRamp[8];
uniform float uTop;
uniform float uId;
uniform float uKeep;
varying float vTone;
const float B[16] = float[16](0., 8., 2., 10., 12., 4., 14., 6., 3., 11., 1., 9., 15., 7., 13., 5.);
void main() {
  int x = int(mod(gl_FragCoord.x, 4.0));
  int y = int(mod(gl_FragCoord.y, 4.0));
  float b = (B[y * 4 + x] + 0.5) / 16.0;
  if (b > uKeep) discard;
  float t = clamp(vTone, 0.0, uTop);
  float i = floor(t) + step(b, clamp((fract(t) - 0.3) / 0.4, 0.0, 1.0));
  gl_FragColor = vec4(uRamp[int(clamp(i, 0.0, uTop) + 0.5)], uId / 255.0);
}`;

const RX = ISO.right, UX = ISO.up, TX = ISO.forward;
/** One part made of pixels, written anew each frame: clear(), put(...), done(). */
export class Px {
  readonly mesh: Mesh;
  private pos = new Float32Array(0);
  private tone = new Float32Array(0);
  private n = 0;
  constructor(k: Kit, ramp: string[], id = k.id(), keep = 1) {
    const cols = Array.from({ length: 8 }, (_, i) => v3(ramp[Math.min(i, ramp.length - 1)]));
    const m = new ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: { uRamp: { value: cols }, uTop: { value: ramp.length - 1 }, uId: { value: id }, uKeep: { value: keep } } });
    k.mats.push(m);
    this.mesh = new Mesh(new BufferGeometry(), m);
    this.mesh.frustumCulled = false;
    this.grow(256);
  }
  private grow(cap: number): void {
    const pos = new Float32Array(cap * 12), tone = new Float32Array(cap * 4), idx = new Uint32Array(cap * 6);
    pos.set(this.pos); tone.set(this.tone);
    for (let i = 0; i < cap; i++) idx.set([i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3], i * 6);
    this.pos = pos; this.tone = tone;
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(pos, 3));
    g.setAttribute('aTone', new BufferAttribute(tone, 1));
    g.setIndex(new BufferAttribute(idx, 1));
    this.mesh.geometry.dispose();
    this.mesh.geometry = g;
  }
  clear(): this { this.n = 0; return this; }
  /** the pixel `x` right and `y` up of the pivot, `d` toward the eye, in tone `t` */
  put(x: number, y: number, d: number, t: number): void {
    if (this.n * 12 >= this.pos.length) this.grow(this.n * 2);
    x = Math.round(x); y = Math.round(y);
    const o = this.n * 12;
    for (let c = 0; c < 4; c++) {
      const a = x + (c === 1 || c === 2 ? 1 : 0), b = y + (c > 1 ? 1 : 0);
      for (let j = 0; j < 3; j++) this.pos[o + c * 3 + j] = RX[j] * a + UX[j] * b - TX[j] * d;
      this.tone[this.n * 4 + c] = t;
    }
    this.n++;
  }
  /** whole pixels from a to b */
  line(x0: number, y0: number, x1: number, y1: number, d: number, t0: number, t1 = t0): void {
    x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let i = 0; i <= n; i++) this.put(x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n, d, t0 + ((t1 - t0) * i) / n);
  }
  /** a small picture: rows from the top, digits are tones (a letter a to h: the tone and a half), '.' nothing; (x, y)
   *  is the picture's middle column and middle row */
  stamp(rows: readonly string[], x: number, y: number, d: number, add = 0): void {
    const h = rows.length, w = rows[0].length, ox = Math.round(x) - (w >> 1), oy = Math.round(y) + (h >> 1);
    for (let r = 0; r < h; r++) for (let c = 0; c < w; c++) {
      const ch = rows[r].charCodeAt(c);
      if (ch >= 48 && ch < 57) this.put(ox + c, oy - r, d, ch - 48 + add);
      else if (ch >= 97 && ch < 105) this.put(ox + c, oy - r, d, ch - 97 + 0.5 + add);
    }
  }
  done(): void {
    const g = this.mesh.geometry;
    g.setDrawRange(0, this.n * 6);
    g.getAttribute('position').needsUpdate = true;
    g.getAttribute('aTone').needsUpdate = true;
  }
}

/* --------------------------------------------------------------- leaves -- */

/** the light on foliage, on the screen's axes (right, up, toward the eye): the family's one light, seen flatter */
const LX = -0.5, LY = 0.76, LD = 0.42;
export const lit = (nx: number, ny: number, nd: number): number => nx * LX + ny * LY + nd * LD;

/** leaf stamps: each row a string of tone steps round the leaf's own tone (o 0, a +1, u -1) */
type Stamp = readonly [number, number, number][];
const st = (...rows: string[]): Stamp => rows.flatMap((r, y) => [...r].flatMap((c, x) => (c === '.' ? [] : [[x - (r.length >> 1), (rows.length >> 1) - y, c === 'a' ? 1 : c === 'u' ? -1 : 0] as [number, number, number]])));
export const BROAD: Stamp[] = [st('.aa.', 'aoou', '.ou.'), st('.ao', 'oou', 'uu.'), st('oo.', 'aou', '.ou'), st('.ao.', 'aoou'), st('ao.', 'oou', '.u.'), st('aoo', '.ou')];
export const SMALL: Stamp[] = [st('oo'), st('o', 'u'), st('ao', '.u'), st('.o', 'ou'), st('o')];
export const PETAL: Stamp[] = [st('.o.', 'oao', '.ou'), st('oo', 'ou'), st('ao', 'oo'), st('.o', 'oo'), st('oo.', '.oo')];

export interface Leaf { x: number; y: number; d: number; t: number; s: Stamp; out: number; tip: boolean }
export interface ClumpAt { x: number; y: number; d: number; r: number; /** height over width */ flat?: number; bias?: number }
export interface ClumpLook { stamps?: Stamp[]; gap?: number; top?: number; low?: number; tips?: number; jitter?: number; core?: number; /** how far leaves stand out of the ball */ fray?: number }
/** A clump of leaves: a ball of shade with leaf stamps set all over the half the eye sees. */
export class Clump {
  leaves: Leaf[] = [];
  private core: [number, number, number, number][] = [];
  constructor(readonly px: Px, readonly at: ClumpAt, rnd: () => number, look: ClumpLook = {}) {
    const { stamps = BROAD, gap = 2.9, top = 3.25, low = 0.1, tips = 0.12, jitter = 0.7, core = 1.1, fray = 1.7 } = look;
    const rx = at.r, ry = at.r * (at.flat ?? 0.86), bias = at.bias ?? 0;
    const tone = (nx: number, ny: number, nd: number) => mix(low, top, smooth((lit(nx, ny, nd) + 0.25) / 1.15)) + bias;
    for (let y = -Math.ceil(ry); y <= ry; y++) for (let x = -Math.ceil(rx); x <= rx; x++) {
      const nx = (x + 0.5) / rx, ny = (y + 0.5) / ry, q = nx * nx + ny * ny;
      if (q > 0.9) continue;
      const nd = Math.sqrt(1 - q);
      this.core.push([at.x + x, at.y + y, at.d + nd * rx * 0.8, tone(nx, ny, nd) - core]);
    }
    const n = Math.round((TAU * rx * ry) / (gap * gap)), g = Math.PI * (3 - Math.sqrt(5)), a0 = rnd() * TAU;
    for (let i = 0; i < n; i++) {
      const nd = 1 - ((i + 0.5) / n) * 1.12, q = Math.sqrt(Math.max(0, 1 - nd * nd)), a = a0 + i * g + (rnd() - 0.5) * 0.5;
      const nx = Math.cos(a) * q, ny = Math.sin(a) * q, e = 1 + ((rnd() * fray) / rx) * (0.5 + q);
      const s = lit(nx, ny, nd), tip = s > 0.72 && rnd() < tips * 3;
      this.leaves.push({
        x: at.x + nx * rx * e, y: at.y + ny * ry * e, d: at.d + (nd * rx * 0.8) + 0.5 + rnd() * 1.2,
        t: tone(nx, ny, nd) + (rnd() - 0.5) * 2 * jitter, s: stamps[Math.floor(rnd() * stamps.length)], out: q, tip,
      });
    }
    this.leaves.sort((p, q) => p.d - q.d);
  }
  /** the ball moved by (cx, cy); each leaf by what `move` says; `glow` adds to a leaf's tone */
  draw(cx: number, cy: number, move: (l: Leaf) => [number, number], glow: (l: Leaf) => number = () => 0, tipTone = 4): void {
    cx = Math.round(cx); cy = Math.round(cy);
    for (const [x, y, d, t] of this.core) this.px.put(x + cx, y + cy, d, t);
    for (const l of this.leaves) {
      const [dx, dy] = move(l), t = l.t + glow(l), x = Math.round(l.x + dx), y = Math.round(l.y + dy);
      for (const [a, b, s] of l.s) this.px.put(x + a, y + b, l.d, l.tip && s > 0 ? tipTone : Math.min(3.2, t + s * 0.8));
    }
  }
}

/* ---------------------------------------------------------------- limbs -- */

/** A trunk or a bough: a round limb along points [x, y, depth, half width], shaded across, with bark grain. */
export function limb(px: Px, pts: [number, number, number, number][], o: { top?: number; grain?: number; seed?: number } = {}): void {
  const top = o.top ?? 3, grain = o.grain ?? 0.7;
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
  for (const [x, y, , w] of pts) { x0 = Math.min(x0, x - w); x1 = Math.max(x1, x + w); y0 = Math.min(y0, y - w); y1 = Math.max(y1, y + w); }
  for (let y = Math.floor(y0); y <= y1; y++) for (let x = Math.floor(x0); x <= x1; x++) {
    let best = 9, bd = 0, bn = 0, along = 0, sx = 0, sy = 0, run = 0;
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i], vx = b[0] - a[0], vy = b[1] - a[1], len = Math.hypot(vx, vy) || 1;
      const u = clamp(((x + 0.5 - a[0]) * vx + (y + 0.5 - a[1]) * vy) / (len * len));
      const px0 = a[0] + vx * u, py0 = a[1] + vy * u, w = mix(a[3], b[3], u), dd = Math.hypot(x + 0.5 - px0, y + 0.5 - py0) / Math.max(0.5, w);
      if (dd < best) { best = dd; bd = mix(a[2], b[2], u); const side = ((x + 0.5 - px0) * vy - (y + 0.5 - py0) * vx) / len; bn = side / Math.max(0.5, w); along = run + u * len; sx = vy / len; sy = -vx / len; }
      run += len;
    }
    if (best > 1) continue;
    const nd = Math.sqrt(Math.max(0, 1 - bn * bn)), s = lit(bn * sx, bn * sy, nd);
    const groove = Math.sin(bn * 7 + Math.sin(along * 0.35 + (o.seed ?? 0)) * 1.6) > 0.55 ? -grain : 0;
    px.put(x, y, bd + nd * 2, mix(0.2, top, smooth((s + 0.35) / 1.1)) + groove);
  }
}

/* -------------------------------------------------------- loose, falling -- */

/** Leaves or petals let go: each falls once a loop, its own time and drift, and lies a moment where it lands. */
export interface Fall { x: number; y: number; to: number; phase: number; swing: number; drift: number; t: number; turns: number; big?: boolean }
export function fall(px: Px, list: Fall[], u: number, d: number, share = 0.72): void {
  for (const f of list) {
    const p = fract(u + f.phase);
    if (p > share + 0.16) continue;
    const q = Math.min(1, p / share), y = mix(f.y, f.to, q * (0.7 + 0.3 * q)), a = q * TAU * f.turns;
    const x = f.x + f.drift * q + Math.sin(a) * f.swing, slope = Math.cos(a);
    const flat = q >= 1 || Math.abs(slope) > 0.55;
    px.put(x, y, d, f.t);
    if (flat) px.put(x + 1, y + (q >= 1 ? 0 : slope > 0 ? 1 : 0), d, f.t - 1); else px.put(x, y - 1, d, f.t - 1);
    if (f.big && q < 1) px.put(x + 1, y - (flat ? 0 : 1), d, f.t);
  }
}
