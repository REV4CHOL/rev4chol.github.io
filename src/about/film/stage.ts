/** THE FILM'S STAGE: WORK's train, its god, its clouds and its black hole in one space, seen through one old lens, drawn as the visitor scrolls.
 *
 *  Each picture: the solid things (the building, the city with its moving parts, him, the rails) into one buffer with their depth; the
 *  clouds at half its size; the sky with the hole; one pass that inks the edges and puts them together; then the lens. The machine's
 *  own frame times choose how fine (`GRADES`), down at once and up slowly. Owner, 2026-12-30: "minimize memory use, and ensure it runs
 *  on weaker devices": the buffers are the size of the picture, no larger than the grade says, and all of it goes when the film ends. */
import { partAt } from '../../works/overseer/city-plan';
import { rideAt, ridersOf } from './traffic';
import type { AboutFact } from '../../lib/content';
import { hardwareCeiling, quality, startTier, type Device } from '../../lib/quality';
import type { FilmStage, Mark, OpenStage, Sky } from './contract';
import { paintBacks } from './backs';
import { lightPrograms, openLight } from './holo-light';
import { openLife } from './life/index';
import type { Pieces } from './life/pieces';
import { earAt, eclipseOf, HIS_CLOSE, HIS_FAR, nearestOf, openEars } from './heard';
import { openTurns } from './his-moves';
import { facesFor, paintWords, type PaintedWords } from './painted';
import { CLOUDS, cloudAt, comes, NIGHT, type Place } from './clouds';
import { factPrograms, openFacts } from './facts';
import { FACTS_AT } from './facts-ride';
import { openFraming, swung, type Fit, type Lens } from './framing';
import { crawled, CRAWLS, opensAt, smallScreen } from './tablet';
import { EYES, openGaze } from './gaze';
import { MOST as BREAKS_MOST, TORN, tell } from './breaks';
import { blocksOf, carrierOf, faceBoxes, middles, openRig, swell, turningAt } from './rig';
import * as G from './shaders';
import { FASTF, LONGEST, OPEN, opened, SWEEPF, type Stand } from './shutter';
import { FALL, FLIGHT, HOLE, SIZE, STORY, STREAMS, WALLS_AT, beamsAt, flightAt, goneBy, handheld, inHouse, lapAt, leanOf, lookOf, onHim, pullAt, rolled, shotAt, sideOf, SOFT_ON_HIM, STARTS, type Shot, type V3 } from './story';
import { loadWorld, UNIT, type Picture, type World } from './world';
import { dueAt, everyNth, HELD, middle, ownRate, SLOWED } from './pace';
import { askBear, bearPrograms, inksOf, openBear, openToy, type Bear } from './teddy';
import { openLaps } from './teddy-plan';
import { wholeWalls } from './walls';

/** How fine: the picture's width at the film's own shape, samples a px of a solid's edge, taps of the blur and of the beams, the hole's turning, pictures a second, dust, sparks. */
export const GRADES = [
  { wide: 960, ss: 1, taps: 14, rays: 14, fine: false, fps: 30, dust: 60, sparks: 70 },
  { wide: 1280, ss: 1, taps: 20, rays: 22, fine: false, fps: 60, dust: 100, sparks: 120 },
  { wide: 1600, ss: 1, taps: 26, rays: 30, fine: true, fps: 60, dust: 140, sparks: 200 },
  { wide: 1600, ss: 2, taps: 32, rays: 36, fine: true, fps: 60, dust: 170, sparks: 300 },
  { wide: 1920, ss: 2, taps: 40, rays: 40, fine: true, fps: 60, dust: 170, sparks: 420 },
  { wide: 2560, ss: 2, taps: 44, rays: 40, fine: true, fps: 60, dust: 170, sparks: 420 },
] as const;
const OPENS = [0, 1, 4] as const;
/** what a grade costs beside another, as measured on the weakest graphics at hand (2026-12-30) */
const COST = [0.16, 0.22, 0.31, 0.67, 1, 1.7] as const;
/** The film's shape, and the lens: the tangent of half the height it sees (24 mm on a full frame, cut to that shape). */
const SHAPE = 16 / 9, TALL = (18 / 24) / SHAPE;
/** The painting was made at this many px a unit of the lens: every width given in px is of that picture. */
const PAINTED = 1280;
const NEAR = 2, FAR = 6000;
/** One turn of the hole's disc, s, as on WORK. */
const TURN = 160;
/** the clouds go slowly the other way, at this part of the train's speed */
const WIND = 0.06; // (it slows the TIME: put on the angle, which starts again at every round, it threw all the clouds back at once)
/** rows of the bones' table: the rails, him, the city */
const B_GOD = 1, B_CITY = 60, B_ROWS = 124;

/* ---- the palettes: the city's nine, the rails' five, their edge, the clouds' two (scripts/overseer) */
const PAL = `060606 05080f 080d18 0c1422 111c2e 17263c 1e314b 28405d 375374 4d6b8c 7088a4 a4b6c8|060606 040a12 06111d 08192a 0a2338 0d2f49 123d5b 1a4e70 286489 427fa2 6ea3be b0d0de|060606 07090f 0d111a 141a26 1d2534 283244 354156 47546b 5d6b83 78869c 9ca8b8 ccd4dc|060606 0c0f16 171c26 252c39 353e4d 475162 5b6678 727e90 8b97a7 a6b0bd c5ccd4 e8ecef|060606 141c00 233000 3a4d00 4f6800 6c8c00 93c400 a9dc00 c8ff00 d6ff4a efffa6 fbffe6|060606 1e0410 3a081a 5c0c28 8a1238 b01a44 d8285a ff2e63 ff5c85 ff8fa9 ffc6d4 ffeef2|060606 1a1004 3a2408 63400c 8f5f12 bb811a dfa32a f7c145 ffd566 ffe592 fff2c4 fffbe8|060606 1a1004 3a2408 63400c 8f5f12 bb811a dfa32a f7c145 ffd566 ffe592 fff2c4 fffbe8|060606 04070d 060a13 080f1b 0b1524 0e1c30 13253d 1a304c 24405f 335475 4e7294 86a4bd|060606 0a0a14 0f0e2b 17164a 221f6b 352f8f 5147b0 7665d6 9a86f0 bba9fb d9cbff f1ebff|060606 08080f 0a0a14 0c0b1e 0f0e2b 12103a 17164a 201d66 2c2683 3a329a 4f45b4 7665d6|060606 05050f 0a0838 0e0a50 150e7e 1c14b0 2418ff 4a40ff 6f66ff 9a94ff c4c0ff f1ebff|060606 1c1c2a 34344a 565670 6e6e86 84849a 9c9cab b0b0ba c6c6c6 d8d8d2 edede6 ffffff|060606 141c00 233000 3a4d00 4f6800 6c8c00 93c400 a9dc00 c8ff00 d6ff4a efffa6 fbffe6|3b3370 5c4d9e 8a73e6 b79cff e0d5ff fffaff|0f1b56 1e388e 3761c0 6092e2 91bdf5 bfddfe e2f2ff ffffff|1c1a5c 3d3b98 6768d0 929aed b7c3fa d6e0fe edf3ff ffffff`;
function palette(): Uint8Array {
  const rows = PAL.split('|'), px = new Uint8Array(12 * rows.length * 4).fill(255);
  rows.forEach((row, y) => row.split(' ').forEach((c, x) => { for (let i = 0; i < 3; i++) px[(y * 12 + x) * 4 + i] = parseInt(c.slice(i * 2, i * 2 + 2), 16); }));
  return px;
}
/** how much softer outer space is where all that stands before it is in deep focus, px of the painted width */
const SPACE_SOFT = 1.2;
const LAMPS = [353, 376, 0.28, 0, 201, 188, 0.19, 0, 283, 476, 0.17, 0, -70, 269, 0.14, 0, 143, 528, 0.12, 0, -24, 466, 0.1, 0];

type Vec = number[];
const add = (a: ArrayLike<number>, b: ArrayLike<number>, k = 1): Vec => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const dot = (a: ArrayLike<number>, b: ArrayLike<number>): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: Vec, b: Vec): Vec => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a: Vec): Vec => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const clamp = (v: number, a = 0, b = 1): number => Math.min(b, Math.max(a, v)), ease = (t: number): number => { const q = clamp(t); return q * q * (3 - 2 * q); };

/** each thing a program is told: a picture keeps its own place on the card, a number is told again only when it changed */
interface Told { name: string; at: WebGLUniformLocation; type: number; many: boolean; unit: number; last: number }
interface Program { p: WebGLProgram; u: Told[] }
interface Target { f: WebGLFramebuffer; t: WebGLTexture[]; w: number; h: number }
type Values = Record<string, number | ArrayLike<number> | WebGLTexture>;

export const openStage: OpenStage = async (canvas, { calm, words, facts, tablet = false, pictured }) => {
  const made = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' });
  if (!made) throw new Error('no WebGL2');
  // (a film that cannot open leaves nothing on the card for the page that is put up instead)
  try { return await build(made, canvas, calm, words, facts, tablet, pictured); } catch (e) { made.getExtension('WEBGL_lose_context')?.loseContext(); throw e; }
};

/** IT IS MADE IN STEPS, with a moment for the loading screen between them: in one go the page stood still for up to a tenth of a second, half a second on a slow laptop. */
const breath = (): Promise<void> => new Promise((r) => setTimeout(r));

async function build(gl: WebGL2RenderingContext, canvas: HTMLCanvasElement, calm: boolean, words?: PaintedWords, facts?: readonly AboutFact[], tablet = false, pictured?: () => void): Promise<FilmStage> {
  // (light is kept in 4 bytes a px where a browser can draw into that; one that has half floats only, as some tablets' may, keeps it in 8)
  const slim = !!gl.getExtension('EXT_color_buffer_float');
  if (!slim && !gl.getExtension('EXT_color_buffer_half_float')) throw new Error('no float buffers');
  if ((gl.getParameter(gl.MAX_TEXTURE_SIZE) as number) < 8192) throw new Error('its pictures are too large for this card');
  const quick = gl.getExtension('KHR_parallel_shader_compile') as { COMPLETION_STATUS_KHR: number } | null;
  const clockOf = gl.getExtension('EXT_disjoint_timer_query_webgl2') as { TIME_ELAPSED_EXT: number; GPU_DISJOINT_EXT: number } | null;

  /* ---------------------------------------------------------------- the programs: all asked for at once, waited for without holding the page */
  const bearComes = askBear();
  const asked = Object.entries({
    ...bearPrograms,
    ...(facts?.length ? factPrograms : null),
    ...lightPrograms,
    house: [G.solidV(true), G.HOUSEF], wallFar: [G.WALLV, G.FARF], cityFar: [G.solidV(false), G.CUTF(true)], railFar: [G.solidV(false), G.CUTF(false)], godFar: [G.GODV, G.FARF], city: [G.solidV(false), G.CITYF], rail: [G.solidV(false), G.RAILF], god: [G.GODV, G.GODF], cloud: [G.CLOUDV, G.CLOUDF], mist: [G.QUAD, G.MISTF], sky: [G.QUAD, G.SKYF], disc: [G.QUAD, G.DISCF], halo: [G.QUAD, G.HALOF], ink: [G.QUAD, G.INKF],
    half: [G.QUAD, G.HALFF], most: [G.QUAD, G.MOSTF], blur: [G.QUAD, G.BLURF], settle: [G.QUAD, G.SETTLEF], fast: [G.QUAD, FASTF], sweep: [G.QUAD, SWEEPF], bright: [G.QUAD, G.BRIGHTF], gauss: [G.QUAD, G.GAUSSF], free: [G.QUAD, G.FREEF], ray: [G.QUAD, G.RAYF], dust: [G.DUSTV, G.DUSTF], final: [G.QUAD, G.finalF()], finalTorn: [G.QUAD, G.finalF(TORN)], walls: [G.QUAD, G.wallsF(TORN)],
  }).map(([name, sources]) => {
    const p = gl.createProgram()!, made_ = sources.map((s, i) => { const q = gl.createShader(i ? gl.FRAGMENT_SHADER : gl.VERTEX_SHADER)!; gl.shaderSource(q, s); gl.compileShader(q); gl.attachShader(p, q); return q; });
    gl.linkProgram(p);
    return { name, p, shaders: made_ };
  });
  const [world, painted]: [World, ReturnType<typeof paintWords> | null] = await Promise.all([loadWorld(), words ? facesFor(words) : null]).then(async ([w]) => { pictured?.(); await breath(); return [w, words ? paintWords(w.head, words) : null]; }), { head } = world;
  if (quick) for (let i = 0; i < 600 && !asked.every(({ p }) => gl.isContextLost() || gl.getProgramParameter(p, quick.COMPLETION_STATUS_KHR)); i++) await new Promise((r) => setTimeout(r, 30));
  const P = {} as Record<string, Program>;
  for (const { name, p, shaders } of asked) {
    if (!gl.getProgramParameter(p, gl.LINK_STATUS) && (name in factPrograms || name in bearPrograms)) continue; // (the film goes on without it)
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(`the film's ${name}: ${shaders.map((s) => gl.getShaderInfoLog(s)).join(' ')} ${gl.getProgramInfoLog(p)}`);
    shaders.forEach((s) => gl.deleteShader(s));
    const u: Told[] = [];
    let unit = 0;
    gl.useProgram(p);
    for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) as number; i < n; i++) {
      const q = gl.getActiveUniform(p, i)!, at = gl.getUniformLocation(p, q.name)!, pic = q.type === gl.SAMPLER_2D || q.type === gl.SAMPLER_CUBE;
      if (pic) gl.uniform1i(at, unit);
      u.push({ name: q.name.replace('[0]', ''), at, type: q.type, many: q.size > 1, unit: pic ? unit++ : -1, last: NaN });
    }
    P[name] = { p, u };
  }
  function set(P_: Program, values: Values): void {
    gl.useProgram(P_.p);
    for (const q of P_.u) {
      const v = values[q.name];
      if (v === undefined) continue;
      const n = v as number, list = v as Float32List;
      switch (q.type) {
        case gl.SAMPLER_2D: case gl.SAMPLER_CUBE: gl.activeTexture(gl.TEXTURE0 + q.unit); gl.bindTexture(q.type === gl.SAMPLER_CUBE ? gl.TEXTURE_CUBE_MAP : gl.TEXTURE_2D, v as WebGLTexture); break;
        case gl.FLOAT: if (q.many) gl.uniform1fv(q.at, list); else if (n !== q.last) { gl.uniform1f(q.at, n); q.last = n; } break;
        case gl.INT: if (n !== q.last) { gl.uniform1i(q.at, n); q.last = n; } break;
        case gl.FLOAT_VEC2: gl.uniform2fv(q.at, list); break;
        case gl.FLOAT_VEC3: gl.uniform3fv(q.at, list); break;
        case gl.FLOAT_VEC4: gl.uniform4fv(q.at, list); break;
        case gl.FLOAT_MAT3: gl.uniformMatrix3fv(q.at, false, list); break;
        case gl.FLOAT_MAT4: gl.uniformMatrix4fv(q.at, false, list); break;
      }
    }
  }

  /* ---------------------------------------------------------------- pictures and buffers */
  type Format = [inside: number, format: number, type: number];
  const RGBA: Format = [gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE], PAIR: Format = [gl.RG8, gl.RG, gl.UNSIGNED_BYTE], ONE: Format = [gl.R8, gl.RED, gl.UNSIGNED_BYTE], HALF: Format = [gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT], TWO: Format = [gl.RG16F, gl.RG, gl.HALF_FLOAT], LIGHT: Format = slim ? [gl.R11F_G11F_B10F, gl.RGB, gl.HALF_FLOAT] : HALF, FULL: Format = [gl.RGBA32F, gl.RGBA, gl.FLOAT], DEPTH: Format = [gl.DEPTH_COMPONENT24, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT];
  function texture(w: number, h: number, data: ArrayBufferView | ImageBitmap | HTMLCanvasElement | null, [inside, format, type]: Format = RGBA, smooth = false): WebGLTexture {
    const t = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    if (data instanceof ImageBitmap || data instanceof HTMLCanvasElement) gl.texImage2D(gl.TEXTURE_2D, 0, inside, format, type, data); else gl.texImage2D(gl.TEXTURE_2D, 0, inside, w, h, 0, format, type, data);
    for (const p of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, p, smooth ? gl.LINEAR : gl.NEAREST);
    for (const p of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, p, gl.CLAMP_TO_EDGE);
    return t;
  }
  const targets: Target[] = [];
  function target(w: number, h: number, ...formats: Format[]): Target {
    const f = gl.createFramebuffer()!, t: WebGLTexture[] = [], colours: number[] = [];
    w = Math.max(1, Math.ceil(w)); h = Math.max(1, Math.ceil(h));
    for (const m of formats) {
      const deep = m === DEPTH, at = deep ? gl.DEPTH_ATTACHMENT : gl.COLOR_ATTACHMENT0 + colours.length, q = texture(w, h, null, m, m === HALF || m === LIGHT);
      if (!deep) colours.push(at);
      gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, at, gl.TEXTURE_2D, q, 0); t.push(q);
    }
    gl.drawBuffers(colours);
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE && !gl.isContextLost()) throw new Error('a buffer of the film is not whole');
    const made_ = { f, t, w, h };
    targets.push(made_);
    return made_;
  }
  function let_go(): void { for (const q of targets.splice(0)) { gl.deleteFramebuffer(q.f); q.t.forEach((t) => gl.deleteTexture(t)); } }

  /* ---------------------------------------------------------------- the meshes */
  const buffer = (data: ArrayBufferView, kind: number = gl.ARRAY_BUFFER, use: number = gl.STATIC_DRAW): WebGLBuffer => { const b = gl.createBuffer()!; gl.bindBuffer(kind, b); gl.bufferData(kind, data, use); return b; };
  const most = Math.max(4096, painted?.pieces.quads ?? 0, ...Object.values(head.meshes).map((m) => m.quads)), quads = new Uint16Array(most * 6);
  for (let i = 0; i < most; i++) quads.set([i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3], i * 6);
  gl.bindVertexArray(null);
  const quadsAt = buffer(quads, gl.ELEMENT_ARRAY_BUFFER);
  /** Where the picture of each face lies on its sheet, told to the shader in the place where a turning thing keeps its size: a px that looks at four
   *  dots of it never looks past its edge, into the picture beside it. */
  function own(N: Int8Array, T: Float32Array, A: Float32Array, quads: number): void {
    for (let q = 0; q < quads; q++) {
      if (N[q * 16 + 3] & 3) continue;
      const o = q * 8, x = Math.floor(Math.min(T[o], T[o + 2], T[o + 4])), y = Math.floor(Math.min(T[o + 1], T[o + 3], T[o + 5])), w = Math.ceil(Math.max(T[o], T[o + 2], T[o + 4])) - x, h = Math.ceil(Math.max(T[o + 1], T[o + 3], T[o + 5])) - y;
      if (w > 2047 || h > 2047 || w < 1 || h < 1) continue;
      for (let v = q * 12; v < q * 12 + 12; v += 3) { A[v] = x * 2048 + w; A[v + 1] = y * 2048 + h; }
    }
  }
  { const m = head.meshes.tower; own(new Int8Array(world.data, m.N, m.vertices * 4), new Float32Array(world.data, m.T, m.vertices * 2), new Float32Array(world.data, m.A!, m.vertices * 3), m.vertices / 4); }
  const meshes = Object.fromEntries(Object.entries(head.meshes).map(([name, m]) => {
    const a = gl.createVertexArray()!, n = m.vertices;
    gl.bindVertexArray(a);
    const part = (i: number, size: number, type: number, at: number | undefined, bytes: number, whole = false, small = false): void => { if (at === undefined) return; buffer(new Uint8Array(world.data, at, n * bytes)); gl.enableVertexAttribArray(i); if (whole) gl.vertexAttribIPointer(i, size, type, 0, 0); else gl.vertexAttribPointer(i, size, type, small, 0, 0); };
    part(0, 3, gl.FLOAT, m.P, 12); part(1, 4, gl.BYTE, m.N, 4, false, true); part(2, 2, gl.FLOAT, m.T, 8); part(3, 3, gl.FLOAT, m.A, 12); part(4, 2, gl.UNSIGNED_SHORT, m.B, 4, true);
    if (m.I === undefined) gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, quadsAt); else buffer(new Uint8Array(world.data, m.I, m.indices! * 2), gl.ELEMENT_ARRAY_BUFFER);
    return [name, { a, count: m.indices ?? m.quads * 6, solid: (m.solid ?? m.quads) * 6 }];
  })) as Record<keyof typeof head.meshes, { a: WebGLVertexArrayObject; count: number; solid: number }>;
  /** the building's walls and floors that have no hole in them (walls.ts), for the first look at how far things are */
  const wallsA = gl.createVertexArray()!, whole = wholeWalls(head.meshes.tower.quads), wallsN = whole.length * 6;
  { const at = new Uint16Array(wallsN); whole.forEach((q, i) => at.set([q * 4, q * 4 + 1, q * 4 + 2, q * 4, q * 4 + 2, q * 4 + 3], i * 6)); gl.bindVertexArray(wallsA); buffer(new Float32Array(world.data, head.meshes.tower.P, head.meshes.tower.vertices * 3)); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0); buffer(at, gl.ELEMENT_ARRAY_BUFFER); gl.bindVertexArray(null); }
  /** his blocks, and what moves them: each corner carries the middle of its block */
  const body = blocksOf(new Float32Array(world.data, head.meshes.god.P, head.meshes.god.vertices * 3), new Uint16Array(world.data, head.meshes.god.B, head.meshes.god.vertices * 2), head.god.names.length), rig = openRig(head.god.names, body.mids);
  gl.bindVertexArray(meshes.god.a); buffer(middles(body.blocks)); gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 4, gl.FLOAT, false, 0, 0); gl.bindVertexArray(null);
  /** Pieces that are not baked: the words, painted once, and what lives in the rooms, written over twelve times a second. The house's own five
   *  attributes, the first `n` quads of them. */
  function loose(p: Pieces, use: number): { a: WebGLVertexArrayObject; write(n: number): void } {
    const a = gl.createVertexArray()!;
    gl.bindVertexArray(a);
    own(p.N, p.T, p.A, p.quads);
    const parts = ([[p.P, 3, gl.FLOAT], [p.N, 4, gl.BYTE], [p.T, 2, gl.FLOAT], [p.A, 3, gl.FLOAT], [p.B, 2, gl.UNSIGNED_SHORT]] as const).map(([data, size, type], i) => {
      const b = buffer(data, gl.ARRAY_BUFFER, use);
      gl.enableVertexAttribArray(i);
      if (i === 4) gl.vertexAttribIPointer(i, size, type, 0, 0); else gl.vertexAttribPointer(i, size, type, i === 1, 0, 0);
      return { b, data, size };
    });
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, quadsAt);
    gl.bindVertexArray(null);
    return { a, write(n) { own(p.N, p.T, p.A, n); for (const q of parts) { gl.bindBuffer(gl.ARRAY_BUFFER, q.b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, q.data, 0, n * 4 * q.size); } } };
  }
  await breath();
  /** what is written on the building, painted once from the site's own files */
  const sign = painted && { ...loose(painted.pieces, gl.STATIC_DRAW), sheet: texture(0, 0, painted.sheet, RGBA, true), solid: painted.solid * 6, behind: painted.behind * 6, count: painted.pieces.quads * 6 };
  await breath();
  /** its two walls without rooms, which only a camera that is held sees */
  const rear = paintBacks(head), back = { ...loose(rear.pieces, gl.DYNAMIC_DRAW), sheet: texture(0, 0, rear.sheet) };
  await breath();
  // (the card has both: the page's own copies go)
  for (const c of [painted?.sheet, rear.sheet]) if (c) c.width = c.height = 0;
  /** everybody in its rooms and on its roof */
  const life = openLife(head, world.pictures.life, painted?.tops), living = loose(life.pieces, gl.DYNAMIC_DRAW);
  const empty = gl.createVertexArray()!;
  const poses = new Int16Array(world.data.slice(head.poses, head.poses + (head.bones.length - head.plates.length) * 64 * 12 * 2)), riders = ridersOf(poses, UNIT);
  const holeSize = [world.pictures.hole.width, world.pictures.hole.height], size = head.vis.size, sheets = {} as Record<Picture, WebGLTexture>;
  // (the large ones: one at a time)
  for (const [n, b] of Object.entries(world.pictures) as [Picture, ImageBitmap][]) { await breath(); sheets[n] = texture(0, 0, b, n === 'city' || n === 'track' ? PAIR : RGBA, n === 'tower' || n === 'clouds'); b.close(); }
  await breath();
  gl.bindTexture(gl.TEXTURE_2D, sheets.clouds); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAX_LEVEL, 4); gl.generateMipmap(gl.TEXTURE_2D);
  const shadow = texture(size[0], size[1], new Uint8Array(world.data, head.vis.at, size[0] * size[1] * 4), RGBA, true), cells = texture(head.cells.size[0], head.cells.size[1], new Uint8Array(world.data, head.cells.at, head.cells.size[0] * head.cells.size[1] * 4)), pal = texture(12, 17, palette());
  gl.bindTexture(gl.TEXTURE_2D, shadow); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
  const bones = new Float32Array(B_ROWS * 12), bonesT = texture(3, B_ROWS, bones, FULL);
  // the mist of the sky, once
  const mist = gl.createTexture()!, MIST = 256;
  gl.bindTexture(gl.TEXTURE_CUBE_MAP, mist); gl.texStorage2D(gl.TEXTURE_CUBE_MAP, 1, gl.RGBA8, MIST, MIST); gl.texParameteri(gl.TEXTURE_CUBE_MAP, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  { const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.viewport(0, 0, MIST, MIST); gl.bindVertexArray(empty); for (let i = 0; i < 6; i++) { gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_CUBE_MAP_POSITIVE_X + i, mist, 0); set(P.mist, { uSide: i }); gl.drawArrays(gl.TRIANGLES, 0, 3); } gl.deleteFramebuffer(f); }
  // the clouds, one quad drawn many times
  const EACH = 15, sky = new Float32Array(CLOUDS.length * EACH), order = CLOUDS.map((_, i) => i), where: Place[] = CLOUDS.map(() => [0, 0, 0]), deep = new Float32Array(CLOUDS.length), cloudsA = gl.createVertexArray()!;
  gl.bindVertexArray(cloudsA);
  const cloudsB = buffer(sky, gl.ARRAY_BUFFER, gl.DYNAMIC_DRAW);
  [[3, 0], [2, 3], [4, 5], [4, 9], [2, 13]].forEach(([n, at], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, EACH * 4, at * 4); gl.vertexAttribDivisor(i, 1); });
  gl.bindVertexArray(null);

  /** THE FACTS as letters out of the hole (facts.ts). Whatever keeps them from being made, the film goes on, and the page says them in plain text. */
  const fx = facts?.length && Object.keys(factPrograms).every((name) => P[name]) ? await openFacts({ gl, set: (name, v) => set(P[name], v), table: (rows, data) => texture(4, rows, data, FULL), cells: (w, h, px) => texture(w, h, px), smooth: (c) => texture(0, 0, c, RGBA, true) }, facts).catch((e: unknown) => { console.warn('[revachol] the facts stand in plain text', e); return null; }) : null;

  /** THE BEAR on the god's metal head (teddy.ts), once his pictures are here: the film never waits for him. And the little cube he bats at: one of the god's own,
   *  on a bone past his last */
  let bear: Bear | null = null, toy: WebGLVertexArrayObject | null = null;
  const TOY = B_GOD + head.god.names.length;

  /* ---------------------------------------------------------------- where things are */
  const { ring } = head, fr0 = head.fr, base0 = head.base;
  /** THE TRAIN TRULY GOES ROUND HIM: its own three ways and its foot, where they are now; he, the hole, the rails and the clouds stay where they are */
  let fr = fr0, base = base0;
  const about = (v: ArrayLike<number>, a: number): Vec => { const u = ring.up, c = Math.cos(a), s = Math.sin(a), k = dot(u, v) * (1 - c), w = cross([...u], [v[0], v[1], v[2]]); return [v[0] * c + w[0] * s + u[0] * k, v[1] * c + w[1] * s + u[1] * k, v[2] * c + w[2] * s + u[2] * k]; };
  const spot = (p: ArrayLike<number>, a: number): Vec => add(ring.c, about(add(p, ring.c, -1), a));
  /** which way round is forwards */
  const FORTH = dot(cross([...ring.up], add(base0, ring.c, -1)), fr0.ahead) > 0 ? 1 : -1;
  let ridden = 0;
  /** the hole's light, a place in the world; it comes to the train from the same side of the sky all the way round */
  const SUN: Vec = [300, 550, 130], homeM = new Float32Array(16);
  const STILL = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]), rideM = STILL.slice(), SIGN_A = inHouse([108, 324, 566]), SIGN_B = inHouse([108, -36, 566]), SIGN_OUT = inHouse([95.5, 0, 0])[2];
  function ride(a: number): void { ridden = a * FORTH; fr = { ahead: about(fr0.ahead, ridden), up: about(fr0.up, ridden), out: about(fr0.out, ridden) }; base = spot(base0, ridden); [[1, 0, 0], [0, 1, 0], [0, 0, 1]].forEach((v, i) => rideM.set(about(v, ridden), i * 4)); rideM.set(spot([0, 0, 0], ridden), 12); [[1, 0, 0], [0, 1, 0], [0, 0, 1]].forEach((v, i) => homeM.set(about(v, -ridden), i * 4)); homeM.set(spot([0, 0, 0], -ridden), 12); homeM[15] = 1; }
  /** a place of the train's in the world's dots, and a direction */
  const way = (d: V3 | Vec): Vec => [0, 1, 2].map((i) => fr.ahead[i] * d[0] + fr.up[i] * d[1] + fr.out[i] * d[2]);
  const there = (p: V3 | Vec): Vec => add(base, way(p));
  const holeDir = norm(way(HOLE));
  /** the photo's foot floats over the roof; what throws it, and what throws the words */
  const roof = inHouse([10, 244, 518]), FACE: V3 = [roof[0], roof[1] + 72 * Math.SQRT1_2 * SIZE * 1.42, roof[2]], THROWS_FACE = inHouse([10, 262, 518]), THROWS_SIGNAL = inHouse([40, 40, 540]);
  /** the camera's own three ways: the train's while it rides, the world's while it is held */
  let lensed = fr0, turnedBy = 0;
  const lens = (a: number): void => { const r = a * FORTH; turnedBy = (a * 180) / Math.PI; lensed = { ahead: about(fr0.ahead, r), up: about(fr0.up, r), out: about(fr0.out, r) }; };
  const seen = (d: V3 | Vec): Vec => [0, 1, 2].map((i) => lensed.ahead[i] * d[0] + lensed.up[i] * d[1] + lensed.out[i] * d[2]);
  const basis = (s: Pick<Shot, 'yaw' | 'pitch' | 'lean'>, by = 0): { fwd: Vec; right: Vec; up: Vec } => { const fwd = norm(seen(lookOf(s.yaw, s.pitch))), flat = norm(cross(fwd, fr.up)), [right, up] = rolled(flat, cross(flat, fwd), by - s.lean * leanOf(s.yaw, s.pitch, turnedBy)) as [Vec, Vec]; return { fwd, right, up }; };
  /** the ray through a place of the film's own frame, 0..1 */
  const through = (s: Shot, x: number, y: number): Vec => { const b = basis(s); return norm(add(add(b.fwd, b.right, (x * 2 - 1) * TALL * SHAPE), b.up, (1 - y * 2) * TALL)); };
  const last = STORY[9], CROWN = head.god.names.indexOf('crown');
  /** what stands in the sky, by the way the train looks at it when it has ridden so far: along, up, out */
  const inSky = (lap: number, d: V3): Vec => { ride((lap * Math.PI) / 180); const v = norm(way(d)); ride(0); return v; };
  const UNIVERSE: Values = {
    uCloudA: inSky(196, [0.62, 0.42, -0.72]), uCloudB: inSky(150, [0.9, 0.3, -0.25]),
    uFar: [[196, 0.12, 0.50, -0.86, 0.060], [196, 0.52, 0.52, -0.68, 0.034], [238, 0.7, 0.18, 0.62, 0.05], [130, 0.95, 0.34, 0.12, 0.045], [262, 0.92, 0.36, -0.3, 0.06]].flatMap(([lap, a, u, o, k]) => [...inSky(lap, [a, u, o]), k]),
    uWorldAt: [...inSky(196, [0.70, 0.36, -0.50]), 0.066],
  };
  function row(at: number, x: ArrayLike<number>, y: ArrayLike<number>, z: ArrayLike<number>, p: ArrayLike<number>): void { for (let r = 0; r < 3; r++) { bones[at * 12 + r * 4] = x[r]; bones[at * 12 + r * 4 + 1] = y[r]; bones[at * 12 + r * 4 + 2] = z[r]; bones[at * 12 + r * 4 + 3] = p[r]; } }
  const part = new Float32Array(12), X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1], plates = head.plates.length;
  await breath();
  /** HIS EYES look about in the universe, never at the train (gaze.ts), and each rides on the block of his that carries it; the last quad is the metal
   *  head's grille (its lamps and slits), which looks nowhere and rides with the great lens above it */
  const far = UNIVERSE.uFar as number[], gaze = openGaze([UNIVERSE.uCloudA as Vec, UNIVERSE.uCloudB as Vec, ...[0, 1, 2, 3, 4].map((i) => far.slice(i * 4, i * 4 + 3)), (UNIVERSE.uWorldAt as number[]).slice(0, 3), holeDir]), eyesT = texture(gaze.w, gaze.h, gaze.px), eyed = loose(gaze.pieces, gl.DYNAMIC_DRAW);
  const his = new Float32Array(world.data, head.meshes.god.P, head.meshes.god.vertices * 3), restP = gaze.pieces.P.slice(), GRILLE = 16, facing = [...EYES.map((e) => e.n), EYES[GRILLE].n], carriers = EYES.map((e) => body.blocks[carrierOf(e.at, e.n, his)]);
  carriers.push(carriers[GRILLE]);
  const trainAt = (t: number): Vec => (calm ? base : spot(base0, ((lapAt(t) * Math.PI) / 180) * FORTH)), follows = (t: number): V3 => gaze.follow(t, trainAt);
  function openEyes(t: number): void {
    const news = gaze.tick(t, trainAt, calm), { P: at, N } = gaze.pieces;
    if (news.length) {
      gl.bindTexture(gl.TEXTURE_2D, eyesT); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_ROW_LENGTH, gaze.w);
      for (const i of news) { const q = gaze.rects[i]; gl.texSubImage2D(gl.TEXTURE_2D, 0, q.x, q.y, q.w, q.h, gl.RGBA, gl.UNSIGNED_BYTE, gaze.px, (q.y * gaze.w + q.x) * 4); }
      gl.pixelStorei(gl.UNPACK_ROW_LENGTH, 0);
    }
    carriers.forEach((b, i) => {
      const m = rig.moves[b.bone], k = 1 + swell(b, rig.fronts), n = facing[i];
      for (let v = i * 4; v < i * 4 + 4; v++) for (let c = 0; c < 3; c++) {
        let sum = m[c * 4 + 3];
        for (let d = 0; d < 3; d++) sum += m[c * 4 + d] * (b.mid[d] + (restP[v * 3 + d] - b.mid[d]) * k);
        at[v * 3 + c] = sum; N[v * 4 + c] = Math.round((m[c * 4] * n[0] + m[c * 4 + 1] * n[1] + m[c * 4 + 2] * n[2]) * 127);
      }
    });
    eyed.write(gaze.pieces.quads);
  }
  const round = new Float64Array(12), local = new Float64Array(12);
  function pose(t: number): void {
    // (the rails lie still: it is the train that goes)
    row(0, X, Y, Z, [0, 0, 0]);
    // him (rig.ts)
    rig.pose(t, follows, calm);
    rig.moves.forEach((m, i) => bones.set(m, (B_GOD + i) * 12));
    openEyes(t);
    // the city: the plates, then what moves on them
    // (sixty things, sixty times a second: worked out in place, nothing made anew for the page to clear away)
    for (let i = 0; i < 4; i++) for (let r = 0; r < 3; r++) round[r * 4 + i] = rideM[i * 4 + r];
    for (let i = 0; i < plates; i++) { const q = head.plates[i]; for (let r = 0; r < 3; r++) { local[r * 4] = q[r]; local[r * 4 + 1] = q[3 + r]; local[r * 4 + 2] = q[6 + r]; local[r * 4 + 3] = q[9 + r]; } ridesAt(B_CITY + i); }
    for (let i = plates; i < head.bones.length; i++) {
      const q = head.plates[head.bones[i]], rider = riders[i - plates];
      // (the trams and the boats have ways of their own here)
      if (rider) { rideAt(rider, t, head.plates, local); ridesAt(B_CITY + i); continue; }
      partAt(poses, i - plates, t, part, 0);
      for (let c = 0; c < 4; c++) { const m = c < 3 ? 1 : 1 / 0.4, a = part[c] * m, b = part[4 + c] * m, d = part[8 + c] * m; for (let r = 0; r < 3; r++) local[r * 4 + c] = q[r] * a + q[3 + r] * b + q[6 + r] * d + (c < 3 ? 0 : q[9 + r] - fr0.up[r] * head.low[i]); }
      ridesAt(B_CITY + i);
    }
  }
  /** a thing's own place, as the train has it, put where the train is now */
  function ridesAt(at: number): void { for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) bones[at * 12 + r * 4 + c] = round[r * 4] * local[c] + round[r * 4 + 1] * local[4 + c] + round[r * 4 + 2] * local[8 + c] + (c < 3 ? 0 : round[r * 4 + 3]); }

  /* ---------------------------------------------------------------- the picture's size, by the grade */
  // (graphics that are part of the processor open two steps lower, whatever the rest of the machine is)
  const named = gl.getExtension('WEBGL_debug_renderer_info'), chip = named ? String(gl.getParameter(named.UNMASKED_RENDERER_WEBGL)) : undefined;
  let grade: number = OPENS[Math.min(quality.tier(), startTier({ coarse: false, gpu: chip }))], ceiling: number = GRADES.length - 1, W = 0, H = 0, focal = 0, composed = 0, cssK = 1, boxW = 1, boxH = 1, B!: Record<'hi' | 'cloud' | 'sky' | 'pic' | 'half' | 'most' | 'blur' | 'out' | 'q0' | 'q1' | 'q2' | 'e0' | 'e1' | 's0' | 's1' | 'k0' | 'k1' | 'r0' | 'r1', Target>;
  const phone = tablet && smallScreen();
  if (tablet) ({ grade, ceiling } = opensAt(quality.tier(), hardwareCeiling(navigator as unknown as Device) < 2, chip, phone));
  /** the lens as a tablet's window has it (framing.ts); a PC's is as composed */
  const framing = openFraming(calm);
  let fit: Lens | null = null;
  // (for the checks: `film-grade` holds a grade, `film-open` only opens at it)
  const pinned = /[?&]film-grade=(\d)/.exec(location.search), asked_ = pinned ?? /[?&]film-open=(\d)/.exec(location.search);
  if (asked_) grade = Math.min(ceiling, +asked_[1]);
  if (pinned) ceiling = grade;
  let place = 0, bound = 0, leaping: Shot | null = null, leapt: Fit | null = null, flying = -1, clock = STARTS, skyKey = '';
  /** px of the picture a CSS px takes at a grade: never more than the screen has. (A tablet's grade is the px of its window's short side: as many of them
   *  upright as on its side, so that a turn changes nothing of the load; a phone's of its SCREEN's: on its side the browser's bars leave a window so low that
   *  its rows alone would ask for half as many px again) */
  const finer = (g: number): number => Math.min(window.devicePixelRatio || 1, GRADES[g].wide / SHAPE / (phone ? Math.min(screen.width, screen.height) : tablet ? Math.min(boxW, boxH) : 2 * TALL * composed), 4096 / boxW);
  /** Sets the picture's size; true when it is another than before (the canvas is then empty). */
  function measure(): boolean {
    boxW = Math.max(1, canvas.clientWidth); boxH = Math.max(1, canvas.clientHeight);
    // (on the way into the hole the bars open: the picture grows, what it shows keeps its size)
    if (flying < 0 || !composed) composed = boxH / 2 / TALL;
    const g = GRADES[grade], k = finer(grade);
    const w = Math.max(64, Math.round(boxW * k)), h = Math.max(32, Math.round(boxH * k));
    cssK = w / boxW;
    if (B && w === W && h === H && B.hi.w === w * g.ss) return false;
    W = w; H = h; canvas.width = W; canvas.height = H;
    let_go();
    skyKey = '';
    const q = (d: number, f: Format): Target => target(W / d, H / d, f);
    B = { hi: target(W * g.ss, H * g.ss, LIGHT, RGBA, DEPTH), cloud: target(W / 2, H / 2, HALF, DEPTH), sky: q(1, LIGHT), pic: q(1, HALF), half: q(2, HALF), most: target(W / 32 + 1, H / 32 + 1, HALF), blur: q(2, HALF), out: q(1, LIGHT), q0: q(4, LIGHT), q1: q(4, LIGHT), q2: q(4, LIGHT), e0: q(8, LIGHT), e1: q(8, LIGHT), s0: q(16, LIGHT), s1: q(16, LIGHT), k0: target(W / 16, H / 8, LIGHT), k1: target(W / 16, H / 8, LIGHT), r0: q(4, HALF), r1: q(4, HALF) };
    return true;
  }
  const into = (t: Target | null, clear = false): void => { gl.bindFramebuffer(gl.FRAMEBUFFER, t ? t.f : null); gl.viewport(0, 0, t ? t.w : W, t ? t.h : H); if (clear) { gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); } };
  const paint = (t: Target | null, p: Program, v: Values): void => { into(t); set(p, v); gl.bindVertexArray(empty); gl.drawArrays(gl.TRIANGLES, 0, 3); };

  /** the lens is at the rooms: the building hides nearly all there is behind it by itself */
  /** the glass smears the picture's edge only there, or it would soften him, the rails and the clouds */
  const roomy = (s: Shot): number => clamp(1.5 * (1 - s.rooms.reduce((n, v) => n + v, 0) / s.rooms.length)) * (1 - s.deep);
  const indoors = (s: Shot): boolean => s.rooms.reduce((n, v) => n + (v < 0.6 ? 1 : 0), 0) > 11;

  /* ---------------------------------------------------------------- one picture */
  const none: Mark = { x: 0, y: 0, k: 0, on: 0 }, marks: FilmStage['marks'] = { face: { ...none }, signal: { ...none }, roofFace: { ...none }, roofSignal: { ...none } };
  const VP = new Float32Array(16), ears = openEars();
  /** the light of the two holograms (holo-light.ts), and what it needs to know of the hole */
  const thrown = openLight<Target>(gl, (to, name, v) => paint(to, P[name], v)), sky_: Sky = { w: 1, h: 1, focal: 1, clock: 0, x: 0, y: 0, disc: 1, ahead: 0, toHole: [0, 0, 1], bright: 1, eclipse: 0, light: [1, 1, 1], shade: [1, 1, 1] };
  /** which way it is, whatever its height */
  const level = (v: ArrayLike<number>): Vec => { const k = -dot(ring.up, v); return norm([v[0] + ring.up[0] * k, v[1] + ring.up[1] * k, v[2] + ring.up[2] * k]); };
  /** his middle, the breast and the head */
  const HIM: Vec = (() => { const m = head.meshes.god, P = new Float32Array(world.data, m.P, m.vertices * 3), lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = 0; i < P.length; i++) { lo[i % 3] = Math.min(lo[i % 3], P[i]); hi[i % 3] = Math.max(hi[i % 3], P[i]); } return lo.map((v, i) => (v + hi[i]) / 2); })();
  /** his body as the sound measures how near he is: without what floats round him, which comes by a hand's breadth from the lens again and again */
  const hisBody = new Float32Array(body.blocks.filter((q) => !/^(ring|stray|cube)/.test(head.god.names[q.bone])).flatMap((q) => [...q.mid, q.half])), turns = openTurns((t) => turningAt(t, follows)), says = new Float32Array(3), saysAt = [0, 0, 0];
  let drawnTurn = -1, over: Shot | null = null, still = false;
  /** THE FACTS stand in the space of their own stop, which rides with the train and keeps its heading in the world: its three ways, and where it is from the
   *  train's foot; the lens, and his face, as seen from there */
  const factsAt = STORY[FACTS_AT], home = (d: V3 | Vec): Vec => [0, 1, 2].map((i) => fr0.ahead[i] * d[0] + fr0.up[i] * d[1] + fr0.out[i] * d[2]), factsWays = (() => { const f = norm(home(lookOf(factsAt.yaw, factsAt.pitch))), r = norm(cross(f, [...fr0.up])); return [...rolled(r, cross(r, f), -factsAt.lean * leanOf(factsAt.yaw, factsAt.pitch, 0)), f] as Vec[]; })(), factsFrom = home(factsAt.eye);
  const factsL = new Float32Array(16), factsEye = new Float32Array(3), box = faceBoxes(head.god.names, body.blocks, his), faceNow = new Float32Array(48), factsOrigin = factsL.subarray(12, 15);
  factsWays.forEach((v, i) => factsL.set(v, i * 4)); factsL[15] = 1;
  let wide = 0, was = 0, saysBy = 1, laidBy = 1;
  /** (`tx`: half the window's width in the lens this stop has at rest, for which they are laid out) */
  function standFacts(t: number, eye: Vec, tx: number): void {
    const { ride } = fx!, ways = factsWays, at = factsOrigin;
    if ((tx !== wide || saysBy !== laidBy) && flying < 0) ride.fit((wide = tx), (laidBy = saysBy), framing.wide(FACTS_AT));
    for (let i = 0; i < 3; i++) at[i] = base[i] + factsFrom[i];
    for (let k = 0; k < 3; k++) factsEye[k] = (eye[0] - at[0]) * ways[k][0] + (eye[1] - at[1]) * ways[k][1] + (eye[2] - at[2]) * ways[k][2];
    for (let i = 0; i < 16; i++) {
      const m = rig.moves[box.bones[i >> 3]], x = box.at[i * 3], y = box.at[i * 3 + 1], z = box.at[i * 3 + 2], X = m[0] * x + m[1] * y + m[2] * z + m[3] - at[0], Y = m[4] * x + m[5] * y + m[6] * z + m[7] - at[1], Z = m[8] * x + m[9] * y + m[10] * z + m[11] - at[2];
      for (let k = 0; k < 3; k++) faceNow[i * 3 + k] = X * ways[k][0] + Y * ways[k][1] + Z * ways[k][2];
    }
    ride.sees(faceNow);
    if (calm) ride.stand(place === FACTS_AT); else ride.step(Math.max(0, t - was), place, bound);
    was = t;
    if (ride.up) fx!.pose(t, VP, factsL, factsEye, W, H, GRADES[grade].sparks);
    ears.facts.u = ride.u; ears.facts.q = ride.q; ears.facts.many = ride.many; ears.facts.near = ride.line.near; ears.facts.over = ride.over;
  }
  /** where the line that speaks stands, for the sound */
  function hearFacts(right: Vec, up: Vec, fwd: Vec): void {
    const out = fx!.ride.speaks(says, factsEye), to = ears.line;
    for (let i = 0; i < 3; i++) saysAt[i] = factsWays[0][i] * says[0] + factsWays[1][i] * says[1] + factsWays[2][i] * says[2];
    earAt(to, saysAt, right, fwd, 1, 2, up); to.near = out;
  }
  /** how much of the camera's haste is in the hand now, 0..1, and for how long still, s; the whole rounds the train has gone, as a held camera counts them */
  let rush = 0, moved = 0, rounds = 0, pressed = 0;
  /** where the camera stood at the last picture, and how long the shutter stands open (shutter.ts) */
  let stood_: Stand | null = null, open = OPEN;
  function hasten(dt: number): void { moved = Math.max(0, moved - dt); rush += ((moved > 0 ? 1 : 0) - rush) * (1 - Math.exp(-dt * 2.6)); }
  /** the picture coming apart on the way into the hole (breaks.ts), as this moment has it: round the hole's middle on the glass (0..1 from the bottom left) */
  const broken = new Float32Array(BREAKS_MOST * 8), tears = (x: number, y: number): Values => { const cell = Math.max(4, Math.round((16 * H) / 1080)); return { uBreaks: tell(flying, (s) => pullAt(s / FLIGHT), broken), uBreak: broken, uTears: [W / cell, H / cell], uMid: [x, y] }; };
  function draw(t: number): void {
    const g = GRADES[grade], u = flying < 0 ? -1 : clamp(flying / FLIGHT);
    fit = over ? null : framing.at(place, composed, u, clock, leapt);
    const at = leaping ?? shotAt(place), as = over ?? (u < 0 ? at : flightAt(at, u, pressed)), s = fit ? swung(as, fit.yaw, fit.pitch) : as, fallen = flying < 0 ? 0 : clamp((flying - WALLS_AT) / FALL), deepIn = fallen >= 1;
    if (deepIn) { walls(t, 1, 1); return; }
    focal = fit?.focal ?? composed;
    const px = focal * cssK, U = px / PAINTED;
    // the lens; at rest it is never quite still, as in a hand
    const h = handheld(t, calm ? 0 : u < 0 ? 1 + 0.9 * rush : 1 + 2.2 * u, s.sharp);
    // (on the way between a riding camera and a held one it turns the shorter way round, counted once and kept)
    const lap = calm || still ? s.lap : lapAt(t);
    if (flying <= 0) pressed = lap;
    if (s.hold <= 0 || s.hold >= 1) rounds = Math.round(lap / 360);
    const aims = (q: { eye: V3 | readonly number[]; yaw: number; pitch: number; hold: number; lean: number }): { eye: Vec; fwd: Vec; right: Vec; up: Vec } => {
      lens(((lap - q.hold * (lap - 360 * rounds)) * Math.PI) / 180);
      return { eye: add(base, seen(add(q.eye as Vec, h.move))), ...basis({ yaw: q.yaw + h.yaw, pitch: q.pitch + h.pitch, lean: q.lean }, h.roll) };
    };
    ride((lap * Math.PI) / 180);
    // (where the lens was as the shutter opened, by the camera's own going alone; the lens of now comes after it, for all that asks for it below)
    const stands: Stand = { eye: s.eye, yaw: s.yaw, pitch: s.pitch, hold: s.hold, lean: s.lean, focal, t }, since_ = calm ? null : opened(stands, stood_, open), then = since_ && aims(since_);
    stood_ = stands;
    const { eye, fwd, right, up } = aims(s);
    const tx = W / 2 / px, ty = H / 2 / px, a = -(FAR + NEAR) / (FAR - NEAR), b = (-2 * FAR * NEAR) / (FAR - NEAR);
    for (let c = 0; c < 4; c++) { const x = c < 3 ? right[c] : -dot(right, eye), y = c < 3 ? up[c] : -dot(up, eye), z = c < 3 ? -fwd[c] : dot(fwd, eye); VP[c * 4] = x / tx; VP[c * 4 + 1] = y / ty; VP[c * 4 + 2] = a * z + (c === 3 ? b : 0); VP[c * 4 + 3] = -z; }
    const project = (p: Vec): [number, number, number] => { const d = add(p, eye, -1), z = dot(d, fwd); return [(dot(d, right) / z / tx) * 0.5 + 0.5, 0.5 - (dot(d, up) / z / ty) * 0.5, z]; };
    const mark = (m: Mark, p: Vec, on: number, k = 0): void => { const [x, y, z] = project(p); m.x = x * boxW; m.y = y * boxH; m.k = k || focal / Math.max(1, z); m.on = z > 4 ? on : 0; };
    mark(marks.face, there(FACE), s.face); mark(marks.roofFace, there(THROWS_FACE), s.face); mark(marks.signal, add(add(base, seen(last.eye)), through(last, 0.575, 0.24), 128), s.signal); mark(marks.roofSignal, there(THROWS_SIGNAL), s.signal);
    // what the sound hears: him, the hole, the building
    earAt(ears.him, add(HIM, eye, -1), right, fwd, HIS_CLOSE, HIS_FAR, up, nearestOf(hisBody, eye)); earAt(ears.house, add(there([-16, 30, 16]), eye, -1), right, fwd, 26, 210, up); earAt(ears.hole, holeDir, right, fwd, 300, 3000, up, 1500 * Math.pow(0.2, Math.max(0, u)));
    ears.clock = t; ears.place = place; ears.rush = rush; ears.flying = flying; ears.rooms = s.rooms; ears.eclipse = eclipseOf(level(add(HIM, eye, -1)), level(holeDir));

    // where the hole stands from here, for the photo; the page then says where the photo is (holo.ts)
    { const S = sky_, dz = dot(holeDir, fwd), at = sideOf(dot(holeDir, right), dot(holeDir, up), dz, tx, ty); S.w = boxW; S.h = boxH; S.focal = focal; S.clock = t; S.x = at[0] * boxW; S.y = at[1] * boxH; S.disc = 0.165 * 2 * s.wide * focal; S.ahead = dz; S.toHole[0] = dot(holeDir, right); S.toHole[1] = -dot(holeDir, up); S.toHole[2] = dz; S.bright = s.hole / 0.85; S.eclipse = ears.eclipse; S.light = s.light; S.shade = s.shade; }
    stage.place?.();

    pose(t);
    // (only while they are called, or there: else nothing of them is worked out)
    if (fx && (fx.ride.up || Math.abs(place - FACTS_AT) < 0.2)) standFacts(t, eye, fit ? ((boxW / 2) * framing.wide(FACTS_AT)) / composed : tx); else was = t;
    bear?.pose(lap, calm, rig.moves[CROWN], eye, holeDir);
    if (bear?.toy) bones.set(bear.toy, TOY * 12);
    if (fx?.ride.up) hearFacts(right, up, fwd); else ears.facts.u = -1;
    ears.turning = rig.turning; if (!calm) ears.turns = turns.at(t);
    gl.bindTexture(gl.TEXTURE_2D, bonesT); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 3, B_ROWS, gl.RGBA, gl.FLOAT, bones);

    const HI = B.hi, common: Values = { uVP: VP, uEye: eye, uFwd: fwd, uRight: right, uUp: up, uHoleDir: holeDir, uSun: add(base, add(SUN, base0, -1)), uHome: homeM }, [hisX, hisY, hisFar] = project(HIM), held = onHim(s.his, hisX, hisY, hisFar), sharp = held > 0 ? Math.exp(Math.log(s.sharp) * (1 - held) + Math.log(hisFar) * held) : s.sharp;
    const coef = (s.soft + (SOFT_ON_HIM - s.soft) * held) * sharp * 0.9 * U, focus = [sharp, coef, 0.35 * U];
    const solid: Values = { ...common, uBones: bonesT, uPal: pal, uDark: s.dark, uWash: 0.75, uFoot: base, uUpW: fr.up, uFront: [s.sharp * 0.45, s.sharp * 0.95], uFrontK: s.front, uCut: s.cut, uGlow: 0.9 };
    into(HI); gl.clearColor(0, 0, 0, 0); gl.clearDepth(1); gl.depthMask(true); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.disable(gl.BLEND);
    // ---- how far all of it is, first (shaders.ts, WALLV): what is hidden is then never painted
    gl.colorMask(false, false, false, false); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1, 4);
    set(P.wallFar, { uVP: VP, uRide: rideM }); gl.bindVertexArray(wallsA); gl.drawElements(gl.TRIANGLES, wallsN, gl.UNSIGNED_SHORT, 0);
    if (!indoors(s)) {
      set(P.cityFar, { ...solid, uSheet: sheets.city, uBone0: B_CITY }); gl.bindVertexArray(meshes.city.a); gl.drawElements(gl.TRIANGLES, meshes.city.count, gl.UNSIGNED_SHORT, 0);
      set(P.godFar, { ...solid, uBone0: B_GOD, uFronts: rig.fronts }); gl.bindVertexArray(meshes.god.a); gl.drawElements(gl.TRIANGLES, meshes.god.count, gl.UNSIGNED_SHORT, 0);
      set(P.railFar, { ...solid, uBone0: 0 }); gl.bindVertexArray(meshes.track.a); gl.drawElements(gl.TRIANGLES, meshes.track.count, gl.UNSIGNED_SHORT, 0);
    }
    gl.disable(gl.POLYGON_OFFSET_FILL); gl.colorMask(true, true, true, true);
    const house: Values = { ...solid, uSheet: sheets.tower, uGlass: 0, uFrom: g.ss > 1 ? 0.7 : 0.22, uRoom: s.rooms, uSign: s.sign, uEyeK: 0.85, uHis: 0, uT: calm ? 0 : t, uS0: there(SIGN_A), uS1: there(SIGN_B), uRide: rideM, uLamp: [...there(s.lamp.at), Math.max(...s.lamp.c) > 0.002 ? s.lamp.r : 0], uLampC: s.lamp.c };
    set(P.house, house); gl.bindVertexArray(meshes.tower.a); gl.drawElements(gl.TRIANGLES, meshes.tower.solid, gl.UNSIGNED_SHORT, 0);
    const news = life.tick(t, s.rooms, calm);
    if (news > 0) living.write(news);
    set(P.house, { ...house, uSheet: sheets.life }); gl.bindVertexArray(living.a); gl.drawElements(gl.TRIANGLES, life.solid * 6, gl.UNSIGNED_SHORT, 0);
    if (s.hold > 0) {
      const moves = calm ? 0 : rear.tick(t);
      if (moves > 0) back.write(moves);
      set(P.house, { ...house, uSheet: back.sheet }); gl.bindVertexArray(back.a); gl.drawElements(gl.TRIANGLES, rear.solid * 6, gl.UNSIGNED_SHORT, 0);
    }
    // (seen from behind, the name on the roof is the one that is turned: it never reads the wrong way round)
    const turned = dot(add(eye, base, -1), way([0, 0, 1])) < SIGN_OUT;
    if (sign) { set(P.house, { ...house, uSheet: sign.sheet }); gl.bindVertexArray(sign.a); gl.drawElements(gl.TRIANGLES, sign.solid, gl.UNSIGNED_SHORT, turned ? sign.behind * 2 : 0); }
    set(P.house, { ...house, uSheet: eyesT, uGlow: 0.75, uHis: 1, uRide: STILL }); gl.bindVertexArray(eyed.a); gl.drawElements(gl.TRIANGLES, gaze.pieces.quads * 6, gl.UNSIGNED_SHORT, 0);
    set(P.city, { ...solid, uSheet: sheets.city, uBone0: B_CITY }); gl.bindVertexArray(meshes.city.a); gl.drawElements(gl.TRIANGLES, meshes.city.count, gl.UNSIGNED_SHORT, 0);
    set(P.god, { ...solid, uSheet: sheets.god, uBone0: B_GOD, uFronts: rig.fronts, uT: t }); gl.bindVertexArray(meshes.god.a); gl.drawElements(gl.TRIANGLES, meshes.god.count, gl.UNSIGNED_SHORT, 0);
    if (bear?.toy) { gl.bindVertexArray(toy); gl.drawElements(gl.TRIANGLES, 36, gl.UNSIGNED_SHORT, 0); }
    bear?.solid(solid);
    set(P.rail, { ...solid, uSheet: sheets.track, uBone0: 0, uShadow: shadow, uLamps: LAMPS, uMid: ring.c, uAcross: ring.right, uOut: ring.out }); gl.bindVertexArray(meshes.track.a); gl.drawElements(gl.TRIANGLES, meshes.track.count, gl.UNSIGNED_SHORT, 0);
    const told = fx?.ride.up ? fx : null;
    told?.solid();
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.NONE]);
    bear?.shade(solid);
    set(P.house, { ...house, uGlass: 1 }); gl.bindVertexArray(meshes.tower.a); gl.drawElements(gl.TRIANGLES, meshes.tower.count - meshes.tower.solid, gl.UNSIGNED_SHORT, meshes.tower.solid * 2);
    if (life.pieces.quads > life.solid) { set(P.house, { ...house, uSheet: sheets.life, uGlass: 1 }); gl.bindVertexArray(living.a); gl.drawElements(gl.TRIANGLES, (life.pieces.quads - life.solid) * 6, gl.UNSIGNED_SHORT, life.solid * 12); }
    if (sign) {
      const said = sign.count - sign.behind - sign.solid, words = sign.behind - sign.solid - (turned ? said : 0);
      set(P.house, { ...house, uSheet: sign.sheet, uGlass: 1 }); gl.bindVertexArray(sign.a);
      if (words > 0) gl.drawElements(gl.TRIANGLES, words, gl.UNSIGNED_SHORT, sign.solid * 2);
      if (turned && said > 0) gl.drawElements(gl.TRIANGLES, said, gl.UNSIGNED_SHORT, (sign.behind + sign.solid) * 2);
    }
    gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]); gl.depthMask(true); gl.disable(gl.DEPTH_TEST);

    // ---- the clouds, the farthest first
    CLOUDS.forEach((q, i) => { const p = cloudAt(ring, q, goneBy(t * WIND, ring.r), where[i]); deep[i] = (p[0] - eye[0]) * fwd[0] + (p[1] - eye[1]) * fwd[1] + (p[2] - eye[2]) * fwd[2]; });
    order.sort((m, n) => deep[n] - deep[m]);
    let many = 0;
    for (const i of order) {
      const d = deep[i], q = CLOUDS[i], p = where[i], [x, y, w, h] = head.clouds.pics[q.kind];
      if (d < 26) break;
      const cx = ((p[0] - eye[0]) * right[0] + (p[1] - eye[1]) * right[1] + (p[2] - eye[2]) * right[2]) / d, reach = (w * q.k * 0.5) / d;
      if (Math.abs(cx) - reach > tx) continue;
      const c = 1.05 * comes(p) * 1.25, rt = clamp(0.5 + (300 - p[0]) / 500), cell = (12 * d) / (q.k * PAINTED * ((focal * 2 * TALL) / boxH)), o = many++ * EACH;
      sky.set(p, o); sky[o + 3] = w * q.k; sky[o + 4] = h * q.k; sky[o + 5] = x; sky[o + 6] = y; sky[o + 7] = w; sky[o + 8] = h; sky[o + 9] = q.lit * 0.58 * 0.55; sky[o + 10] = c * rt; sky[o + 11] = c * (1 - rt); sky[o + 12] = 1; sky[o + 13] = cell; sky[o + 14] = ease((d - 26) / 30);
    }
    into(B.cloud, true); gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); set(P.cloud, { ...common, uSheet: sheets.clouds, uDepth: HI.t[2], uPal: pal, uNF: [NEAR, FAR], uStep: 2 * g.ss }); gl.bindVertexArray(cloudsA); gl.bindBuffer(gl.ARRAY_BUFFER, cloudsB); gl.bufferSubData(gl.ARRAY_BUFFER, 0, sky, 0, many * EACH); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, many); gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST);

    // ---- the sky: again only when the lens moved or the disc turned by a dot
    const hr = norm(cross(holeDir, up)), hu = cross(hr, holeDir), across = 2 * s.wide, HX = hr.map((v) => v * across), HY = hu.map((v) => v * across * (980 / 1300)), h2 = sideOf(dot(holeDir, right), dot(holeDir, up), dot(holeDir, fwd), tx, ty), beams = beamsAt(dot(holeDir, fwd)), disc = calm || !g.fine ? 0 : Math.floor((t / TURN) * 1600) / 1600, key = `${fwd.map((v) => v.toFixed(5))} ${s.wide.toFixed(4)} ${s.hole.toFixed(3)} ${disc} ${W} ${px.toFixed(2)}`;
    if (key !== skyKey) {
      skyKey = key; drawnTurn = disc;
      const cell = Math.max(0.73, (5 * U * 650) / (across * px));
      discFor(cell, disc % 1, g.fine, fwd, right, up, tx, ty, HX, HY);
      paint(B.sky, P.sky, { ...common, uDepth: HI.t[2], uSS: g.ss, uMist: mist, uHole: sheets.hole, uDisc: turned_.t[0], uDiscAt: [cellsAt[0], cellsAt[1]], uHoleX: HX, uHoleY: HY, uTone: head.tone, uAt: head.at, uLens: [tx, ty], uHoleK: s.hole, uNight: NIGHT, uHalo: halo.t[0], uCell: cell, ...UNIVERSE });
    }

    // ---- all of it in one, inked; then out of focus
    const spot = [h2[0] * W * g.ss, (1 - h2[1]) * H * g.ss], glass = u < 0 ? 0 : ease(u), rim = roomy(s);
    paint(B.pic, P.ink, { uC: HI.t[0], uB: HI.t[1], uDepth: HI.t[2], uSky: B.sky.t[0], uCloud: B.cloud.t[0], uNF: [NEAR, FAR], uInk: [Math.max(1, g.ss * s.line * U), s.near, 0.9, s.rim], uFocus: focus, uHoleAt: spot, uMaxR: 26 * U, uSkyR: (1.2 + SPACE_SOFT * s.deep) * U, uLensK: 1 - s.deep, uSS: g.ss, uAuraOn: 0, ...told?.aura });
    // (the holograms' light: what falls on things goes soft with them, what hangs in the air is as sharp as the lens is so far off: before the lens where that is soft, after it where it is sharp)
    const lamps = u < 0 && stage.glow ? thrown.aim(stage.glow, { w: W, h: H, k: cssK, px: U, lens: [tx, ty], eye, fwd, right, up, thrower: there(THROWS_FACE), soft: (z) => (Math.max(0, Math.abs(1 / sharp - 1 / z) * coef - 0.35 * U) * (1 - s.deep)) / U, seen: { uC: HI.t[0], uDepth: HI.t[2], uCloud: B.cloud.t[0], uCloudZ: B.cloud.t[1], uNF: [NEAR, FAR], uSS: g.ss }, hole: beamsAt(sky_.ahead) * s.hole * (1 - 0.6 * ears.eclipse), sky: sky_, marks }) : null;
    lamps?.before(B.pic);
    paint(B.half, P.half, { uA: B.pic.t[0] }); paint(B.most, P.most, { uA: B.half.t[0] }); paint(B.blur, P.blur, { uA: B.half.t[0], uMost: B.most.t[0], uCat: 0.55, uN: g.taps }); paint(B.out, P.settle, { uA: B.pic.t[0], uB: B.blur.t[0] });
    lamps?.after(B.out);
    // ---- the dust
    const discR = (0.165 * across * px) / H, drift = [ring.right[0] * -4 * t, 1.5 * t, ring.right[2] * -4 * t];
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); set(P.dust, { ...common, uDrift: drift, uFocus: [sharp, coef * (1 - s.deep), 0.35 * U], uHoleAt: [h2[0] * 2 - 1, 1 - h2[1] * 2], uPx: px, uW: U, uWarm: s.warm, uDisc: discR * 1.05, uAsp: W / H }); gl.bindVertexArray(empty); gl.drawArrays(gl.POINTS, 0, u < 0 ? g.dust : g.dust * 2); gl.disable(gl.BLEND);

    told?.light(HI.t[2], NEAR, FAR, g.ss, calm);

    // ---- the shutter: only while the camera goes (`pic` is done with by now, `most` too)
    let shot = B.out;
    if (then && since_) {
      const gone = add(eye, then.eye, -1), T = [then.right, then.up, then.fwd], turned = [right, up, fwd].flatMap((v) => T.map((q) => dot(q, v))), was = since_.focal * cssK;
      const by: Values = { uDepth: HI.t[2], uCloud: B.cloud.t[0], uCloudZ: B.cloud.t[1], uNF: [NEAR, FAR], uLens: [tx, ty], uWas: [W / 2 / was, H / 2 / was], uSize: [W, H], uTurn: new Float32Array(turned), uGone: T.map((q) => dot(q, gone)), uLongest: LONGEST * W };
      paint(B.most, P.fast, by); paint(B.pic, P.sweep, { ...by, uA: B.out.t[0], uMost: B.most.t[0], uN: Math.ceil(g.taps * (g.fine ? 0.4 : 0.3)) }); shot = B.pic;
    }

    // ---- the glass: what glows spreads, the hole streams
    const soften = (from: Target, by: Target, to: Target, r: number): void => { const n = Math.min(10, Math.ceil(r * 1.25 + 0.5)); paint(by, P.gauss, { uA: from.t[0], uDir: [1 / from.w, 0], uR: r, uN: n }); paint(to, P.gauss, { uA: by.t[0], uDir: [0, 1 / by.h], uR: r, uN: n }); };
    paint(B.q0, P.bright, { uA: shot.t[0], uT: 0.62 }); soften(B.q0, B.q1, B.q2, 1.5 * U); paint(B.e0, P.gauss, { uA: B.q0.t[0], uDir: [1 / B.q0.w, 0], uR: 1.2, uN: 1 }); soften(B.e0, B.e1, B.e0, 3.6 * U); paint(B.s0, P.gauss, { uA: B.e0.t[0], uDir: [1 / B.e0.w, 0], uR: 1.2, uN: 1 }); soften(B.s0, B.s1, B.s0, 5.2 * U);
    paint(B.k0, P.gauss, { uA: B.q0.t[0], uDir: [1 / B.k0.w, 0], uR: 17 * U, uN: Math.ceil(19 * U) }); paint(B.k1, P.gauss, { uA: B.k0.t[0], uDir: [0, 1 / B.k0.h], uR: 1.3, uN: 1 });
    // (the beams only where the hole is before the lens)
    if (beams > 0) { paint(B.r0, P.free, { uSky: B.sky.t[0], uCloud: B.cloud.t[0], uDepth: HI.t[2], uNF: [NEAR, FAR] }); paint(B.r1, P.ray, { uA: B.r0.t[0], uAt: [h2[0], 1 - h2[1]], uAsp: W / H, uDisc: discR, uT: calm ? 0 : t, uN: g.rays }); soften(B.r1, B.r0, B.r1, 1.6); }
    paint(null, u < 0 ? P.final : P.finalTorn, { ...(u < 0 ? null : tears(h2[0], 1 - h2[1])), uA: shot.t[0], uB1: B.q2.t[0], uB2: B.e0.t[0], uB3: B.s0.t[0], uStreak: B.k1.t[0], uRays: B.r1.t[0], uGlass: [(0.01 + 0.03 * glass) * (0.35 + 0.65 * rim), (0.01 + 0.03 * glass) * rim], uGrade: [0.42, 0.18, 1.12, 1.04], uShade: s.shade, uLight: s.light, uAsp: H / W, uVeil: s.veil, uRayK: (0.7 + 0.5 * glass) * beams, uDark: 1 - ease(fallen * 1.9) });
    // (the disc's light begins to stream past before the ring is reached: the hole itself is black, and most of the picture with it by then)
    if (flying > STREAMS) walls(t, fallen, ease((flying - STREAMS) / 1.6));
  }
  /** THE DISC'S CELLS, kept until it turns by a dot, the lens draws it larger or shows a part of it that is not there yet: which cells can be seen is
   *  asked of the picture's four corners, with some to spare for the sway of the hand. */
  let turned_ = target(1, 1, TWO), cellsAt = [0, 0, 0, 0], discKey = '';
  const halo = target(66, 50, HALF);
  targets.pop(); targets.pop(); // (they are not the picture's own: a new size of the picture leaves them)
  paint(halo, P.halo, { uHole: sheets.hole });
  function discFor(cell: number, turn: number, fine: boolean, fwd: Vec, right: Vec, up: Vec, tx: number, ty: number, HX: Vec, HY: Vec): void {
    const all = [Math.ceil(holeSize[0] / cell) + 1, Math.ceil(holeSize[1] / cell) + 1], lo = [Infinity, Infinity], hi = [-Infinity, -Infinity];
    for (const [x, y] of [[-tx, -ty], [tx, -ty], [-tx, ty], [tx, ty]]) {
      const r = add(add(fwd, right, x), up, y), k = dot(r, holeDir) / Math.hypot(...r);
      if (k < 0.08) { lo.fill(0); hi[0] = all[0]; hi[1] = all[1]; break; }
      const p = add(r.map((v) => v / dot(r, holeDir)), holeDir, -1), at = [(dot(p, HX) / dot(HX, HX) + 0.5) * (holeSize[0] / cell), (0.5 - dot(p, HY) / dot(HY, HY)) * (holeSize[1] / cell)];
      for (let i = 0; i < 2; i++) { lo[i] = Math.min(lo[i], at[i]); hi[i] = Math.max(hi[i], at[i]); }
    }
    const from = lo.map((v, i) => clamp(Math.floor(v) - 1, 0, all[i])), to = hi.map((v, i) => clamp(Math.ceil(v) + 1, 0, all[i]));
    if (to[0] <= from[0] || to[1] <= from[1]) return; // (none of it in the picture)
    const key = `${cell} ${turn} ${fine}`;
    if (key === discKey && from[0] >= cellsAt[0] && from[1] >= cellsAt[1] && to[0] <= cellsAt[2] && to[1] <= cellsAt[3]) return;
    discKey = key;
    cellsAt = [...from.map((v) => Math.max(0, v - 10)), ...to.map((v, i) => Math.min(all[i], v + 10))];
    const w = cellsAt[2] - cellsAt[0], h = cellsAt[3] - cellsAt[1];
    if (w > turned_.w || h > turned_.h) { gl.deleteFramebuffer(turned_.f); turned_.t.forEach((t) => gl.deleteTexture(t)); turned_ = target(Math.max(w, turned_.w), Math.max(h, turned_.h), TWO); targets.pop(); }
    into(turned_); gl.viewport(0, 0, w, h); set(P.disc, { uHole: sheets.hole, uTurnT: sheets.turn, uCells: cells, uDiscAt: [cellsAt[0], cellsAt[1]], uCell: cell, uTurned: turn, uFine: fine ? 1 : 0 });
    gl.bindVertexArray(empty); gl.enable(gl.SCISSOR_TEST); gl.scissor(0, 0, w, h); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disable(gl.SCISSOR_TEST);
  }
  function walls(t: number, k: number, light: number): void {
    if (k < 1) { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); }
    paint(null, P.walls, { ...tears(0.5, 0.53), uT: t, uCell: Math.max(2, Math.round((5 * H) / 1080)), uK: light, uSpin: t * 0.012, uSize: [W, H] }); gl.disable(gl.BLEND);
  }

  /* ---------------------------------------------------------------- the clock, and the machine's own measure */
  let raf = 0, going = false, before = 0, ended = false, shown = 0, called = 0, since = 0, every = GRADES[grade].fps < 60 ? 2 : 1;
  const calls: number[] = [];
  const times: number[] = [];
  let changed = 0, low = 0, query: WebGLQuery | null = null, waiting = false, card = 0, readings = -1;
  function readCard(): void {
    if (!clockOf || !query || !waiting || !gl.getQueryParameter(query, gl.QUERY_RESULT_AVAILABLE)) return;
    waiting = false;
    if (!gl.getParameter(clockOf.GPU_DISJOINT_EXT)) { const ms = (gl.getQueryParameter(query, gl.QUERY_RESULT) as number) / 1e6; if (++readings > 0) card = card ? card * 0.7 + ms * 0.3 : ms; } // (the first of a new size is a start, not a measure)
  }
  /** THE SCREEN IS ASKED BEFORE THE MACHINE IS BLAMED (pace.ts, ownRate): what is to be done if it is the machine, how late it was, the times after empty calls, and how many of them it takes.
   *  `slowed`: a slowed screen's own rate, ms; 0 is any other's. Asked again, with one empty call, where that is least seen: as the loading screen goes (its own work can
   *  look like a slow screen) and at every stop the camera comes to (the visitor may have switched it off, and a late machine alone would not tell). */
  let ask: { fall: ((now: number) => void) | null; late: number; gaps: number[]; most: number } | null = null, slowed = 0, stood = true, veiled = false;
  const blame = (late: number, fall: (now: number) => void, now: number): void => { if (slowed) fall(now); else ask = { fall, late, gaps: [], most: 2 }; };
  /** One more call after an empty one. False: this one is left empty too. */
  function heardFrom(gap: number, now: number): boolean {
    const { fall, late, gaps, most } = ask!;
    gaps.push(gap);
    const own = ownRate(gaps, most);
    if (own === null) return false;
    ask = null; times.length = 0; low = 0;
    // (a hidden tab, a stall: it has said nothing)
    if (own > 250) return true;
    const was = slowed;
    slowed = own > SLOWED && own <= HELD ? own : 0;
    if (slowed) every = everyNth(slowed, GRADES[grade].fps);
    // (it may be both: a slowed screen, and a machine that misses two of its pictures and more)
    if (!was && late > 2.2 * slowed) fall?.(now);
    return true;
  }
  function regrade(to: number, now: number): void { if (GRADES[to].fps !== GRADES[grade].fps) every = slowed ? everyNth(slowed, GRADES[to].fps) : GRADES[to].fps < 60 ? every * 2 : Math.max(1, every >> 1); grade = to; changed = now; times.length = 0; card = 0; readings = -1; low = 0; measure(); }
  const costs = (g: number): number => (card * COST[g]) / COST[grade];
  /** A TABLET'S OWN MEASURE: one that crawls goes to the lowest grade whatever a frame of it takes, and one that crawls there is told of (page.ts puts up the
   *  page as it was). Without a clock for the card (Safari has none) it tries the next grade where it has stood at rest and on time for a while, and
   *  leaves it at the first late look, for good. */
  let crawls = 0, tries = false, steady = 0;
  function tiring(dt: number, now: number): boolean {
    crawls = crawled(crawls, dt, slowed);
    if (crawls < CRAWLS) return false;
    crawls = 0;
    blame(dt, (at) => { if (grade > 0) { ceiling = Math.max(0, grade - 1); regrade(0, at); } else stage.onTired?.(); }, now);
    return true;
  }
  function tryNext(mean: number, due: number, now: number): void {
    if (tries && mean > due * 1.15) { blame(mean, (at) => { tries = false; ceiling = grade - 1; steady = 0; regrade(grade - 1, at); }, now); return; }
    // (a slowed screen is one that saves: nothing finer is tried there)
    steady = !slowed && mean < due * 1.06 && !leaping && place === Math.round(place) && flying < 0 ? steady + 1 : 0;
    if (steady > 5) { steady = 0; tries = grade < ceiling; if (tries) regrade(grade + 1, now); }
  }
  function judge(dt: number, now: number): void {
    if (tablet && !pinned && now >= changed && tiring(dt, now)) return;
    if (pinned || dt > 250) { times.length = 0; return; }
    if (now < changed) return;
    times.push(dt);
    const mean = times.reduce((s, v) => s + v, 0) / times.length, due = dueAt(GRADES[grade].fps, slowed);
    // (frames late, and the card's own clock says why: at once to the grade it has time for. A card that is busy for less than most of that time may be a slowed screen's, which
    // lets it run slowly too: then the screen is asked first)
    if (times.length >= 14 && readings > 2 && card > 12.5 && mean > due * 1.2 && grade > 0) {
      const fall = (at: number): void => { let to = grade - 1; while (to > 0 && costs(to) > 11) to--; ceiling = grade - 1; regrade(to, at); };
      if (card > 0.6 * mean) fall(now); else blame(mean, fall, now);
      return;
    }
    if (times.length < 45) return;
    times.length = 0;
    // (a browser without that clock: down when it cannot hold 45 a second, two looks in a row, two steps where it is far off; up only where the
    // card itself says it has the room)
    if (tablet && !clockOf) { const was = grade; tryNext(mean, due, now); if (ask || grade !== was) return; }
    // (one refresh late at every picture is one step for a phone, whose next grade is a third less; two for any other)
    if (mean > due * 1.34) { const far = mean > due * (phone ? 2.1 : 1.9); if ((++low > 1 || far) && grade > 0) { blame(mean, (at) => { ceiling = grade - 1; regrade(Math.max(0, grade - (far ? 2 : 1)), at); }, now); return; } } else low = 0;
    if (low === 0 && !(tablet && slowed) && readings > 2 && grade < ceiling && costs(grade + 1) < 8.5 && (finer(grade + 1) > finer(grade) || GRADES[grade + 1].ss > GRADES[grade].ss) && now - changed > 5000 && flying < 0) regrade(grade + 1, now);
  }
  function frame(now: number): void {
    raf = going ? requestAnimationFrame(frame) : 0;
    // (a start is never judged: the page is still opening, the card still making its programs)
    if (!before) changed = now + 500;
    const dt = before ? now - before : 16.7;
    // (a screen of more than 60 pictures a second: pace.ts)
    const gap = called ? now - called : 0;
    if (gap > 0) calls.push(gap);
    called = now;
    if (calls.length >= 24) { const screen = middle(calls); every = everyNth(screen, GRADES[grade].fps, readings > 2 ? card : 0); calls.length = 0; if (screen < slowed * 0.75) { slowed = 0; times.length = 0; } }
    const asked = !!ask;
    if (ask) { if (!heardFrom(gap, now)) return; } else if (before && ++since < every) return;
    since = 0;
    before = now;
    if (!stage.held) clock += Math.min(dt, 100) / 1000;
    if (flying >= 0) flying += Math.min(dt, 50) / 1000;
    hasten(Math.min(dt, 100) / 1000);
    if (!asked) judge(dt, now);
    const stands = flying < 0 && !leaping && place === Math.round(place);
    if (slowed && !ask && !asked && !stage.held && (veiled || (stands && !stood))) ask = { fall: null, late: 0, gaps: [], most: 1 };
    stood = stands; veiled = stage.held;
    readCard();
    if (!ask) paintOne();
  }
  function paintOne(): void {
    if (ended || gl.isContextLost()) return;
    const time = clockOf && !waiting && shown % (readings < 4 ? 3 : 20) === 0;
    if (time) { query ??= gl.createQuery(); gl.beginQuery(clockOf.TIME_ELAPSED_EXT, query!); }
    draw(calm ? 0 : clock);
    if (time) { gl.endQuery(clockOf.TIME_ELAPSED_EXT); waiting = true; }
    shown++;
    if (landed && flying > FLIGHT + FALL) { landed(); landed = null; }
    stage.onFrame?.();
  }
  let landed: (() => void) | null = null;
  const lost = (): void => { stage.run(false); if (!ended) stage.onLost?.(); };
  canvas.addEventListener('webglcontextlost', lost);
  const stage: FilmStage = {
    held: false, canvas, marks, heard: ears, told: !!fx, get turned() { const l = calm ? 0 : lapAt(clock); return l - 360 * Math.round(l / 360); }, glow: null, place: null, sky: sky_, onFrame: null, onLost: null, onTired: null,
    frame(fits, small = 1) { framing.set(fits, clock); saysBy = small; },
    go(to, stop = Math.round(to), shot, lens) { const at = clamp(to, 0, STORY.length - 1); if (at !== place) moved = 0.15; place = at; bound = stop; leaping = shot ?? null; leapt = lens ?? null; if (calm && !going) requestAnimationFrame(() => paintOne()); },
    resize() { if (ended || gl.isContextLost()) return; if (measure() || !going) paintOne(); },
    run(on) { if (on === going || ended) return; going = on && !calm; before = called = 0; times.length = calls.length = 0; ask = null; if (going) raf = requestAnimationFrame(frame); else { cancelAnimationFrame(raf); if (on) paintOne(); } },
    fly() { flying = 0; stage.resize(); stage.run(true); return new Promise((r) => { landed = r; }); },
    destroy() { if (ended) return; stage.run(false); ended = true; canvas.removeEventListener('webglcontextlost', lost); let_go(); gl.getExtension('WEBGL_lose_context')?.loseContext(); stage.onFrame = stage.onLost = stage.onTired = stage.place = stage.glow = null; delete (window as unknown as { rvlFilm?: unknown }).rvlFilm; },
  };
  measure();
  // (the flight's own two programs are used once now: the first use of one can hold a frame, and there it would be seen)
  { const dot_ = target(1, 1, RGBA); gl.bindTexture(gl.TEXTURE_2D, null); for (const p of [P.finalTorn, P.walls, P.fast, P.sweep]) paint(dot_, p, { uSize: [1, 1], uCell: 1 }); targets.pop(); gl.deleteFramebuffer(dot_.f); gl.deleteTexture(dot_.t[0]); }
  void bearComes.then((b) => {
    if (b && P.bear && P.bearShade && !ended && !gl.isContextLost()) {
      bear = openBear((name, v) => { set(P[name], v); gl.bindVertexArray(empty); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }, texture(0, 0, b, ONE), texture(64, 1, inksOf()), pinned ? undefined : openLaps((Math.random() * 2 ** 32) >>> 0));
      toy = openToy(gl, head, world.data, quadsAt);
      // (the first pictures with him hold the card while it makes his programs: that is no measure of the machine)
      changed = Math.max(changed, performance.now() + 700); times.length = 0; card = 0; readings = -1;
      if (!going) paintOne();
    }
    b?.close();
  });
  gl.getError();
  // (for the checks, as rvlWorld is for the floor)
  (window as unknown as { rvlFilm?: unknown }).rvlFilm = { stage, state: () => ({ grade, slowed, w: W, h: H, facts: fx ? fx.ride.u : null, card: +card.toFixed(2), shown, place, flying, error: gl.getError(), disc: drawnTurn, lens: fit, bear: bear?.now }), get bear() { return bear; }, set open(v: number) { open = v; }, at: (t: number, p?: number, f = -1, as: Shot | null = null) => { stage.run(false); framing.settle(); over = as; still = !!as; rush = 0; clock = t; flying = f; if (p !== undefined) { place = p; bound = Math.round(p); } paintOne(); }, still: () => { paintOne(); return canvas.toDataURL('image/png'); } };
  return stage;
}
