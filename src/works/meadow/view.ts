/** THE MEADOW, the part that is drawn (meadow/plan.ts says what it is and where everyone is).
 *
 *  ONE SMALL PICTURE: the whole scene is drawn twelve times a second into a texture of its own, one art pixel a pixel,
 *  and lies on the floor as one quad, so the floor's own sixty frames a second pay for a quad and no more. A picture
 *  out of sight is not redrawn.
 *
 *  THE SLAB IS THE SAFETY NET: the floor is built with its ultramarine slab as before, hidden while the meadow's files
 *  are coming, and it stands only where no meadow can: no files, no WebGL 2, shaders a machine will not build, a first
 *  picture that does not look right.
 *
 *  ONE FOR THE ENGINE (works/engine.ts): the scene, its shaders, its picture and the quad are made and looked at once, for
 *  the first floor that has the files, and go from floor to floor; a floor only gives the quad its place. */
import { Assets, Container, Geometry, Mesh, Rectangle, RendererType, RenderTexture, Sprite, Texture } from 'pixi.js';
import type { Application, Shader, WebGLRenderer } from 'pixi.js';
import { gsap } from 'gsap';
import { reducedMotion } from '../../lib/env';
import { quality } from '../../lib/quality';
import { design, MEADOW } from '../designs';
import { lost, onEngineEnd } from '../engine';
import { slabPlace, type Carpet } from '../slab';
import { groundShader, quadShader, setUniform } from './light';
import { DAY, FPS, H, LP, MARK, movers, OX, OY, standing, STILL, W, type Loop, type Mover } from './plan';
import scene from './scene.json';

/** On a machine at LITE (lib/quality.ts) every second picture of the day is left out: six a second. 1 plays it whole. */
const LITE_EVERY = 2;

/** A frame in the baked map: its place in the sheet and its size, then where it stands in its figure's box. */
type Cut = [x: number, y: number, w: number, h: number, dx: number, dy: number];
interface Figure { w: number; h: number; anchor: [number, number]; clips: Record<string, Cut[]> }
const figures = scene.figures as unknown as Record<string, Figure>;

export interface Meadow {
  readonly layer: Container;
  /** `view`: what the visitor sees of the floor, world px */
  tick(dtMs: number, view: { x: number; y: number; w: number; h: number }): void;
  /** the frame of the day it shows, and whether it stands (the proofs' probe) */
  state(): { stands: boolean; frame: number };
  /** the finished picture, for the proofs */
  readonly picture: Texture | null;
  destroy(): void;
}

/** The day goes on from floor to floor: a flip of the tab does not send the robot back to the morning. */
let clock = 0;

/** Each figure's frames, cut from the sheet once for every floor this visit builds. */
const cuts = new Map<string, Texture[]>();
function framesOf(fig: string, clip: string, sheet: Texture): Texture[] {
  const key = `${fig} ${clip}`;
  let list = cuts.get(key);
  if (!list) {
    const f = figures[fig];
    list = f.clips[clip].map(([x, y, w, h, dx, dy]) => (w === 0 ? Texture.EMPTY : new Texture({
      source: sheet.source, frame: new Rectangle(x, y, w, h), orig: new Rectangle(0, 0, f.w, f.h), trim: new Rectangle(dx, dy, w, h),
    })));
    cuts.set(key, list);
  }
  return list;
}
/** The soft shadow under someone who walks: dots, as the baker's are. Made once, like the frames: Pixi keeps what it
 *  has drawn in its batches, and warns of a picture destroyed under them. */
const soft = new Map<string, Texture>();
function softShadow([rx, ry]: readonly [number, number]): Texture {
  const made = soft.get(`${rx} ${ry}`);
  if (made) return made;
  const c = document.createElement('canvas'); c.width = rx * 2 + 1; c.height = ry * 2 + 1;
  const g = c.getContext('2d')!;
  const DOTS = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  g.fillStyle = 'rgba(0,0,0,0.5)';
  for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) {
    const r = ((x - rx) / rx) ** 2 + ((y - ry) / ry) ** 2;
    if (r <= 1 && (DOTS[(y & 3) * 4 + (x & 3)] + 0.5) / 16 <= 0.85 - r * 0.6) g.fillRect(x, y, 1, 1);
  }
  const t = Texture.from(c);
  t.source.scaleMode = 'nearest';
  soft.set(`${rx} ${ry}`, t);
  return t;
}

/** The picture's own rectangle, in art pixels. */
const plate = (): Geometry => new Geometry({
  attributes: { aPosition: new Float32Array([0, 0, W, 0, W, H, 0, H]) }, indexBuffer: new Uint32Array([0, 1, 2, 0, 2, 3]),
});

/** The scene as this engine draws it. */
interface Drawn {
  picture: RenderTexture;
  /** the picture as it lies on a floor, one art pixel a unit */
  quad: Mesh<Geometry, Shader>;
  /** the frame of the day in the picture; -1: none */
  shown: number;
  draw(f: number): void;
}
/** ...once it has been built and looked at; `false` on a machine that draws it wrong, which is not asked again. */
let drawn: Drawn | false | null = null;

function frameNow(): number {
  if (reducedMotion()) return STILL;
  const f = Math.floor((clock * FPS) / 1000) % DAY;
  return quality.tier() > 0 ? f : f - (f % LITE_EVERY);
}

/** `slab`: the flat plane it takes the place of. */
export function mountMeadow(app: Application, worldC: Container, carpet: Carpet, slab: Container): Meadow {
  const layer = new Container();
  layer.eventMode = 'none';
  const place = slabPlace(carpet), unit = place.w / LP;
  layer.position.set(place.x, place.y);
  const box = { x: place.x - OX * unit, y: place.y - OY * unit, w: W * unit, h: H * unit };
  let gone = false, here: Drawn | null = null;

  // (in already, as a rule: works/designs.ts. The scene then stands from the floor's first frame)
  const atHand = MEADOW.every((address) => Assets.cache.has(address));
  if (drawn !== false && app.renderer.type === RendererType.WEBGL && (app.renderer as WebGLRenderer).context.webGLVersion === 2) {
    // THE SLAB NEVER STANDS IN FOR A MEADOW THAT IS STILL COMING (owner, 2026-12-29, of the blue plate they came Back to:
    // "wtf. Fix!"): its ground lies dark until the meadow comes up on it. It is seen where there is no meadow to come.
    slab.visible = false;
    if (drawn) lay(drawn);
    else void Promise.all(MEADOW.map(design)).then(async ([sheet, ground, light]) => {
      if (lost(app)) await cardBack(app); // (without its card every machine draws it wrong)
      if (gone) return;
      for (const t of [sheet, ground, light]) t.source.scaleMode = 'nearest';
      drawn ??= build(app, sheet, ground, light);
      if (drawn) lay(drawn);
      else slab.visible = true;
    }).catch(() => { if (!gone && !here) slab.visible = true; });
  }

  /** The quad onto this floor, at this floor's size. */
  function lay(d: Drawn): void {
    here = d;
    d.quad.scale.set(unit);
    layer.addChild(d.quad);
    if (atHand) return;
    d.quad.alpha = 0;
    gsap.to(d.quad, { alpha: 1, duration: reducedMotion() ? 0 : 0.35 });
  }

  return {
    layer,
    get picture() { return here?.picture ?? null; },
    state: () => ({ stands: here !== null, frame: here?.shown ?? -1 }),
    tick(dtMs, view) {
      if (!here) return;
      if (!reducedMotion()) clock = (clock + Math.min(dtMs, 250)) % ((DAY * 1000) / FPS);
      const s = worldC.scale.x || 1;
      setUniform(here.quad.shader!, 'uPx', Math.max(1, unit * s * app.renderer.resolution));
      const x = box.x + layer.x - place.x, y = box.y + layer.y - place.y; // (its own place too: it rides the floor's flights)
      if (x > view.x + view.w || x + box.w < view.x || y > view.y + view.h || y + box.h < view.y) return;
      const f = frameNow();
      if (f !== here.shown) here.draw(f);
    },
    destroy() {
      gone = true;
      if (!here) return;
      // (off this floor before the floor goes, and as good as new for the next)
      gsap.killTweensOf(here.quad);
      here.quad.alpha = 1;
      here.quad.removeFromParent();
      here = null;
    },
  };
}

const cardBack = (app: Application): Promise<unknown> =>
  new Promise((back) => app.canvas.addEventListener('webglcontextrestored', back, { once: true }));

/** The scene, its first picture drawn and looked at; `false` where it does not come out right. It goes with the engine. */
function build(app: Application, sheet: Texture, groundT: Texture, lightT: Texture): Drawn | false {
  const root = new Container(), under = new Container(), up = new Container();
  const bed = groundShader(groundT, lightT, false), top = groundShader(groundT, lightT, true);
  const geometry = plate();
  under.sortableChildren = true;
  up.sortableChildren = true;
  root.addChild(new Mesh({ geometry, shader: bed }), under, new Mesh({ geometry, shader: top }), up);

  const put = (parent: Container, fig: string): Sprite => {
    const f = figures[fig], s = new Sprite();
    s.anchor.set(f.anchor[0] / f.w, f.anchor[1] / f.h);
    parent.addChild(s);
    return s;
  };
  const still = standing().map((s) => {
    const sprite = put(up, s.fig);
    sprite.position.set(s.x, s.y);
    sprite.zIndex = s.z;
    if (s.fig !== 'houseboiler') sprite.tint = 0x010101 * Math.round(255 * (0.66 + 0.34 * s.lit)); // (darker the farther from the hole's side)
    return { sprite, frames: framesOf(s.fig, 'idle', sheet), off: s.off };
  });
  const moving = movers(scene.loops as Record<string, Loop>).map((m: Mover) => {
    // a swimmer throws its shadow on the bed, a walker a soft one on the grass (under everything that stands)
    let shadow: Sprite | null = null;
    if (m.under) { shadow = put(under, m.fig); shadow.tint = 0; shadow.alpha = 0.38; }
    else if (m.shade) { shadow = new Sprite(softShadow(m.shade)); shadow.zIndex = -1; up.addChild(shadow); }
    return { m, sprite: put(m.under ? under : up, m.fig), shadow };
  });
  const picture = RenderTexture.create({ width: W, height: H, resolution: 1, antialias: false, scaleMode: 'linear' });

  const draw = (f: number): void => {
    d.shown = f;
    setUniform(bed, 'uFrame', f);
    setUniform(top, 'uFrame', f);
    for (const s of still) s.sprite.texture = s.frames[(f + s.off) % s.frames.length];
    for (const { m, sprite, shadow } of moving) {
      const now = m.at(f);
      sprite.visible = now !== null;
      if (shadow) shadow.visible = now !== null && (now.fade === undefined || now.fade < 0.5); // (too deep to throw one)
      if (!now) continue;
      const list = framesOf(m.fig, now.clip, sheet);
      sprite.texture = list[now.frame % list.length];
      sprite.position.set(now.x, now.y);
      if (m.under) {
        sprite.alpha = 1 - now.fade!;
        sprite.zIndex = -now.fade!; // (the deepest first)
        shadow!.texture = sprite.texture; shadow!.position.set(now.x + 3, now.y + 5); shadow!.zIndex = -now.fade!;
      } else {
        sprite.zIndex = now.z;
        if (shadow) shadow.position.set(now.x + 2 - m.shade![0], now.y - m.shade![1]);
      }
    }
    app.renderer.render({ container: root, target: picture, clear: true, clearColor: [0, 0, 0, 0] });
  };
  const g = plate(), shader = quadShader(picture), quad = new Mesh({ geometry: g, shader });
  const d: Drawn = { picture, quad, shown: -1, draw };
  const again = (): void => { d.shown = -1; }; // (a lost graphics context comes back empty)
  app.canvas.addEventListener('webglcontextrestored', again);
  onEngineEnd(() => {
    drawn = null;
    app.canvas.removeEventListener('webglcontextrestored', again);
    quad.destroy();
    root.destroy({ children: true });
    for (const o of [g, shader, geometry, bed, top]) o.destroy();
    picture.destroy(true);
  });
  try {
    draw(frameNow());
    if (!looksRight(app, picture, lightT, quad)) return false;
  } catch { return false; }
  quad.pivot.set(OX, OY);
  return d;
}

/** The first picture, looked at before the meadow is shown: the baker's numbers came through to the last bit (a browser that
 *  corrects the colours of pictures would shift them); grass where the grass is, water where the lake is, the cottage's
 *  blue roof over the grass, nothing in the sky; and the quad draws. */
function looksRight(app: Application, t: RenderTexture, numbers: Texture, mesh: Mesh<Geometry, Shader>): boolean {
  const read = (target: Texture | Container, x: number, y: number): number[] => {
    const frame = new Rectangle(x, y, 1, 1), of = target instanceof Texture ? new Texture({ source: target.source, frame }) : target;
    const { pixels } = app.renderer.extract.pixels({ target: of, frame, resolution: 1 });
    if (of instanceof Texture) of.destroy();
    return [...pixels.slice(0, 4)];
  };
  const mark = read(numbers, 0, 0), grass = read(t, OX, OY + 40), lake = read(t, OX - 100, OY + 270), roof = read(t, 518, 199), sky = read(t, 4, 4), laid = read(mesh, OX, OY + 40);
  return MARK.every((v, i) => mark[i] === v) && grass[3] === 255 && grass[1] > grass[2] && lake[3] === 255 && lake[2] > lake[0]
    && roof[3] === 255 && roof[2] > roof[1] && sky[3] === 0 && laid[3] === 255 && laid[1] > laid[2];
}
