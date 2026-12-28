/** THE MEADOW, the part that is drawn (meadow/plan.ts says what it is and where everyone is).
 *
 *  ONE SMALL PICTURE: the whole scene is drawn twelve times a second into a texture of its own, one art pixel a pixel,
 *  and lies on the floor as one quad, so the floor's own sixty frames a second pay for a quad and no more. A picture
 *  out of sight is not redrawn.
 *
 *  THE SLAB IS THE SAFETY NET: the floor is built with its ultramarine slab as before, and the meadow takes its place
 *  only once its files are in and its first picture has been looked at. No files, no WebGL 2, shaders a machine will not
 *  build: the slab stays. */
import { Assets, Container, Geometry, Mesh, Rectangle, RendererType, RenderTexture, Sprite, Texture } from 'pixi.js';
import type { Application, Shader, WebGLRenderer } from 'pixi.js';
import { gsap } from 'gsap';
import { reducedMotion } from '../../lib/env';
import { quality } from '../../lib/quality';
import type { WorldRect } from '../life-plan';
import { slabPlace } from '../slab';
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

/** `slab`: the flat plane it takes the place of. */
export function mountMeadow(app: Application, worldC: Container, carpet: WorldRect, slab: Container): Meadow {
  const layer = new Container();
  layer.eventMode = 'none';
  const place = slabPlace(carpet), unit = place.w / LP;
  layer.position.set(place.x, place.y);
  const box = { x: place.x - OX * unit, y: place.y - OY * unit, w: W * unit, h: H * unit };

  let gone = false, shown = -1, picture: RenderTexture | null = null, quad: Shader | null = null;
  let draw: ((f: number) => void) | null = null;
  const loose: { destroy(): void }[] = [];
  const again = (): void => { shown = -1; }; // (a lost graphics context comes back empty)
  app.canvas.addEventListener('webglcontextrestored', again);

  const address = (name: string): string => `/content/meadow/${name}.png?v=${scene.v}`;
  const file = (name: string): Promise<Texture> => Assets.load<Texture>(address(name));
  // (a flip of the tab has them already: the scene then stands from the floor's first frame, and no blue shows)
  const atHand = ['cast', 'ground', 'light'].every((name) => Assets.cache.has(address(name)));
  if (app.renderer.type === RendererType.WEBGL && (app.renderer as WebGLRenderer).context.webGLVersion === 2) {
    void Promise.all([file('cast'), file('ground'), file('light')]).then(([sheet, ground, light]) => {
      if (gone) return;
      for (const t of [sheet, ground, light]) t.source.scaleMode = 'nearest';
      build(sheet, ground, light);
    }).catch(() => { /* no files, no meadow: the slab stays */ });
  }

  function build(sheet: Texture, groundT: Texture, lightT: Texture): void {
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
      return { sprite, frames: framesOf(s.fig, 'idle', sheet), off: s.off };
    });
    const moving = movers(scene.loops as Record<string, Loop>).map((m: Mover) => {
      // a swimmer throws its shadow on the bed, a walker a soft one on the grass (under everything that stands)
      let shadow: Sprite | null = null;
      if (m.under) { shadow = put(under, m.fig); shadow.tint = 0; shadow.alpha = 0.38; }
      else if (m.shade) { shadow = new Sprite(softShadow(m.shade)); shadow.zIndex = -1; up.addChild(shadow); }
      return { m, sprite: put(m.under ? under : up, m.fig), shadow };
    });
    picture = RenderTexture.create({ width: W, height: H, resolution: 1, antialias: false, scaleMode: 'linear' });

    draw = (f) => {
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
      app.renderer.render({ container: root, target: picture!, clear: true, clearColor: [0, 0, 0, 0] });
    };
    loose.push({ destroy: () => { root.destroy({ children: true }); geometry.destroy(); bed.destroy(); top.destroy(); picture?.destroy(true); } });

    draw(shown = frameNow());
    const g = plate(), shader = quadShader(picture), mesh = new Mesh({ geometry: g, shader });
    loose.push({ destroy: () => { g.destroy(); shader.destroy(); } });
    if (!looksRight(picture, lightT, mesh)) { draw = null; mesh.destroy(); return; }
    quad = shader;
    mesh.pivot.set(OX, OY);
    mesh.scale.set(unit);
    layer.addChild(mesh);
    if (atHand) { slab.visible = false; return; }
    mesh.alpha = 0;
    gsap.to(mesh, { alpha: 1, duration: reducedMotion() ? 0 : 0.35, onComplete: () => { if (!gone) slab.visible = false; } });
  }

  /** The first picture, looked at before the slab goes: the baker's numbers came through to the last bit (a browser that
   *  corrects the colours of pictures would shift them); grass where the grass is, water where the lake is, the cottage's
   *  blue roof over the grass, nothing in the sky; and the quad draws. */
  function looksRight(t: RenderTexture, numbers: Texture, mesh: Mesh<Geometry, Shader>): boolean {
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

  function frameNow(): number {
    if (reducedMotion()) return STILL;
    const f = Math.floor((clock * FPS) / 1000) % DAY;
    return quality.tier() > 0 ? f : f - (f % LITE_EVERY);
  }

  return {
    layer,
    get picture() { return picture; },
    state: () => ({ stands: quad !== null, frame: shown }),
    tick(dtMs, view) {
      if (!draw || !quad) return;
      if (!reducedMotion()) clock = (clock + Math.min(dtMs, 250)) % ((DAY * 1000) / FPS);
      const s = worldC.scale.x || 1;
      setUniform(quad, 'uPx', Math.max(1, unit * s * app.renderer.resolution));
      const x = box.x + layer.x - place.x, y = box.y + layer.y - place.y; // (its own place too: it rides the floor's flights)
      if (x > view.x + view.w || x + box.w < view.x || y > view.y + view.h || y + box.h < view.y) return;
      const f = frameNow();
      if (f !== shown) draw(shown = f);
    },
    destroy() {
      gone = true;
      app.canvas.removeEventListener('webglcontextrestored', again);
      for (const c of layer.children) gsap.killTweensOf(c);
      draw = null; quad = null;
      for (const d of loose.reverse()) d.destroy();
    },
  };
}
