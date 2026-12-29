/** THE FLOOR'S LIFE, the part that is drawn (owner, 2026-11-29: "more of those 3D pixel animated elements ... floating
 *  around in the Work section in the dark space"). The cast are THE LIST's own kind of figure: three.js rigs, baked
 *  into one sheet of frames by `npm run figures` (scripts/figures/) and played here as sprites, so the floor needs no
 *  second renderer. works/life-plan.ts decides where each one is and what it is doing; this file only shows it.
 *
 *  ONE LAYER, UNDER THE PANES: nothing here can be drawn over a film, whatever the plan does. It takes no pointer
 *  events: a press on a figure is a press on the floor's dark, which the floor hands on as a poke.
 *
 *  WHOLE PIXELS: the figures are pixel art in a world that zooms. At rest every art pixel is a whole number of the
 *  screen's own pixels and every figure stands on a whole one, so the art stays even at any zoom; while the zoom is
 *  moving they scale with the floor, and settle when it stops. */
import { Assets, Container, Rectangle, Sprite, Texture } from 'pixi.js';
import type { Application } from 'pixi.js';
import cast from '../lib/cast.json';
import { reducedMotion } from '../lib/env';
import { castFor, K, spotsFor, type BakedFigure, type Density } from './life-cast';
import { changes } from './rest';
import { clipOf, createLife, keep, poke, startle, stepLife, STEPS, toWorld, type Box, type Giant, type Life, type P, type Senses, type WorldRect } from './life-plan';

// The sheet is fetched and decoded on the page, never on Pixi's image worker. Before using a worker, Pixi starts a
// small one that fetches a data: picture to see whether workers can decode; the site's policy allows connections to
// the site only (connect-src 'self', lib/csp.ts), so that fetch was refused with two console errors on every floor,
// and Pixi then fell back to this same path on the page. Asking for it directly skips the check and keeps the policy.
Assets.setPreferences({ preferWorkers: false });

export interface LifeOptions {
  panes: Box[];
  /** ground no figure stands on: the meadow's (works/slab.ts) */
  closed?: Box[];
  /** the carpet's box and the floor's whole bounds, world px */
  carpet: WorldRect;
  world: WorldRect;
  seed: number;
  density: Density;
  /** how bright the cast stands against the films: 1, or lower */
  light: number;
  senses(): Senses;
  /** how large a pixel of theirs is, world units (life-cast.ts `castDot`), asked once when they take the floor */
  dot(): number;
}
export interface FloorLife {
  readonly layer: Container;
  tick(dtMs: number): void;
  /** a press on the floor's dark at this world point: the figure there does its trick; false when none is there */
  poke(x: number, y: number): boolean;
  /** how many figures are on the floor, and how many of their pictures touch a film (the rule's own probe: 0) */
  census(): { cast: number; overFilms: number };
  /** each figure, what it is doing and where the middle of its picture stands on the screen (the proofs' probe) */
  who(): { figure: string; state: string; x: number; y: number }[];
  // THE TEDDY'S TOYS (works/teddy/): where each figure stands, in a fixed order; one that waits for him; one that is in
  // his arms (hidden where it stood; -1 gives it back); and those near `at` that run from him
  toys(): { figure: string; u: number; v: number; walks: boolean; body?: number }[];
  keep(i: number): void;
  lend(i: number): void;
  startle(at: P, from: P): void;
  /** how large a pixel of theirs is drawn at rest now, world px: a whole number of the canvas's */
  dot(): number;
  /** where he is, solid, from now on: none of them walks into him */
  mind(giant: Giant | null): void;
  /** those that stand in front of him (and near) are drawn on this layer with him; null brings them back */
  ahead(over: Container | null, at: { x: number; y: number }): void;
}

const figures = cast.figures as unknown as Record<string, BakedFigure>;
/** Each figure's frames, cut from the sheet once for every floor this visit builds. */
const cuts = new Map<string, Map<string, Texture[]>>();
function framesOf(figure: string, base: Texture): Map<string, Texture[]> {
  let m = cuts.get(figure);
  if (!m) {
    const f = figures[figure];
    m = new Map(Object.entries(f.clips).map(([clip, list]) => [clip, list.map((c) => new Texture({ source: base.source, frame: new Rectangle(c.x, c.y, f.w, f.h) }))]));
    cuts.set(figure, m);
  }
  return m;
}
const STEP_MS = 1000 / STEPS;
/** The zoom is still moving for this long after its last change. */
const SETTLE_MS = 140;

export function mountLife(app: Application, worldC: Container, o: LifeOptions): FloorLife {
  const layer = new Container();
  layer.eventMode = 'none';
  layer.sortableChildren = true;
  let life: Life | null = null;
  let sprites: Sprite[] = [];
  let frames: Map<string, Texture[]>[] = [];
  let clock = 0, zoomWas = 0, moving = 0, dot = K, giant: Giant | null = null, over: Container | null = null, by = { x: 0, y: 0 };
  // (placed again only when a step was taken, or something they are placed by moved: they step twelve times a second)
  const moved = changes();
  let stepped = true;

  void Assets.load<Texture>(`/content/figures/${cast.file}?v=${cast.v}`).then((base) => {
    if (layer.destroyed) return;
    base.source.scaleMode = 'nearest';
    dot = o.dot();
    const { kinds, counts } = castFor(figures, o.density, dot);
    const first = o.senses();
    life = createLife(o.panes, o.world, kinds, counts, first.view, o.seed, spotsFor(o.carpet), first.avoid ?? [], o.closed, giant);
    frames = kinds.map((k) => framesOf(k.figure, base));
    const tint = Math.round(255 * o.light) * 0x010101;
    sprites = life.actors.map((a) => {
      const f = figures[kinds[a.kind].figure];
      const s = new Sprite(frames[a.kind].get('idle')![0]);
      s.anchor.set(f.anchor[0] / f.w, f.anchor[1] / f.h);
      s.tint = tint;
      layer.addChild(s);
      return s;
    });
    place(true);
  }).catch(() => { /* no sheet, no cast: the floor is whole without them */ });

  /** The canvas's pixels in a world px, and in a pixel of theirs at rest. */
  const dev = (): number => (worldC.scale.x || 1) * app.renderer.resolution, whole = (): number => Math.max(1, Math.round(dot * dev()));
  /** Each figure's frame and place. Settled, on whole screen pixels. */
  function place(settled: boolean): void {
    if (!life) return;
    const s = worldC.scale.x || 1, res = app.renderer.resolution;
    if (!moved(settled, s, res, worldC.x, worldC.y, layer.x, layer.y, over, over?.x, over?.y, by.x, by.y) && !stepped) return;
    stepped = false;
    const size = settled ? whole() / dev() : dot;
    life.actors.forEach((a, i) => {
      const sp = sprites[i], clips = frames[a.kind];
      // (a figure with no trick of its own turns right round for one: the sheep)
      const clip = clips.get(clipOf(a)) ?? clips.get(a.state === 'act' ? 'turn' : 'move') ?? clips.get('idle')!;
      sp.texture = clip[a.frame % clip.length];
      sp.scale.set(size);
      const w = toWorld(a.u, a.v), home = over && w.y > by.y && w.y < by.y + 110 * K && Math.abs(w.x - by.x) < 140 * K ? over : layer;
      if (sp.parent !== home) home.addChild(sp);
      // (the layer rides the floor's own flights, so its place counts too)
      const ox = worldC.x + home.x * s, oy = worldC.y + home.y * s;
      if (settled) sp.position.set((Math.round((ox + w.x * s) * res) / res - ox) / s, (Math.round((oy + w.y * s) * res) / res - oy) / s);
      else sp.position.set(w.x, w.y);
      sp.zIndex = w.y;
    });
  }

  return {
    layer,
    toys: () => (life ? life.actors.map((a) => { const k = life!.kinds[a.kind]; return { figure: k.figure, u: a.u, v: a.v, walks: k.gait === 'walk', body: k.body }; }) : []),
    keep: (i) => { const a = life?.actors[i]; if (a) { keep(a); stepped = true; } },
    lend: (i) => sprites.forEach((s, n) => { s.visible = n !== i; }),
    startle: (at, from) => { if (life) { startle(life, at, from); stepped = true; } },
    dot: () => whole() / dev(),
    mind: (g) => { giant = g; },
    ahead: (to, at) => { over = to; by = at; },
    tick(dtMs) {
      if (!life) return;
      const s = worldC.scale.x || 1;
      if (s !== zoomWas) { zoomWas = s; moving = SETTLE_MS; } else if (moving > 0) moving -= dtMs;
      // MOTION OFF: the cast stands where it was put, on its first frame
      if (!reducedMotion()) {
        clock += Math.min(dtMs, 250);
        if (clock >= STEP_MS) {
          const senses = { ...o.senses(), giant };
          for (let n = 0; clock >= STEP_MS && n < 3; n++) { clock -= STEP_MS; stepLife(life, senses); stepped = true; }
          if (clock >= STEP_MS) clock = 0;
        }
      }
      place(moving <= 0);
    },
    poke: (x, y) => { stepped = true; return life && !reducedMotion() ? poke(life, x, y) : false; },
    census() {
      if (!life) return { cast: 0, overFilms: 0 };
      let over = 0;
      for (const a of life.actors) {
        const k = life.kinds[a.kind], w = toWorld(a.u, a.v);
        // the picture's four corners and its ground point, against every film's box
        const pts = [[w.x - k.half, w.y - k.up], [w.x + k.half, w.y - k.up], [w.x - k.half, w.y + k.down], [w.x + k.half, w.y + k.down], [w.x, w.y]];
        if (pts.some(([x, y]) => o.panes.some((p) => { const u = x / 1.6 + y / 0.8, v = y / 0.8 - x / 1.6; return u > p.u0 && u < p.u1 && v > p.v0 && v < p.v1; }))) over++;
      }
      return { cast: life.actors.length, overFilms: over };
    },
    who() {
      if (!life) return [];
      const s = worldC.scale.x || 1, kinds = life.kinds;
      return life.actors.map((a) => {
        const k = kinds[a.kind], w = toWorld(a.u, a.v);
        return { figure: k.figure, state: a.state, x: Math.round(worldC.x + (layer.x + w.x) * s), y: Math.round(worldC.y + (layer.y + w.y - (k.up - k.down) / 2) * s) };
      });
    },
  };
}
