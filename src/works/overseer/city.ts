/** THE SHIFTING CITY, the part that is drawn (overseer/city-plan.ts says where its plates and their parts are; the baker,
 *  scripts/overseer/city/bake.py, turns the drawn city into little solids).
 *
 *  A CITY THAT TURNS AS IT GOES ROUND CANNOT BE A SHEET OF PICTURES: eight plates from every side, each shifting, would be
 *  hundreds of megabytes. So it is some thousands of triangles, drawn at ONE PX A DOT into one small picture, and that
 *  picture keeps what is seen there and no colour: how light it is, of what stuff, which body it belongs to, how near it is.
 *  A second step makes dots of it as every other thing of his was made: twelve flat tones a stuff, a light edge, a shade
 *  under what stands above, a black line where one body stands before another and round it all. */
import { Buffer as Bytes, BufferUsage, Container, Geometry, GlProgram, Mesh, RenderTarget, RenderTexture, Shader, UniformGroup } from 'pixi.js';
import type { Application, Texture } from 'pixi.js';
import { staysUp } from '../designs';
import city from './city.json';
import { partAt, platesAt, ROOM, roundThem, turnAt } from './city-plan';
import { CITYLIGHT as L, onCity, towards } from './light';

/** A plate is lit as its midst is, this many dots over the rails. */
const MIDST = 24;
/** The most moving parts a plate has, and its still self. */
const PARTS = 1 + Math.max(...city.plates.map((p) => p.parts));
/** Nearer or farther than this from his middle nothing of it can be, dots. */
const DEPTH = 700;

const vertex = `#version 300 es
in vec4 aPlace; // x, y, z in 1/${city.unit} dot, its body
in vec4 aFacing; // the way it looks times 127, its part
in vec2 aTile; // its texel on the sheet, in 1/8
out vec2 vTile;
out float vLight;
out float vGlow;
out float vNear;
out float vTop;
flat out float vBody;
uniform mat3 uProjectionMatrix;
uniform vec4 uParts[${PARTS * 3}];
uniform vec3 uAhead;
uniform vec3 uUp;
uniform vec3 uSide;
uniform vec3 uAt;
uniform vec4 uLight; // the way to the hole's light, and how much of it comes
uniform float uBody;
void main() {
  int i = int(aFacing.w) * 3;
  vec4 p = vec4(aPlace.xyz / ${city.unit.toFixed(1)}, 1.0);
  vec3 n = aFacing.xyz / 127.0;
  vec3 q = vec3(dot(uParts[i], p), dot(uParts[i + 1], p), dot(uParts[i + 2], p));
  vec3 m = vec3(dot(uParts[i].xyz, n), dot(uParts[i + 1].xyz, n), dot(uParts[i + 2].xyz, n));
  vec3 e = uAhead * q.x + uUp * q.y + uSide * q.z;
  vec3 f = uAhead * m.x + uUp * m.y + uSide * m.z;
  vNear = uAt.z + e.z;
  gl_Position = vec4((uProjectionMatrix * vec3(uAt.x + e.x, uAt.y - e.y, 1.0)).xy, -vNear / ${DEPTH.toFixed(1)}, 1.0);
  vTile = aTile / 8.0;
  vGlow = dot(f, vec3(-0.14142, 0.2227, 0.01427)); // (a lamp, a window, the sign: the light they were painted for)
  vLight = ${L.air.toFixed(3)} + 0.10 * f.y + uLight.w * max(0.0, (dot(f, uLight.xyz) + ${L.wrap.toFixed(3)}) / ${(1 + L.wrap).toFixed(3)});
  vTop = smoothstep(6.0, 54.0, q.y); // (how far up from its streets)
  vBody = 1.0 + mod(aPlace.w + uBody, 250.0); // (every plate counts its bodies from 1: no two of them the same where one plate stands before another)
}`;
const fragment = `#version 300 es
in vec2 vTile;
in float vLight;
in float vGlow;
in float vNear;
in float vTop;
flat in float vBody;
out vec4 finalColor;
uniform sampler2D uSheet;
void main() {
  vec4 s = texelFetch(uSheet, ivec2(vTile), 0);
  if (s.g > 0.99) discard; // (a hole)
  float light = (int(s.g * 255.0 + 0.5) & 16) != 0 ? vGlow : vLight; // (what glows knows no shade)
  finalColor = vec4(s.r + light / 1.5, s.g + floor(vTop * 3.0 + 0.5) * 64.0 / 255.0, vBody / 255.0, (1.0 + mod(floor(vNear + 1024.0), 255.0)) / 255.0);
}`;

/** The stuffs of the city from their night to their light, in the baker's order. */
const STUFFS = [
  '060606 05080f 080d18 0c1422 111c2e 17263c 1e314b 28405d 375374 4d6b8c 7088a4 a4b6c8', // metal: slate
  '060606 040a12 06111d 08192a 0a2338 0d2f49 123d5b 1a4e70 286489 427fa2 6ea3be b0d0de', // ultra: petrol
  '060606 07090f 0d111a 141a26 1d2534 283244 354156 47546b 5d6b83 78869c 9ca8b8 ccd4dc', // steel
  '060606 0c0f16 171c26 252c39 353e4d 475162 5b6678 727e90 8b97a7 a6b0bd c5ccd4 e8ecef', // bone: concrete at night
  '060606 141c00 233000 3a4d00 4f6800 6c8c00 93c400 a9dc00 c8ff00 d6ff4a efffa6 fbffe6', // lime
  '060606 1e0410 3a081a 5c0c28 8a1238 b01a44 d8285a ff2e63 ff5c85 ff8fa9 ffc6d4 ffeef2', // pink
  '060606 1a1004 3a2408 63400c 8f5f12 bb811a dfa32a f7c145 ffd566 ffe592 fff2c4 fffbe8', // sky: a window's gold
  '060606 1a1004 3a2408 63400c 8f5f12 bb811a dfa32a f7c145 ffd566 ffe592 fff2c4 fffbe8', // copper: the same gold
  '060606 04070d 060a13 080f1b 0b1524 0e1c30 13253d 1a304c 24405f 335475 4e7294 86a4bd', // night
];
const rgb = (h: string): string => `vec3(${[0, 2, 4].map((i) => (parseInt(h.slice(i, i + 2), 16) / 255).toFixed(4)).join(', ')})`;
const TONES = STUFFS.flatMap((s) => s.split(' ')).map(rgb);
const dotsVertex = `#version 300 es
in vec2 aPosition;
out vec2 vPx;
uniform mat3 uProjectionMatrix;
uniform mat3 uWorldTransformMatrix;
uniform mat3 uTransformMatrix;
uniform vec4 uBox;
void main() {
  vPx = uBox.xy + aPosition * uBox.zw;
  gl_Position = vec4((uProjectionMatrix * uWorldTransformMatrix * uTransformMatrix * vec3(vPx, 1.0)).xy, 0.0, 1.0);
}`;
const dotsFragment = `#version 300 es
in vec2 vPx;
out vec4 finalColor;
uniform sampler2D uSeen;
uniform vec4 uBox;
uniform float uLeft;
const vec3 TONES[${TONES.length}] = vec3[](${TONES.join(', ')});
const vec4 INK = vec4(${rgb('060606').slice(5, -1)}, 1.0);
vec4 seen(ivec2 at) { return texelFetch(uSeen, clamp(at, ivec2(0), textureSize(uSeen, 0) - 1), 0) * 255.0; }
/** how much nearer another body stands there, 0 where there is none */
float before(vec4 me, ivec2 at) {
  vec4 q = seen(at);
  if (q.a < 0.5 || abs(q.b - me.b) < 0.5) return 0.0;
  return mod(q.a - me.a + 382.0, 255.0) - 127.0;
}
/** how much farther what is seen there stands: 99 the open sky */
float past(vec4 me, ivec2 at) {
  vec4 q = seen(at);
  if (q.a < 0.5) return 99.0;
  if (abs(q.b - me.b) < 0.5) return 0.0;
  return mod(me.a - q.a + 382.0, 255.0) - 127.0;
}
void main() {
  ivec2 at = ivec2(floor(vPx));
  vec4 me = seen(at);
  if (me.a < 0.5) {
    if (seen(at + ivec2(1, 0)).a + seen(at - ivec2(1, 0)).a + seen(at + ivec2(0, 1)).a + seen(at - ivec2(0, 1)).a < 0.5) discard;
    finalColor = INK;
    return;
  }
  int kind = int(me.g + 0.5), stuff = kind & 15;
  bool glows = (kind & 16) != 0, edge = (kind & 32) != 0;
  float t = me.r / 170.0 - 0.3;
  if (!glows) {
    if (max(max(before(me, at + ivec2(1, 0)), before(me, at - ivec2(1, 0))), max(before(me, at + ivec2(0, 1)), before(me, at - ivec2(0, 1)))) > 5.0) { finalColor = INK; return; }
    if (stuff == 8 && edge) { finalColor = vec4(${rgb('5f7fae').slice(5, -1)}, 1.0); return; }
    if (edge) t += 0.06;
    t = 0.5 + (t - 0.5) * 0.85; // (its small things calmer: less light against less dark)
    if (stuff == 4) t -= 0.14; // (lime is the sign's and the lamps')
    if (stuff == 5 || stuff == 6) t -= 0.1;
  }
  float rim = 0.0;
  if (!glows) { // (an edge with the open sky or a far thing over it, or on the hole's side of it, burns)
    float up = past(me, at + ivec2(0, -1)), right = past(me, at + ivec2(1, 0));
    float sky = max(step(90.0, max(up, right)), 0.5 * step(90.0, max(past(me, at + ivec2(0, -2)), past(me, at + ivec2(1, -1)))));
    rim = max(sky, 0.3 * smoothstep(8.0, 26.0, max(up, 0.8 * right))) * ${L.rim.toFixed(3)} * (0.75 + 0.25 * smoothstep(-330.0, 260.0, vPx.x + uLeft));
    t += rim;
  }
  if (before(me, at + ivec2(1, -2)) > 2.0) t -= 0.07;
  if (glows) t = clamp(t, 0.6, 0.97);
  vec3 tone = TONES[stuff * 12 + clamp(int(floor(t * 12.0)), 1, 11)];
  float wash = float(kind >> 6) / 3.0 * ${L.wash.toFixed(3)}; // (the hole's colour from the roofs down; a window keeps most of its gold)
  tone = glows ? mix(tone, vec3(0.93, 0.86, 1.0), wash * 0.35) : mix(tone, vec3(0.47, 0.38, 0.98) * (0.42 + 0.85 * clamp(t, 0.0, 1.0)), wash * 0.85);
  finalColor = vec4(mix(tone, vec3(0.90, 0.87, 1.0), floor(rim * 8.0) / 8.0 * 0.9), 1.0);
}`;

export interface City {
  /** what is put into a side's picture, dots from his middle */
  readonly shown: Container;
  /** draws what of it is on one side of him at `t`; false: nothing is. What it drew last is not drawn again, but `anew`. */
  draw(t: number, before: boolean, anew: boolean): boolean;
  end(): void;
}

export function cityOf(app: Application, bytes: ArrayBuffer, sheet: Texture): City {
  const [W, H] = ROOM;
  const picture = RenderTexture.create({ width: W, height: H, resolution: 1, antialias: false, scaleMode: 'nearest' });
  staysUp(picture);
  const target = new RenderTarget({ colorTextures: [picture.source], depth: true });
  const { vertices, indices, poses } = city.bytes, ways = new Int16Array(bytes, vertices + indices, poses / 2);
  const corners = new Bytes({ data: new Uint8Array(bytes, 0, vertices), usage: BufferUsage.VERTEX | BufferUsage.COPY_DST });
  const program = GlProgram.from({ vertex, fragment, name: 'city', preferredVertexPrecision: 'highp', preferredFragmentPrecision: 'highp' });
  const stage = new Container();
  const plates = city.plates.map((p, i) => {
    const at = { buffer: corners, stride: 16 }, from = p.vertex[0] * 16;
    const geometry = new Geometry({
      attributes: {
        aPlace: { ...at, format: 'sint16x4', offset: from },
        aFacing: { ...at, format: 'sint8x4', offset: from + 8 },
        aTile: { ...at, format: 'uint16x2', offset: from + 12 },
      },
      indexBuffer: new Uint16Array(bytes, vertices + p.index[0] * 2, p.index[1]),
    });
    const parts = new Float32Array(PARTS * 12);
    parts[0] = parts[5] = parts[10] = 1;
    const where = new UniformGroup({
      uParts: { value: parts, type: 'vec4<f32>', size: PARTS * 3 },
      uAhead: { value: new Float32Array(3), type: 'vec3<f32>' }, uUp: { value: new Float32Array(3), type: 'vec3<f32>' },
      uSide: { value: new Float32Array(3), type: 'vec3<f32>' }, uAt: { value: new Float32Array(3), type: 'vec3<f32>' }, uLight: { value: new Float32Array(4), type: 'vec4<f32>' },
      uBody: { value: i * 73, type: 'f32' },
    });
    const shader = new Shader({ glProgram: program, resources: { uSheet: sheet.source, where } }), mesh = new Mesh({ geometry, shader });
    mesh.blendMode = 'none';
    mesh.state.depthTest = mesh.state.depthMask = true; // (Pixi's own way for flat things writes no depth)
    mesh.state.culling = true; // (a solid's far sides are never seen: half the triangles)
    mesh.state.clockwiseFrontFace = true;
    stage.addChild(mesh);
    return { mesh, geometry, shader, parts, u: where.uniforms, n: p.parts, first: p.pose };
  });

  const looks = new UniformGroup({ uBox: { value: new Float32Array(4), type: 'vec4<f32>' }, uLeft: { value: 0, type: 'f32' } });
  const quad = new Geometry({ attributes: { aPosition: new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]) }, indexBuffer: new Uint32Array([0, 1, 2, 0, 2, 3]) });
  const dots = new Shader({ glProgram: GlProgram.from({ vertex: dotsVertex, fragment: dotsFragment, name: 'city-dots', preferredVertexPrecision: 'highp', preferredFragmentPrecision: 'highp' }), resources: { uSeen: picture.source, looks } });
  const shown = new Container(), face = new Mesh({ geometry: quad, shader: dots });
  shown.addChild(face);

  let last = NaN, side = false;
  return {
    shown,
    draw(t, before, anew) {
      if (!anew && t === last && before === side) return shown.visible;
      last = t; side = before;
      const all = platesAt(t), here = all.filter((p) => p.before === before);
      shown.visible = here.length > 0;
      if (!here.length) return false;
      const [x, y, w, h] = roundThem(here);
      all.forEach((p, i) => {
        const q = plates[i];
        q.mesh.visible = p.before === before;
        if (!q.mesh.visible) return;
        const turn = turnAt(p.a);
        (q.u.uAhead as Float32Array).set(turn.ahead);
        (q.u.uUp as Float32Array).set(turn.up);
        (q.u.uSide as Float32Array).set(turn.side);
        (q.u.uAt as Float32Array).set([p.x - x, p.y - y, p.near]);
        const to = q.u.uLight as Float32Array;
        to.set(towards(p.x, p.y - MIDST, p.near));
        to[3] = onCity(p.x, p.y - MIDST, p.near);
        for (let k = 0; k < q.n; k++) partAt(ways, q.first + k, t, q.parts, 12 * (k + 1));
      });
      app.renderer.render({ container: stage, target, clear: true, clearColor: [0, 0, 0, 0] });
      shown.position.set(x, y);
      looks.uniforms.uLeft = x;
      (looks.uniforms.uBox as Float32Array).set([0, 0, w, h]);
      return true;
    },
    end() {
      shown.removeFromParent();
      shown.destroy({ children: true });
      stage.destroy({ children: true });
      for (const p of plates) { p.geometry.destroy(); p.shader.destroy(); }
      corners.destroy();
      quad.destroy();
      dots.destroy();
      target.destroy();
      picture.destroy(true);
    },
  };
}
