/** THE TEDDY, the part that is drawn (owner, 2026-12-28). Their own bear, as pixel art drawn by scripts/teddy/ from the
 *  four approved pictures and baked into four sheets by `npm run teddy`; works/teddy/plan.ts decides what he does.
 *
 *  ONE SPRITE, UNDER EVERY PANE. He stands on the cast's own layer, sorted among the robots by the floor's depth (his is
 *  the middle of his body: a robot beside his feet is behind them), and for two acts on `front`, over the meadow, where
 *  the robots that stand before him join him; both lie under the films, so no act of his can cover one.
 *
 *  THE SHEETS COME AS HE NEEDS THEM: the first (how he gets about) and the opening act's at once, the petting's and the
 *  box's a few seconds on, the others when the plan first asks for one. MOTION OFF: he sits, one picture.
 *
 *  ONE SIZE (`dotFor` in plan.ts), never rounded to the canvas's pixels: at rest a dot of his is not quite two of them, or
 *  not quite three. Then his picture is drawn first with its dots a whole number of pixels large (`big`), the number next to
 *  that, and drawn from there to his size, so every dot keeps its edges and none is wider than its neighbour. A whole dot is
 *  drawn as it is. (Half as large again since 2026-12-30, he takes no more memory than before: his sheets are the same,
 *  that larger picture is as small as it can be, `desk`, and only the part of it with him in it is put on the floor.)
 *  A TABLET, and a laptop whose films are smaller than the owner's, draws his outlines finer there (fine.ts), always at the same number of pixels a dot. */
import { Container, Graphics, Rectangle, RenderTexture, Sprite, Texture } from 'pixi.js';
import type { Application, Renderer } from 'pixi.js';
import { reducedMotion } from '../../lib/env';
import { K } from '../life-cast';
import { stream, STEPS, toFloor, toWorld, type Box, type Senses, type WorldRect } from '../life-plan';
import type { FloorLife } from '../life';
import { changes } from '../rest';
import { radiusOf } from '../slab';
import { BACK, before, calm, chase, createDen, dotFor, GAITS, giant, nearestToy, NEEDS, OPENINGS, perform, poke, relight, sized, stepBear, touches, type Act, type BearSenses, type Den, type Mask } from './plan';
import { BEAR, design } from '../designs';
import { canFine, FinePen } from './fine';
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
  /** the visitor's hand on the bare floor, world px: the mouse there, or a finger that began on him */
  hand(): { x: number; y: number } | null;
  /** film `i` stands `by` world px from its place; null puts it back */
  tug(i: number, by: { x: number; y: number } | null): void;
  /** the floor's lights, films excepted */
  lights(on: boolean): void;
  /** the scale this wall opens at on the owner's PC: his size is measured there (plan.ts, `dotFor`) */
  home: number;
  /** ...and the scale this window opens it at */
  opened(): number;
  /** a touch screen, or films much smaller than on that PC, and he with them: his outlines drawn finer (fine.ts) */
  fine: boolean;
}
export interface FloorTeddy {
  /** over the meadow, under the films */
  readonly front: Container;
  tick(dtMs: number): void;
  /** a press at this world point: true when it was on him */
  poke(x: number, y: number): boolean;
  /** would a hand at this world point pet him? */
  under(x: number, y: number): boolean;
  /** the lights he put out come on at once: a film wakes, the floor leaves */
  letGo(): void;
  /** what he is doing, where the middle of his picture stands on the screen, how tall he sits there, and the room between him and the
   *  nearest robot, floor units (the proofs' probe) */
  who(): { act: string; clip: string; frame: number; x: number; y: number; dark: boolean; tugging: boolean; done: string[]; tall: number; air: number } | null;
  /** has him do this next (the proofs' handle); false when this floor has no place for it now */
  play(act: Act | 'chase'): boolean;
}

const STEP_MS = 1000 / STEPS;
const SETTLE_MS = 140;
/** What a picture is laid together from: a frame, and how far its own foot stands over his, dots. The hug is three (scripts/teddy/bake.py):
 *  himself, the robot, his arms round it. */
const HUG = ['hug', 'hug.toy', 'hug.arms'];
interface Layer { i: number; lift: number; toy: boolean }
const layersOf = (clip: string, frame: number): Layer[] => (clip === 'hug' ? HUG : [clip]).map((c) => { const n = frame % clips[c].length, toy = c === 'hug.toy'; return { i: clips[c][n], lift: toy ? sheet.lift[n] : 0, toy }; });
/** The room they take about his foot, dots, one dot of air round it. (The robot is held inside his own outline: ARMFUL in plan.ts.) */
const roomOf = (layers: Layer[]): { left: number; up: number; w: number; h: number } => {
  let l = 0, u = 0, r = 0, d = 0;
  for (const { i, toy } of layers) { const f = frames[i]; if (!toy) { l = Math.max(l, f[5]); u = Math.max(u, f[6]); r = Math.max(r, f[3] - f[5]); d = Math.max(d, f[4] - f[6]); } }
  return { left: l + 1, up: u + 1, w: l + r + 2, h: u + d + 2 };
};
/** ...and the widest and the highest of all. */
const ROOM = Object.keys(clips).filter((c) => c === 'hug' || !HUG.includes(c)).reduce((r, c) => { for (let n = 0; n < clips[c].length; n++) { const { w, h } = roomOf(layersOf(c, n)); r.w = Math.max(r.w, w); r.h = Math.max(r.h, h); } return r; }, { w: 0, h: 0 });
/** How many pixels a dot of his is drawn with there, for `px` of the canvas's: the whole number next to it, or the one above it. More only
 *  sharpened the seams between his dots, at four times the memory. */
const drawnAt = (px: number): number => Math.min(MOST, Math.max(1, Math.ceil(px - 0.3))), MOST = 5;
/** Which sheet a clip's frames lie on. */
const sheetOf = (clip: string): number => frames[clips[clip][0]][0];
const cuts = new Map<number, Texture>();

/** WHERE HIS LARGER PICTURE IS DRAWN, once for each renderer and not once a floor: Pixi keeps the buffers of whatever a
 *  renderer has drawn for as long as that renderer lives, and it outlives the floors. */
interface Pen extends Container { ink(t: Texture, x: number, y: number, n: number): void; rest(): void }
class PlainPen extends Sprite implements Pen {
  ink(t: Texture, x: number, y: number, n: number): void { this.texture = t; this.scale.set(n); this.position.set(x, y); }
  rest(): void { this.texture = Texture.EMPTY; }
}
interface Desk {
  /** himself, the robot in his arms, his arms round it */
  readonly pens: Container<Pen>;
  large: RenderTexture | null;
  /** the part of it with him in it, two by turns: a sprite looks at a texture anew when it is given another */
  cuts: Texture[];
  /** what is drawn there: a picture, and how large its dots */
  inked: string;
  /** the card has given the picture up */
  lost: boolean;
}
const desks = new WeakMap<Renderer, Desk>();
function deskOf(renderer: Renderer, fine: boolean): Desk {
  let d = desks.get(renderer);
  if (!d) {
    const made: Desk = d = { pens: new Container<Pen>(), large: null, cuts: [], inked: '', lost: false };
    for (const toy of [false, true, false]) made.pens.addChild(fine && !toy ? new FinePen() : new PlainPen()); // (the robot in his arms is drawn as the others are)
    desks.set(renderer, made);
    renderer.canvas.addEventListener('webglcontextrestored', () => { made.inked = ''; }); // (a lost graphics context comes back empty)
  }
  return d;
}

/** A clean sheet on the desk, `w` by `h`. One the card has given up is made anew (Pixi would go on drawing into the old one,
 *  and he would not be seen). OUT HERE, NOT IN `mountTeddy`: what listens on the desk lives as long as the desk, and a
 *  function made in there keeps the whole floor it was made on (two floors stood in memory where one should). */
function sheetFor(desk: Desk, w: number, h: number): RenderTexture {
  for (const c of desk.cuts) c.destroy();
  desk.large?.destroy(true);
  const large = desk.large = RenderTexture.create({ width: w, height: h, resolution: 1, scaleMode: 'linear' });
  desk.cuts = [0, 1].map(() => new Texture({ source: large.source, frame: new Rectangle(0, 0, w, h) }));
  desk.inked = '';
  desk.lost = false;
  large.source.once('unload', () => { if (desk.large === large) { desk.lost = true; desk.inked = ''; } });
  return large;
}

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
  front.sortableChildren = true;
  sprite.visible = cord.visible = false;
  const bases = new Map<number, Texture>(), asked = new Set<number>();
  // (placed again only when he took a step or a sheet of his came, or something he is placed by moved)
  const moved = changes();
  let stepped = true;
  let den: Den | null = null;
  let clock = 0, steps = 0, zoomWas = 0, moving = 0, drawn: (Mask & { from: number }) | null = null, dark = false, tugging = -1, lent = -1;

  const fetchSheet = (i: number): void => {
    if (asked.has(i)) return;
    asked.add(i);
    void design(BEAR[i]).then((t) => { t.source.scaleMode = 'nearest'; bases.set(i, t); stepped = true; if (i === 0) wake(); })
      .catch(() => { /* no sheet: what is on it is left out; without the first there is no teddy, and the floor is whole */ });
  };
  const ready = (clip: string): boolean => { const i = sheetOf(clip); fetchSheet(i); return bases.has(i); };
  const senses = (): BearSenses => ({ ...o.senses(), hand: o.hand(), toys: o.life.toys(), dot: dotFor(o.home, o.opened()), toyDot: o.life.dot() });
  /** A frame of his, cut from its sheet once. */
  function cutOf(i: number): Texture | null {
    const f = frames[i], base = bases.get(f[0]);
    let t = cuts.get(i);
    if (!t && base) { t = new Texture({ source: base.source, frame: new Rectangle(f[1], f[2], f[3], f[4]) }); cuts.set(i, t); }
    return base ? t! : null;
  }
  /** His picture with dots of `n` pixels, in the corner of the desk; `toy`: a dot of the robot's in his arms against one of his. */
  const fine = o.fine && canFine(app.renderer), desk = deskOf(app.renderer, fine);
  function big(layers: Layer[], n: number, toy: number): Texture {
    const w = ROOM.w * n, h = ROOM.h * n, { pens } = desk;
    const large = desk.large && !desk.lost && desk.large.width === w && desk.large.height === h ? desk.large : sheetFor(desk, w, h);
    const ink = `${layers.map((l) => l.i)} ${n} ${layers.length > 1 ? toy : ''}`;
    if (desk.inked !== ink) {
      desk.inked = ink;
      const { left, up, w: wide, h: high } = roomOf(layers);
      pens.children.forEach((pen, k) => {
        const l = layers[k];
        pen.visible = l !== undefined;
        if (!l) return;
        const f = frames[l.i], size = l.toy ? n * toy : n;
        pen.ink(cutOf(l.i)!, left * n - f[5] * size, (up - l.lift) * n - f[6] * size, size);
      });
      app.renderer.render({ container: pens, target: large, clear: true, clearColor: [0, 0, 0, 0] });
      const cut = desk.cuts.pop()!;
      cut.frame.width = wide * n; cut.frame.height = high * n;
      cut.updateUvs();
      desk.cuts.unshift(cut);
    }
    return desk.cuts[0];
  }
  const n = turn(), opening = OPENINGS[n % OPENINGS.length];
  front.once('destroyed', () => { for (const pen of desk.pens.children) pen.rest(); desk.inked = ''; for (const c of [hole, cord]) if (!c.destroyed) c.destroy(); }); // (the desk stays for the next floor; what hangs nowhere at that moment nobody else would end)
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
    mind();
    place(true);
  }

  /** What the plan has him do to the floor, done; each only when it changes. */
  function touch(): void {
    if (!den) return;
    stepped = true;
    const b = den.bear, fx = b.fx;
    if (fx.hold >= 0) o.life.keep(fx.hold);
    if (fx.lent !== lent) { lent = fx.lent; o.life.lend(lent); }
    if (b.startle) { o.life.startle(b.startle, b); b.startle = null; }
    if (fx.dark !== dark) { dark = fx.dark; o.lights(!dark); }
    if (fx.pane) {
      tugging = fx.pane.i;
      o.tug(tugging, toWorld(fx.pane.axis === 'u' ? fx.pane.d : 0, fx.pane.axis === 'v' ? fx.pane.d : 0));
    } else if (tugging >= 0) { o.tug(tugging, null); tugging = -1; }
    mind();
  }
  /** The robots are told what of the floor is his. */
  const mind = (): void => { if (den) o.life.mind(den.bear.sunk > 0 && !den.claims.length ? null : giant(den)); };

  function place(settled: boolean): void {
    if (!den) return;
    const { layer } = o.life;
    if (!moved(settled, worldC.scale.x, app.renderer.resolution, worldC.x, worldC.y, layer.x, layer.y, front.x, front.y, desk.inked === '') && !stepped) return;
    stepped = false;
    const b = den.bear, home = before(den) || b.clip === 'dark' ? front : o.life.layer;
    if (sprite.parent !== home) home.addChild(sprite);
    const layers = layersOf(b.clip, b.frame), f = frames[layers[0].i], t = cutOf(layers[0].i);
    const s = worldC.scale.x || 1, res = app.renderer.resolution, dot = den.z * K, px = dot * s * res, whole = px > MOST + 0.3 || Math.abs(px - Math.round(px)) < 0.02;
    let n = 1; // (how many times larger than its dots the picture he wears is)
    if (t) {
      if (whole && layers.length === 1 && !fine) {
        sprite.texture = t;
        sprite.anchor.set(f[5] / f[3], f[6] / f[4]);
      } else {
        n = fine ? (px > 1.05 ? 4 : 2) : drawnAt(px);
        sprite.texture = big(layers, n, o.life.dot() / dot);
        const { left, up, w, h } = roomOf(layers);
        sprite.anchor.set(left / w, up / h);
      }
      sprite.scale.set((b.flip ? -dot : dot) / n, dot / n);
    } else fetchSheet(f[0]); // (he holds his last picture for the moment it takes)
    const ox = worldC.x + home.x * s, oy = worldC.y + home.y * s, w = toWorld(b.u, b.v);
    let x = w.x, y = w.y + b.sunk * dot;
    if (settled) { x = (Math.round((ox + x * s) * res) / res - ox) / s; y = (Math.round((oy + y * s) * res) / res - oy) / s; }
    sprite.position.set(x, y);
    const depth = w.y - BACK * dot;
    sprite.zIndex = depth;
    o.life.ahead(home === front && b.clip !== 'dark' ? front : null, { x: w.x, y: depth, z: den.z });
    cord.visible = b.fx.cord > 0;
    if (cord.visible) { cord.scale.set(dot); cord.position.set(x + 48 * dot, y - (b.fx.cord === 2 ? 199 : 211) * dot); cord.zIndex = depth - 1; }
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
      if (reducedMotion()) {
        if (sized(den, dotFor(o.home, o.opened()))) touch();
        if (den.bear.clip !== 'rest' || den.bear.frame) { calm(den); touch(); }
      } else {
        clock += Math.min(dtMs, 250);
        if (clock >= STEP_MS) {
          const now = senses();
          for (let k = 0; clock >= STEP_MS && k < 3; k++) { clock -= STEP_MS; stepBear(den, now); touch(); if (++steps === 48) for (const c of ['nuzzle', 'box.on', 'melt']) ready(c); }
          if (clock >= STEP_MS) clock = 0;
        }
      }
      place(moving <= 0);
    },
    poke: (x, y) => { stepped = true; return den && !reducedMotion() ? poke(den, x, y) : false; },
    under: (x, y) => den !== null && !reducedMotion() && den.bear.fx.mask === null && touches(den, x, y) !== null,
    letGo: () => { if (den && relight(den)) { touch(); place(moving <= 0); } },
    who() {
      if (!den) return null;
      const b = den.bear, s = worldC.scale.x || 1, w = toWorld(b.u, b.v);
      return { act: b.act, clip: b.clip, frame: b.frame, x: Math.round(worldC.x + (sprite.parent!.x + w.x) * s), y: Math.round(worldC.y + (sprite.parent!.y + w.y - 80 * den.z * K) * s), dark, tugging: tugging >= 0, done: b.done.slice(-40), tall: 157 * den.z * K * s, air: Math.round(b.sunk || b.fx.mask ? 1e6 : Math.min(1e6, nearestToy({ ...den, toys: o.life.toys() }).air)) };
    },
    play(act) {
      if (!den) return false;
      calm(den); touch();
      den.opening = null;
      stepped = true;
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
