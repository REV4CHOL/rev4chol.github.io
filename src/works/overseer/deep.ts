/** THE DEEP round the overseer, the part that is drawn (overseer/deep-plan.ts says what stands there and how far it is).
 *
 *  `back` lies behind him, `front` before him; the three share one container, which carries THE FOCUS: a blur over all of
 *  them, at FULL alone, while a film is awake or while the visitor is still with the films. Every other softness is baked
 *  into the pictures. `sky`, the stars and the comet, lies under it all and out of the blur, which would leave nothing of a
 *  point one px wide: it only dims while a film is awake. All wait for their two sheets (scripts/overseer/deep.py); without them he is as he was. */
import { Assets, BlurFilter, Container, Rectangle, Sprite, Texture } from 'pixi.js';
import { dprCap, reducedMotion } from '../../lib/env';
import { quality } from '../../lib/quality';
import type { ViewRect } from '../priority';
import deep from './deep.json';
import { fineOf } from './fine';
import { awayFrom, cometAt, COUNT, HIS_LIGHT, LAYERS, lensesOf, placeOf, shipAt, SOFT, starAt, starsOf, swayAt, type Layer, type Star } from './deep-plan';
import { DOT, grey, type Seat } from './plan';

export interface Deep {
  readonly sky: Container;
  readonly back: Container;
  readonly front: Container;
  /** how much of his own wide light is left, 1 until the black hole is there */
  readonly his: number;
  /** `light`: his own, 0..1; `film`: is a film awake */
  tick(dtMs: number, view: ViewRect, scale: number, light: number, film: boolean): void;
  /** is it there, and the blur in screen px (the proofs' probe) */
  state(): { there: number; blur: number; comet: boolean };
  destroy(): void;
}

type Sheet = typeof deep.soft | typeof deep.dots;
/** How long the focus takes to a film and back, ms. */
const PULLS = 170;
/** Under this the blur is not drawn at all, px. */
const NONE = 0.04;
/** What is blurred reaches this far past the window, px: always the same. Pixi's own hem grows with the blur, and each px of it
 *  moved the whole picture: he shook 3 px to and fro as a film woke (owner 2026-12-29). */
const HEM = 64;

/** Its time goes on from floor to floor, as his does. */
let clock = 0;
/** ...and that of what is round him, which holds still with him while a film is awake (the sky goes on). */
let round = 0;
const cuts = new Map<string, Texture>();
const point = (): Texture => Texture.WHITE;
let cross: Texture | null = null;
/** a bright star: a point with four short arms */
function crossOf(): Texture {
  if (cross) return cross;
  const c = document.createElement('canvas');
  c.width = c.height = 3;
  const g = c.getContext('2d')!;
  g.fillStyle = 'rgba(160,140,255,.6)';
  g.fillRect(1, 0, 1, 3);
  g.fillRect(0, 1, 3, 1);
  g.fillStyle = '#fff';
  g.fillRect(1, 1, 1, 1);
  cross = Texture.from(c);
  cross.source.scaleMode = 'nearest';
  return cross;
}
function cut(sheet: Texture, map: Sheet, name: string): Texture {
  let t = cuts.get(name);
  if (!t) {
    const [x, y, w, h] = (map.pics as Record<string, number[]>)[name];
    t = new Texture({ source: sheet.source, frame: new Rectangle(x, y, w, h) });
    cuts.set(name, t);
  }
  return t;
}

/** `plane`: what holds him and the deep, and takes the blur; `mid`: the middle of the films, world px; `open`: the scale the floor opened at. */
export function mountDeep(plane: Container, seat: Seat, mid: number, open: () => number): Deep {
  const sky = new Container(), back = new Container(), front = new Container(), dot = DOT * seat.k;
  sky.visible = back.visible = front.visible = false;
  const stars: { s: Sprite; q: Star }[] = [], things: { s: Sprite; l: Layer }[] = [], ships: Sprite[] = [];
  const area = new Rectangle();
  let comet: Sprite | null = null, gone = false, stands = false, there = 0, pulled = 0, blur = 0, focus: BlurFilter | null = null;

  function build(soft: Texture, dots: Texture): void {
    for (const q of starsOf(COUNT.stars[2])) {
      const s = new Sprite(q.big ? crossOf() : point());
      s.anchor.set(0.5);
      s.tint = q.colour;
      stars.push({ s, q });
      sky.addChild(s);
    }
    comet = new Sprite(cut(soft, deep.soft, 'comet'));
    comet.anchor.set(281 / 300, 0.5);
    comet.blendMode = 'add';
    comet.visible = false;
    sky.addChild(comet);
    const add = (l: Layer & { colour?: number }): void => {
      const s = new Sprite(l.dots ? cut(dots, deep.dots, l.pic) : cut(soft, deep.soft, l.pic));
      s.anchor.set(0.5);
      if (l.add) s.blendMode = 'add';
      if (l.colour !== undefined) s.tint = l.colour;
      things.push({ s, l });
      (l.front ? front : back).addChild(s);
    };
    const [haze, ...rest] = LAYERS;
    [haze, ...lensesOf(COUNT.lenses[2]), ...rest].forEach(add);
    for (let i = 0; i < COUNT.ships; i++) {
      const s = new Sprite(cut(dots, deep.dots, 'ship'));
      s.anchor.set(0.5);
      ships.push(s);
      front.addChildAt(s, 0);
    }
    stands = sky.visible = back.visible = front.visible = true;
  }
  const from = (m: Sheet): Promise<Texture> => Assets.load<Texture>(`/content/overseer/${m.file}?v=${m.v}`);
  void Promise.all([from(deep.soft), from(deep.dots)]).then(([soft, dots]) => {
    if (gone) return;
    dots.source.scaleMode = 'nearest';
    build(soft, dots);
  }).catch(() => { /* no deep: he sits in the dark, in his own light */ });

  /** the focus: on the films as WORK opens, on him by the house, on a film that is awake */
  function pull(dt: number, view: ViewRect, scale: number, film: boolean, calm: boolean): void {
    const full = quality.tier() === 2;
    pulled += ((film ? 1 : 0) - pulled) * (calm ? 1 : 1 - Math.exp(-dt / PULLS));
    const rest = SOFT.open * awayFrom(seat, view, mid);
    blur = full ? (rest + (SOFT.film - rest) * pulled) * there * ((view.h * scale) / 900) : 0;
    if (blur < NONE) { blur = 0; if (plane.filters?.length) plane.filters = []; return; }
    focus ??= new BlurFilter({ strength: 0, quality: 3 });
    // (a slight blur on every px the screen has, or he would jump as it comes and goes)
    focus.resolution = blur < 0.6 * SOFT.open * ((view.h * scale) / 900) ? dprCap() : fineOf(view.w * scale, dprCap());
    focus.strength = blur;
    focus.padding = HEM; // (after the strength, which sets its own)
    area.x = view.x; area.y = view.y; area.width = view.w; area.height = view.h;
    plane.filterArea = area;
    if (!plane.filters?.length) plane.filters = [focus];
  }

  return {
    sky, back, front,
    get his() { return 1 - (1 - HIS_LIGHT) * there; },
    tick(dtMs, view, scale, light, film) {
      if (!stands) return;
      const calm = reducedMotion(), tier = quality.tier(), dt = Math.min(dtMs, 100), at = open(), W = view.w * scale, H = view.h * scale;
      if (!calm) { clock += dt / 1000; if (!film) round += dt / 1000; }
      there = calm ? 1 : Math.min(1, there + dt / 900);
      back.alpha = front.alpha = there;
      back.tint = front.tint = grey(light);
      sky.alpha = there * light * (1 - 0.6 * pulled);
      const him = (placeOf(seat, view, scale, at, [60, 0], 0.3).x - view.x) * scale, px = Math.max(1, Math.round(dot * at * 0.8));
      stars.forEach(({ s, q }, i) => {
        s.visible = i < COUNT.stars[tier];
        if (!s.visible) return;
        const p = starAt(q, view, scale, at);
        s.position.set(view.x + p.x / scale, view.y + p.y / scale);
        s.scale.set((q.big ? px : px * (q.small ? 0.6 : 1)) / s.texture.width * (q.big ? 3 : 1) / scale);
        // (fainter the farther from him)
        s.alpha = q.light * Math.max(0.62, 1 - Math.abs(p.x - him) / (W * 1.4)) * (calm || !tier ? 1 : 0.8 + 0.2 * Math.sin(2 * Math.PI * (clock / (3 + 5 * q.from) + q.from)));
      });
      let lens = 0;
      for (const { s, l } of things) {
        s.visible = tier >= l.tier && (l.pic !== 'lens' || lens++ < COUNT.lenses[tier]);
        if (!s.visible) continue;
        let [x, y] = calm ? [0, 0] : swayAt(l, round);
        if (l.dots) { x = Math.round(x); y = Math.round(y); }
        const p = placeOf(seat, view, scale, at, [l.at[0] + x, l.at[1] + y], l.follows, l.grows);
        s.position.set(p.x, p.y);
        s.scale.set(l.size * dot * p.by);
        if (l.turn && !calm) s.rotation = (2 * Math.PI * round) / l.turn;
        s.alpha = (l.alpha ?? 1) * (l.breath && !calm ? 1 - l.breath * (0.5 + 0.5 * Math.sin((2 * Math.PI * round) / 9)) : 1);
      }
      ships.forEach((s, i) => {
        const p = shipAt(i, calm ? 0 : round), q = placeOf(seat, view, scale, at, [p.x, p.y], 0.56);
        s.position.set(q.x, q.y);
        s.scale.set((p.back ? -1 : 1) * dot, dot);
      });
      const c = calm || !tier ? null : cometAt(clock);
      comet!.visible = c !== null;
      if (c) {
        comet!.position.set(view.x + (c.x * H) / scale, view.y + (c.y * H) / scale);
        comet!.rotation = c.lies;
        comet!.scale.set((1.7 * H) / 900 / scale);
        comet!.alpha = c.light;
      }
      pull(dt, view, scale, film, calm);
    },
    state: () => ({ there, blur, comet: comet?.visible ?? false }),
    destroy() { gone = true; stands = false; plane.filters = []; focus?.destroy(); },
  };
}
