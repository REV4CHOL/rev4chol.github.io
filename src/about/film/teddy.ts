/** THE BEAR ON THE GOD'S METAL HEAD, painted: his own pictures (scripts/teddy/film.py, the very ones he has on WORK) standing upright on the roof in the film's
 *  space. He rides on the head's own bone, so he turns and nods with it; the mast, the roof's edge and the cubes hide him by their depth and he hides
 *  what is behind him. HE KEEPS HIS OWN COLOURS (owner, 2026-12-30); the black hole lights the side that is towards it, as it lights the head, and
 *  burns along his outline there. What he does is teddy-plan.ts. Without his file the film goes on without him. */
import sheet from './teddy-sheet.json';
import { BEARV, BEARF, BEARSHADEF, BEARSHADEV } from './teddy-shaders';
import { HELD, ROOF, SITS, STANDS, TALL, calmAt, heldAt, sceneAt, toyAt, turnOf, type At, type Laps, type Scene } from './teddy-plan';
import { BEGINS, LAP_SECS } from './story';
import type { Move } from './rig';
import type { Head } from './world';

export const bearPrograms = { bear: [BEARV, BEARF], bearShade: [BEARSHADEV, BEARSHADEF] };
type Vec = number[];
type Values = Record<string, number | ArrayLike<number> | WebGLTexture>;
/** the head's three ways and the middle of its roof, as they are baked */
const AHEAD: Vec = [-0.70711, -0.35355, 0.61237], ALONG: Vec = [0.70711, -0.35355, 0.61237], UP: Vec = [0, 0.86603, 0.5], TOP: Vec = [31.6, 357.2, 267.8];
const CLIPS = sheet.clips as unknown as Record<string, readonly (number | readonly number[])[]>;
/** Every separate shape of one of his frames: on which of its cards it lies (from behind to the front), where its look is on the sheet and where it goes, dots from his feet. The shapes of
 *  one card never lie over each other (a thin thing cut in two has the same dots where the two meet), so that their order is nothing. `thing`: it is not he, but what he plays with on the
 *  roof. */
export function eachShape(name: string, frame: number, on: (card: number, x: number, y: number, w: number, h: number, ox: number, oy: number, thing: boolean) => void): void {
  const f = CLIPS[name][frame], { looks, pics } = sheet;
  let card = 0;
  for (const i of typeof f === 'number' ? [f] : f) {
    if (i < 0) { card++; continue; }
    const q = pics[i * 3] * 4;
    on(card, looks[q], looks[q + 1], looks[q + 2], looks[q + 3], pics[i * 3 + 1], pics[i * 3 + 2], pics[i * 3] >= sheet.things);
  }
}
/** the hug's three layers, by how much nearer to us each is painted than he stands, in his own height: himself, then his head and his arms, both before the little cube. Never as much
 *  as there is between him and the mast, or he would be painted over it from behind (the test holds it) */
export const HUGS = [0, 0.37, 0.376] as const;
/** ...and the cards of the acts he has for the roof alone (scripts/teddy/roof.py): what is behind him, he, what he holds, his arms over it, each a hair before the last, in his own height. Half a
 *  dot of the world: a dozen steps of the depth where he is farthest off, and next to nothing beside the room he has at the mast */
export const HAIR = 0.02;
/** how much of a px has to be a thing's for it to be painted there; his own is a half (teddy-shaders.ts) */
const LEAST = 0.2;
export const pushOf = (clip: string, card: number): number => (clip === 'hug' ? HUGS[card] : card * HAIR);
const dot = (a: ArrayLike<number>, b: ArrayLike<number>): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

export const askBear = (): Promise<ImageBitmap | null> => fetch('/content/film/teddy.png?v=3').then((r) => { if (!r.ok) throw new Error(`${r.status}`); return r.blob(); }).then((b) => createImageBitmap(b, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' })).catch((e: unknown) => { console.warn('[revachol] the film goes on without the bear', e); return null; });

/** his colours, a px each, by their numbers on the sheet */
export function inksOf(): Uint8Array {
  const px = new Uint8Array(64 * 4).fill(255);
  sheet.ink.forEach((c, i) => { for (let r = 0; r < 3; r++) px[i * 4 + r] = parseInt(c.slice(r * 2, r * 2 + 2), 16); });
  return px;
}
/** The little cube: one of the god's own that float by his head, a dot large about its middle, on the bone `bone` (its place is `toy`, below). */
export function openToy(gl: WebGL2RenderingContext, head: Head, data: ArrayBuffer, quads: WebGLBuffer): WebGLVertexArrayObject {
  const m = head.meshes.god, all = new Uint16Array(data, m.B, m.vertices * 2), of = head.god.names.indexOf('cubeD'), v0 = Array.from({ length: m.vertices / 24 }, (_, b) => b * 24).find((v) => all[v * 2] === of)!;
  const P = new Float32Array(data, m.P + v0 * 12, 72).slice(), N = new Int8Array(data, m.N + v0 * 4, 96).slice(), T = new Float32Array(data, m.T + v0 * 8, 48), B = new Uint16Array(48).map((_, i) => (i & 1 ? 5003 : head.god.names.length));
  // (its own three ways are the ways its faces look: each corner is half a side along each of them)
  const ways: Vec[] = [];
  for (let v = 0; v < 24; v += 4) { const n = [N[v * 4], N[v * 4 + 1], N[v * 4 + 2]].map((q) => q / 127); if (ways.length < 3 && ways.every((w) => Math.abs(dot(w, n)) < 0.2)) ways.push(n); }
  const mid = [0, 1, 2].map((r) => P.reduce((sum, p, i) => sum + (i % 3 === r ? p / 24 : 0), 0));
  for (let v = 0; v < 24; v++) {
    const p = mid.map((c, r) => P[v * 3 + r] - c), n = [N[v * 4], N[v * 4 + 1], N[v * 4 + 2]];
    for (let r = 0; r < 3; r++) { P[v * 3 + r] = Math.sign(dot(ways[r], p)) / 2; N[v * 4 + r] = Math.round(dot(ways[r], n)); }
  }
  const a = gl.createVertexArray()!;
  gl.bindVertexArray(a);
  ([[P, 3, gl.FLOAT], [N, 4, gl.BYTE], [T.slice(), 2, gl.FLOAT], [new Float32Array(96), 4, gl.FLOAT], [B, 2, gl.UNSIGNED_SHORT]] as const).forEach(([d, size, type], i) => {
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW); gl.enableVertexAttribArray(i);
    if (i === 4) gl.vertexAttribIPointer(i, size, type, 0, 0); else gl.vertexAttribPointer(i, size, type, i === 1, 0, 0);
  });
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, quads);
  gl.bindVertexArray(null);
  return a;
}

export interface Bear {
  /** where he is and what he does now; `lap` in degrees, as the train has it. Called once the head has its place */
  pose(lap: number, calm: boolean, head: Move, eye: ArrayLike<number>, holeDir: ArrayLike<number>): void;
  /** himself, among the solid things */ solid(common: Values): void;
  /** the shadow under him, among what lies over them */ shade(common: Values): void;
  /** the little cube's place this moment, three rows of four; null: it is not there */ readonly toy: Float32Array | null;
  /** (for the checks) */ size: number; readonly now: Scene; /** where his feet stand on the glass, 0..1 each way, and how much of its height he sits tall */ readonly seen: Float32Array;
}
/** `laps`: what he does in this visit (teddy-plan.ts) */
export function openBear(paint: (program: 'bear' | 'bearShade', v: Values) => void, pic: WebGLTexture, ink: WebGLTexture, laps?: Laps): Bear {
  const ways = { a: [0, 0, 0], l: [0, 0, 0], u: [0, 0, 0] }, foot: Vec = [0, 0, 0], X: Vec = [0, 0, 0], Y: Vec = [0, 0, 0], shadeAt: Vec = [0, 0, 0], lit: Vec = [0, 0, 0], cube = new Float32Array(12), seen = new Float32Array(3);
  let now: Scene = calmAt(0), size = TALL, k = 1, flip = false, name = '', toy = false, there = false;
  const turned = (m: Move, v: Vec, to: Vec): void => { for (let r = 0; r < 3; r++) to[r] = m[r * 4] * v[0] + m[r * 4 + 1] * v[1] + m[r * 4 + 2] * v[2]; };
  /** he is kept whole on the roof whatever his size */
  const inside = (p: At): At => { const e = size * 0.17; return [Math.max(e - ROOF[0], Math.min(ROOF[0] - e, p[0])), Math.max(e - ROOF[1], Math.min(ROOF[1] - e, p[1]))]; };
  return {
    get toy() { return toy ? cube : null; },
    get now() { return now; },
    seen,
    get size() { return size; },
    set size(v) { size = v; },
    pose(lap, calm, head, eye, holeDir) {
      const secs = ((lap - BEGINS) / 360) * LAP_SECS;
      now = calm ? calmAt(secs) : sceneAt(secs, size, laps);
      k = size / SITS;
      turned(head, AHEAD, ways.a); turned(head, ALONG, ways.l); turned(head, UP, ways.u);
      const [a, l] = inside(now.at), { a: wa, l: wl, u: wu } = ways;
      for (let r = 0; r < 3; r++) foot[r] = head[r * 4] * TOP[0] + head[r * 4 + 1] * TOP[1] + head[r * 4 + 2] * TOP[2] + head[r * 4 + 3] + wa[r] * a + wl[r] * l;
      // upright on the roof, and turned to the lens as a figure is that somebody holds by its feet
      const to = [eye[0] - foot[0], eye[1] - foot[1], eye[2] - foot[2]], look: At = [dot(to, wa), dot(to, wl)], far = Math.hypot(look[0], look[1]) || 1;
      for (let r = 0; r < 3; r++) { X[r] = (wl[r] * look[0] - wa[r] * look[1]) / far; Y[r] = wu[r]; }
      const { heads, clip } = now, turn = heads ? turnOf(heads, look) : null;
      flip = !!turn?.flip; name = turn?.back ? `${clip}.b` : clip;
      // the hole's light on him: from which side it comes on his picture, and how much of it from the front
      const front = [to[0] - wu[0] * dot(to, wu), to[1] - wu[1] * dot(to, wu), to[2] - wu[2] * dot(to, wu)].map((v) => v / far);
      lit[0] = dot(holeDir, X); lit[1] = dot(holeDir, Y); lit[2] = dot(holeDir, front);
      for (let r = 0; r < 3; r++) shadeAt[r] = foot[r] + wu[r] * 0.3 + (front[r] * 0.05 - (wa[r] * dot(holeDir, wa) + wl[r] * dot(holeDir, wl)) * 0.03) * size;
      toy = now.toy >= 0 && !calm;
      if (toy && now.clip === 'hug') {
        // (in his arms: it turns with him, as he turns to whoever looks)
        const q = heldAt(now.toy), c = Math.cos(q.sway), s = Math.sin(q.sway), big = q.big * size * HELD.big;
        for (let r = 0; r < 3; r++) { cube[r * 4] = (front[r] * c + X[r] * s) * big; cube[r * 4 + 1] = wu[r] * big; cube[r * 4 + 2] = (X[r] * c - front[r] * s) * big; cube[r * 4 + 3] = foot[r] + (wu[r] * HELD.y + front[r] * HELD.near) * size; }
      } else if (toy) {
        const q = toyAt(now.toy), c = Math.cos(q.turn), s = Math.sin(q.turn), big = q.big * size * 0.2;
        for (let r = 0; r < 3; r++) { cube[r * 4] = (wa[r] * c + wl[r] * s) * big; cube[r * 4 + 1] = (wu[r] * 0.92 + (wl[r] * c - wa[r] * s) * 0.39) * big; cube[r * 4 + 2] = ((wl[r] * c - wa[r] * s) * 0.92 - wu[r] * 0.39) * big; cube[r * 4 + 3] = foot[r] + (X[r] * q.x + Y[r] * q.y) * size + front[r] * 0.06 * size; }
      }
    },
    solid(common) {
      const M = common.uVP as Float32Array, on = (r: number, up: number): number => M[r] * (foot[0] + Y[0] * up) + M[4 + r] * (foot[1] + Y[1] * up) + M[8 + r] * (foot[2] + Y[2] * up) + M[12 + r], w = on(3, 0);
      // (nothing is painted where the lens does not look: his box, with room for his little cube's side of him)
      there = w > 8 && Math.abs(on(0, 0)) < w * 1.25 + size && Math.abs(on(1, 0)) < w * 1.7 + size;
      if (!there) return;
      seen[0] = 0.5 + on(0, 0) / w / 2; seen[1] = 0.5 - on(1, 0) / w / 2; seen[2] = w > 4 ? on(1, size) / on(3, size) / 2 - on(1, 0) / w / 2 : 0;
      // (what all his shapes share is told once, with the first)
      let shared: Values | null = { ...common, uSheet: pic, uInks: ink, uAt: foot, uX: X, uY: Y, uK: k, uFlip: flip ? 1 : 0, uLit: lit };
      eachShape(name, now.frame, (card, x, y, w, h, ox, oy, thing) => { paint('bear', { ...shared, uBox: [flip ? -ox - w : ox, oy, w, h], uPic: [x, y, w, h], uPush: pushOf(now.clip, card) * size, uLeast: thing ? LEAST : 0.5 }); shared = null; });
    },
    shade(common) {
      if (!there) return;
      const wide = (now.heads || STANDS.has(now.clip) ? 25 : now.clip === 'roll' ? 44 : 36) * k;
      paint('bearShade', { ...common, uAt: shadeAt, uX: X, uY: [ways.u[1] * X[2] - ways.u[2] * X[1], ways.u[2] * X[0] - ways.u[0] * X[2], ways.u[0] * X[1] - ways.u[1] * X[0]], uBox: [wide, wide * 0.52], uK: k });
    },
  };
}
