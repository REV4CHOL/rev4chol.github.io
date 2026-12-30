/** THE PHOTO AS LIGHT (owner, 2026-12-30: "a bit more having some glitchy effects, and with lighting that feel like it was actually project up in that atmosphere and
 *  lighting and environment, basically engulf in our cinema lighting"; their pick of three, 2026-12-31: "B: Projection").
 *
 *  Two halves. What is soft (the projector's cone, the light on the roof and the clouds, the halo) is drawn in the film's own picture (holo-light.ts), so that its
 *  lens, its bloom and its grade are the real ones. The photo itself is drawn here, in a small canvas of its own at the screen's full resolution, so that it is sharp
 *  whatever the film's grade is. Both read one state a frame: how far it is turned on, how bright it burns and where in a glitch it is.
 *
 *  THE FACE KEEPS ITS OWN COLOURS AND ALL ITS DRAWING ("Its own colors. But with more clarity pls. and bigger. It still has to feel super HD"): the hole's light lies on
 *  the edges, the shoulders, the room behind and the air in front, and no glitch crosses it. */
import { SPEED } from '../../works/overseer/city-plan';
import type { Glow, Sky } from './contract';
import { SHEETF, SHEETV, TILE, tile } from './holo-shaders';

const clamp = (v: number, a = 0, b = 1): number => Math.min(b, Math.max(a, v)), smooth = (t: number): number => { const q = clamp(t); return q * q * (3 - 2 * q); };
const hash = (n: number): number => { const s = Math.sin(n * 127.1 + 3.7) * 43758.5453; return s - Math.floor(s); };

/* ------------------------------------------------------------------------------------------------ the glitches -- */

/** What it does at a moment: nothing at rest. `roll` is where the line is that rolls up it, 0 its foot to 1 its top, -1 none. */
export interface Fit { slices: number; split: number; blocks: number; roll: number; drop: number; flash: number; loose: number; seed: number }
export const REST: Fit = { slices: 0, split: 0, blocks: 0, roll: -1, drop: 0, flash: 0, loose: 0, seed: 0 };
/** One to each stretch of so many seconds, somewhere in its first part: they come 5 to 8 s apart, never in step; and none lasts longer than this. */
const EVERY = 6.5, SWAY = 1.5;
export const FIT_SECS = 0.52;
const during = (x: number, a: number, b: number): number => (x >= a && x < b ? 1 : 0), fades = (x: number, a: number, b: number): number => (x < a || x >= b ? 0 : 1 - (x - a) / (b - a));
/** `x` s into a glitch: 0 all of it at once, 1 its signal slips and comes back, 2 a line rolls up it and takes its rows along. Its chances change four times and no
 *  oftener, so that nothing in it blinks more than twice. */
export function fitAt(kind: number, x: number, seed: number): Fit {
  if (x < 0 || x >= FIT_SECS) return REST;
  const s = seed + Math.floor(x / 0.13);
  if (kind === 1) return { ...REST, slices: 0.8 * during(x, 0, 0.13) + 0.5 * during(x, 0.26, 0.36), split: 0.8 * fades(x, 0, 0.4), blocks: 0.35 * during(x, 0.13, 0.39), loose: 0.6 * during(x, 0.05, 0.4), seed: s };
  if (kind === 2) return { ...REST, split: 0.5 * fades(x, 0, 0.3), roll: x < 0.46 ? x / 0.46 : -1, drop: 0.5 * during(x, 0.1, 0.36), flash: 0.6 * fades(x, 0.42, 0.52), loose: 0.4 * during(x, 0.05, 0.42), seed: s };
  return { slices: 0.7 * during(x, 0, 0.13) + 0.9 * during(x, 0.26, 0.36), split: 0.9 * fades(x, 0, 0.44), blocks: 0.25 * during(x, 0.08, 0.34), roll: x > 0.1 && x < 0.44 ? (x - 0.1) / 0.34 : -1, drop: 0.9 * during(x, 0.06, 0.4), flash: fades(x, 0.44, 0.52), loose: during(x, 0.05, 0.42), seed: s };
}
/** When the `n`th begins, s of the film. */
export const fitStarts = (n: number): number => n * EVERY + hash(n + 0.5) * SWAY;
export function fitOf(t: number): Fit {
  const n = Math.max(0, Math.floor(t / EVERY));
  return fitAt([0, 1, 2, 0, 2, 1][n % 6], t - fitStarts(n), n * 31 + 7); // (never the same one twice running)
}

/** HOW BRIGHT IT BURNS: never quite steady, down a little at every joint of the rails (story.ts, handheld: the same joints, 31 dots apart). */
export function powerOf(t: number, f: Fit = REST): number {
  const every = 31 / SPEED, q = ((t % every) + every) % every, late = (((t - 0.13) % every) + every) % every, knock = Math.exp(-q * 16) + 0.6 * Math.exp(-late * 16);
  return 1 - 0.05 * knock - 0.02 * (0.5 + 0.5 * Math.sin(t * 7.3)) - 0.12 * f.drop + 0.35 * f.flash;
}
/** HOW IT STANDS: turned towards the middle of the picture, and never quite still. */
export function leanOf(x: number, w: number, sky: Sky, out: [number, number]): void {
  out[0] = 0.3 * clamp(-(x - sky.w / 2) / w / 1.2, -1, 1) + 0.03 * Math.sin(sky.clock * 0.43);
  out[1] = 0.05 + 0.014 * Math.sin(sky.clock * 0.31 + 2);
}

/** TURNED ON, first the projector's light, then the sheet, written from its foot up; and off the other way round, sooner. `step` says how far it is, 0..1, from how much of
 *  it the story has there (`on`) and the film's second. A clock that has leapt (a hidden tab, a check) finds it as it will stand. */
const RISES = 0.95, FALLS = 0.32;
export function riser(): { step(on: number, t: number): number } {
  let up = 0, was = 0, at = NaN, lit = false;
  return {
    step(on, t) {
      const dt = t - at, leapt = dt < 0 || dt > 1;
      lit = on > was ? on > 0.35 : on < was ? on > 0.75 : on >= 1 || (lit && on > 0);
      was = on; at = t;
      up = on <= 0 ? 0 : leapt ? (lit ? 1 : 0) : clamp(up + (dt >= 0 ? dt : 0) * (lit ? 1 / RISES : -1 / FALLS));
      return Math.min(up, on * 4); // (never there once the story has let go of it)
    },
  };
}
/** ... the light of it, and the sheet in it. */
export const lightOf = (up: number): number => smooth(up / 0.3), sheetOf = (up: number): number => smooth((up - 0.22) / 0.78);

/* ---------------------------------------------------------------------------------- who stands before the room -- */

/** The person's outline in the photo of 2026-11, drawn by hand over its file (1440 x 1800): what the hole's light runs along, and what stands nearer. */
export const OUTLINE = [650, 850, 640, 812, 615, 790, 600, 760, 592, 725, 594, 690, 592, 640, 602, 600, 630, 565, 665, 540, 710, 520, 760, 512, 810, 515, 850, 535, 880, 570, 905, 610, 916, 645, 946, 655, 940, 690, 925, 718, 912, 735, 918, 765, 915, 800, 905, 835, 882, 865, 872, 888, 890, 915, 935, 945, 1000, 970, 1060, 1000, 1120, 1060, 1180, 1140, 1240, 1210, 1300, 1270, 1370, 1320, 1400, 1350, 1450, 1430, 1450, 1650, 1340, 1610, 1262, 1600, 1270, 1700, 1290, 1830, 1000, 1830, 600, 1830, 20, 1830, 30, 1700, 50, 1560, 70, 1450, 100, 1390, 150, 1330, 200, 1260, 250, 1190, 300, 1130, 360, 1070, 400, 1040, 450, 1000, 520, 970, 590, 950, 640, 930];
const DRAWN = [1440, 1800] as const;
/** That photo in 8 x 10 squares, how light each is, 0..255: THE OUTLINE IS FOR THIS PHOTO ALONE. The owner may put another in its place (HOW-TO-EDIT.md): then nothing is
 *  drawn along an outline that is not there, and everything else is as before. */
export const PRINT = [25, 51, 95, 69, 58, 48, 24, 20, 33, 55, 79, 112, 90, 80, 68, 51, 33, 49, 54, 66, 48, 18, 10, 31, 71, 65, 31, 100, 48, 8, 5, 60, 27, 21, 10, 102, 111, 27, 3, 51, 2, 2, 2, 18, 19, 22, 5, 5, 2, 2, 1, 1, 23, 23, 3, 6, 3, 1, 1, 1, 5, 38, 4, 4, 2, 1, 1, 1, 1, 23, 11, 1, 4, 3, 5, 4, 5, 26, 27, 9];
/** where the face is, 0..1 of the photo, and how large: in that photo, and in one nobody has seen yet (a wide place, where faces are) */
export const FACE = [0.534, 0.4, 0.15, 0.135] as const, ANY_FACE = [0.5, 0.4, 0.25, 0.21] as const;
export const PRINT_AT = [8, 10] as const, SMALL = [48, 60] as const;
/** The squares of a photo that is SMALL (its px, four values each). */
export function printOf(px: ArrayLike<number>): number[] {
  const [w, h] = SMALL, [nx, ny] = PRINT_AT, cw = w / nx, ch = h / ny, out = new Array<number>(nx * ny).fill(0);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4; out[Math.floor(y / ch) * nx + Math.floor(x / cw)] += (0.3 * px[i] + 0.55 * px[i + 1] + 0.15 * px[i + 2]) / (cw * ch); }
  return out;
}
/** Is it the photo the outline was drawn over? A new export or another strength of light still is; another picture, or that one cut another way, is not. */
export function isDrawn(print: readonly number[]): boolean {
  const mean = (a: readonly number[]): number => a.reduce((s, v) => s + v, 0) / a.length, k = mean(PRINT) / Math.max(1, mean(print));
  return print.length === PRINT.length && k > 0.7 && k < 1.4 && mean(print.map((v, i) => Math.abs(v * k - PRINT[i]))) < 5;
}
/** What of a photo of any shape fills 4 : 5, as `object-fit: cover` has it: from where, and how much. */
export function cover(w: number, h: number): [number, number, number, number] {
  const cw = Math.min(w, h * 0.8), ch = Math.min(h, w * 1.25);
  return [(w - cw) / 2, (h - ch) / 2, cw, ch];
}
function outline(drawn: boolean): HTMLCanvasElement {
  const c = document.createElement('canvas'), w = (c.width = 288), h = (c.height = 360), g = c.getContext('2d')!;
  g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
  if (!drawn) { // (somebody, somewhere in the middle: soft, no edge anywhere)
    for (const [x, y, rx, ry] of [[0.5, 0.42, 0.34, 0.34], [0.5, 0.95, 0.52, 0.5]]) { g.setTransform(rx * w, 0, 0, ry * h, x * w, y * h); const f = g.createRadialGradient(0, 0, 0, 0, 0, 1); for (let i = 0; i <= 6; i++) f.addColorStop(i / 6, `rgba(255, 255, 255, ${smooth(1.5 - (1.5 * i) / 6).toFixed(3)})`); g.fillStyle = f; g.fillRect(-1, -1, 2, 2); }
    return c;
  }
  const n = OUTLINE.length / 2, p = (i: number): [number, number] => [(OUTLINE[(i % n) * 2] / DRAWN[0]) * w, (OUTLINE[(i % n) * 2 + 1] / DRAWN[1]) * h];
  g.filter = 'blur(0.8px)'; g.fillStyle = '#fff'; g.beginPath();
  for (let i = 0; i <= n; i++) { const [x, y] = p(i), [X, Y] = p(i + 1); if (i) g.quadraticCurveTo(x, y, (x + X) / 2, (y + Y) / 2); else g.moveTo((x + X) / 2, (y + Y) / 2); }
  g.fill();
  return c;
}

/* -------------------------------------------------------------------------------------------------- the canvas -- */

/** the room round the photo in its canvas, widths of it: to either side, over it, under it */
const PAD = [0.24, 0.4, 0.17] as const;
/** its texture against the px it is shown in */
const FINER = 2;
export interface Hologram {
  readonly canvas: HTMLCanvasElement;
  /** 'waits' until it can be drawn, 'gone' for good once its graphics are lost or its photo did not come: then the figure's own photo stands (lights.ts) */
  readonly state: 'waits' | 'stands' | 'gone';
  /** the photo, SMALL: the colours of its light */
  readonly small: HTMLCanvasElement | null;
  /** its middle and width as they are now, the widest it is ever shown, css px; how much of its sheet is up */
  put(x: number, y: number, w: number, most: number, up: number, sky: Sky, f: Fit, glow: Glow): void;
  /** ... and, in the same frame, on a picture that is kept: `k` of its px to a css px. */
  onto(g: CanvasRenderingContext2D, k: number): void;
  hide(): void; destroy(): void;
}
/** `came` is called when it can be drawn, and when it no longer can: a page that stands still paints once more then. Null where there is no WebGL 2 for it. */
export function openHolo(url: string, came: () => void): Hologram | null {
  const canvas = document.createElement('canvas');
  canvas.className = 'f-holo';
  canvas.setAttribute('aria-hidden', 'true');
  const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' });
  if (!gl) return null;
  const quick = gl.getExtension('KHR_parallel_shader_compile') as { COMPLETION_STATUS_KHR: number } | null, p = gl.createProgram()!, at = new Map<string, WebGLUniformLocation | null>();
  const shaders = [SHEETV, SHEETF].map((s, i) => { const q = gl.createShader(i ? gl.FRAGMENT_SHADER : gl.VERTEX_SHADER)!; gl.shaderSource(q, s); gl.compileShader(q); gl.attachShader(p, q); return q; });
  gl.linkProgram(p);
  const u = (n: string): WebGLUniformLocation | null => { let l = at.get(n); if (l === undefined) at.set(n, (l = gl.getUniformLocation(p, n))); return l; };
  gl.bindVertexArray(gl.createVertexArray());
  const kept: (WebGLTexture | null)[] = [null, null, null];
  function texture(unit: number, from: TexImageSource | Uint8Array, one: boolean): void {
    gl!.activeTexture(gl!.TEXTURE0 + unit); gl!.deleteTexture(kept[unit]); gl!.bindTexture(gl!.TEXTURE_2D, (kept[unit] = gl!.createTexture())); gl!.pixelStorei(gl!.UNPACK_ALIGNMENT, 1);
    const [inside, format] = one ? [gl!.R8, gl!.RED] : [gl!.RGB8, gl!.RGB], loops = from instanceof Uint8Array;
    if (loops) gl!.texImage2D(gl!.TEXTURE_2D, 0, inside, TILE, TILE, 0, format, gl!.UNSIGNED_BYTE, from); else { gl!.texImage2D(gl!.TEXTURE_2D, 0, inside, format, gl!.UNSIGNED_BYTE, from); gl!.generateMipmap(gl!.TEXTURE_2D); }
    for (const [n, v] of [[gl!.TEXTURE_MIN_FILTER, loops ? gl!.LINEAR : gl!.LINEAR_MIPMAP_LINEAR], [gl!.TEXTURE_MAG_FILTER, gl!.LINEAR], [gl!.TEXTURE_WRAP_S, loops ? gl!.REPEAT : gl!.CLAMP_TO_EDGE], [gl!.TEXTURE_WRAP_T, loops ? gl!.REPEAT : gl!.CLAMP_TO_EDGE]] as const) gl!.texParameteri(gl!.TEXTURE_2D, n, v);
  }
  const photo = new Image();
  /** no light any more: a page that stands still is told, so that the plain photo comes */
  const over = (): void => { if (state !== 'gone') { state = 'gone'; canvas.remove(); came(); } };
  let state: 'waits' | 'stands' | 'gone' = 'waits', small: HTMLCanvasElement | null = null, drawn = false, made = 0, W = 0, H = 0, was = '', shown = '0', warm = false;
  /** part of the photo that fills its frame, painted at a size */
  const painted = (w: number, h: number, often = false): HTMLCanvasElement => {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d', { willReadFrequently: often })!; g.imageSmoothingQuality = 'high'; g.drawImage(photo, ...cover(photo.naturalWidth, photo.naturalHeight), 0, 0, w, h);
    return c;
  };
  photo.src = url;
  void photo.decode().then(async () => {
    // (the program is made beside the page, never waited for with the page held)
    if (quick) for (let i = 0; i < 400 && !gl.isContextLost() && !gl.getProgramParameter(p, quick.COMPLETION_STATUS_KHR); i++) await new Promise((r) => setTimeout(r, 25));
    if (state !== 'waits' || gl.isContextLost()) return;
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(`the photo's light: ${shaders.map((s) => gl.getShaderInfoLog(s)).join(' ')} ${gl.getProgramInfoLog(p)}`);
    small = painted(SMALL[0], SMALL[1], true);
    drawn = isDrawn(printOf(small.getContext('2d')!.getImageData(0, 0, SMALL[0], SMALL[1]).data));
    texture(1, outline(drawn), true); texture(2, tile(), true);
    state = 'stands';
    came();
  }).catch((e: unknown) => { if (state === 'waits') console.warn('[revachol] the photo stands plain', e); over(); });
  canvas.addEventListener('webglcontextlost', over);
  /** The photo at twice the px it is shown in, from the file itself: again only when the window makes it another size. */
  function fit(px: number): void {
    const w = Math.min(Math.round(cover(photo.naturalWidth, photo.naturalHeight)[2]), Math.ceil((px * FINER) / 64) * 64);
    if (w === made) return;
    made = w;
    const c = painted(w, Math.round(w * 1.25));
    texture(0, c, false); c.width = c.height = 0;
  }
  const show = (o: string): void => { if (o !== shown) canvas.style.opacity = shown = o; };
  return {
    canvas, get state() { return gl.isContextLost() ? 'gone' : state; }, get small() { return small; },
    put(x, y, w, most, up, sky, f, glow) {
      if (this.state !== 'stands') { this.hide(); return; }
      const dpr = devicePixelRatio, cw = Math.ceil(most * (1 + 2 * PAD[0]) * dpr), ch = Math.ceil(most * (1.25 + PAD[1] + PAD[2]) * dpr);
      if (cw !== W || ch !== H) { W = canvas.width = cw; H = canvas.height = ch; canvas.style.width = `${cw / dpr}px`; canvas.style.height = `${ch / dpr}px`; }
      fit(Math.round(most * dpr));
      // (its first picture is drawn unseen, under the loading screen: nothing is made as it is turned on)
      if (up <= 0 || w < 2) { this.hide(); if (warm) return; w = most; }
      // (it lies on whole px of the screen; where in it the photo stands is the shader's)
      const left = Math.floor(x * dpr - cw / 2), top = Math.floor(y * dpr - (0.625 + PAD[1]) * most * dpr), to = `translate(${left / dpr}px, ${top / dpr}px)`;
      if (to !== was) canvas.style.transform = was = to;
      if (up > 0) show('1');
      warm = true;
      // the hole as it stands from here: which way on the glass, how much behind, how bright
      const F = sky.focal / w, cx = (x - sky.w / 2) / w, cy = (y - sky.h / 2) / w, l = Math.hypot(cx, cy, F), h = sky.toHole, ahead = (h[0] * cx + h[1] * cy + h[2] * F) / l, tx = h[0] - (ahead * cx) / l, ty = h[1] - (ahead * cy) / l, s = Math.hypot(tx, ty) || 1, some = clamp(s / 0.16) / s;
      const strong = clamp((ahead + 0.55) / 1.1) ** 1.2 * sky.bright * (1 - 0.55 * sky.eclipse), gap = Math.hypot(x - sky.x, y - sky.y) / Math.max(1, sky.disc), k = Math.min(1.35, Math.max(0, ahead) ** 5 + 0.35 * Math.max(0, ahead) ** 30), r2 = (x / sky.w - 0.5) ** 2 + ((y / sky.h - 0.5) * (sky.h / sky.w)) ** 2, face = drawn ? FACE : ANY_FACE;
      gl.viewport(0, 0, W, H); gl.useProgram(p);
      gl.uniform1i(u('uPhoto'), 0); gl.uniform1i(u('uWho'), 1); gl.uniform1i(u('uTile'), 2); gl.uniform2f(u('uCan'), W, H); gl.uniform4f(u('uAt'), x * dpr - left, y * dpr - top, w * dpr, dpr);
      gl.uniform3f(u('uLens'), cx, cy, F); gl.uniform2f(u('uLean'), glow.lean[0], glow.lean[1]); gl.uniform4f(u('uHole'), tx * some, ty * some, ahead, strong); gl.uniform3f(u('uHaze'), 0.010 + 0.15 * k, 0.010 + 0.11 * k, 0.034 + 0.40 * k);
      gl.uniform3f(u('uDark'), sky.shade[0], sky.shade[1], sky.shade[2]); gl.uniform3f(u('uLight'), sky.light[0], sky.light[1], sky.light[2]); gl.uniform1f(u('uVig'), 1 - 0.366 * smooth((r2 - 0.07) / 0.29)); gl.uniform1f(u('uBack'), sky.ahead > 0 ? clamp(1.6 - gap) : 0);
      gl.uniform2f(u('uFrom'), (glow.fromX - x) / w, (glow.fromY - y) / w); gl.uniform4f(u('uFace'), face[0], face[1], face[2], face[3]); gl.uniform1f(u('uDrawn'), drawn ? 1 : 0);
      gl.uniform4f(u('uG'), f.slices, f.split, f.blocks, f.roll); gl.uniform4f(u('uH'), f.drop, f.flash, f.loose, up); gl.uniform1f(u('uSeed'), f.seed % 997);
      gl.uniform1f(u('uT'), sky.clock); gl.uniform1f(u('uPow'), glow.power); gl.uniform1f(u('uOwn'), glow.board.power); gl.uniform1f(u('uCell'), Math.max(2, Math.round((most * dpr) / 62))); gl.uniform1f(u('uRow'), Math.max(2, Math.round((most * dpr) / 98))); // (whole px, and the same all through a flight)
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    onto(g, k) { if (shown === '1') { const r = canvas.getBoundingClientRect(); g.drawImage(canvas, r.left * k, r.top * k, r.width * k, r.height * k); } },
    hide() { show('0'); },
    destroy() { state = 'gone'; photo.removeAttribute('src'); gl.getExtension('WEBGL_lose_context')?.loseContext(); canvas.remove(); canvas.width = canvas.height = 0; if (small) small.width = small.height = 0; small = null; },
  };
}
