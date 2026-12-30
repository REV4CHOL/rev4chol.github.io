/** THE DATAMOSH between ABOUT's film and CONTACT: what a video does when its key frame is lost. The last picture stays in
 *  the decoder and the movement goes on dragging it, block by block; the next picture's blocks come in where they can,
 *  whole clusters first and the odd ones after, and are dragged too, until all of them are in and nothing moves.
 *  It is the real thing, a picture fed back into itself on the graphics card: two textures, each drawn from the other. The
 *  plan (when each block is refreshed, where it is dragged) is worked out once, from a seed.
 *  A block that has come to rest is left clear: the page itself, alive, shows through it. So the end is no cut: when the
 *  last block rests there is nothing left on the glass. */
import { quality } from '../../lib/quality';
import { mulberry32 } from '../../lib/rng';
import type { Painted } from './paint';

/* ------------------------------------------------------------------------------------------------ the plan (pure) */

/** how long a refreshed block is still dragged, as a share of the whole */
export const DRAG = 0.22;
/** the first and the last refresh; the movement has died by STILL */
export const FIRST = 0.05, LAST = 1 - DRAG - 0.02, STILL = 0.94;
/** steps a second: a video's own, whatever the screen's */
export const STEPS = 30;
/** the drag's whole length, in steps at full speed */
const REACH = 21;

export interface MoshPlan {
  bw: number; bh: number;
  /** four a block, row by row from the top left: its pull across and down (px a step at full speed), when it is refreshed
   *  (0 to 1), and how far its old picture falls to coarse colour (0 to 1) */
  blocks: Float32Array;
}

/** A block's side on a picture `h` px high: 16 at 1080, the same share of any other. */
export const blockSize = (h: number): number => Math.max(10, Math.round((16 * h) / 1080));

/** `b` px a block, on a picture of `w` x `h` px. */
export function moshPlan(w: number, h: number, b: number, seed = 11): MoshPlan {
  const bw = Math.ceil(w / b), bh = Math.ceil(h / b), n = bw * bh, blocks = new Float32Array(n * 4);
  /** one number for every patch of c x c blocks */
  const patches = (c: number, salt: number): ((x: number, y: number) => number) => {
    const next = mulberry32(seed * 7919 + salt), across = Math.ceil(bw / c), q = Float32Array.from({ length: across * Math.ceil(bh / c) }, next);
    return (x, y) => q[((y / c) | 0) * across + ((x / c) | 0)];
  };
  const wide = patches(8, 1), mid = patches(3, 2), one = patches(1, 3), late = patches(1, 4), late2 = patches(2, 5);
  const pull = patches(5, 6), pull2 = patches(2, 7), fall = patches(3, 8);
  const cx = w / 2, cy = h * 0.47, unit = h / 1080, order = new Float32Array(n);
  let lo = Infinity, hi = -Infinity;
  for (let y = 0, i = 0; y < bh; y++) for (let x = 0; x < bw; x++, i++) {
    const dx = (x + 0.5) * b - cx, dy = (y + 0.5) * b - cy, d = Math.hypot(dx, dy) + 1e-3, far = d / unit;
    // out from the middle, and round it, as the light on the hole's walls was going; a patch of blocks pulls as one
    const g = 0.35 + 1.3 * pull(x, y) * pull2(x, y), out = (4 + far * 0.022) * g * unit, round = (5 + far * 0.006) * g * unit;
    blocks[i * 4] = (dx / d) * out - (dy / d) * round;
    blocks[i * 4 + 1] = (dy / d) * out + (dx / d) * round;
    blocks[i * 4 + 3] = fall(x, y) > 0.62 ? 0.6 : 0;
    const o = -(0.62 * wide(x, y) + 0.3 * mid(x, y) + 0.08 * one(x, y) + 0.16 * Math.max(0, 1 - far / 900));
    order[i] = o; lo = Math.min(lo, o); hi = Math.max(hi, o);
  }
  for (let y = 0, i = 0; y < bh; y++) for (let x = 0; x < bw; x++, i++) {
    // (whole clusters in the first three quarters; the few blocks each of them lost come last, one by one or by fours)
    const lost = late(x, y) < 0.05 || late2(x, y) < 0.05, u = (order[i] - lo) / (hi - lo || 1);
    blocks[i * 4 + 2] = lost ? FIRST + (LAST - FIRST) * (0.8 + 0.2 * one(x, y)) : FIRST + (LAST - FIRST) * 0.86 * u;
  }
  return { bw, bh, blocks };
}

/** The movement's speed at `t` (0 to 1): full at the start, then dying away; nothing from STILL on. */
export function pace(t: number): number {
  const u = Math.min(1, Math.max(0, t / STILL));
  return (1 - u) * (1 - u) * (1 + 2 * u);
}

/** The way gone by `t`, in steps at full speed: `pace` summed. */
export function reach(t: number): number {
  const u = Math.min(1, Math.max(0, t / STILL));
  // (the sum of (1 - u)^2 (1 + 2u) is u - u^3 + u^4 / 2, one half at the end)
  return REACH * 2 * (u - u ** 3 + u ** 4 / 2);
}

/* ------------------------------------------------------------------------------------------------ the drawing */

const VERT = `#version 300 es
void main() { gl_Position = vec4(vec2(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1.), 0., 1.); }`;

const HEAD = `#version 300 es
precision highp float; precision highp sampler2D;
uniform sampler2D uIs, uTo, uPlan; uniform vec2 uSize; uniform float uBlock, uWas, uNow, uGone, uGo;
out vec4 o;
ivec2 cell(vec2 p) { return ivec2(p.x / uBlock, (uSize.y - p.y) / uBlock); }
vec3 at(vec2 p) { return texelFetch(uIs, ivec2(clamp(p, vec2(0.), uSize - 1.)), 0).rgb; }`;

/** the old picture as it was grabbed, stretched over the glass */
const TAKE = `${HEAD}
void main() { o = vec4(texture(uTo, gl_FragCoord.xy / uSize).rgb, 1.); }`;

/** one step: every block takes what stood where its movement comes from; a block whose turn it is takes the new picture */
const STEP = `${HEAD}
void main() {
  vec4 b = texelFetch(uPlan, cell(gl_FragCoord.xy), 0);
  vec2 d = floor(b.xy * uGo + .5) - floor(b.xy * uGone + .5);
  vec3 c = at(floor(gl_FragCoord.xy) - vec2(d.x, -d.y));
  if (b.z > uWas && b.z <= uNow) c = max(texture(uTo, gl_FragCoord.xy / uSize).rgb, c * .42);
  o = vec4(c, 1.);
}`;

/** what is seen: a block at rest is clear; an old one may have lost all but its coarse colour */
const SHOW = `${HEAD}
uniform float uDrag, uFall;
void main() {
  ivec2 k = cell(gl_FragCoord.xy);
  vec4 b = texelFetch(uPlan, k, 0);
  if (b.z + uDrag <= uNow) { o = vec4(0.); return; }
  vec3 c = at(floor(gl_FragCoord.xy));
  if (b.z > uNow && b.w > 0.) {
    vec2 m = vec2((float(k.x) + .5) * uBlock, uSize.y - (float(k.y) + .5) * uBlock), q = vec2(uBlock * .25, 0.);
    c = mix(c, (at(m + q) + at(m - q) + at(m + q.yx) + at(m - q.yx)) * .25, b.w * uFall);
  }
  o = vec4(c, 1.);
}`;

/** The feedback's most px, by the site's tier (lite, balanced, full): a larger screen's blocks are drawn a little coarser. */
const MOST = [1.2e6, 2.4e6, 4.2e6];

export interface MoshOptions {
  /** how long, ms */
  ms: number;
  /** Calls `take` in the moment `from` is whole (a WebGL canvas keeps its picture only inside the frame that drew it).
   *  Left out: it is taken at once. */
  when?: (take: () => void) => void;
}

/** Lays the glass over the page (over all but its header), plays, and takes it away. The page must stand under it already.
 *  Never rejects: without WebGL2 of its own the last picture fades. */
export function datamosh(from: HTMLCanvasElement, to: Painted, opts: MoshOptions): Promise<void> {
  const glass = document.createElement('canvas');
  glass.setAttribute('aria-hidden', 'true');
  // (on <html>, outside the page's zoom, as the loading screen is; over the foot's readouts, 940, under the header, 950)
  glass.style.cssText = 'position:fixed;left:0;top:0;width:100%;height:100%;max-width:none;z-index:945;pointer-events:none';
  const when = opts.when ?? ((take) => take());
  let m: Mosher | null = null;
  try { m = mosher(glass, to); } catch (e) { console.warn('datamosh', e); }
  if (!m) return fade(glass, from, to, when);
  const mosh = m;
  return new Promise((done) => when(() => {
    mosh.take(from);
    mosh.show(0);
    document.documentElement.append(glass);
    const t0 = performance.now(), step = 1000 / STEPS;
    let was = 0, n = 0;
    const frame = (now: number): void => {
      const t = Math.min(1, Math.max(0, now - t0) / opts.ms), k = Math.floor((now - t0) / step);
      if (t >= 1 || mosh.lost()) { mosh.free(); glass.remove(); done(); return; }
      if (k > n) { n = k; mosh.step(was, t); mosh.show(t); was = t; }
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }));
}

function linked(gl: WebGL2RenderingContext, src: string): WebGLProgram {
  const p = gl.createProgram()!;
  for (const [kind, text] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, src]] as const) {
    const x = gl.createShader(kind)!;
    gl.shaderSource(x, text);
    gl.compileShader(x);
    gl.attachShader(p, x);
  }
  gl.linkProgram(p);
  return p;
}

/** Has the browser make the glass's three programs ahead of the press, on a glass of its own (it keeps what it has made
 *  once): made at the press they held one frame of the flight for some 80 ms. Nothing here waits for them. */
export function warmMosh(): void {
  const gl = document.createElement('canvas').getContext('webgl2');
  if (!gl) return;
  for (const src of [TAKE, STEP, SHOW]) linked(gl, src);
  gl.flush();
  setTimeout(() => gl.getExtension('WEBGL_lose_context')?.loseContext(), 3000);
}

interface Mosher { take(from: TexImageSource): void; step(was: number, now: number): void; show(now: number): void; lost(): boolean; free(): void }

function mosher(glass: HTMLCanvasElement, to: Painted): Mosher | null {
  const s = Math.min(1, Math.sqrt(MOST[quality.tier()] / (to.width * to.height))), w = Math.round(to.width * s), h = Math.round(to.height * s);
  glass.width = w;
  glass.height = h;
  const gl = glass.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' });
  if (!gl) return null;
  const block = blockSize(h), plan = moshPlan(w, h, block);

  const program = (src: string) => {
    const p = linked(gl, src);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) ?? 'no program');
    gl.useProgram(p);
    const at = (n: string) => gl.getUniformLocation(p, n);
    gl.uniform1i(at('uIs'), 0); gl.uniform1i(at('uTo'), 1); gl.uniform1i(at('uPlan'), 2);
    gl.uniform2f(at('uSize'), w, h); gl.uniform1f(at('uBlock'), block); gl.uniform1f(at('uDrag'), DRAG);
    return { p, was: at('uWas'), now: at('uNow'), gone: at('uGone'), go: at('uGo'), fall: at('uFall') };
  };
  const texture = (unit: number, smooth: boolean): WebGLTexture => {
    const x = gl.createTexture()!, f = smooth ? gl.LINEAR : gl.NEAREST;
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, x);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, f);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, f);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return x;
  };
  const upload = (pic: TexImageSource) => {
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, pic);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
  };

  const take = program(TAKE), step = program(STEP), show = program(SHOW);
  const pictures = [0, 1].map(() => {
    const x = texture(0, false), f = gl.createFramebuffer()!;
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, w, h);
    gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, x, 0);
    return { x, f };
  });
  texture(2, false);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, plan.bw, plan.bh, 0, gl.RGBA, gl.FLOAT, plan.blocks);
  const next = texture(1, true);
  upload(to);
  gl.bindVertexArray(gl.createVertexArray());
  gl.viewport(0, 0, w, h);
  gl.clearColor(0, 0, 0, 0);
  let is = 0;
  const onto = (f: WebGLFramebuffer | null) => { gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.drawArrays(gl.TRIANGLES, 0, 3); };
  const read = () => { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, pictures[is].x); };

  return {
    take(from) {
      const old = texture(1, true);
      upload(from);
      gl.useProgram(take.p);
      onto(pictures[is].f);
      gl.deleteTexture(old);
      gl.bindTexture(gl.TEXTURE_2D, next); // (unit 1: the new picture again)
      read();
    },
    step(was, now) {
      gl.useProgram(step.p);
      gl.uniform1f(step.was, was); gl.uniform1f(step.now, now); gl.uniform1f(step.gone, reach(was)); gl.uniform1f(step.go, reach(now));
      onto(pictures[1 - is].f);
      is = 1 - is;
      read();
    },
    show(now) {
      gl.useProgram(show.p);
      gl.uniform1f(show.now, now); gl.uniform1f(show.fall, Math.min(1, now * 6));
      onto(null);
    },
    lost: () => gl.isContextLost(),
    free() { gl.getExtension('WEBGL_lose_context')?.loseContext(); },
  };
}

/** Without a context: the last picture lies over the page and fades. */
function fade(glass: HTMLCanvasElement, from: HTMLCanvasElement, to: Painted, when: (take: () => void) => void): Promise<void> {
  // (a canvas that was asked for one kind of context gives no other: a fresh one)
  const flat = document.createElement('canvas');
  flat.width = to.width;
  flat.height = to.height;
  flat.style.cssText = glass.style.cssText;
  return new Promise((done) => when(() => {
    try { flat.getContext('2d')?.drawImage(from, 0, 0, flat.width, flat.height); } catch { /* a plain cut */ }
    document.documentElement.append(flat);
    const end = () => { flat.remove(); done(); };
    flat.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 320, easing: 'ease-out' }).finished.then(end, end);
  }));
}
