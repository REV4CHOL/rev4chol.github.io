/** THE MEADOW'S TWO SMALL SHADERS (meadow/view.ts lays them on meshes). `ground`: the ground as the baker painted it,
 *  with what moves on it: the net of light on the lake's bed, the glints, the foam at the shore, the wind over the
 *  grass. It reads the baker's sheet of numbers (scripts/meadow/ground.mjs: the two lists of bits are one). `quad`: the
 *  finished picture on the floor, every art pixel the same size at any zoom. WebGL 2 only; without it, or if a machine
 *  will not build them, the floor keeps its slab (view.ts looks at what both have drawn before it shows it). */
import { GlProgram, Shader, UniformGroup, type Texture } from 'pixi.js';
import { DAY, H, LIP, LP, LQ, OX, OY, W } from './plan';

const vertex = `#version 300 es
in vec2 aPosition;
out vec2 vPx;
out vec4 vTint;
uniform mat3 uProjectionMatrix;
uniform mat3 uWorldTransformMatrix;
uniform vec4 uWorldColorAlpha;
uniform mat3 uTransformMatrix;
uniform vec4 uColor;
void main() {
  gl_Position = vec4((uProjectionMatrix * uWorldTransformMatrix * uTransformMatrix * vec3(aPosition, 1.0)).xy, 0.0, 1.0);
  vPx = aPosition;
  vTint = uColor * uWorldColorAlpha;
}`;

const n = (v: number): string => (Number.isInteger(v) ? `${v}.0` : String(v));
const rgb = (h: number): string => `vec3(${[h >> 16, (h >> 8) & 255, h & 255].map((v) => (v / 255).toFixed(5)).join(', ')})`;

const ground = `#version 300 es
in vec2 vPx;
in vec4 vTint;
out vec4 finalColor;
uniform sampler2D uGround;
uniform sampler2D uLight;
uniform float uFrame;
uniform float uTop; // 0: under the swimmers, the lake's bed; 1: over them, all but the lake
// (all of it by the black hole's light, as the baker painted the rest: scripts/meadow/lit.mjs)
const vec3 NET = ${rgb(0x6f74dc)}, GLINT = ${rgb(0xe9e0ff)}, FOAM = ${rgb(0xa79ee6)}, GUST = ${rgb(0x6f8a4a)};
void main() {
  ivec2 at = clamp(ivec2(floor(vPx)), ivec2(0), ivec2(${W - 1}, ${H - 1}));
  vec4 c = texelFetch(uGround, at, 0);
  ivec3 a = ivec3(texelFetch(uLight, at, 0).rgb * 255.0 + 0.5);
  int kind = a.r & 7;
  float day = uFrame / ${n(DAY)}, w = day * 6.283185307179586, b = (float(a.b & 15) + 0.5) / 16.0;
  float dx = (float(at.x) + 0.5 - ${n(OX)}) / 2.0, dy = float(at.y) + 0.5 - ${n(OY)}, p = dx + dy, q = dy - dx;
  bool shaded = (a.r & 64) != 0;
  if (kind == 4) {
    vec3 deep = texelFetch(uLight, at + ivec2(0, ${H}), 0).rgb * 255.0;
    float d = deep.r / 255.0, off = deep.g / 8.0;
    if (uTop < 0.5) {
      float v = sin(p * 0.21 + 1.7 * sin(q * 0.083 + 3.0 * w) + 2.0 * w) + sin(q * 0.19 - 1.5 * sin(p * 0.091 - 2.0 * w) - 3.0 * w) + sin((p + q) * 0.125 + 4.0 * w);
      if (abs(v - 0.35) < 0.2 * (1.2 - d) && b < 0.86 - d * 0.55) c.rgb = mix(c.rgb, NET, max(0.0, 0.6 - d * 0.85));
      finalColor = vec4(c.rgb, 1.0);
      return;
    }
    vec4 over = vec4(0.0);
    if ((a.r & 128) != 0) { // a glint: a short level dash that comes and goes
      float turn = mod(float(a.g) / 12.0 + uFrame * float(((a.b >> 4) & 3) + 1) / 12.0, 12.0);
      int span = turn < 2.0 ? 2 + (a.b >> 6) : turn < 3.0 ? 2 : 0;
      if ((at.x + (at.y >> 1) * 7) % 13 < span) over = vec4(GLINT, 1.0);
    }
    float lap = 8.0 + 2.2 * sin(p * 0.09 + 4.0 * w) + 1.2 * sin(p * 0.23 - 6.0 * w);
    if (abs(off - lap) < 0.9 && (a.r & 8) != 0) over = vec4(FOAM, 1.0);
    float lap2 = lap + 7.0 + 2.0 * sin(p * 0.05 - 4.0 * w);
    if (abs(off - lap2) < 0.7 && b < 0.5 && (a.r & 16) != 0) over = vec4(NET, 1.0);
    if (shaded) over = vec4(over.rgb * 0.5, max(over.a, 0.5));
    finalColor = over;
    return;
  }
  if (kind == 1 && (a.r & 32) != 0) { // the wind: a band that passes twice a day and tips the blades a tone up
    float v = sin(p * 0.034 + q * 0.021 + 0.8 * sin(q * 0.05) - 4.0 * w);
    if (v > 0.8 && b < (v - 0.8) * 2.4) c.rgb = GUST * (shaded ? 0.5 : 1.0);
  }
  if (kind > 4) { // the lake's side, under the front edges: the light goes down it
    bool left = kind == 6;
    float along = left ? float(at.x) - ${n(OX - LQ)} : ${n(OX + LP - 1)} - float(at.x);
    float h = float(at.y) - floor(${n(OY)} + (along + (left ? ${n(LQ)} : ${n(LP)})) / 2.0);
    if (sin(along * 0.12 + h * 0.10 + 2.0 * w) + sin(along * 0.05 - 3.0 * w + 1.0) > 1.15 && b < 0.7 - h / ${n(LIP)} * 0.5) c.rgb = mix(c.rgb, NET, 0.5);
  }
  finalColor = vec4(c.rgb * c.a, c.a);
}`;
const quad = `#version 300 es
in vec2 vPx;
in vec4 vTint;
out vec4 finalColor;
uniform sampler2D uPicture;
uniform float uPx; // the screen's own pixels to one art pixel
void main() {
  // inside an art pixel its own colour; within half a screen pixel of a seam, the two mixed by how much of each it covers
  vec2 f = fract(vPx);
  vec2 at = floor(vPx) + clamp(f * uPx, 0.0, 0.5) + clamp((f - 1.0) * uPx + 0.5, 0.0, 0.5);
  finalColor = texture(uPicture, at / vec2(${n(W)}, ${n(H)})) * vTint;
}`;

const precise = { preferredVertexPrecision: 'highp', preferredFragmentPrecision: 'highp' } as const; // (the net of light is sines of large numbers)

/** The ground's shader for one of its two layers. */
export function groundShader(groundT: Texture, lightT: Texture, top: boolean): Shader {
  return new Shader({
    glProgram: GlProgram.from({ vertex, fragment: ground, name: 'meadow-ground', ...precise }),
    resources: {
      uGround: groundT.source, uLight: lightT.source,
      meadow: new UniformGroup({ uFrame: { value: 0, type: 'f32' }, uTop: { value: top ? 1 : 0, type: 'f32' } }),
    },
  });
}
export function quadShader(picture: Texture): Shader {
  return new Shader({
    glProgram: GlProgram.from({ vertex, fragment: quad, name: 'meadow-quad', ...precise }),
    resources: { uPicture: picture.source, meadow: new UniformGroup({ uPx: { value: 1, type: 'f32' } }) },
  });
}
/** Sets a number of a shader made here. */
export function setUniform(s: Shader, name: 'uFrame' | 'uPx', value: number): void {
  (s.resources.meadow as UniformGroup).uniforms[name as never] = value as never;
}
