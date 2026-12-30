/** THE STORM AND THE RAILWAY round the overseer, the part that is drawn (overseer/ring-plan.ts says where everything is).
 *
 *  TWO SMALL PICTURES, what passes behind him and what passes before him, a px a dot of his. Each is put together in three
 *  steps: the clouds and the haze under the track and those over it are painted as LIGHT alone, how bright and how thick; one
 *  shader turns that into thirteen tones of black and grey and their dots; the track lies between the two. So a cloud in the shade is a
 *  darker cloud and no greyer one, and haze over a cloud is one air with it.
 *
 *  ALL OF IT IS DONE IN HIS DOTS, never in the screen's px (an eighth of them), one side at a time, and only as often as the
 *  drift needs: the floor's own sixty frames a second pay for two plain pictures. Out of sight, while a film is awake, at LITE
 *  and under MOTION OFF nothing is painted.
 *
 *  ONE FOR THE ENGINE (works/engine.ts), as the meadow is: it goes from floor to floor. Without WebGL 2 the track stands
 *  alone in the dark. */
import { Container, Geometry, GlProgram, Mesh, RendererType, RenderTexture, Shader, Sprite, UniformGroup } from 'pixi.js';
import type { Application, Texture, WebGLRenderer } from 'pixi.js';
import { quality } from '../../lib/quality';
import { staysUp } from '../designs';
import { onEngineEnd } from '../engine';
import { cut } from './cut';
import deep from './deep.json';
import { bobOf, cloudAt, cloudsOf, DRAWN, FOOT, LAMPS, LAYS, onRing, PUFF, puffAt, puffsOf, ROWS, SIDES, striking, type Lay } from './ring-plan';
import { grey } from './plan';

/** Tint takes light away and gives none, so everything is painted this much darker and the shader gives it back. */
const HEAD = 2;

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
/** The storm's own colours, from its night to its light: black and dark grey (owner, 2026-12-30: "turn the clouds to dark grey black"; they were his violets). */
const TONES = [0x050506, 0x08080a, 0x0c0c0f, 0x111114, 0x17171b, 0x1e1e23, 0x26262c, 0x303037, 0x3c3c44, 0x4b4b54, 0x5e5e68, 0x767681, 0x93939e];
const rgb = (h: number): string => `vec3(${[h >> 16, (h >> 8) & 255, h & 255].map((v) => (v / 255).toFixed(5)).join(', ')})`;
const fragment = `#version 300 es
in vec2 vPx;
in vec4 vTint;
out vec4 finalColor;
uniform sampler2D uPicture;
uniform float uTop; // the light that is stored as 1
const vec3 TONES[${TONES.length}] = vec3[](${TONES.map(rgb).join(', ')});
const float DOTS[16] = float[](0.0, 8.0, 2.0, 10.0, 12.0, 4.0, 14.0, 6.0, 3.0, 11.0, 1.0, 9.0, 15.0, 7.0, 13.0, 5.0);
void main() {
  ivec2 at = ivec2(floor(vPx));
  vec4 c = texelFetch(uPicture, at, 0);
  float dot = (DOTS[(at.y & 3) * 4 + (at.x & 3)] + 0.5) / 16.0;
  float cover = floor(c.a * 6.0 + dot * 0.98) / 6.0;
  float light = clamp(c.r / max(c.a, 0.004) * uTop, 0.0, 1.0);
  finalColor = vec4(TONES[int(floor(light * ${TONES.length - 1}.0 + 0.5 + (dot - 0.5) * 0.62))] * cover, cover) * vTint;
}`;

export interface Ring {
  /** what passes behind him, and before him; dots from his middle */
  readonly back: Container;
  readonly front: Container;
  /** `t`: the time of what is round him, s; `still`: nothing moves (its lightning goes out) */
  tick(dtMs: number, t: number, still: boolean): void;
  /** its pictures' time, s (-1: not painted) and how many have been painted (the proofs' probe) */
  state(): { at: number; painted: number };
}

let made: Ring | null = null;
/** The engine's ring, made at the first asking. */
export function ringOf(app: Application, soft: Texture, dots: Texture, clouds: Texture): Ring {
  return (made ??= build(app, soft, dots, clouds));
}

function build(app: Application, soft: Texture, dots: Texture, storm: Texture): Ring {
  const back = new Container(), front = new Container(), { corners } = deep.ring;
  const webgl2 = app.renderer.type === RendererType.WEBGL && (app.renderer as WebGLRenderer).context.webGLVersion === 2;
  const lights = webgl2 ? lightsOf(app, soft, storm) : null;
  const sides = [sideOf(back, false), sideOf(front, true)];

  /** One side of him: its picture, and what is put into it. */
  function sideOf(shown: Container, before: boolean): { draw(t: number, calm: boolean): void; end(): void } {
    const lays = LAYS.filter((l) => l.before === before), [x, y, w, h] = SIDES[before ? 1 : 0], name = before ? 'front' : 'back';
    const picture = pictureOf(w, h), root = new Container(), layers = lights ? lays.map((l, i) => lights.layer(l, i)) : [], stones: { s: Sprite; y: number }[] = [];
    root.position.set(-x, -y);
    const put = (n: keyof typeof corners): Sprite => {
      const s = new Sprite(cut(dots, deep.dots, n));
      s.position.set(corners[n][0], corners[n][1]);
      root.addChild(s);
      return s;
    };
    if (layers[0]) root.addChild(layers[0].quad);
    for (const a of LAMPS) if (Math.sin(a) > 0 === before) { // (the lamps by the line light the cloud beside them)
      const s = put('lamplight'), p = onRing(a, 20, 6);
      s.position.set(Math.round(p.x) + corners.lamplight[0], Math.round(p.y) + corners.lamplight[1]);
      s.blendMode = 'add';
    }
    for (const n of Object.keys(corners) as (keyof typeof corners)[]) if (n.startsWith(`stone${name}`)) { const s = put(n); stones.push({ s, y: s.y }); }
    put(`track${name}`);
    if (layers[1]) root.addChild(layers[1].quad);
    const sprite = new Sprite(picture);
    sprite.position.set(x, y);
    shown.addChild(sprite);
    return {
      draw(t, calm) {
        for (const l of layers) l.paint(t, calm);
        stones.forEach((q, i) => { q.s.y = q.y + bobOf(i, t); });
        app.renderer.render({ container: root, target: picture, clear: true, clearColor: [0, 0, 0, 0] });
      },
      end() { shown.removeFromParent(); shown.destroy({ children: true }); root.destroy({ children: true }); picture.destroy(true); for (const l of layers) l.end(); },
    };
  }

  let at = -1, painted = 0, next = 0, wait = 0, was = false;
  const paint = (t: number, calm: boolean): void => { sides[next].draw(t, calm); next = 1 - next; painted++; at = t; };
  const again = (): void => { at = -1; }; // (a lost graphics context comes back empty)
  app.canvas.addEventListener('webglcontextrestored', again);
  onEngineEnd(() => {
    made = null;
    app.canvas.removeEventListener('webglcontextrestored', again);
    for (const q of sides) q.end();
    lights?.end();
  });

  return {
    back, front,
    state: () => ({ at, painted }),
    tick(dtMs, t, still) {
      const rate = DRAWN[quality.tier()], calm = still || !rate;
      if (at < 0 || (calm && !was && striking(at))) { paint(t, calm); paint(t, calm); } // (the first picture; no lightning stands still in the sky)
      was = calm;
      if (calm) return;
      const due = 1000 / (rate * 2);
      wait = Math.min(wait + dtMs, 2 * due);
      if (wait < due) return;
      wait -= due;
      paint(t, false);
    },
  };
}

function pictureOf(w: number, h: number): RenderTexture {
  const picture = RenderTexture.create({ width: w, height: h, resolution: 1, antialias: false, scaleMode: 'nearest' });
  staysUp(picture); // (nobody paints it again while he is out of sight)
  return picture;
}

/** What the clouds are painted into as light, and what turns it into tones: two pictures, under the track and over it, which
 *  both sides use in turn. */
function lightsOf(app: Application, soft: Texture, storm: Texture): { layer(lay: Lay, i: number): Painted; end(): void } {
  const program = GlProgram.from({ vertex, fragment, name: 'storm', preferredVertexPrecision: 'highp', preferredFragmentPrecision: 'highp' });
  const pots = [0, 1].map((i) => {
    const mine = LAYS.filter((_, k) => k % 2 === i), picture = pictureOf(Math.max(...mine.map((l) => l.box[2])), Math.max(...mine.map((l) => l.box[3])));
    return { picture, shader: new Shader({ glProgram: program, resources: { uPicture: picture.source, storm: new UniformGroup({ uTop: { value: deep.ring.light * HEAD, type: 'f32' } }) } }) };
  });
  return {
    layer: (lay, i) => layerOf(app, lay, pots[i].picture, pots[i].shader, soft, storm),
    end() { for (const p of pots) { p.shader.destroy(); p.picture.destroy(true); } },
  };
}

interface Painted { quad: Container; paint(t: number, calm: boolean): void; end(): void }
/** One of the four layers: what is painted as light into `picture`, and the quad that shows it in tones. */
function layerOf(app: Application, lay: Lay, picture: RenderTexture, shader: Shader, soft: Texture, storm: Texture): Painted {
  const [x, y, w, h] = lay.box, root = new Container();
  root.position.set(-x, -y);
  const many = (n: number): Sprite[] => {
    const group = new Container(), list = Array.from({ length: n }, () => new Sprite());
    group.addChild(...list);
    root.addChild(group);
    return list;
  };
  const coats = lay.paint.map((p) => {
    if (typeof p !== 'number') {
      const puffs = puffsOf(p), list = many(puffs.length);
      list.forEach((s, i) => { s.texture = cut(soft, deep.soft, `puff${puffs[i].kind}`); s.anchor.set(0.5); s.scale.set(PUFF); });
      return (t: number): void => list.forEach((s, i) => {
        const q = puffAt(puffs[i], p, lay.before, t);
        s.visible = q.strong > 0;
        if (!s.visible) return;
        s.position.set(Math.round(q.x), Math.round(q.y));
        s.alpha = q.strong;
        s.tint = grey(q.tone / deep.ring.light / HEAD);
      });
    }
    const clouds = cloudsOf(p), list = many(ROWS[p].n);
    return (t: number, calm: boolean): void => {
      // (the nth sprite is always the nth from behind: the clouds change places, the drawing list never does)
      const seen = clouds.map((c) => ({ kind: c.kind, q: cloudAt(c, p, t, calm) })).filter(({ q }) => (lay.before ? q.before > 0 : q.before < 1)).sort((a, b) => a.q.near - b.q.near);
      list.forEach((s, i) => {
        const c = seen[i];
        s.visible = c !== undefined;
        if (!c) return;
        const pic = cut(storm, deep.clouds, `cloud${c.kind}`);
        s.texture = pic;
        s.position.set(Math.round(c.q.x) - (pic.width >> 1), Math.round(c.q.y) - Math.trunc(pic.height * FOOT));
        s.alpha = lay.before ? c.q.before : 1; // (behind him it is whole until it is whole before him)
        s.tint = grey(c.q.lit / HEAD);
      });
    };
  });

  const geometry = new Geometry({ attributes: { aPosition: new Float32Array([0, 0, w, 0, w, h, 0, h]) }, indexBuffer: new Uint32Array([0, 1, 2, 0, 2, 3]) });
  const quad = new Mesh({ geometry, shader });
  quad.position.set(x, y);
  return {
    quad,
    paint(t, calm) {
      for (const coat of coats) coat(t, calm);
      app.renderer.render({ container: root, target: picture, clear: true, clearColor: [0, 0, 0, 0] });
    },
    end() { root.destroy({ children: true }); geometry.destroy(); },
  };
}
