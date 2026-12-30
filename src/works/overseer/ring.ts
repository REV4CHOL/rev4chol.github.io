/** THE CLOUDS AND THE RAILWAY round the overseer, the part that is drawn (overseer/ring-plan.ts says where everything is).
 *
 *  TWO SMALL PICTURES, what passes behind him and what passes before him, a px a dot of his. What is in one, from the farthest:
 *  the clouds and the haze under the track, the lamps' light on them, the loose stones, the track, THE SHIFTING CITY
 *  (overseer/city.ts), the clouds and the haze over it. Clouds are painted as LIGHT alone, how bright and how thick, each
 *  layer into a picture of its own, A PX OF IT THREE OF HIS DOTS (owner: "I need it to be more pixelated"; and a ninth of the
 *  memory); one shader turns that into eight tones of moonlight and their dots. So a cloud in the shade is a darker cloud
 *  and no greyer one, and haze over a cloud is one air with it.
 *
 *  ALL OF IT IS DONE IN HIS DOTS, never in the screen's px (an eighth of them), and only as often as something in it has
 *  moved: one layer of cloud at a time, and the side of him the city is on. The floor's own sixty frames a second pay for
 *  two plain pictures. Out of sight, while a film is awake, at LITE and under MOTION OFF nothing is painted.
 *
 *  ONE FOR THE ENGINE (works/engine.ts), as the meadow is: it goes from floor to floor. Without WebGL 2 the track stands
 *  alone in the dark. */
import { Container, Geometry, GlProgram, Mesh, RendererType, RenderTexture, Shader, Sprite } from 'pixi.js';
import type { Application, Texture, WebGLRenderer } from 'pixi.js';
import { quality } from '../../lib/quality';
import { staysUp } from '../designs';
import { onEngineEnd } from '../engine';
import { cityOf, type City } from './city';
import { paceAt, platesAt, RUNS, stepAt } from './city-plan';
import { cut } from './cut';
import deep from './deep.json';
import { bobOf, cloudAt, cloudsOf, DRAWN, feetAt, FOOT, LAMPS, LAYS, onRing, PUFF, puffAt, puffsOf, PX, ROWS, SIDES, SPOTLIGHT, THINS, type Lay } from './ring-plan';
import { CLOUDLIGHT as L, comes, SUN } from './light';

/** Tint takes light away and gives none, so everything is painted this much darker and the shader gives it back. */
const HEAD = 2;
/** What a cloud or a puff is painted with: its light, and in the blue how near the black hole's light is. */
const lightOf = (light: number, x: number, y: number, near: number, haze = 1): number => {
  const c = L.hole * haze * comes(x, y, near), right = Math.min(1, Math.max(0, 0.5 + (SUN.x - x) / 500)), put = (v: number): number => Math.round(255 * Math.min(1, Math.max(0, v / HEAD)));
  return (put(light * L.night * (0.4 + 0.6 * haze)) << 16) | (put(c * right) << 8) | put(c * (1 - right));
};

const vertex = `#version 300 es
in vec2 aPosition;
in vec2 aFrom; // where the layer begins, dots from his middle
out vec2 vPx;
out vec4 vTint;
flat out vec2 vFrom;
uniform mat3 uProjectionMatrix;
uniform mat3 uWorldTransformMatrix;
uniform vec4 uWorldColorAlpha;
uniform mat3 uTransformMatrix;
uniform vec4 uColor;
void main() {
  gl_Position = vec4((uProjectionMatrix * uWorldTransformMatrix * uTransformMatrix * vec3(aPosition, 1.0)).xy, 0.0, 1.0);
  vPx = aPosition;
  vFrom = aFrom;
  vTint = uColor * uWorldColorAlpha;
}`;
/** The clouds' tones, from their shade to their light: moonlight, and by the black hole's light nearer to its violet. */
export const MOON = [0x0f1b56, 0x1e388e, 0x3761c0, 0x6092e2, 0x91bdf5, 0xbfddfe, 0xe2f2ff, 0xffffff], HOLE = [0x1c1a5c, 0x3d3b98, 0x6768d0, 0x929aed, 0xb7c3fa, 0xd6e0fe, 0xedf3ff, 0xffffff];
/** ...and under the films: the same clouds at night, dim and quiet. */
export const NIGHT = [0x080b1c, 0x0d1229, 0x131b3b, 0x1a254d, 0x23305f, 0x2d3c70, 0x384981, 0x455792];
const rgb = (h: number): string => `vec3(${[h >> 16, (h >> 8) & 255, h & 255].map((v) => (v / 255).toFixed(5)).join(', ')})`;
const fragment = `#version 300 es
in vec2 vPx;
in vec4 vTint;
flat in vec2 vFrom;
out vec4 finalColor;
uniform sampler2D uPicture;
const vec3 NIGHT[${NIGHT.length}] = vec3[](${NIGHT.map(rgb).join(', ')});
const vec3 MOON[${MOON.length}] = vec3[](${MOON.map(rgb).join(', ')});
const vec3 HOLE[${HOLE.length}] = vec3[](${HOLE.map(rgb).join(', ')});
const float DOTS[16] = float[](0.0, 8.0, 2.0, 10.0, 12.0, 4.0, 14.0, 6.0, 3.0, 11.0, 1.0, 9.0, 15.0, 7.0, 13.0, 5.0);
void main() {
  ivec2 at = ivec2(floor(vPx / ${PX}.0));
  vec4 c = texelFetch(uPicture, at, 0);
  float dot = (DOTS[(at.y & 3) * 4 + (at.x & 3)] + 0.5) / 16.0;
  float thins = smoothstep(${THINS[0].toFixed(1)}, ${THINS[1].toFixed(1)}, vFrom.y + (float(at.y) + 0.5) * ${PX}.0);
  float cover = floor(c.a * (1.0 - 0.8 * thins) * 4.0 + 0.5 + (dot - 0.5) * mix(0.4, 1.0, min(1.0, 4.0 * thins))) / 4.0;
  vec3 three = c.rgb / max(c.a, 0.004) * ${HEAD}.0; // (the night's own, the hole's from the right of it, and from its left)
  float all = three.r + three.g + three.b, light = clamp(all * 1.12 / (1.0 + 0.36 * all), 0.0, 1.0); // (it never burns out)
  int i = int(floor(light * ${MOON.length - 1}.0 + 0.5 + (dot - 0.5) * 0.8));
  float hole = floor(clamp((three.g + three.b) / max(three.r + three.g + three.b, 0.01) * 1.25, 0.0, 1.0) * 6.0 + dot) / 6.0;
  // (a px of a cloud has one colour, and the next one a hair lighter: many small steps, their edges lost in the dots)
  float day = smoothstep(${SPOTLIGHT.night.toFixed(1)}, ${SPOTLIGHT.day.toFixed(1)}, vFrom.x + (float(at.x) + 0.5) * ${PX}.0);
  day = floor(day * 24.0 + dot) / 24.0;
  finalColor = vec4(mix(NIGHT[i], mix(MOON[i], HOLE[i], hole), day) * cover, cover) * vTint;
}`;

export interface Ring {
  /** what passes behind him, and before him; dots from his middle */
  readonly back: Container;
  readonly front: Container;
  /** `t`: the time of what is round him, s; `still`: nothing moves; `low`: how far under his middle the window ends, dots */
  tick(dtMs: number, t: number, still: boolean, low?: number): void;
  /** the city's solids and their sheet have come: it is on the line from the next picture on (however late they are; once) */
  ride(bytes: ArrayBuffer, sheet: Texture): void;
  /** its pictures' time, s (-1: not painted), how many layers of cloud have been painted, how often the city has been drawn and at which step of its way, s (the proofs' probe) */
  state(): { at: number; painted: number; ran: number; rode: number };
}

let made: Ring | null = null;
/** The engine's ring, made at the first asking. */
export function ringOf(app: Application, soft: Texture, dots: Texture, clouds: Texture): Ring {
  return (made ??= build(app, soft, dots, clouds));
}

function build(app: Application, soft: Texture, dots: Texture, sheet: Texture): Ring {
  const back = new Container(), front = new Container(), { corners } = deep.ring;
  const webgl2 = app.renderer.type === RendererType.WEBGL && (app.renderer as WebGLRenderer).context.webGLVersion === 2;
  const program = webgl2 ? GlProgram.from({ vertex, fragment, name: 'clouds', preferredVertexPrecision: 'highp', preferredFragmentPrecision: 'highp' }) : null;
  const layers = program ? LAYS.map((l) => layerOf(app, l, program, soft, sheet)) : [];
  let riders: City | null = null, ended = false;
  const sides = [sideOf(back, false), sideOf(front, true)];

  /** One side of him: its picture, and what is put into it. */
  function sideOf(shown: Container, before: boolean): { ridden: boolean; draw(t: number, anew?: boolean): void; end(): void } {
    const [x, y, w, h] = SIDES[before ? 1 : 0], name = before ? 'front' : 'back', mine = layers.filter((l) => l.before === before);
    const picture = pictureOf(w, h), root = new Container(), seat = new Container(), stones: { s: Sprite; y: number }[] = [];
    root.position.set(-x, -y);
    const put = (n: keyof typeof corners): Sprite => {
      const s = new Sprite(cut(dots, deep.dots, n));
      s.position.set(corners[n][0], corners[n][1]);
      root.addChild(s);
      return s;
    };
    if (mine[0]) root.addChild(mine[0].quad);
    for (const a of LAMPS) if (Math.sin(a) > 0 === before) { // (the lamps by the line light the cloud beside them)
      const s = put('lamplight'), p = onRing(a, 20, 6);
      s.position.set(Math.round(p.x) + corners.lamplight[0], Math.round(p.y) + corners.lamplight[1]);
      s.blendMode = 'add';
    }
    for (const n of Object.keys(corners) as (keyof typeof corners)[]) if (n.startsWith(`stone${name}`)) { const s = put(n); stones.push({ s, y: s.y }); }
    put(`track${name}`);
    root.addChild(seat);
    if (mine[1]) root.addChild(mine[1].quad);
    const sprite = new Sprite(picture);
    sprite.position.set(x, y);
    shown.addChild(sprite);
    return {
      ridden: false,
      draw(t, anew = false) {
        stones.forEach((q, i) => { q.s.y = q.y + bobOf(i, t); });
        if (riders) { // (one city, drawn into the side that is being made; where it was at its own last step: a cloud's picture between two of them does not move it)
          if (riders.shown.parent !== seat) seat.addChild(riders.shown);
          this.ridden = riders.draw(rode, before, anew);
        }
        app.renderer.render({ container: root, target: picture, clear: true, clearColor: [0, 0, 0, 0] });
      },
      end() { shown.removeFromParent(); shown.destroy({ children: true }); root.destroy({ children: true }); picture.destroy(true); },
    };
  }

  let at = -1, rode = 0, painted = 0, ran = 0, next = 0, clouds = 0, feet = 0;
  const paint = (t: number): number => { const i = next; layers[i].paint(t, feet); next = (next + 1) % layers.length; painted++; return LAYS[i].before ? 1 : 0; };
  const all = (t: number): void => { layers.forEach(() => paint(t)); rode = stepAt(t, RUNS[quality.tier()]); for (const q of sides) q.draw(t, true); at = t; };
  /** is it time for the next of `rate` a second? */
  const due = (waited: number, rate: number): boolean => rate > 0 && waited >= 1000 / rate - 1;
  const again = (): void => { at = -1; }; // (a lost graphics context comes back empty)
  app.canvas.addEventListener('webglcontextrestored', again);
  onEngineEnd(() => {
    made = null;
    ended = true;
    app.canvas.removeEventListener('webglcontextrestored', again);
    riders?.end();
    for (const q of sides) q.end();
    for (const l of layers) l.end();
  });

  return {
    back, front,
    state: () => ({ at, painted, ran, rode }),
    ride(bytes, sheet) {
      if (riders || ended || !webgl2) return;
      riders = cityOf(app, bytes, sheet);
      again();
    },
    tick(dtMs, t, still, low = 0) {
      const tier = quality.tier(), stood = feetAt(low); // (at LITE the clouds stand, the city rides)
      // (the haze at their feet comes with the window, whatever holds still, and no cloud goes on for it)
      if (stood !== feet) { feet = stood; if (at >= 0) { for (const l of layers) l.hazed(feet); sides[1].draw(at); } }
      if (at < 0) all(t);
      if (still) return;
      const changed = [false, false], each = DRAWN[tier] * Math.max(1, layers.length), step = stepAt(t, paceAt(tier, dtMs));
      clouds += dtMs;
      if (due(clouds, each)) { clouds = Math.min(clouds - 1000 / each, 1000 / each); if (layers.length) changed[paint(t)] = true; else changed[0] = changed[1] = true; }
      if (riders && (step > rode || t < rode)) { ran++; rode = step; const on = platesAt(rode); sides.forEach((q, i) => { if (q.ridden || on.some((p) => p.before === (i === 1))) changed[i] = true; }); }
      sides.forEach((q, i) => { if (changed[i]) { q.draw(t); at = t; } });
    },
  };
}

function pictureOf(w: number, h: number): RenderTexture {
  const picture = RenderTexture.create({ width: w, height: h, resolution: 1, antialias: false, scaleMode: 'nearest' });
  staysUp(picture); // (nobody paints it again while he is out of sight)
  return picture;
}

interface Painted {
  before: boolean; quad: Container;
  /** `feet`: how much of the haze at the clouds' feet there is, 0..1 */
  paint(t: number, feet: number): void;
  /** the same picture again with this much of that haze, if it has any */
  hazed(feet: number): void;
  end(): void;
}
/** One of the four layers of cloud: what is painted as light into its picture, and the quad that shows it in tones. */
function layerOf(app: Application, lay: Lay, program: GlProgram, soft: Texture, sheet: Texture): Painted {
  const [x, y, w, h] = lay.box, root = new Container();
  root.position.set(-x / PX, -y / PX); // (everything in it stands on whole px of a cloud)
  const many = (n: number): Sprite[] => {
    const group = new Container(), list = Array.from({ length: n }, () => new Sprite());
    group.addChild(...list);
    root.addChild(group);
    return list;
  };
  const coats = lay.paint.map((p) => {
    if (typeof p !== 'number') {
      const puffs = puffsOf(p), list = many(puffs.length);
      list.forEach((s, i) => { s.texture = cut(soft, deep.soft, `puff${puffs[i].kind}`); s.anchor.set(0.5); s.scale.set(PUFF / PX); });
      return (t: number, feet: number): void => list.forEach((s, i) => {
        const q = puffAt(puffs[i], p, lay.before, t);
        if (p.foot) q.strong *= feet;
        s.visible = q.strong > 0;
        if (!s.visible) return;
        s.position.set(Math.round(q.x / PX), Math.round(q.y / PX));
        s.alpha = q.strong;
        s.tint = lightOf(q.tone, q.x, q.y, q.near, 0.3);
      });
    }
    const clouds = cloudsOf(p), list = many(ROWS[p].n);
    return (t: number): void => {
      // (the nth sprite is always the nth from behind: the clouds change places, the drawing list never does)
      const seen = clouds.map((c) => ({ kind: c.kind, q: cloudAt(c, p, t) })).filter(({ q }) => (lay.before ? q.before > 0 : q.before < 1)).sort((a, b) => a.q.near - b.q.near);
      list.forEach((s, i) => {
        const c = seen[i];
        s.visible = c !== undefined;
        if (!c) return;
        const pic = cut(sheet, deep.clouds, `cloud${c.kind}`);
        s.texture = pic;
        s.position.set(Math.round(c.q.x / PX) - (pic.width >> 1), Math.round(c.q.y / PX) - Math.trunc(pic.height * FOOT));
        s.alpha = lay.before ? c.q.before : 1; // (behind him it is whole until it is whole before him)
        s.tint = lightOf(c.q.lit, c.q.x, c.q.y - 40, c.q.near);
      });
    };
  });

  const picture = pictureOf(w / PX, h / PX), shader = new Shader({ glProgram: program, resources: { uPicture: picture.source } });
  const geometry = new Geometry({ attributes: { aPosition: new Float32Array([0, 0, w, 0, w, h, 0, h]), aFrom: { buffer: new Float32Array([x, y, x, y, x, y, x, y]), format: 'float32x2' } }, indexBuffer: new Uint32Array([0, 1, 2, 0, 2, 3]) });
  const quad = new Mesh({ geometry, shader });
  quad.position.set(x, y);
  let last = 0;
  return {
    before: lay.before, quad,
    hazed(feet) { if (lay.paint.some((p) => typeof p !== 'number' && p.foot)) this.paint(last, feet); },
    paint(t, feet) {
      last = t;
      for (const coat of coats) coat(t, feet);
      app.renderer.render({ container: root, target: picture, clear: true, clearColor: [0, 0, 0, 0] });
    },
    end() { root.destroy({ children: true }); geometry.destroy(); shader.destroy(); picture.destroy(true); },
  };
}
