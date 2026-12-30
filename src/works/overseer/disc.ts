/** THE DISC OF THE BLACK HOLE TURNS, the part that is drawn (overseer/disc-plan.ts says how fast; the baker is
 *  scripts/overseer/disc.py).
 *
 *  A picture of it that is turned, or one that melts into the next, would have half dots and tones between two tones (owner:
 *  "I want the black hole to be pixelated"). So THE LIGHT MOVES FIRST, AND TONES AND DOTS ARE MADE OF IT AFTER: a small
 *  picture, a px a dot, made again ten times a second, and the hole's sprite shows that one instead of its cut of the sheet.
 *  How solid a dot is comes from the sheet alone and never changes: nothing shows through the hole.
 *
 *  AT FULL ONLY. The others fetch nothing and keep the still one, as does everyone under MOTION OFF. It has a time of its own
 *  that starts where the still one stands and goes on only where it may: so there is no jump as its numbers come, as he comes
 *  into sight, as a film is done or as the tier changes.
 *
 *  ONE FOR THE ENGINE, as the ring is (overseer/ring.ts). */
import { BufferImageSource, Container, Geometry, GlProgram, Mesh, Rectangle, RendererType, RenderTexture, Shader, Texture, UniformGroup } from 'pixi.js';
import type { Application, Sprite, WebGLRenderer } from 'pixi.js';
import { reducedMotion } from '../../lib/env';
import { quality } from '../../lib/quality';
import { discNumbers, staysUp } from '../designs';
import { onEngineEnd } from '../engine';
import type { ViewRect } from '../priority';
import { cut } from './cut';
import deep from './deep.json';
import disc from './disc.json';
import { PAINTS, ROWS, STARTS, TURN, unpack } from './disc-plan';

const [W, H] = disc.size, [LEFT, TOP] = deep.dots.pics.hole;
const one = (v: number): string => (Number.isInteger(v) ? `${v}.0` : `${v}`);
const list = (type: string, all: string[]): string => `${type}[](${all.join(', ')})`;
const levels = disc.bits.map((b) => 2 ** b);

const vertex = `#version 300 es
in vec2 aPosition;
out vec2 vDot;
uniform mat3 uProjectionMatrix;
uniform mat3 uWorldTransformMatrix;
uniform mat3 uTransformMatrix;
void main() {
  vDot = aPosition;
  gl_Position = vec4((uProjectionMatrix * uWorldTransformMatrix * uTransformMatrix * vec3(aPosition, 1.0)).xy, 0.0, 1.0);
}`;
const fragment = `#version 300 es
precision highp float;
precision highp int;
in vec2 vDot;
out vec4 finalColor;
uniform highp sampler2D uNumbers;
uniform sampler2D uSheet;
uniform float uTurned; // 0..1
const vec2 SIZE = vec2(${one(W)}, ${one(H)});
const float AT[${disc.at.length}] = ${list('float', disc.at.map(one))};
const vec3 TONES[${disc.tones.length}] = ${list('vec3', disc.tones.map((t) => `vec3(${[0, 2, 4].map((i) => one(parseInt(t.slice(i, i + 2), 16))).join(', ')})`))};
const float DOTS[16] = float[](0.0, 8.0, 2.0, 10.0, 12.0, 4.0, 14.0, 6.0, 3.0, 11.0, 1.0, 9.0, 15.0, 7.0, 13.0, 5.0);
ivec4 of(ivec2 at) { return ivec4(texelFetch(uNumbers, at, 0) * 255.0 + 0.5); }
/** how far out on the disc a dot looks */
float place(ivec4 q) { return float(q.r * 4 + (q.b & 3)) / ${one(levels[0])}; }
float cell(int out_, int round_) { return texelFetch(uNumbers, ivec2(out_, ${H} + round_), 0).r; }
float octave(int from, float a, float b) {
  int i = from + int(a), j = int(b);
  a = smoothstep(0.0, 1.0, fract(a));
  b = smoothstep(0.0, 1.0, fract(b));
  return mix(mix(cell(i, j), cell(i, j + 1), b), mix(cell(i + 1, j), cell(i + 1, j + 1), b), a);
}
float streaks(float o, float w) {
  o = clamp(o, 0.0, 0.999);
  float t = ${disc.noise.map(([rows, cols, share], k) => `${one(share)} * octave(${STARTS[k]}, o * ${one(rows)}, w * ${one(cols)})`).join(' + ')};
  return pow(clamp(t - 0.22, 0.0, 1.0), 1.35);
}
void main() {
  ivec2 at = ivec2(floor(vDot));
  ivec4 q = of(at);
  if (q.b < 4) { finalColor = texelFetch(uSheet, at + ivec2(${LEFT}, ${TOP}), 0); return; } // (it never changes)
  // the light: what does not turn, and the streaks at two places in the dot, a quarter of it over its middle and under it
  ivec4 over = of(at - ivec2(0, 1)), under = of(at + ivec2(0, 1));
  float slope = over.b < 4 || under.b < 4 ? 0.0 : place(under) - place(over);
  slope = abs(slope) < ${one(disc.apart)} ? slope / 8.0 : 0.0;
  float o = place(q), w = fract(float(q.g * 2 + (q.a & 1)) / ${one(levels[1])} - uTurned);
  float gain = float(q.b >> 2) / ${one(levels[2] - 1)}, base = float(q.a >> 1) / ${one(levels[3] - 1)};
  float light = base * base * ${one(disc.most[1])} + gain * gain * ${one(disc.most[0])} * 0.5 * (streaks(o - slope, w) + streaks(o + slope, w));
  // ...and only now its tone and its dot, as scripts/overseer/deep.py makes them
  vec2 far = min(vec2(at), SIZE - 1.0 - vec2(at)) / (SIZE * 0.16);
  float v = 1.02 * (1.0 - exp(-1.25 * light)) * smoothstep(0.0, 1.0, min(far.x, far.y)), t = 0.0;
  for (int i = 1; i < ${disc.at.length}; i++) t += clamp((v - AT[i - 1]) / (AT[i] - AT[i - 1]), 0.0, 1.0);
  t = floor(t + 0.5 + 0.56 * clamp(t - 1.0, 0.0, 1.0) * (DOTS[(at.y & 3) * 4 + (at.x & 3)] / 16.0 - 0.5));
  finalColor = vec4(TONES[clamp(int(t), 0, ${disc.tones.length - 1})] / 255.0, 1.0);
}`;

export interface Disc {
  /** Puts the hole as it is now into its sprite. `calm`: MOTION OFF; `halt`: nothing moves now (a film is awake). */
  tick(dtMs: number, hole: Sprite, view: ViewRect, calm: boolean, halt: boolean): void;
  /** how far round, 0..1, how often it has been painted, and does the sprite show it (the proofs' probe) */
  state(): { turned: number; painted: number; shown: boolean };
}

let made: Disc | null = null;
/** The engine's disc. */
export function discOf(app: Application, dots: Texture): Disc {
  return (made ??= build(app, dots));
}

interface Drawn { picture: RenderTexture; feed(texels: Uint8Array): void; draw(turned: number): void; end(): void }

function build(app: Application, dots: Texture): Disc {
  const still = cut(dots, deep.dots, 'hole');
  let asked = app.renderer.type !== RendererType.WEBGL || (app.renderer as WebGLRenderer).context.webGLVersion !== 2; // (one that cannot never asks)
  let drawn: Drawn | null = null, fed = false, ended = false, stands = false, turned = 0, waited = 0, painted = 0;

  /** The card makes its program ready, which takes it as long as several pictures of the floor. */
  function warm(): Drawn {
    if (!drawn) { drawn = drawnOf(app, dots); drawn.draw(0); }
    return drawn;
  }
  if (!asked && quality.tier() === 2 && !reducedMotion()) warm(); // (so under the loading screen, not in the middle of a drag)
  async function ask(): Promise<void> {
    asked = true;
    try {
      warm();
      const parts = unpack(await discNumbers());
      let r = parts.next();
      while (!r.done) { await new Promise((go) => { setTimeout(go, 0); }); r = parts.next(); }
      if (ended) return;
      drawn!.feed(r.value);
      fed = true;
    } catch { if (!ended) drop(); /* the still one it is */ }
  }
  function drop(): void { drawn?.end(); drawn = null; stands = false; }
  /** Its first picture is the still one, dot for dot. Where a card reckons otherwise, the still one stays. */
  function looksRight({ picture }: Drawn): boolean {
    const rows = (of: Texture, x: number, y: number): Uint8ClampedArray => {
      const part = new Texture({ source: of.source, frame: new Rectangle(x, y, W, 4) }), { pixels } = app.renderer.extract.pixels({ target: part, resolution: 1 });
      part.destroy();
      return pixels;
    };
    return [180, 268, 350, 520].every((y) => {
      const a = rows(picture, 0, y), b = rows(still, LEFT, TOP + y);
      return a.filter((v, i) => Math.abs(v - b[i]) > 1).length < a.length / 200;
    });
  }

  const again = (): void => { stands = false; }; // (a lost graphics context comes back empty)
  app.canvas.addEventListener('webglcontextrestored', again);
  onEngineEnd(() => {
    made = null;
    ended = true;
    app.canvas.removeEventListener('webglcontextrestored', again);
    drop();
  });

  return {
    state: () => ({ turned, painted, shown: stands }),
    tick(dtMs, hole, view, calm, halt) {
      const w = (W / 2) * hole.scale.x, h = (H / 2) * hole.scale.y;
      const seen = hole.x + w > view.x && hole.x - w < view.x + view.w && hole.y + h > view.y && hole.y - h < view.y + view.h;
      const goes = quality.tier() === 2 && !calm && !halt && seen;
      if (goes && !asked) void ask();
      if (calm) { turned = 0; stands = false; } // (the still one; and from there on again)
      else if (drawn && fed) {
        if (goes && stands) { turned = (turned + dtMs / 1000 / TURN) % 1; waited += dtMs; }
        // (what went with a lost card comes back at any tier)
        if (stands ? goes && waited >= 1000 / PAINTS - 1 : goes || turned > 0) {
          drawn.draw(turned);
          waited = 0;
          stands = true;
          if (!painted++ && !looksRight(drawn)) drop();
        }
      }
      hole.texture = stands && drawn ? drawn.picture : still;
    },
  };
}

/** Everything that draws it. Until it is fed no dot of it lives, and its picture is the still one. */
function drawnOf(app: Application, dots: Texture): Drawn {
  const numbersOf = (resource: Uint8Array, width: number, height: number): BufferImageSource => new BufferImageSource({ resource, width, height, format: 'rgba8unorm', alphaMode: 'no-premultiply-alpha', scaleMode: 'nearest', autoGarbageCollect: false });
  let numbers = numbersOf(new Uint8Array(4), 1, 1);
  const picture = RenderTexture.create({ width: W, height: H, resolution: 1, antialias: false, scaleMode: 'nearest' });
  staysUp(picture);
  const how = new UniformGroup({ uTurned: { value: 0, type: 'f32' } });
  const shader = new Shader({ glProgram: GlProgram.from({ vertex, fragment, name: 'disc', preferredVertexPrecision: 'highp', preferredFragmentPrecision: 'highp' }), resources: { uNumbers: numbers, uSheet: dots.source, how } });
  const geometry = new Geometry({ attributes: { aPosition: new Float32Array([0, 0, W, 0, W, H, 0, H]) }, indexBuffer: new Uint32Array([0, 1, 2, 0, 2, 3]) });
  const root = new Container(), quad = new Mesh({ geometry, shader });
  quad.blendMode = 'none';
  root.addChild(quad);
  return {
    picture,
    feed(texels) {
      const none = numbers;
      shader.resources.uNumbers = numbers = numbersOf(texels, W, ROWS);
      none.destroy();
    },
    draw(turned) {
      how.uniforms.uTurned = turned;
      app.renderer.render({ container: root, target: picture, clear: true, clearColor: [0, 0, 0, 0] });
    },
    end() { root.destroy({ children: true }); geometry.destroy(); shader.destroy(); numbers.destroy(); picture.destroy(true); },
  };
}
