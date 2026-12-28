/** THE HOUSE'S WORKSHOP: what the steampunk house of this folder is built from (no figure of its own, so the bake
 *  passes it by).
 *
 *  A house is far larger than the floor's creatures, so it is laid out in SCREEN PIXELS, not rig units: `a` runs toward
 *  the screen's lower right, `c` toward its lower left (each step one pixel across and half a pixel down), `h` straight
 *  up. `at` turns that into the rig's world (scale 1). Every painted wall is then one texel a pixel, and every edge the
 *  clean 2:1 stair of the 8-bit city.
 *
 *  The look is THE LIST's own: the one light, three tones an ink, the 4 x 4 Bayer seam, the void line of the ink pass.
 *  What is added is PAINT THAT TAKES THE LIGHT: a small canvas holds, for every texel, WHICH INK it is and how many
 *  tones it stands off the light (-1 a seam, +1 a rivet's glint), and the shader lights it like any solid part. Inks from
 *  FLAT on are lights: they take no shade. The house owns its palette, so a flicker is a palette row repainted. */
import {
  BoxGeometry, BufferAttribute, BufferGeometry, CanvasTexture, CircleGeometry, CurvePath, CylinderGeometry, DoubleSide, Group,
  LineCurve3, Mesh, QuadraticBezierCurve3, RepeatWrapping, ShaderMaterial, SphereGeometry, TubeGeometry, Vector2, Vector3, type Object3D,
} from 'three';
import { canvas2d, PART_VERT, tex, type Kit } from '../../../src/works/list-machines';
import { ISO, LIGHT, RAMPS } from '../../../src/works/machines';

export type P3 = [number, number, number];
export type Tones = readonly [string, string, string, string, string];

/* ------------------------------------------------------------------ where -- */

const U = Math.SQRT2, V = 2 / Math.sqrt(3);
/** a place in screen pixels (a, h, c) in the rig's world */
export const at = (a: number, h: number, c: number): Vector3 => new Vector3(a * U, h * V, c * U);
/** the same, moved along the screen alone onto a whole pixel: for what moves */
export const atPx = (a: number, h: number, c: number): Vector3 => {
  const x = Math.round(a - c), y = Math.round(h - (a + c) / 2), dx = x - (a - c), dy = y - (h - (a + c) / 2);
  const p = at(a, h, c);
  return p.set(p.x + ISO.right[0] * dx + ISO.up[0] * dy, p.y + ISO.up[1] * dy, p.z + ISO.right[2] * dx + ISO.up[2] * dy);
};
/** a point round an upright post at (a, c): `phi` 0 toward the eye, + to the screen's right; `r` in pixels across */
export const round = (a: number, c: number, phi: number, r: number): [number, number] =>
  [a + (r * (Math.sin(phi) + Math.cos(phi))) / 2, c + (r * (Math.cos(phi) - Math.sin(phi))) / 2];
const RIGHT = new Vector3(...ISO.right), UPS = new Vector3(...ISO.up), EYE = new Vector3(...ISO.forward).negate();
const FRONT = new Vector3(Math.SQRT1_2, 0, Math.SQRT1_2);

/* ------------------------------------------------------------------- inks -- */

const five = (lo: string, r: readonly [string, string, string], hi: string): Tones => [lo, r[0], r[1], r[2], hi];
/** rose copper: the site's pink let down with its bone; the house's own metal */
export const COPPER: Tones = ['#3a1428', '#7b3446', '#c46a5c', '#eda78c', '#ffe3d0'];

const LIT = ['body', 'deep', 'bone', 'steel', 'glass', 'sgn', 'alt', 'metal', 'smoke', 'slate'] as const;
const LAMPS = ['void', 'winA', 'winB', 'winC', 'fire', 'lamp', 'pink', 'paper'] as const;
export type InkName = (typeof LIT)[number] | (typeof LAMPS)[number];
const FLAT = 16;
const ROW: Record<string, number> = {};
LIT.forEach((n, i) => { ROW[n] = i; });
LAMPS.forEach((n, i) => { ROW[n] = FLAT + i; });

export const WARM: Tones = ['#4d5233', '#a8b56c', '#e4f2a4', '#f7fbd6', '#ffffff'];
export const WARM_LOW: Tones = ['#3a3f2a', '#7f8a55', '#c3d180', '#e6efb4', '#f7fbd6'];
export const DARK_PANE: Tones = ['#0a0c2a', '#151b55', '#262074', '#3a3a86', '#5f63a8'];
export const LIME: Tones = ['#2b3800', '#6f9000', '#C8FF00', '#e6ff8a', '#fbffe0'];
export const LIME_LOW: Tones = ['#1f2900', '#4f6600', '#94c200', '#C8FF00', '#e6ff8a'];
export const PINK: Tones = ['#4a0a1e', '#a81a40', '#FF2E63', '#ff8a96', '#ffe0d2'];
const BASE: Record<string, Tones> = {
  body: five('#0a0654', RAMPS.body, '#a79dff'),
  deep: five('#06081a', RAMPS.deep, '#3f3c9c'),
  bone: five('#5f6080', RAMPS.bone, '#ffffff'),
  steel: five('#14163f', RAMPS.steel, '#dfe0ee'),
  glass: five('#35295f', RAMPS.glass, '#e2d8ff'),
  sgn: five('#2b3800', RAMPS.sgn, '#e6ff8a'),
  alt: five('#4a0a1e', RAMPS.alt, '#ff8a96'),
  smoke: ['#3b3b78', '#6f72b4', '#b3b5d2', '#EDEDE6', '#ffffff'],
  slate: ['#0a0c2a', '#1a1a5e', '#34348c', '#5f63a8', '#8d90c6'],
  void: ['#060606', '#090a16', '#0a0c2a', '#10123f', '#151b55'],
  winA: WARM, winB: WARM, winC: WARM,
  fire: ['#4a0a1e', '#c41f4b', '#ff8a6a', '#f7e6a8', '#ffffff'],
  lamp: LIME, pink: PINK,
  paper: ['#5f63a8', '#a9abc9', '#EDEDE6', '#ffffff', '#ffffff'],
};

const FRAG = /* glsl */ `
uniform sampler2D uPal;
uniform vec3 uL;
uniform float uInk;
uniform float uShift;
uniform float uId;
uniform float uKeep;
uniform float uHard;
uniform float uUseMap;
uniform sampler2D uMap;
uniform vec2 uOff;
varying vec3 vN;
varying vec2 vUv;
const float B[16] = float[16](0., 8., 2., 10., 12., 4., 14., 6., 3., 11., 1., 9., 15., 7., 13., 5.);
float bayer(vec2 p) {
  int x = int(mod(p.x, 4.0));
  int y = int(mod(p.y, 4.0));
  return (B[y * 4 + x] + 0.5) / 16.0;
}
void main() {
  float b = bayer(gl_FragCoord.xy);
  if (b > uKeep) discard;
  float ink = uInk, sh = uShift;
  if (uUseMap > 0.5) {
    vec4 m = texture2D(uMap, vUv + uOff);
    if (m.b > 0.5) discard;
    ink = floor(m.r * 255.0 / 8.0 + 0.5);
    sh += floor(m.g * 255.0 / 32.0 + 0.5) - 4.0;
  }
  float t = 1.0;
  if (ink < ${FLAT}.0) {
    float d = max(dot(normalize(vN), uL), 0.0);
    if (uHard > 0.5) b = 0.5;
    t = step(b, clamp((d - 0.22) / 0.14, 0.0, 1.0)) + step(b, clamp((d - 0.56) / 0.14, 0.0, 1.0));
  }
  vec3 c = texelFetch(uPal, ivec2(int(clamp(t + 1.0 + sh, 0.0, 4.0)), int(ink)), 0).rgb;
  gl_FragColor = vec4(c, uId / 255.0);
}`;

/* ------------------------------------------------------------------ paint -- */

/** the same picture every bake */
export const dice = (seed: number): (() => number) => { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; };

/** a small canvas of inks: x to the right and y down, as the wall stands on the screen */
export class Paint {
  readonly c: HTMLCanvasElement;
  readonly g: CanvasRenderingContext2D;
  readonly w: number;
  readonly h: number;
  private t: CanvasTexture | null = null;
  constructor(w: number, h: number, readonly base: InkName, readonly off = 0) {
    this.w = Math.max(1, Math.round(w)); this.h = Math.max(1, Math.round(h));
    [this.c, this.g] = canvas2d(this.w, this.h);
    this.r(0, 0, this.w, this.h, base, off);
  }
  get tex(): CanvasTexture { if (!this.t) { this.t = tex(this.c); this.t.wrapS = this.t.wrapT = RepeatWrapping; } return this.t; }
  touch(): void { if (this.t) this.t.needsUpdate = true; }
  r(x: number, y: number, w: number, h: number, ink: InkName, s = 0): this {
    this.g.fillStyle = `rgb(${ROW[ink] * 8},${(s + 4) * 32},0)`;
    this.g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
    return this;
  }
  hole(x: number, y: number, w: number, h: number): this { this.g.fillStyle = 'rgb(0,0,255)'; this.g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); return this; }
  line(x0: number, y0: number, x1: number, y1: number, ink: InkName, s = 0, fat = 1): this {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let i = 0; i <= n; i++) this.r(Math.round(x0 + ((x1 - x0) * i) / n), Math.round(y0 + ((y1 - y0) * i) / n), fat, fat, ink, s);
    return this;
  }
  /** every texel within an ellipse round (cx, cy) */
  disc(cx: number, cy: number, rx: number, ry: number, ink: InkName, s = 0): this {
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) if (((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 <= 1) this.r(x, y, 1, 1, ink, s);
    return this;
  }
  /** a toothed wheel drawn on a sheet, texel by texel. `R` in the rig's units; it stands in
   *  the wall's own slant, its upper edge lit, its lower one dark */
  wheel(cx: number, cy: number, R: number, teeth: number, an: number, ink: InkName, o: { tooth?: number; rim?: number; hub?: number; spokes?: number; fat?: number; s?: number; hubInk?: InkName } = {}): this {
    const tooth = o.tooth ?? 2.6, rim = o.rim ?? 3, hub = o.hub ?? 3, sp = o.spokes ?? 4, fat = o.fat ?? 1.1, sh = o.s ?? 0;
    const on = (x: number, y: number): boolean => {
      const X = (x + 0.5 - cx) / 0.7071, Y = -(y + 0.5 - cy) / 0.866, d = Math.hypot(X, Y), th = Math.atan2(Y, X) - an;
      if (d > R) return false;
      if (d > R - tooth) return Math.cos(th * teeth) > 0.05;
      if (d > R - tooth - rim || d < hub) return true;
      for (let q = 0; q < sp; q++) { const a = th - (q * Math.PI * 2) / sp; if (Math.cos(a) > 0 && Math.abs(Math.sin(a)) * d < fat) return true; }
      return false;
    };
    for (let y = Math.max(0, Math.floor(cy - R)); y < Math.min(this.h, cy + R); y++) for (let x = Math.max(0, Math.floor(cx - R)); x < Math.min(this.w, cx + R); x++) if (on(x, y)) this.r(x, y, 1, 1, ink, sh + (!on(x, y - 1) ? 1 : !on(x, y + 1) ? -1 : 0));
    const hi = o.hubInk ?? 'steel';
    this.r(Math.floor(cx - 0.5), Math.floor(cy - 1), 2, 2, hi, 1);
    return this;
  }
  /** `ds` tones added to what stands there, on the texels `on` picks */
  tone(x0: number, y0: number, w: number, h: number, ds: number, on: (x: number, y: number) => boolean = () => true): this {
    x0 = Math.max(0, Math.round(x0)); y0 = Math.max(0, Math.round(y0));
    const W = Math.min(this.w, Math.round(x0 + w)) - x0, H = Math.min(this.h, Math.round(y0 + h)) - y0;
    if (W < 1 || H < 1) return this;
    const im = this.g.getImageData(x0, y0, W, H), d = im.data;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 4;
      if (d[i + 2] > 128 || !on(x + x0, y + y0)) continue;
      d[i + 1] = Math.max(0, Math.min(224, d[i + 1] + ds * 32));
    }
    this.g.putImageData(im, x0, y0);
    return this;
  }
  /* what the walls are made of */
  stone(rh: number, seed: number, y0 = 0, y1 = this.h, ink: InkName = this.base): this {
    const rnd = dice(seed);
    for (let y = y1; y > y0; y -= rh) {
      let x = -Math.floor(rnd() * 7);
      while (x < this.w) {
        const w = 6 + Math.floor(rnd() * 6), s = rnd(), top = Math.max(y0, y - rh), k = s < 0.16 ? -1 : 0;
        this.r(x, top, w, y - top, ink, k);
        if (s > 0.4) this.r(x + 1, top, w - 3, 1, ink, k + 1);
        if (s > 0.84) this.r(x + 1, top + 1, 1, 1, ink, k + 1);
        this.r(x, y - 1, w, 1, ink, -1).r(x + w - 1, top, 1, y - top, ink, -1);
        x += w;
      }
    }
    return this;
  }
  planks(pw: number, seed: number, x0 = 0, y0 = 0, w = this.w, h = this.h, ink: InkName = this.base, lie = false): this {
    const rnd = dice(seed), N = lie ? h : w;
    for (let i = 0; i < N; i += pw) {
      const s = rnd() < 0.22 ? -1 : 0, m = Math.min(pw, N - i);
      if (lie) { this.r(x0, y0 + i, w, m, ink, s).r(x0, y0 + i, w, 1, ink, s + 1).r(x0, y0 + i + m - 1, w, 1, ink, -1); const k = Math.floor(rnd() * w); this.r(x0 + k, y0 + i, 1, m, ink, -1); } else {
        this.r(x0 + i, y0, m, h, ink, s).r(x0 + i + m - 1, y0, 1, h, ink, -1);
        const k = y0 + 2 + Math.floor(rnd() * Math.max(1, h - 5)); this.r(x0 + i + 1, k, 1, 2 + Math.floor(rnd() * 3), ink, s + 1);
      }
    }
    return this;
  }
  /** riveted plates `pw` by `ph` */
  plates(pw: number, ph: number, seed: number, ink: InkName = this.base, x0 = 0, y0 = 0, w = this.w, h = this.h): this {
    const rnd = dice(seed);
    for (let y = 0, j = 0; y < h; y += ph, j++) for (let x = j % 2 ? -Math.floor(pw / 2) : 0; x < w; x += pw) {
      const X = Math.max(0, x), W = Math.min(w, x + pw) - X, H = Math.min(ph, h - y), s = rnd() < 0.18 ? -1 : 0;
      if (W < 1) continue;
      this.r(x0 + X, y0 + y, W, H, ink, s).r(x0 + X, y0 + y + H - 1, W, 1, ink, -1);
      if (x > 0) this.r(x0 + X, y0 + y, 1, H, ink, -1);
      for (let q = 2; q < W - 1; q += 3) this.r(x0 + X + q, y0 + y + 1, 1, 1, ink, s + 1);
      if (x > 0) for (let q = 4; q < H - 2; q += 3) this.r(x0 + X + 2, y0 + y + q, 1, 1, ink, s + 1);
    }
    return this;
  }
  /** courses of shingles, `ch` rows each, tabs `tw` wide */
  shingles(ch: number, tw: number, seed: number, ink: InkName = this.base): this {
    const rnd = dice(seed);
    for (let y = 0, j = 0; y < this.h; y += ch, j++) {
      for (let x = j % 2 ? -Math.floor(tw / 2) : 0; x < this.w; x += tw) {
        const q = rnd(), s = q < 0.12 ? -1 : q > 0.93 ? 1 : 0;
        this.r(x, y, tw, ch, ink, s);
        this.r(x + tw - 1, y + 1, 1, ch - 1, ink, -1);
        this.r(x, y + ch - 1, tw, 1, ink, -1);
        if (q > 0.5) this.r(x + 1, y + ch - 2, tw - 3, 1, ink, s + 1); // the butt of the tab takes the light
      }
    }
    return this;
  }
  /** a lit window: a frame, panes in one of the flickering inks, bars; an arched head when `arch`; its light on the wall round it */
  window(x: number, y: number, w: number, h: number, pane: InkName, o: { arch?: boolean; bars?: [number, number]; frame?: InkName; fs?: number; spill?: boolean } = {}): this {
    const f = o.frame ?? 'deep', fs = o.fs ?? 0, cut = (row: number): number => (o.arch && row < w / 2 ? Math.max(0, Math.round(w / 2 - Math.sqrt(Math.max(0, (w / 2) ** 2 - (w / 2 - row - 0.5) ** 2)))) : 0);
    if (o.spill !== false) this.tone(x - 3, y - 3, w + 6, h + 6, 1, (px, py) => (px + py) % 2 === 0 && !(px >= x && px < x + w && py >= y && py < y + h) && (Math.abs(px - (x + w / 2)) < w / 2 + 2 || (px + py) % 4 === 0));
    for (let row = 0; row < h; row++) {
      const k = cut(row);
      this.r(x + k, y + row, w - 2 * k, 1, f, fs);
      const k2 = Math.max(k + 1, row > 0 ? cut(row - 1) + (o.arch && row < w / 2 ? 0 : 0) : k + 1);
      if (row > 0 && row < h - 1 && w - 2 * k2 > 0) this.r(x + k2, y + row, w - 2 * k2, 1, pane, row < h * 0.3 ? -1 : row > h * 0.68 ? 1 : 0);
    }
    const [bx, by] = o.bars ?? [1, 1];
    for (let i = 1; i <= bx; i++) this.r(x + Math.round((i * w) / (bx + 1)) - (w % 2 ? 1 : 0), y + 1, w % 2 ? 1 : 1, h - 2, f, fs);
    for (let i = 1; i <= by; i++) this.r(x + 1, y + Math.round((i * h) / (by + 1)), w - 2, 1, f, fs);
    return this;
  }
}

/* --------------------------------------------------------------- the shop -- */

export interface PartOpts { id?: number; shift?: number; paint?: Paint; /** no dithered seam between the tones: for what is too small to carry one */ hard?: boolean }
export interface BoxOpts extends PartOpts { pz?: (p: Paint) => void; px?: (p: Paint) => void; py?: (p: Paint) => void; warp?: Warp }
export type Warp = (a: number, h: number, c: number) => P3;

/** the house's materials: its palette, its kit's part numbers */
export class Shop {
  private readonly pg: CanvasRenderingContext2D;
  private readonly pal: CanvasTexture;
  readonly root = new Group();
  constructor(readonly k: Kit, metal: Tones) {
    const [c, g] = canvas2d(5, 32);
    this.pg = g;
    this.pal = tex(c); this.pal.flipY = false;
    for (const n of Object.keys(ROW)) this.ink(n as InkName, n === 'metal' ? metal : BASE[n]);
  }
  /** one ink's five tones, now */
  ink(n: InkName, t: Tones): void { t.forEach((h, i) => { this.pg.fillStyle = h; this.pg.fillRect(i, ROW[n], 1, 1); }); this.pal.needsUpdate = true; }
  id(): number { return this.k.id(); }
  mat(ink: InkName, o: PartOpts = {}): ShaderMaterial {
    const m = new ShaderMaterial({
      vertexShader: PART_VERT, fragmentShader: FRAG, side: DoubleSide,
      uniforms: {
        uPal: { value: this.pal }, uL: { value: new Vector3(...LIGHT) }, uInk: { value: ROW[ink] }, uShift: { value: o.shift ?? 0 },
        uId: { value: o.id ?? this.id() }, uKeep: { value: 1 }, uHard: { value: o.hard ? 1 : 0 }, uUseMap: { value: o.paint ? 1 : 0 }, uMap: { value: o.paint?.tex ?? null }, uOff: { value: new Vector2() },
      },
    });
    this.k.mats.push(m);
    return m;
  }
  mesh(g: BufferGeometry, ink: InkName, o: PartOpts = {}): Mesh { return new Mesh(g, this.mat(ink, o)); }
  put<T extends Object3D>(o: T, a = 0, h = 0, c = 0, into: Object3D = this.root): T { o.position.copy(at(a, h, c)); into.add(o); return o; }

  /** a block between six pixel planes; the three faces the eye sees may each be painted (`pz` the lower left one, `px`
   *  the lower right one, `py` the top) */
  box(a0: number, a1: number, h0: number, h1: number, c0: number, c1: number, ink: InkName, o: BoxOpts = {}, into: Object3D = this.root): Group {
    const g = new Group(), id = o.id ?? this.id(), w = o.warp ?? ((a: number, h: number, c: number): P3 => [a, h, c]);
    const A = a1 - a0, H = h1 - h0, C = c1 - c0, n = o.warp ? 4 : 64;
    const face = (cw: number, ch: number, fn: (u: number, v: number) => P3, hint: P3, painter?: (p: Paint) => void) => {
      let paint: Paint | undefined;
      if (painter) { paint = new Paint(cw, ch, ink, 0); painter(paint); }
      g.add(this.mesh(patch(fn, Math.max(1, Math.ceil(cw / n)), Math.max(1, Math.ceil(ch / n)), hint), ink, { id, shift: o.shift, paint }));
    };
    face(A, H, (u, v) => w(a0 + A * u, h1 - H * v, c1), [0, 0, 1], o.pz);
    face(C, H, (u, v) => w(a1, h1 - H * v, c1 - C * u), [1, 0, 0], o.px);
    face(A, C, (u, v) => w(a0 + A * u, h1, c0 + C * v), [0, 1, 0], o.py);
    into.add(g);
    return g;
  }

  /** a pitched roof: its ridge along `c` (gable to the lower left) or along `a` (gable to the lower right). `prof` runs
   *  from the ridge ([0, height]) down to the eave ([run, height]) */
  gable(o: { along: 'a' | 'c'; mid: number; from: number; to: number; prof: [number, number][]; ink: InkName; paint?: (p: Paint) => void; t?: number; trim?: InkName; ts?: number; warp?: Warp; trimPaint?: (p: Paint) => void }, into: Object3D = this.root): Group {
    const g = new Group(), id = this.id(), tid = id, w = o.warp ?? ((a: number, h: number, c: number): P3 => [a, h, c]), t = o.t ?? 3;
    const place = (across: number, h: number, along: number): P3 => (o.along === 'c' ? w(across, h, along) : w(along, h, across));
    const P = o.prof, rows: number[] = [0];
    for (let i = 1; i < P.length; i++) rows.push(rows[i - 1] + Math.abs(P[i][1] - P[i - 1][1]) + Math.abs(P[i][0] - P[i - 1][0]));
    const R = rows[rows.length - 1], L = Math.abs(o.to - o.from), D = P[P.length - 1][0], hD = P[P.length - 1][1];
    const down = (v: number): [number, number] => { const q = v * R; let i = 1; while (i < P.length - 1 && rows[i] < q) i++; const f = (q - rows[i - 1]) / (rows[i] - rows[i - 1]); return [P[i - 1][0] + (P[i][0] - P[i - 1][0]) * f, P[i - 1][1] + (P[i][1] - P[i - 1][1]) * f]; };
    for (const s of [1, -1]) {
      const paint = new Paint(L, R, o.ink);
      o.paint?.(paint);
      const flip = o.along === 'c' ? s > 0 : s < 0;
      g.add(this.mesh(patch((u, v) => { const [d, h] = down(v); return place(o.mid + s * d, h, flip ? o.to - L * u : o.from + L * u); }, Math.ceil(L / 4), Math.max(8, P.length * 3), o.along === 'c' ? [s, 1, 0] : [0, 1, s]), o.ink, { id, paint }));
    }
    // the eave's edge, and the boards along the gable
    const edge = (o.along === 'c' ? [1, 0, 0] : [0, 0, 1]) as P3, front = (o.along === 'c' ? [0, 0, 1] : [1, 0, 0]) as P3;
    g.add(this.mesh(patch((u, v) => place(o.mid + D, hD - t * v, o.along === 'c' ? o.to - L * u : o.from + L * u), Math.ceil(L / 4), 1, edge), o.trim ?? o.ink, { id: tid, shift: o.ts }));
    let tp: Paint | undefined;
    if (o.trimPaint) { tp = new Paint(2 * D, t, o.trim ?? o.ink, 0); o.trimPaint(tp); }
    g.add(this.mesh(patch((u, v) => {
      const x = o.along === 'c' ? -D + 2 * D * u : D - 2 * D * u, d = Math.abs(x);
      const k = Math.min(2.1, Math.hypot(1, (heightAt(P, Math.max(0, d - 1)) - heightAt(P, d + 1)) / 2));
      return place(o.mid + x, heightAt(P, d) - t * v * k, o.to);
    }, 2 * Math.ceil(D), 1, front), o.trim ?? o.ink, { id: tid, shift: o.ts, paint: tp }));
    into.add(g);
    return g;
  }

  /** a wall under a gable: painted, then cut to the roof's line */
  gableWall(o: { along: 'a' | 'c'; mid: number; half: number; h0: number; prof: [number, number][]; plane: number; ink: InkName; paint: (p: Paint) => void; warp?: Warp; id?: number; under?: number }, into: Object3D = this.root): Mesh {
    const top = Math.ceil(o.prof[0][1]), H = top - o.h0, W = 2 * o.half, p = new Paint(W, H, o.ink), w = o.warp ?? ((a: number, h: number, c: number): P3 => [a, h, c]);
    o.paint(p);
    for (let x = 0; x < W; x++) {
      const y = Math.round(top - heightAt(o.prof, Math.abs(x + 0.5 - o.half)) + (o.under ?? 1));
      p.tone(x, y, 1, 4, -1); // the roof's own shadow
      if (y > 0) p.hole(x, 0, 1, y);
    }
    const m = this.mesh(patch((u, v) => (o.along === 'c' ? w(o.mid - o.half + W * u, top - H * v, o.plane) : w(o.plane, top - H * v, o.mid + o.half - W * u)), Math.ceil(W / 4), Math.ceil(H / 4), o.along === 'c' ? [0, 0, 1] : [1, 0, 0]), o.ink, { id: o.id, paint: p });
    into.add(m);
    return m;
  }

  /** a turned part on an upright axis: `prof` its outline from the top down, [radius, height]; painted across the
   *  screen (the canvas is as wide as the part is on the picture, its middle toward the eye) */
  turned(prof: [number, number][], ink: InkName, o: PartOpts & { smooth?: boolean; paintIt?: (p: Paint) => void } = {}): Mesh {
    const N = 44, rows: number[] = [0], R = Math.max(...prof.map((p) => p[0]));
    for (let i = 1; i < prof.length; i++) rows.push(rows[i - 1] + Math.abs(prof[i][1] - prof[i - 1][1]) + Math.abs(prof[i][0] - prof[i - 1][0]) / 2);
    const T = rows[rows.length - 1] || 1, pos: number[] = [], nor: number[] = [], uv: number[] = [], idx: number[] = [];
    const segN = prof.slice(1).map((p, i) => { const dr = p[0] - prof[i][0], dh = (p[1] - prof[i][1]) * V, l = Math.hypot(dr, dh) || 1; return [-dh / l, dr / l]; });
    for (let i = 0; i < prof.length - 1; i++) {
      const base = pos.length / 3;
      for (const e of [0, 1]) {
        let n = segN[i];
        if (o.smooth) { const m = segN[i + (e ? 1 : -1)]; if (m) { const x = n[0] + m[0], y = n[1] + m[1], l = Math.hypot(x, y) || 1; n = [x / l, y / l]; } }
        const [r, h] = prof[i + e];
        for (let q = 0; q <= N; q++) {
          const f = -Math.PI + (q / N) * Math.PI * 2, sx = Math.sin(f), cx = Math.cos(f);
          const dx = RIGHT.x * sx + FRONT.x * cx, dz = RIGHT.z * sx + FRONT.z * cx;
          pos.push(dx * r, h * V, dz * r); nor.push(dx * n[0], n[1], dz * n[0]);
          uv.push(0.5 + sx * 0.4999, 1 - Math.min(0.9999, rows[i + e] / T));
        }
      }
      for (let q = 0; q < N; q++) { const p = base + q, d = p + N + 1; idx.push(p, d, p + 1, d, d + 1, p + 1); }
    }
    let paint = o.paint;
    if (o.paintIt) { paint = new Paint(2 * R, T, ink); o.paintIt(paint); }
    return this.mesh(geo(pos, nor, uv, idx), ink, { ...o, paint });
  }

  /** a picture turned full to the eye, one texel a pixel, its middle at the group's place: a dial, a porthole */
  badge(w: number, h: number, paint: Paint, o: PartOpts = {}): Mesh {
    const c = [-1, 1].flatMap((y) => [-1, 1].map((x) => new Vector3().addScaledVector(RIGHT, (x * w) / 2).addScaledVector(UPS, (y * h) / 2)));
    const pos = c.flatMap((v) => [v.x, v.y, v.z]), nor = c.flatMap(() => [EYE.x, EYE.y, EYE.z]);
    return this.mesh(geo(pos, nor, [0, 0, 1, 0, 0, 1, 1, 1], [0, 1, 2, 1, 3, 2]), paint.base, { ...o, paint });
  }

  /** a wheel drawn on two sheets a little apart (its face, and its far side in shadow), standing in the plane of the
   *  lower right wall ('a') or the lower left one ('c'), its hub at (a, h, c): paint it with `turn(angle)` */
  cutWheel(a: number, h: number, c: number, face: 'a' | 'c', R: number, teeth: number, ink: InkName, o: { tooth?: number; rim?: number; hub?: number; spokes?: number; fat?: number; s?: number; hubInk?: InkName } = {}, into: Object3D = this.root): (an: number) => void {
    const w = 2 * Math.ceil(R * 0.7071 + 1), H = 2 * Math.ceil(R * 0.866 + 1), id = this.id(), t = 2, base = o.s ?? 0;
    const sheets = [0, 1].map((back) => {
      const p = new Paint(w, H, ink), k = back * t;
      into.add(this.mesh(patch((u, v) => (face === 'a' ? [a - k, h + (0.5 - v) * H, c + (0.5 - u) * w] : [a + (u - 0.5) * w, h + (0.5 - v) * H, c - k]), 1, 1, face === 'a' ? [1, 0, 0] : [0, 0, 1]), ink, { id, paint: p, hard: true }));
      return p;
    });
    return (an) => sheets.forEach((p, back) => { p.hole(0, 0, w, H).wheel(w / 2, H / 2, R, teeth, an, ink, { ...o, s: base - back, hubInk: back ? ink : o.hubInk }).touch(); });
  }
  /** a pipe through the points, its corners rounded into elbows */
  pipe(pts: P3[], r: number, ink: InkName, o: PartOpts & { bend?: number } = {}, into: Object3D = this.root): Mesh {
    const m = this.mesh(pipeGeo(pts, r, o.bend), ink, o);
    into.add(m);
    return m;
  }
  /** a collar on a pipe: a short wider drum at a point, along an axis */
  collar(p: P3, axis: 'a' | 'h' | 'c', r: number, len: number, ink: InkName, o: PartOpts = {}, into: Object3D = this.root): Mesh {
    const g = new CylinderGeometry(r, r, len, 14);
    if (axis === 'a') g.rotateZ(-Math.PI / 2); else if (axis === 'c') g.rotateX(Math.PI / 2);
    return this.put(this.mesh(g, ink, o), p[0], p[1], p[2], into);
  }
  /** a round light behind a thing that glows: flat to the eye, seen through the dither */
  halo(r: number, hex: string, keep: number): Mesh { const m = this.k.beam(new CircleGeometry(r, 28), hex, keep); m.quaternion.setFromUnitVectors(new Vector3(0, 0, 1), EYE); return m; }
  ball(r: number, ink: InkName, o: PartOpts = {}): Mesh { return this.mesh(new SphereGeometry(r, 14, 10), ink, o); }
  rod(w: number, h: number, d: number, ink: InkName, o: PartOpts = {}): Mesh { return this.mesh(new BoxGeometry(w, h, d), ink, o); }
}

/* --------------------------------------------------------------- geometry -- */

export const heightAt = (P: [number, number][], d: number): number => {
  if (d >= P[P.length - 1][0]) { const [a, b] = [P[P.length - 2], P[P.length - 1]]; return b[1] + ((d - b[0]) * (b[1] - a[1])) / (b[0] - a[0]); }
  let i = 1; while (i < P.length - 1 && P[i][0] < d) i++;
  return P[i - 1][1] + ((P[i][1] - P[i - 1][1]) * (d - P[i - 1][0])) / (P[i][0] - P[i - 1][0] || 1);
};
function geo(pos: number[], nor: number[], uv: number[], idx: number[]): BufferGeometry {
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute('normal', new BufferAttribute(new Float32Array(nor), 3));
  g.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2));
  g.setIndex(idx);
  return g;
}
/** a sheet of places (in pixels) over u to the right and v down, lit on the side `hint` looks to */
export function patch(fn: (u: number, v: number) => P3, nu: number, nv: number, hint: P3, uvAt: (u: number, v: number) => [number, number] = (u, v) => [u, v]): BufferGeometry {
  const pos: number[] = [], nor: number[] = [], uv: number[] = [], idx: number[] = [], h = new Vector3(...hint), e = 1e-3;
  const W = (u: number, v: number) => at(...fn(Math.min(1, Math.max(0, u)), Math.min(1, Math.max(0, v))));
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const u = i / nu, v = j / nv, p = W(u, v), vv = Math.min(1 - e, Math.max(e, v));
    const n = new Vector3().crossVectors(W(u + e, vv).sub(W(u - e, vv)), W(u, vv + e).sub(W(u, vv - e)));
    if (n.lengthSq() < 1e-14) n.copy(h); else if (n.dot(h) < 0) n.negate();
    n.normalize();
    const [tu, tv] = uvAt(u, v);
    pos.push(p.x, p.y, p.z); nor.push(n.x, n.y, n.z); uv.push(tu, 1 - tv);
    if (i < nu && j < nv) { const q = j * (nu + 1) + i, d = q + nu + 1; idx.push(q, d, q + 1, d, d + 1, q + 1); }
  }
  return geo(pos, nor, uv, idx);
}
export function pipeGeo(pts: P3[], r: number, bend = 5): BufferGeometry {
  const v = pts.map((p) => at(...p)), path = new CurvePath<Vector3>();
  let from = v[0];
  for (let i = 1; i < v.length; i++) {
    if (i === v.length - 1) { path.add(new LineCurve3(from, v[i])); break; }
    const inn = v[i].clone().sub(v[i - 1]), out = v[i + 1].clone().sub(v[i]), b = Math.min(bend, inn.length() / 2.01, out.length() / 2.01);
    const p = v[i].clone().addScaledVector(inn.normalize(), -b), q = v[i].clone().addScaledVector(out.normalize(), b);
    path.add(new LineCurve3(from, p)); path.add(new QuadraticBezierCurve3(p, v[i], q));
    from = q;
  }
  return new TubeGeometry(path as unknown as LineCurve3, 14 * (pts.length - 1), r, 10, false);
}

/* ------------------------------------------------------------------ smoke -- */

const LOBES: [number, number, number, number][] = [[0, 0, 0, 0.8], [0.7, -0.12, 0.25, 0.56], [-0.66, -0.2, 0.3, 0.52], [-0.3, 0.52, 0.1, 0.56], [0.38, 0.5, -0.1, 0.5], [0.08, -0.5, 0.4, 0.46]];
/** round puffs that swell as they climb and break up into the dither: while young each is a solid thing with the void
 *  line round it, once old it is only light */
export class Smoke {
  private readonly puffs: { g: Group; m: ShaderMaterial; id: number; glow: number }[] = [];
  constructor(s: Shop, n: number, ink: InkName = 'smoke', lobes = 6, into: Object3D = s.root) {
    for (let j = 0; j < n; j++) {
      const id = s.id(), m = s.mat(ink, { id }), g = new Group();
      m.uniforms.uHard.value = 1; // (no dithered seam on a thing this small)
      (m.uniforms.uL.value as Vector3).set(-0.42, 0.72, 0.55).normalize(); // (soft things take the light a little from the side, so they stay round)
      for (const [x, y, z, r] of LOBES.slice(0, lobes)) {
        const b = new Mesh(new SphereGeometry(r, 14, 10), m), a = 0.15, X = x * Math.cos(a) - y * Math.sin(a), Y = x * Math.sin(a) + y * Math.cos(a);
        b.position.copy(RIGHT).multiplyScalar(X).addScaledVector(UPS, Y).addScaledVector(EYE, z);
        g.add(b);
      }
      into.add(g);
      this.puffs.push({ g, m, id, glow: s.k.glowId() });
    }
  }
  get count(): number { return this.puffs.length; }
  /** puff j at age `t` (0 born, 1 gone) at a place, `r` pixels round, solid until `firm` */
  set(j: number, t: number, p: P3, r: number, firm = 0.5): void {
    const q = this.puffs[j];
    q.g.visible = t >= 0 && t < 1 && r > 0.4;
    if (!q.g.visible) return;
    q.g.position.copy(atPx(...p));
    q.g.scale.setScalar(r);
    const old = t > firm;
    q.m.uniforms.uId.value = old ? q.glow : q.id;
    q.m.uniforms.uKeep.value = old ? Math.max(0.04, 0.9 * (1 - (t - firm) / (1 - firm))) : 1;
  }
}

/* --------------------------------------------------------------- the beat -- */

/** a kick that lands at `u0` of the loop and dies away over `len` (0 before it, 1 at it) */
export const kick = (u: number, u0: number, len: number): number => { const x = (((u - u0) % 1) + 1) % 1; return x < len ? 1 - x / len : 0; };
export const wrap = (x: number): number => ((x % 1) + 1) % 1;
