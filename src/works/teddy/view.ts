/** THE TEDDY, the part that is drawn (owner, 2026-12-28). Their own bear, as pixel art drawn by scripts/teddy/ from the
 *  four approved pictures and baked into four sheets by `npm run teddy`; works/teddy/plan.ts decides what he does.
 *
 *  ONE SPRITE, UNDER EVERY PANE. He stands on the cast's own layer, sorted among the robots by the floor's depth, and
 *  for two acts on `front`, over the meadow; both lie under the films, so no act of his can cover one.
 *
 *  THE SHEETS COME AS HE NEEDS THEM: the first (how he gets about) and the opening act's at once, the others when the
 *  plan first asks for one. WHOLE PIXELS, as the cast (works/life.ts). MOTION OFF: he sits, one picture. */
import { Assets, Container, Graphics, Rectangle, Sprite, Texture } from 'pixi.js';
import type { Application } from 'pixi.js';
import { reducedMotion } from '../../lib/env';
import { K } from '../life-cast';
import { stream, STEPS, toFloor, toWorld, type Box, type Senses, type WorldRect } from '../life-plan';
import type { FloorLife } from '../life';
import { radiusOf } from '../slab';
import { before, calm, chase, createDen, GAITS, NEEDS, OPENINGS, perform, poke, relight, stepBear, type Act, type BearSenses, type Den, type Mask } from './plan';
import sheet from './sheet.json';

const clips = sheet.clips as Record<string, number[]>;
const frames = sheet.frames as number[][];

export interface TeddyOptions {
  /** the films first (`films` of them), then the places held open */
  panes: Box[];
  films: number;
  closed: Box[];
  carpet: WorldRect;
  world: WorldRect;
  seed: number;
  /** the robots: his toys, and the layer he shares with them */
  life: FloorLife;
  senses(): Senses;
  /** film `i` stands `by` world px from its place; null puts it back */
  tug(i: number, by: { x: number; y: number } | null): void;
  /** the floor's lights, films excepted */
  lights(on: boolean): void;
}
export interface FloorTeddy {
  /** over the meadow, under the films */
  readonly front: Container;
  tick(dtMs: number): void;
  /** a press at this world point: true when it was on him */
  poke(x: number, y: number): boolean;
  /** the lights he put out come on at once: a film wakes, the floor leaves */
  letGo(): void;
  /** what he is doing, and where the middle of his picture stands on the screen (the proofs' probe) */
  who(): { act: string; clip: string; frame: number; x: number; y: number; dark: boolean; tugging: boolean; done: string[] } | null;
  /** has him do this next (the proofs' handle); false when this floor has no place for it now */
  play(act: Act | 'chase'): boolean;
}

const STEP_MS = 1000 / STEPS;
const SETTLE_MS = 140;
/** Which sheet a clip's frames lie on. */
const sheetOf = (clip: string): number => frames[clips[clip][0]][0];
const cuts = new Map<number, Texture>();

/** The load's number: every floor built takes the next opening act and the next way of walking. */
function turn(): number {
  try {
    const n = (Number(localStorage.getItem('rvl-teddy')) || 0) % 1e6;
    localStorage.setItem('rvl-teddy', String(n + 1));
    return n;
  } catch { return Math.floor(Math.random() * 1e6); } // (no storage: any of them)
}

export function mountTeddy(app: Application, worldC: Container, o: TeddyOptions): FloorTeddy {
  const front = new Container(), sprite = new Sprite(), hole = new Graphics(), cord = cordOf();
  front.eventMode = 'none';
  sprite.visible = cord.visible = false;
  const bases = new Map<number, Texture>(), asked = new Set<number>();
  let den: Den | null = null;
  let clock = 0, zoomWas = 0, moving = 0, drawn: (Mask & { from: number }) | null = null, dark = false, tugging = -1, lent = -1;

  const fetchSheet = (i: number): void => {
    if (asked.has(i)) return;
    asked.add(i);
    void Assets.load<Texture>(`/content/teddy/${sheet.files[i]}`).then((t) => { t.source.scaleMode = 'nearest'; bases.set(i, t); if (i === 0) wake(); })
      .catch(() => { /* no sheet: what is on it is left out; without the first there is no teddy, and the floor is whole */ });
  };
  const ready = (clip: string): boolean => { const i = sheetOf(clip); fetchSheet(i); return bases.has(i); };
  /** A dot of his, world px: at rest a whole number of the screen's own pixels, as the cast's (works/life.ts). */
  const dotAt = (settled: boolean): number => { const dev = (worldC.scale.x || 1) * app.renderer.resolution; return (settled ? Math.max(1, Math.round(K * dev)) : K * dev) / dev; };
  const senses = (): BearSenses => ({ ...o.senses(), toys: o.life.toys(), dot: dotAt(true) });
  const n = turn(), opening = OPENINGS[n % OPENINGS.length];
  fetchSheet(0);
  if (!reducedMotion()) fetchSheet(sheetOf(NEEDS[opening] ?? opening));

  function wake(): void {
    if (front.destroyed || den) return;
    const mid = toFloor((o.carpet.minX + o.carpet.maxX) / 2, (o.carpet.minY + o.carpet.maxY) / 2);
    den = createDen({
      panes: o.panes, films: o.films, closed: o.closed, world: o.world, senses: senses(), rand: stream(o.seed),
      ring: { ...mid, r: (1.58 * radiusOf(o.carpet)) / 0.8 }, // (the lime ring of works/fields.ts)
      len: (clip) => clips[clip].length, ready, opening, gait: GAITS[n % GAITS.length],
    });
    if (!den) return;
    sprite.visible = true;
    o.life.layer.addChild(cord, sprite);
    place(true);
  }

  /** What the plan has him do to the floor, done; each only when it changes. */
  function touch(): void {
    if (!den) return;
    const b = den.bear, fx = b.fx;
    if (fx.hold >= 0) o.life.keep(fx.hold);
    if (fx.lent !== lent) { lent = fx.lent; o.life.lend(lent); }
    if (b.startle) { o.life.startle(b.startle, b); b.startle = null; }
    if (fx.dark !== dark) { dark = fx.dark; o.lights(!dark); }
    if (fx.pane) {
      tugging = fx.pane.i;
      o.tug(tugging, toWorld(fx.pane.axis === 'u' ? fx.pane.d : 0, fx.pane.axis === 'v' ? fx.pane.d : 0));
    } else if (tugging >= 0) { o.tug(tugging, null); tugging = -1; }
  }

  function place(settled: boolean): void {
    if (!den) return;
    const b = den.bear, home = before(den) || b.clip === 'dark' ? front : o.life.layer;
    if (sprite.parent !== home) home.addChild(sprite);
    const i = clips[b.clip][b.frame % clips[b.clip].length], f = frames[i], base = bases.get(f[0]);
    if (base) {
      let t = cuts.get(i);
      if (!t) { t = new Texture({ source: base.source, frame: new Rectangle(f[1], f[2], f[3], f[4]) }); cuts.set(i, t); }
      sprite.texture = t;
      sprite.anchor.set(f[5] / f[3], f[6] / f[4]);
    } else fetchSheet(f[0]); // (he holds his last picture for the moment it takes)
    const s = worldC.scale.x || 1, res = app.renderer.resolution, dot = dotAt(settled);
    const ox = worldC.x + home.x * s, oy = worldC.y + home.y * s, w = toWorld(b.u, b.v);
    let x = w.x, y = w.y + b.sunk * dot;
    if (settled) { x = (Math.round((ox + x * s) * res) / res - ox) / s; y = (Math.round((oy + y * s) * res) / res - oy) / s; }
    sprite.scale.set(b.flip ? -dot : dot, dot);
    sprite.position.set(x, y);
    sprite.zIndex = w.y;
    cord.visible = b.fx.cord > 0;
    if (cord.visible) { cord.scale.set(dot); cord.position.set(x + 48 * dot, y - (b.fx.cord === 2 ? 199 : 211) * dot); cord.zIndex = w.y - 1; }
    cut(b.fx.mask, home, w);
  }

  /** He is drawn on one side of a film's edge alone: a wide sheet of the floor from that line on. */
  function cut(m: Mask | null, home: Container, at: { x: number; y: number }): void {
    if (!m) { if (drawn) { sprite.mask = null; hole.removeFromParent(); drawn = null; } return; }
    if (hole.parent !== home) home.addChild(hole);
    if (drawn && drawn.axis === m.axis && drawn.at === m.at && drawn.sign === m.sign && Math.abs(drawn.from - at.x) < 1200) return;
    const p = toFloor(at.x, at.y), far = 4000, a = m.at, b = m.at + m.sign * far;
    const corner = (across: number, along: number): { x: number; y: number } => (m.axis === 'v' ? toWorld(p.u + along, across) : toWorld(across, p.v + along));
    hole.clear().poly([corner(a, -far), corner(a, far), corner(b, far), corner(b, -far)]).fill(0xffffff);
    sprite.mask = hole;
    drawn = { ...m, from: at.x };
  }

  return {
    front,
    tick(dtMs) {
      if (!den) return;
      const s = worldC.scale.x || 1;
      if (s !== zoomWas) { zoomWas = s; moving = SETTLE_MS; } else if (moving > 0) moving -= dtMs;
      if (reducedMotion()) { if (den.bear.clip !== 'rest' || den.bear.frame) { calm(den); touch(); } } else {
        clock += Math.min(dtMs, 250);
        if (clock >= STEP_MS) {
          const now = senses();
          for (let k = 0; clock >= STEP_MS && k < 3; k++) { clock -= STEP_MS; stepBear(den, now); touch(); }
          if (clock >= STEP_MS) clock = 0;
        }
      }
      place(moving <= 0);
    },
    poke: (x, y) => (den && !reducedMotion() ? poke(den, x, y) : false),
    letGo: () => { if (den && relight(den)) { touch(); place(moving <= 0); } },
    who() {
      if (!den) return null;
      const b = den.bear, s = worldC.scale.x || 1, w = toWorld(b.u, b.v);
      return { act: b.act, clip: b.clip, frame: b.frame, x: Math.round(worldC.x + (sprite.parent!.x + w.x) * s), y: Math.round(worldC.y + (sprite.parent!.y + w.y - 80 * K) * s), dark, tugging: tugging >= 0, done: b.done.slice(-40) };
    },
    play(act) {
      if (!den) return false;
      calm(den); touch();
      den.opening = null;
      return act === 'chase' ? chase(den, senses()) : ready(NEEDS[act] ?? act) && perform(den, senses(), act);
    },
  };
}

/** The cord of the floor's lights: a dotted line out of the dark above, a lime knob at its end (its middle is 0, 0). */
function cordOf(): Graphics {
  const g = new Graphics();
  for (let y = 6; y < 150; y += 4) g.rect(-0.5, -y - 2, 1, 2).fill({ color: 0xc8c8be, alpha: 1 - y / 160 });
  return g.rect(-3, -4, 6, 8).rect(-4, -3, 8, 6).fill(0xc8ff00);
}
