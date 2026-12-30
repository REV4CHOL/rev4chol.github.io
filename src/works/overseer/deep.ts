/** THE DEEP round the overseer, the part that is drawn (overseer/deep-plan.ts says what stands there and how far it is).
 *
 *  `back` lies behind him, `front` before him; the three share one container, which carries THE FOCUS: a blur over all of
 *  them, at FULL alone, while a film is awake or while the visitor is still with the films. Every other softness is baked
 *  into the pictures. `sky`, the stars and the comet, lies under it all and out of the blur, which would leave nothing of a
 *  point one px wide: it only dims while a film is awake. All wait for their three sheets (scripts/overseer/deep.py); without them he is as he was. */
import { BlurFilter, Container, Rectangle, Sprite, Texture, type Application } from 'pixi.js';
import { dprCap, reducedMotion } from '../../lib/env';
import { quality } from '../../lib/quality';
import type { ViewRect } from '../priority';
import { CITY, citySolids, CLOUDS, design, DOTS, LIGHTS, staysUp } from '../designs';
import { changes } from '../rest';
import { dropSpare } from '../spare';
import { cut } from './cut';
import deep from './deep.json';
import { discOf, type Disc } from './disc';
import { fineOf } from './fine';
import { awayFrom, COMET, cometIn, COUNT, HIS_LIGHT, LAYERS, lensesOf, placeOf, shipAt, SOFT, starAt, starsOf, swayAt, type Layer, type Star } from './deep-plan';
import { DOT, FOLLOWS, grey, type Seat } from './plan';
import { ringOf, type Ring } from './ring';
import { STILL } from './ring-plan';

export interface Deep {
  readonly sky: Container;
  readonly back: Container;
  readonly front: Container;
  /** how much of his own wide light is left, 1 until the black hole is there */
  readonly his: number;
  /** `light`: his own, 0..1; `film`: is a film awake; `out`: nothing of it can be seen now, only its time goes on */
  tick(dtMs: number, view: ViewRect, scale: number, light: number, film: boolean, out: boolean): void;
  /** is it there, and the blur in screen px (the proofs' probe) */
  state(): { there: number; blur: number; comet: boolean; ring: ReturnType<Ring['state']> | null; disc: ReturnType<Disc['state']> | null };
  destroy(): void;
}

/** How long the focus takes to a film and back, ms. */
const PULLS = 170;
/** Under this the blur is not drawn at all, px. */
const NONE = 0.04;
/** What is blurred reaches this far past the window, px: always the same. Pixi's own hem grows with the blur, and each px of it
 *  moved the whole picture: he shook 3 px to and fro as a film woke (owner 2026-12-29). */
const HEM = 64;
/** The stars twinkle this often, s: slower than an eye can tell from always. */
const TWINKLES = 0.1;
/** Three buffers as large as the window lie idle once the blur draws at another fineness or not at all: they go back to the
 *  card this long after its last change, ms, so not between one film woken and the next. */
const SETTLED = 600;

/** Its time goes on from floor to floor, as his does. */
let clock = 0;
/** ...and that of what is round him, which holds still with him while a film is awake (the sky goes on). */
let round = 0;
/** THE FOCUS itself: one for the visit, on whichever floor stands. */
let focus: BlurFilter | null = null;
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

/** `plane`: what holds him and the deep, and takes the blur; `mid`: the middle of the films, world px; `open`: the scale the floor opened at. */
export function mountDeep(app: Application, plane: Container, seat: Seat, mid: number, open: () => number): Deep {
  const sky = new Container(), back = new Container(), front = new Container(), dot = DOT * seat.k;
  sky.visible = back.visible = front.visible = false;
  const stars: { s: Sprite; q: Star; lit: number }[] = [], things: { s: Sprite; l: Layer }[] = [], ships: Sprite[] = [];
  const area = new Rectangle(), looked = changes(), went = changes();
  let ring: Ring | null = null, turning: { disc: Disc; hole: Sprite } | null = null, comet: Sprite | null = null, gone = false, stands = false, there = 0, pulled = 0, blur = 0, twinkled = -1, low = 0;
  let fineness = 0, idle = 0;

  /** The stars a quality shows are made when it first shows them, under the comet. */
  function starsFor(n: number): void {
    for (const q of starsOf(n).slice(stars.length)) {
      const s = new Sprite(q.big ? crossOf() : point());
      s.anchor.set(0.5);
      s.tint = q.colour;
      sky.addChildAt(s, stars.length);
      stars.push({ s, q, lit: 0 });
    }
  }

  function build(soft: Texture, dots: Texture, clouds: Texture): void {
    ring = ringOf(app, soft, dots, clouds);
    ring.tick(0, STILL + round, reducedMotion()); // (its first picture now, under the loading screen, not in the frame that first shows him)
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
      if (l.pic === 'hole') turning = { disc: discOf(app, dots), hole: s };
      if (l.pic === 'hole') back.addChild(ring!.back);
      if (l.pic === 'dark') front.addChild(ring!.front);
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
  const riders = Promise.all([citySolids(), design(CITY)]);
  riders.catch(() => { /* met below; it may fail before the rest has come */ });
  void Promise.all([LIGHTS, DOTS, CLOUDS].map(design)).then(([soft, dots, clouds]) => {
    if (gone) return;
    dots.source.scaleMode = 'nearest';
    clouds.source.scaleMode = 'nearest';
    staysUp(soft, dots, clouds);
    build(soft, dots, clouds);
    void riders.then(([bytes, sheet]) => { // (nothing waits for the city: until it has come the line lies empty)
      if (gone) return;
      sheet.source.scaleMode = 'nearest';
      staysUp(sheet);
      ring!.ride(bytes, sheet);
    }).catch(() => { /* no city */ });
  }).catch(() => { /* no deep: he sits in the dark, in his own light */ });

  /** What the blur draws at from now on (0: it does not), and what it left behind given back once that has settled. */
  function drawsAt(fine: number, dt: number): void {
    if (fine !== fineness) { if (fineness) idle = SETTLED; fineness = fine; } else if (idle > 0 && (idle -= dt) <= 0) dropSpare();
  }

  /** the focus: on the films as WORK opens, on him by the house, on a film that is awake */
  function pull(dt: number, view: ViewRect, scale: number, out: boolean): void {
    const full = quality.tier() === 2;
    const rest = SOFT.open * awayFrom(seat, view, mid);
    blur = full && !out ? (rest + (SOFT.film - rest) * pulled) * there * ((view.h * scale) / 900) : 0;
    if (blur < NONE) { blur = 0; if (plane.filters?.length) plane.filters = []; drawsAt(0, dt); return; }
    focus ??= new BlurFilter({ strength: 0, quality: 3 });
    // (a slight blur on every px the screen has, or he would jump as it comes and goes)
    focus.resolution = blur < 0.6 * SOFT.open * ((view.h * scale) / 900) ? dprCap() : fineOf(view.w * scale, dprCap());
    drawsAt(focus.resolution, dt);
    focus.strength = blur;
    focus.padding = HEM; // (after the strength, which sets its own)
    area.x = view.x; area.y = view.y; area.width = view.w; area.height = view.h;
    plane.filterArea = area;
    if (!plane.filters?.length) plane.filters = [focus];
  }

  return {
    sky, back, front,
    get his() { return 1 - (1 - HIS_LIGHT) * there; },
    tick(dtMs, view, scale, his, film, out) {
      if (!stands) return;
      const calm = reducedMotion(), tier = quality.tier(), dt = Math.min(dtMs, 100), at = open(), W = view.w * scale;
      if (!calm) { clock += dt / 1000; if (!film) round += dt / 1000; }
      there = calm ? 1 : Math.min(1, there + dt / 900);
      pulled += ((film ? 1 : 0) - pulled) * (calm ? 1 : 1 - Math.exp(-dt / PULLS));
      if (out) { pull(dt, view, scale, true); return; }
      back.alpha = front.alpha = there;
      back.tint = front.tint = grey(his);
      sky.alpha = there * his * (1 - 0.6 * pulled);
      // (the stars stand still for a visitor who does, and what drifts round him holds still while a film is awake)
      const shown = COUNT.stars[tier], moved = looked(view.x, view.y, view.w, view.h, scale, at, tier, calm), drifts = went(round);
      if (moved) {
        if (stars.length < shown) starsFor(shown); // (not at every frame of a drag: each star is worked out for it)
        const him = (placeOf(seat, view, scale, at, [60, 0], 0.3).x - view.x) * scale, px = Math.max(1, Math.round(dot * at * 0.8));
        stars.forEach((star, i) => {
          const { s, q } = star;
          s.visible = i < shown;
          if (!s.visible) return;
          const p = starAt(q, view, scale, at);
          s.position.set(view.x + p.x / scale, view.y + p.y / scale);
          s.scale.set((q.big ? px : px * (q.small ? 0.6 : 1)) / s.texture.width * (q.big ? 3 : 1) / scale);
          // (fainter the farther from him)
          star.lit = q.light * Math.max(0.62, 1 - Math.abs(p.x - him) / (W * 1.4));
        });
      }
      const even = calm || !tier;
      if (moved || (!even && clock - twinkled >= TWINKLES)) {
        twinkled = clock;
        for (let i = 0; i < shown; i++) { const { s, q, lit } = stars[i]; s.alpha = lit * (even ? 1 : 0.8 + 0.2 * Math.sin(2 * Math.PI * (clock / (3 + 5 * q.from) + q.from))); }
      }
      let lens = 0;
      if (moved || drifts) for (const { s, l } of things) {
        s.visible = tier >= l.tier && (l.pic !== 'lens' || lens++ < COUNT.lenses[tier]);
        if (!s.visible) continue;
        let [x, y] = calm ? [0, 0] : swayAt(l, round);
        if (l.dots) { x = Math.round(x); y = Math.round(y); }
        const p = placeOf(seat, view, scale, at, [l.at[0] + x, l.at[1] + y], l.follows, l.grows);
        s.position.set(p.x, p.y);
        s.scale.set(l.size * dot * p.by);
        if (l.turn && !calm) s.rotation = (2 * Math.PI * round) / l.turn;
        s.alpha = (l.alpha ?? 1) * (1 - (l.breath ?? 0) * (calm ? 0.5 : 0.5 + 0.5 * Math.sin((2 * Math.PI * round) / 9)));
      }
      if (moved) for (const c of [ring!.back, ring!.front]) {
        const p = placeOf(seat, view, scale, at, [0, 0], FOLLOWS);
        c.position.set(p.x, p.y);
        c.scale.set(dot);
        low = (view.y + view.h - p.y) / dot;
      }
      ring!.tick(dt, STILL + round, calm || film, low);
      turning!.disc.tick(dt, turning!.hole, view, calm, film || there < 1);
      if (moved || drifts) ships.forEach((s, i) => {
        const p = shipAt(i, calm ? 0 : round), q = placeOf(seat, view, scale, at, [p.x, p.y], 0.56);
        s.position.set(q.x, q.y);
        s.scale.set((p.back ? -1 : 1) * dot, dot);
      });
      const c = calm || !tier ? null : cometIn(seat, view, scale, at, clock);
      comet!.visible = c !== null;
      if (c) {
        comet!.position.set(c.x, c.y);
        comet!.rotation = c.lies;
        comet!.scale.set(COMET.size * dot * c.by);
        comet!.alpha = c.light;
      }
      pull(dt, view, scale, false);
    },
    state: () => ({ there, blur, comet: comet?.visible ?? false, ring: ring?.state() ?? null, disc: turning?.disc.state() ?? null }),
    destroy() {
      gone = true;
      stands = false;
      plane.filters = [];
      if (ring?.back.parent === back) for (const c of [ring.back, ring.front]) c.removeFromParent(); // (the engine's: it goes on to the next floor)
    },
  };
}
