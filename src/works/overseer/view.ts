/** THE OVERSEER, the part that is drawn (overseer/plan.ts says who he is, where he sits and where he looks).
 *
 *  Three things go onto the floor: `space`, he himself (`layer`) between what is behind him and what is before him
 *  (overseer/deep.ts), over the furniture and under everyone else; `shade`, over that alone, which keeps to the window and
 *  lies under the page's words; and `plate`, as far as the wall has films and right under them, so that he never shows between
 *  them or through one that stands back. All of it waits for his sheet: without it the floor is as it was. */
import { Container, Graphics, Rectangle, Sprite, Texture, type Application } from 'pixi.js';
import gsap from 'gsap';
import { reducedMotion } from '../../lib/env';
import type { ViewRect } from '../priority';
import { changes } from '../rest';
import { mountDeep, type Deep } from './deep';
import { design, GOD, staysUp } from '../designs';
import god from './god.json';
import { DOT, driftBy, grey, hiddenBy, lookAt, MID, PARTS, RING, ringAt, standAt, wavesOf, type Eye, type Point, type Seat, type Spot } from './plan';

/** What he sees: the floor in the window, what his eyes turn to (null: the house), how deep the page's words reach from the
 *  window's top and foot (screen px), whether the teddy has the lights out, whether a film is awake. */
export interface Sight { view: ViewRect; at: Point | null; words: { top: number; foot: number }; dark: boolean; film: boolean }

export interface Overseer {
  readonly space: Container;
  /** he and what is round him: what the blur is over */
  readonly plane: Container;
  readonly deep: Deep;
  readonly layer: Container;
  readonly shade: Container;
  readonly plate: Graphics;
  tick(dtMs: number, s: Sight): void;
  /** how much of his light is left while a film is awake, 0..1 */
  light(v: number): void;
  /** back into the dark: the floor is leaving */
  leave(): void;
  /** does he stand, where, and how far each iris is turned, dots (the proofs' probe) */
  state(): { stands: boolean; at: Point; light: number; looks: Point[] };
  destroy(): void;
}

const VOID = 0x060606;
/** The dim side of the ring, against the bright one. */
const DIM = [0x8c, 0x82, 0xc4] as const;
/** The panes land about this long after a floor is built (world.ts arrive); the plate waits for them, s. */
const LANDED = 1.2;
/** The window lies this far inside the plate before he is left undrawn, screen px: more than its smoothed edge. */
const WELL_IN = 3;
/** How long an eye takes to turn, ms: the small ones are quicker. */
const QUICK = 110, SLOW = 230;

/** His time goes on from floor to floor. */
let clock = 0;
const cuts = new Map<string, Texture>();
const cut = (sheet: Texture, [x, y, w, h]: Spot): Texture => {
  const key = `${x} ${y}`;
  let t = cuts.get(key);
  if (!t) { t = new Texture({ source: sheet.source, frame: new Rectangle(x, y, w, h) }); cuts.set(key, t); }
  return t;
};

/** The shade at the window's top, one px wide: whole behind the words, gone below them. */
let veil: Texture | null = null;
function veilOf(): Texture {
  if (veil) return veil;
  const c = document.createElement('canvas');
  c.width = 1;
  c.height = 128;
  const g = c.getContext('2d')!, fall = g.createLinearGradient(0, 0, 0, 128);
  for (const [at, a] of [[0, 0.84], [0.7, 0.68], [1, 0]]) fall.addColorStop(at, `rgba(6,6,6,${a})`);
  g.fillStyle = fall;
  g.fillRect(0, 0, 1, 128);
  veil = Texture.from(c);
  return veil;
}

/** `mid`: the middle of the films' wall, `sheets`: the corners of each box of films on it (layout.ts wallSheets), world px; `open`: the scale the floor opened at. */
export function mountOverseer(app: Application, worldC: Container, seat: Seat, mid: number, sheets: readonly Point[][], open: () => number): Overseer {
  const space = new Container(), plane = new Container(), layer = new Container(), shade = new Container(), plate = new Graphics();
  const deep = mountDeep(app, plane, seat, mid, open);
  plane.addChild(deep.back, layer, deep.front);
  space.addChild(deep.sky, plane);
  space.eventMode = shade.eventMode = plate.eventMode = 'none';
  for (const s of sheets) plate.poly(s).fill(VOID);
  plate.visible = layer.visible = shade.visible = false;
  layer.scale.set(DOT * seat.k);

  interface Turning { e: Eye; iris: Sprite; now: Point; slow: number }
  const floats: { waves: ReturnType<typeof wavesOf>; box: Container }[] = [], drifted = changes(), eyes: Turning[] = [], ring: Sprite[] = [], rolls: Texture[] = [];
  const rise = { v: 0 };
  let aura: Sprite | null = null, stands = false, gone = false, light = 1, swell = 0, first = true, away = 0, landing: gsap.core.Tween | null = null;

  const put = (parent: Container, sheet: Texture, spot: Spot): Sprite => {
    const s = new Sprite(cut(sheet, spot));
    s.position.set(spot[4] - MID.x, spot[5] - MID.y);
    parent.addChild(s);
    return s;
  };
  function build(sheet: Texture): void {
    aura = put(layer, sheet, god.aura);
    for (const r of god.ring.rolls) rolls.push(cut(sheet, r));
    for (let i = 0; i < RING.blocks; i++) { const s = new Sprite(rolls[0]); ring.push(s); layer.addChild(s); }
    for (const p of PARTS) {
      const box = new Container();
      for (const e of p.eyes ?? []) put(box, sheet, e.white);
      const irises = (p.eyes ?? []).map((e) => put(box, sheet, e.iris));
      put(box, sheet, p.pic); // (its holes over the whites, its face over an iris that turns out of its eye)
      p.eyes?.forEach((e, i) => eyes.push({ e, iris: irises[i], now: { x: 0, y: 0 }, slow: e.rx > 22 ? SLOW : QUICK }));
      floats.push({ waves: wavesOf(p.name), box });
      layer.addChild(box);
    }
    const top = new Sprite(veilOf()), foot = new Sprite(veilOf());
    foot.scale.y = -1;
    shade.addChild(top, foot);
    stands = layer.visible = shade.visible = true;
    const calm = reducedMotion();
    gsap.to(rise, { v: 1, duration: calm ? 0 : 1.1, delay: calm ? 0 : 0.3, ease: 'power1.inOut' });
    landing = gsap.delayedCall(calm ? 0 : LANDED, () => { plate.visible = true; });
  }
  void design(GOD).then((sheet) => {
    if (gone) return;
    sheet.source.scaleMode = 'nearest';
    staysUp(sheet);
    build(sheet);
  }).catch(() => { /* no sheet, no overseer: the floor is whole without him */ });

  return {
    space, plane, deep, layer, shade, plate,
    light(v) { light = v; },
    tick(dtMs, s) {
      if (!stands) return;
      const calm = reducedMotion(), dt = Math.min(dtMs, 100), size = DOT * seat.k, at = standAt(seat, s.view);
      if (!calm && !s.film) clock += dt / 1000; // (he holds still while a film is awake: only his eyes turn)
      swell += ((s.dark ? 1 : 0) - swell) * (calm ? 1 : 1 - Math.exp(-dt / 400));
      // WHERE THE FILMS FILL THE WINDOW nothing of him is placed or drawn, as nothing of him is seen. His time goes on, and
      // the picture that shows an edge of the wall again has all of him in his place already.
      const z = worldC.scale.x || 1, out = plate.visible && sheets.some((b) => hiddenBy(b, s.view, WELL_IN / z));
      space.visible = shade.visible = !out;
      deep.tick(dtMs, s.view, z, light * rise.v, s.film, out);
      if (out) { away += dt; return; }
      const late = dt + away; // (his eyes have been turning all the while)
      away = 0;
      layer.position.set(at.x, at.y);
      layer.tint = grey(light * rise.v);
      aura!.alpha = deep.his * rise.v * (0.86 + 0.14 * swell + (calm ? 0 : 0.08 * (1 - swell) * Math.sin((2 * Math.PI * clock) / 11)));
      if (first || (!calm && drifted(clock, swell))) {
        // (whole dots, all on his one grid: a dot between two would change its width as it goes)
        for (const f of floats) f.box.y = calm ? 0 : Math.round(driftBy(f.waves, clock));
        ring.forEach((b, i) => {
          const r = ringAt(i, clock), roll = god.ring.rolls[r.roll], bright = Math.max(r.bright, swell * 0.6);
          b.texture = rolls[r.roll];
          b.position.set(Math.round(r.x) + roll[4] - MID.x, Math.round(r.y) + roll[5] - MID.y);
          b.tint = DIM.reduce((c, d) => c * 256 + Math.round(d + (255 - d) * bright), 0);
        });
      }
      const to = (!calm && s.at) || seat.house;
      for (const y of eyes) {
        const box = y.iris.parent!, want = lookAt(y.e, (to.x - at.x) / size - (y.e.at[0] - MID.x), (to.y - at.y) / size - (y.e.at[1] - MID.y + box.y));
        const by = calm || first ? 1 : 1 - Math.exp(-late / y.slow);
        y.now.x += (want.x - y.now.x) * by;
        y.now.y += (want.y - y.now.y) * by;
        y.iris.position.set(y.e.iris[4] - MID.x + Math.round(y.now.x), y.e.iris[5] - MID.y + Math.round(y.now.y));
      }
      first = false;
      // the shade stands in the window, whatever the floor does
      const [top, foot] = shade.children as Sprite[];
      shade.position.set(s.view.x, s.view.y);
      top.scale.set(s.view.w, s.words.top / z / 128);
      foot.scale.set(s.view.w, -s.words.foot / z / 128);
      foot.position.y = s.view.h;
      shade.alpha = rise.v;
    },
    leave() {
      landing?.kill();
      plate.visible = false;
      gsap.to(rise, { v: 0, duration: 0.35, overwrite: true });
    },
    state: () => ({ stands, at: { x: layer.x, y: layer.y }, light: light * rise.v, looks: eyes.map((e) => ({ x: e.now.x, y: e.now.y })) }),
    destroy() {
      gone = true;
      stands = false;
      deep.destroy();
      landing?.kill();
      gsap.killTweensOf(rise);
    },
  };
}
