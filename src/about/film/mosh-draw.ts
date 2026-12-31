/** THE BREAK-THROUGH ON THE GRAPHICS CARD: the plan (mosh-plan.ts) put into textures, and one moment of it drawn from them. Three drawings a picture: the drag (a video's
 *  30 steps a second, while it lasts), what lies under the splats, and all the splats in one call, the farthest first.
 *  It is opened and its programs are made while the visitor still looks at the last stop, so that nothing of it is made in the flight; its pictures are as large as the
 *  screen and are asked for only when it plays. */
import { quality } from '../../lib/quality';
import { EACH, STEPS, STILL, moshSteps, openOrder, reach, type MoshPlan, type Order } from './mosh-plan';
import { FULL, GROUND, SPLATF, SPLATV, STEP, TAKE } from './mosh-shaders';

/** By the site's tier (lite, balanced, full): the most px of the glass (a larger screen's picture is drawn a little coarser), and the most splats. */
const PX = [1.2e6, 2.4e6, 4.2e6], SPLATS = [6000, 12000, 22000];
/** what the splats are coloured by: the picture as it is in the feedback at this moment, s, before the first of them comes up */
export const SNAP = 0.3;

export interface Drawer {
  /** Makes the plan for a page's picture of this size, or keeps the one it has: one step of it a call, false once it is whole. */
  plan(width: number, height: number): boolean;
  /** Takes the two pictures and stands at the first moment. */
  take(from: TexImageSource, to: TexImageSource): void;
  /** Draws the moment `t`, s; never one before the last. */
  at(t: number): void;
  /** what the last moment drew: splats in the air */ readonly air: number;
  lost(): boolean;
  free(): void;
}

export function openDrawer(glass: HTMLCanvasElement): Drawer | null {
  glass.width = glass.height = 1;
  const made = glass.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' });
  if (!made) return null;
  const gl = made, asked = { take: [FULL, TAKE], step: [FULL, STEP], ground: [FULL, GROUND], splat: [SPLATV, SPLATF] } as const;
  type Name = keyof typeof asked;
  // (all asked for at once: the browser makes them beside the page)
  const programs = Object.fromEntries(Object.entries(asked).map(([name, pair]) => {
    const p = gl.createProgram()!;
    pair.forEach((text, i) => { const x = gl.createShader(i ? gl.FRAGMENT_SHADER : gl.VERTEX_SHADER)!; gl.shaderSource(x, text); gl.compileShader(x); gl.attachShader(p, x); });
    gl.linkProgram(p);
    return [name, p];
  })) as Record<Name, WebGLProgram>;
  /** which unit holds which picture */
  const UNITS = { uIs: 0, uTo: 1, uBlocks: 2, uCells: 3, uSnap: 4, uPlan: 5, uMade: 6 } as const;
  type Pic = keyof typeof UNITS;
  type Places = Record<Name, (n: string) => WebGLUniformLocation | null>;
  let at: Places | null = null;
  /** The programs, once they are needed: whatever is wrong with them is said here. */
  function ready(): Places {
    if (at) return at;
    const all = {} as Places;
    for (const [name, p] of Object.entries(programs) as [Name, WebGLProgram][]) {
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(`the break-through's ${name}: ${(gl.getAttachedShaders(p) ?? []).map((s) => gl.getShaderInfoLog(s)).join(' ')} ${gl.getProgramInfoLog(p)}`);
      const known = new Map<string, WebGLUniformLocation | null>();
      gl.useProgram(p);
      all[name] = (n) => { if (!known.has(n)) known.set(n, gl.getUniformLocation(p, n)); return known.get(n)!; };
      for (const [n, unit] of Object.entries(UNITS)) gl.uniform1i(all[name](n), unit);
    }
    return (at = all);
  }

  const held: Partial<Record<Pic, WebGLTexture>> = {};
  function texture(name: Pic, smooth = false, mips = false): WebGLTexture {
    if (held[name]) gl.deleteTexture(held[name]!);
    const x = (held[name] = gl.createTexture()!), f = smooth ? gl.LINEAR : gl.NEAREST;
    gl.activeTexture(gl.TEXTURE0 + UNITS[name]);
    gl.bindTexture(gl.TEXTURE_2D, x);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mips ? gl.LINEAR_MIPMAP_LINEAR : f);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, f);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return x;
  }
  const numbers = (name: Pic, w: number, h: number, data: Float32Array): void => { texture(name); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, w, h, 0, gl.RGBA, gl.FLOAT, data); };
  const upload = (pic: TexImageSource): void => { gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, pic); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); };

  const none = gl.createVertexArray(), some = gl.createVertexArray(), idsAt = gl.createBuffer();
  gl.bindVertexArray(some);
  gl.bindBuffer(gl.ARRAY_BUFFER, idsAt);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribIPointer(0, 1, gl.UNSIGNED_INT, 0, 0);
  gl.vertexAttribDivisor(0, 1);

  let p: MoshPlan | null = null, order: Order | null = null, ids = new Uint32Array(0), pictures: { x: WebGLTexture; f: WebGLFramebuffer }[] = [], is = 0, steps = 0, snapped = false, air = 0, W = 0, H = 0;
  const tier = quality.tier();

  /** the plan in the making, and the size it is for */
  let making: Generator<void, void> | null = null, size = '';
  function plan(width: number, height: number): boolean {
    const s = Math.min(1, Math.sqrt(PX[tier] / (width * height))), w = Math.max(1, Math.round(width * s)), h = Math.max(1, Math.round(height * s));
    if (size !== `${w} ${h}`) { size = `${w} ${h}`; p = null; making = make(w, h); }
    if (making?.next().done) making = null;
    return !!making;
  }
  function* make(w: number, h: number): Generator<void, void> {
    const q = yield* moshSteps(w, h, SPLATS[tier]);
    yield;
    order = openOrder(q);
    ids = new Uint32Array(q.splats);
    gl.bindBuffer(gl.ARRAY_BUFFER, idsAt);
    gl.bufferData(gl.ARRAY_BUFFER, ids.byteLength, gl.DYNAMIC_DRAW);
    numbers('uBlocks', q.bw, q.bh, q.blocks);
    numbers('uCells', q.cw, q.ch, q.cells);
    numbers('uMade', q.cw / 8, q.ch / 8, q.made);
    // (three texels a splat, rows of 1536)
    const across = 1536, down = Math.ceil((q.splats * 3) / across), all = new Float32Array(across * down * 4);
    all.set(q.plan.subarray(0, q.splats * EACH));
    numbers('uPlan', across, down, all);
    p = q;
  }
  /** Each program used once on a glass of one px: a first use can hold a frame, and there it would be seen. */
  function warm(): void {
    const names = ready();
    for (const n of ['uIs', 'uTo', 'uSnap'] as const) { texture(n); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); }
    for (const n of Object.keys(programs) as Name[]) {
      gl.useProgram(programs[n]); gl.uniform2f(names[n]('uSize'), 1, 1); gl.uniform1f(names[n]('uBlock'), 16); gl.uniform1f(names[n]('uDot'), 8);
      gl.bindVertexArray(n === 'splat' ? some : none);
      if (n === 'splat') { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, 1); gl.disable(gl.BLEND); } else gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
  }
  const quick = gl.getExtension('KHR_parallel_shader_compile') as { COMPLETION_STATUS_KHR: number } | null;
  let waits = 0;
  (function look(): void {
    if (gl.isContextLost() || W) return;
    if (quick && waits++ < 200 && !Object.values(programs).every((q) => gl.getProgramParameter(q, quick.COMPLETION_STATUS_KHR))) { setTimeout(look, 40); return; }
    try { warm(); } catch { /* (said again, and met, when it is to play) */ }
  })();

  const paint = (n: Name, to: WebGLFramebuffer | null): void => { gl.useProgram(programs[n]); gl.bindVertexArray(none); gl.bindFramebuffer(gl.FRAMEBUFFER, to); gl.drawArrays(gl.TRIANGLES, 0, 3); };
  const reads = (): void => { gl.activeTexture(gl.TEXTURE0 + UNITS.uIs); gl.bindTexture(gl.TEXTURE_2D, pictures[is].x); };
  return {
    plan,
    get air() { return air; },
    take(from, to) {
      const { width, height } = to as HTMLCanvasElement, names = ready();
      while (plan(width, height)) { /* (what is left of it, now) */ }
      const q = p!;
      W = glass.width = q.w; H = glass.height = q.h;
      for (const n of Object.keys(programs) as Name[]) { gl.useProgram(programs[n]); gl.uniform2f(names[n]('uSize'), W, H); gl.uniform2f(names[n]('uMid'), q.mid[0], q.mid[1]); gl.uniform1f(names[n]('uBlock'), q.block); gl.uniform1f(names[n]('uDot'), q.dot); }
      if (held.uIs) { gl.deleteTexture(held.uIs); delete held.uIs; }
      pictures = [0, 1].map(() => {
        const x = gl.createTexture()!, f = gl.createFramebuffer()!;
        gl.activeTexture(gl.TEXTURE0 + UNITS.uIs); gl.bindTexture(gl.TEXTURE_2D, x);
        for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST);
        gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, W, H);
        gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, x, 0);
        return { x, f };
      });
      gl.viewport(0, 0, W, H);
      gl.disable(gl.BLEND);
      texture('uTo', true); upload(from); paint('take', pictures[0].f);
      texture('uSnap', true, true); gl.texStorage2D(gl.TEXTURE_2D, 1 + Math.floor(Math.log2(Math.max(W, H))), gl.RGBA8, W, H);
      texture('uTo', true, true); upload(to); gl.generateMipmap(gl.TEXTURE_2D);
      is = 0; steps = 0; snapped = false;
      reads();
    },
    at(t) {
      const names = ready();
      gl.disable(gl.BLEND);
      for (const last = Math.floor(Math.min(t, STILL) * STEPS + 1e-4); steps < last; ) {
        gl.useProgram(programs.step);
        gl.uniform1f(names.step('uGone'), reach(steps / STEPS)); gl.uniform1f(names.step('uGo'), reach(++steps / STEPS));
        paint('step', pictures[1 - is].f);
        is = 1 - is;
        if (!snapped && steps / STEPS >= SNAP) { snapped = true; gl.activeTexture(gl.TEXTURE0 + UNITS.uSnap); gl.copyTexSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 0, 0, W, H); gl.generateMipmap(gl.TEXTURE_2D); }
        reads();
      }
      for (const n of ['ground', 'splat'] as const) { gl.useProgram(programs[n]); gl.uniform1f(names[n]('uT'), t); }
      paint('ground', null);
      air = order!.of(t, ids);
      if (!air || !snapped) return;
      gl.bindVertexArray(some);
      gl.bindBuffer(gl.ARRAY_BUFFER, idsAt);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, ids, 0, air);
      gl.useProgram(programs.splat);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, air);
    },
    lost: () => gl.isContextLost(),
    free() { gl.getExtension('WEBGL_lose_context')?.loseContext(); glass.width = glass.height = 1; ids = new Uint32Array(0); p = null; order = null; },
  };
}
