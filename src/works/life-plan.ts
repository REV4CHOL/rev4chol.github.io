/** THE FLOOR'S LIFE, the part that thinks (owner, 2026-11-29: "more of those 3D pixel animated elements ... floating
 *  around in the Work section in the dark space, completely with idle animations and moving around and interacting
 *  with their surrounding environment"). Pure: where a figure may stand, where it goes next, what it does when the
 *  pointer comes near, when a film wakes, when two of them meet. works/life.ts draws what this decides.
 *
 *  Everything here is in FLOOR coordinates: u runs along the panes' long edges (toward the screen's lower right), v
 *  across them (toward its lower left). In them every pane is an upright box, and the four ways a figure can walk
 *  along the floor's grain are the four ways its frames were baked (scripts/figures/).
 *
 *  THE ONE RULE OF PLACE: no figure's picture ever stands over a film. A figure's picture rises from its ground point,
 *  so in front of a pane (toward the eye) it keeps its own height away; behind a pane it may come right up to the
 *  edge, which is where it perches. The floor's layer for them lies under the panes, so even a mistake here hides a
 *  figure and never a film.
 *
 *  CLOSED GROUND (the meadow, works/meadow/) is kept the same way but is no film: the scene is drawn over the cast, and
 *  a sheep on its lake would look wrong. It stands apart from `panes`, which also score where a figure likes to be
 *  (near a film) and count what lies over one: the meadow changes neither.
 *
 *  THE GIANT (the teddy, works/teddy/; owner 2026-12-28: he should "automatically avoid colliding and phasing through the
 *  robots") is solid: no figure walks into him or onto ground he has laid claim to, and one that finds itself there
 *  leaves. He keeps off them by the same measure (`airTo`). Without him nothing here changes. */
import { ISO } from './constants';

export interface P { u: number; v: number }
export interface Box { u0: number; v0: number; u1: number; v1: number }
export interface WorldRect { minX: number; maxX: number; minY: number; maxY: number }
export type Facing = 'sw' | 'se' | 'ne' | 'nw';
/** What a figure makes of company: it runs off, it comes to look, it carries on, it performs. */
export type Temper = 'shy' | 'curious' | 'calm' | 'show';

const DET = ISO.a * ISO.d - ISO.b * ISO.c;
export const toFloor = (x: number, y: number): P => ({ u: (ISO.d * x - ISO.c * y) / DET, v: (ISO.a * y - ISO.b * x) / DET });
export const toWorld = (u: number, v: number): { x: number; y: number } => ({ x: ISO.a * u + ISO.c * v, y: ISO.b * u + ISO.d * v });

/** The 12-step clock every 8-bit thing on the site moves by. */
export const STEPS = 12;
/** The grid the figures walk: floor units a cell. */
export const CELL = 80;
/** Clear of a pane's edge by this much, floor units. */
const PAD = 12;
/** How near the pointer wakes a figure, world px from the middle of its picture. */
export const NEAR = 150;
/** Seconds before the same figure answers again. */
const COOL = 7;
/** A film that wakes is noticed this far off, world px from its middle. */
const NOTICE = 1500;

export interface Kind {
  figure: string;
  gait: 'walk' | 'float';
  temper: Temper;
  /** floor units a second on a journey */
  speed: number;
  /** seconds it rests between journeys */
  rest: [number, number];
  /** how far one leg of a journey goes, cells */
  legs: [number, number];
  /** its picture's reach from its ground point, world px: up, down, and to either side */
  up: number;
  down: number;
  half: number;
  /** how wide it is to either side as it is drawn, world px at a dot of K (`half` allows for the largest it ever is) */
  body?: number;
  /** frames of each clip; 0 where it has none */
  frames: { idle: number; move: number; act: number };
  /** drawn to a film that wakes (the moth to the light) */
  drawn?: boolean;
  /** the furniture it likes to be on or by (works/fields.ts: 'ring', 'rail', 'arc') */
  likes?: string[];
  /** the part of each stride in which it covers ground (a hopper is in the air for it); all of it when unset */
  travel?: [number, number];
}

export interface Actor {
  kind: number;
  u: number;
  v: number;
  state: 'idle' | 'move' | 'act';
  facing: Facing;
  /** frame of the clip it is in */
  frame: number;
  /** where the leg it is on ends, and how many more legs follow */
  goal: P | null;
  more: number;
  /** steps left of its rest, of its silence, of its hurry */
  wait: number;
  cool: number;
  hurry: number;
  /** what it does when its trick ends: 'flee' from, 'seek' toward `mind` */
  after: 'flee' | 'seek' | null;
  mind: P | null;
  /** steps for which it still stands where it is for the teddy (`keep`) */
  kept: number;
}

/** A place on the floor a figure may like: a piece of the furniture, by its name. */
export interface Spot { name: string; p: P; r: number }
export type Reach = Pick<Kind, 'up' | 'down' | 'half'>;
/** A stretch of floor from one point to another (a point, when they are the same). */
export type Stretch = [P, P];
/** Someone solid: a disc on the floor of radius `r` (floor units), where he is and along every stretch he is about to
 *  take. `toy` is how large the figures are drawn now (a dot of theirs over K); `held` is the one he has hold of. */
export interface Giant { r: number; at: Stretch[]; toy: number; held: number }
/** The disc on the floor that is seen `half` world px wide to either side of its middle. */
export const girth = (half: number): number => half / Math.hypot(ISO.a, ISO.c);
/** The point of a stretch nearest to p. */
function nearOn([a, b]: Stretch, p: P): P {
  const du = b.u - a.u, dv = b.v - a.v, n = du * du + dv * dv, t = n ? Math.max(0, Math.min(1, ((p.u - a.u) * du + (p.v - a.v) * dv) / n)) : 0;
  return { u: a.u + du * t, v: a.v + dv * t };
}
const apart = (a: P, b: P): number => Math.hypot(a.u - b.u, a.v - b.v);
/** THE ONE MEASURE between him and a figure standing at p: floor units of air between their bodies, below 0 when they
 *  are in each other. */
export function airTo(g: Giant, k: Pick<Kind, 'half' | 'body'>, p: P): number {
  return toHim(g, p) - g.r - girth((k.body ?? k.half) * g.toy);
}
/** How far p is from the ground he takes, floor units: every kind's, so it is asked once a cell (`createLife`). */
function toHim(g: Giant, p: P): number {
  let near = Infinity;
  for (const s of g.at) near = Math.min(near, apart(nearOn(s, p), p));
  return near;
}
/** A figure keeps this much further off him than it must, floor units, wherever it goes: room to see both. */
export const SPARE = 48;
export interface Grid { u0: number; v0: number; cols: number; rows: number }
export interface Life {
  panes: Box[];
  /** ground no figure stands on (the meadow) */
  closed: Box[];
  world: WorldRect;
  spots: Spot[];
  view: Senses['view'];
  avoid: NonNullable<Senses['avoid']>;
  grid: Grid;
  kinds: Kind[];
  /** per kind: 1 where a figure of that kind may not stand */
  blocked: Uint8Array[];
  actors: Actor[];
  step: number;
  rand: () => number;
  awake: Box | null;
  giant: Giant | null;
}
export interface Senses {
  /** where the pointer touches the floor, world px; null when there is none */
  pointer: { x: number; y: number } | null;
  /** the film that is awake */
  awake: Box | null;
  /** what the visitor sees of the floor, world px */
  view: { x: number; y: number; w: number; h: number };
  /** where the page's own type lies over the floor (the header's lines, the chapter tabs), world px: no figure
   *  chooses to stop there */
  avoid?: { x: number; y: number; w: number; h: number }[];
  /** the teddy, solid among them */
  giant?: Giant | null;
}

/** A small seeded stream (mulberry32): the same visit plays the same way, and a test can hold it. */
export function stream(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Where a figure of this kind may not put its ground point because of one pane. Its picture is an upright box round
 *  that point; in floor coordinates the box leans toward -u and -v as it rises. So the pane's box grows at the front
 *  (toward the eye: +u and +v) by the picture's height, and at the back by what hangs under the ground point. Outside
 *  this box no pixel of the picture can lie over the film. */
export function keepOut(pane: Box, k: Reach): Box {
  const side = k.half / (2 * ISO.a), back = side + k.down / (2 * ISO.b) + PAD, front = side + k.up / (2 * ISO.b) + PAD;
  return { u0: pane.u0 - back, v0: pane.v0 - back, u1: pane.u1 + front, v1: pane.v1 + front };
}
const inside = (b: Box, u: number, v: number): boolean => u > b.u0 && u < b.u1 && v > b.v0 && v < b.v1;

/** A pane's box on the floor: its middle in world px, its card's size and how many times that it lies. */
export function paneBox(x: number, y: number, cw: number, ch: number, mul: number): Box {
  const m = toFloor(x, y), hu = (cw * mul) / 2, hv = (ch * mul) / 2;
  return { u0: m.u - hu, v0: m.v - hv, u1: m.u + hu, v1: m.v + hv };
}

/** May a figure of this kind stand at (u, v)? Clear of every film and of the closed ground, and its whole picture
 *  inside the floor's bounds. */
export function mayStand(panes: Box[], world: WorldRect, k: Reach, u: number, v: number, closed: Box[] = []): boolean {
  const { x, y } = toWorld(u, v);
  if (x - k.half < world.minX || x + k.half > world.maxX || y - k.up < world.minY || y + k.down > world.maxY) return false;
  for (const p of panes) if (inside(keepOut(p, k), u, v)) return false;
  for (const c of closed) if (inside(keepOut(c, k), u, v)) return false;
  return true;
}

export function gridFor(world: WorldRect): Grid {
  const cs = [toFloor(world.minX, world.minY), toFloor(world.maxX, world.minY), toFloor(world.minX, world.maxY), toFloor(world.maxX, world.maxY)];
  const u0 = Math.floor(Math.min(...cs.map((c) => c.u)) / CELL) * CELL, v0 = Math.floor(Math.min(...cs.map((c) => c.v)) / CELL) * CELL;
  const u1 = Math.max(...cs.map((c) => c.u)), v1 = Math.max(...cs.map((c) => c.v));
  return { u0, v0, cols: Math.ceil((u1 - u0) / CELL), rows: Math.ceil((v1 - v0) / CELL) };
}
const centre = (g: Grid, col: number, row: number): P => ({ u: g.u0 + (col + 0.5) * CELL, v: g.v0 + (row + 0.5) * CELL });
const cellAt = (g: Grid, u: number, v: number): [number, number] => [Math.floor((u - g.u0) / CELL), Math.floor((v - g.v0) / CELL)];

/** The middle of every cell, world px. */
function middles(g: Grid): { x: Float64Array; y: Float64Array } {
  const x = new Float64Array(g.cols * g.rows), y = new Float64Array(g.cols * g.rows);
  for (let r = 0; r < g.rows; r++) for (let c = 0; c < g.cols; c++) {
    const p = centre(g, c, r), w = toWorld(p.u, p.v);
    x[r * g.cols + c] = w.x; y[r * g.cols + c] = w.y;
  }
  return { x, y };
}
/** `mayStand` for every cell, a row at a time. Along a row x and y only grow, so the cells inside the floor's bounds are one
 *  run of it, and each box a figure of this kind keeps out of (worked out once) shuts one run more. */
function blockedFor(g: Grid, { x, y }: ReturnType<typeof middles>, panes: Box[], world: WorldRect, k: Reach, closed: Box[]): Uint8Array {
  const out = new Uint8Array(g.cols * g.rows).fill(1), shut = [...panes, ...closed].map((b) => keepOut(b, k));
  for (let r = 0; r < g.rows; r++) {
    const v = g.v0 + (r + 0.5) * CELL, end = (r + 1) * g.cols;
    let i = r * g.cols;
    while (i < end && (x[i] - k.half < world.minX || y[i] - k.up < world.minY)) i++;
    while (i < end && !(x[i] + k.half > world.maxX || y[i] + k.down > world.maxY)) out[i++] = 0;
    for (const b of shut) {
      if (!(v > b.v0 && v < b.v1)) continue;
      for (let c = Math.max(0, Math.floor((b.u0 - g.u0) / CELL - 0.5)); c < g.cols; c++) {
        const u = g.u0 + (c + 0.5) * CELL;
        if (u >= b.u1) break;
        if (u > b.u0) out[r * g.cols + c] = 1;
      }
    }
  }
  return out;
}
const free = (life: Life, kind: number, col: number, row: number): boolean =>
  col >= 0 && row >= 0 && col < life.grid.cols && row < life.grid.rows && life.blocked[kind][row * life.grid.cols + col] === 0;

const inView = (view: Senses['view'], u: number, v: number, margin = 0): boolean => {
  const { x, y } = toWorld(u, v);
  return x > view.x + margin && x < view.x + view.w - margin && y > view.y + margin && y < view.y + view.h - margin;
};
/** How far (u, v) is from the nearest film, floor units (0 inside one). */
function toFilms(panes: Box[], u: number, v: number): number {
  let best = Infinity;
  for (const p of panes) {
    const du = Math.max(p.u0 - u, 0, u - p.u1), dv = Math.max(p.v0 - v, 0, v - p.v1);
    best = Math.min(best, Math.hypot(du, dv));
  }
  return best;
}
const DIRS: { du: number; dv: number; facing: Facing }[] = [
  { du: 1, dv: 0, facing: 'se' }, { du: -1, dv: 0, facing: 'nw' }, { du: 0, dv: 1, facing: 'sw' }, { du: 0, dv: -1, facing: 'ne' },
];
const secs = (life: Life, [lo, hi]: [number, number]): number => Math.round((lo + (hi - lo) * life.rand()) * STEPS);

const LIKED = 2.5;
/** How much a figure of this kind likes to be at p: more on or by the furniture it favours. */
function liking(life: Life, k: Kind, p: P): number {
  if (!k.likes) return 1;
  for (const s of life.spots) if (k.likes.includes(s.name) && Math.hypot(p.u - s.p.u, p.v - s.p.v) < s.r) return LIKED;
  return 1;
}

/** How much likelier a figure begins on a cell the visitor sees than on one out of sight. It stood at 6 while a
 *  figure could begin behind the page's type (about 3.6 of the 18 did, on a 1920 px screen); with those cells all
 *  but closed, 12 keeps the opening as full as the one the owner chose from (about 9 of the 18 on the screen). */
const IN_SIGHT = 12;
/** Two that begin nearer each other than this, floor units, are the less likely to. */
const APART = 520;

/** Would a figure of this kind, standing at p, have its picture behind a line of the page's own type? */
function behindType(avoid: Life['avoid'], k: Kind, p: P): boolean {
  if (!avoid.length) return false;
  const w = toWorld(p.u, p.v);
  return behind(avoid, k, w.x, w.y);
}
function behind(avoid: Life['avoid'], k: Kind, x: number, y: number): boolean {
  for (const r of avoid) if (x + k.half > r.x && x - k.half < r.x + r.w && y + k.down > r.y && y - k.up < r.y + r.h) return true;
  return false;
}

/** The cast takes the floor: each figure on a free cell, in what the visitor sees first where there is room, near the
 *  films rather than lost in the dark, not on top of one another, and not behind the page's own type (`avoid`: a slow
 *  floater that began behind the header's line took twelve seconds to drift out from under it). */
export function createLife(
  panes: Box[], world: WorldRect, kinds: Kind[], counts: number[], view: Senses['view'], seed: number, spots: Spot[] = [], avoid: Life['avoid'] = [],
  closed: Box[] = [], giant: Giant | null = null,
): Life {
  const grid = gridFor(world), mid = middles(grid);
  const life: Life = {
    panes, closed, world, spots, view, avoid, grid, kinds, blocked: kinds.map((k) => blockedFor(grid, mid, panes, world, k, closed)), actors: [], step: 0, rand: stream(seed), awake: null, giant,
  };
  // WHAT A CELL IS WORTH, kept from one figure to the next. Its place in the view, its distance to the films and to the teddy
  // are every kind's (`sight` 0: not asked yet); how near it lies to the nearest figure placed (`room` 1: APART or further) is
  // lowered by each new one, round that one alone. (Every cell was measured against every figure again for each new one, and
  // against every film and the teddy for each kind: 250 ms of a slow laptop's tab change. The draws and the sums are the
  // same, in the same order: tests/life-place.test.ts)
  const n = grid.cols * grid.rows, sight = new Float64Array(n), films = new Float64Array(n), him = new Float64Array(n), room = new Float64Array(n).fill(1);
  const settle = (a: P): void => {
    const [c0, r0] = cellAt(grid, a.u, a.v), R = Math.ceil(APART / CELL);
    for (let r = Math.max(0, r0 - R); r <= Math.min(grid.rows - 1, r0 + R); r++) for (let c = Math.max(0, c0 - R); c <= Math.min(grid.cols - 1, c0 + R); c++) {
      const p = centre(grid, c, r), i = r * grid.cols + c;
      room[i] = Math.min(room[i], Math.hypot(a.u - p.u, a.v - p.v) / APART);
    }
  };
  const at = new Int32Array(n), score = new Float64Array(n), w = new Float64Array(n);
  kinds.forEach((k, kind) => {
    const liked = k.likes ? spots.filter((s) => k.likes!.includes(s.name)) : [], shut = life.blocked[kind], his = giant ? girth((k.body ?? k.half) * giant.toy) : 0;
    let cells = 0;
    for (let i = 0; i < n; i++) {
      if (shut[i]) continue;
      const p = centre(grid, i % grid.cols, Math.floor(i / grid.cols));
      if (!sight[i]) {
        const near = toFilms(panes, p.u, p.v);
        sight[i] = inView(view, p.u, p.v, 60) ? IN_SIGHT : 1;
        films[i] = near < 500 ? 3 : near < 1100 ? 1.5 : 0.4;
        if (giant) him[i] = toHim(giant, p);
      }
      if (giant && him[i] - giant.r - his < SPARE) continue; // (`airTo`)
      const seen = sight[i] * (behind(avoid, k, mid.x[i], mid.y[i]) ? 0.04 : 1);
      let like = 1;
      for (const s of liked) if (Math.abs(p.u - s.p.u) < s.r && Math.hypot(p.u - s.p.u, p.v - s.p.v) < s.r) { like = LIKED; break; }
      at[cells] = i;
      score[cells++] = seen * films[i] * like;
    }
    for (let i = 0; i < counts[kind] && cells; i++) {
      // far from the figures already placed: a weighted draw over what is left
      let total = 0;
      for (let j = 0; j < cells; j++) total += w[j] = score[j] * room[at[j]] * room[at[j]];
      let pick = life.rand() * total, j = 0;
      for (; j < cells - 1; j++) { pick -= w[j]; if (pick <= 0) break; }
      const p = centre(grid, at[j] % grid.cols, Math.floor(at[j] / grid.cols));
      at.copyWithin(j, j + 1, cells); score.copyWithin(j, j + 1, cells); cells--; // (the others keep their order: the draw walks it)
      life.actors.push({
        kind, u: p.u, v: p.v, state: 'idle', facing: life.rand() < 0.5 ? 'sw' : 'se', frame: Math.floor(life.rand() * Math.max(1, k.frames.idle)),
        goal: null, more: 0, wait: secs(life, [0.5, k.rest[1]]), cool: 0, hurry: 0, after: null, mind: null, kept: 0,
      });
      settle(p);
    }
  });
  return life;
}

/** What is his, from the firmest: his body, his next steps with it, and the ground his act needs with both. One that stands in
 *  the last may cross it on the way out, and none enters a firmer one from outside it. */
const firm = (g: Giant): Giant[] => [{ ...g, at: g.at.slice(0, 1) }, { ...g, at: g.at.slice(0, 2) }, g];
/** Is the giant in the way at p, coming from where it stands? One that stands in him already may go anywhere further out,
 *  and one on the ground his act needs may cross that: penned between it and a film it had no other way, and stood there
 *  until he gave up, or came up through it. */
function shut(life: Life, a: Actor, p: P, spare: number): boolean {
  if (!life.giant) return false;
  const k = life.kinds[a.kind];
  return firm(life.giant).some((g, i) => { const air = airTo(g, k, p), here = airTo(g, k, a); return air < (i === 2 ? spare : 0) && (i === 2 ? here >= 0 : true) && air <= here; });
}
/** Would this stride toward its goal take it into him? Off a cell's middle the first strides of a way out may lead past him
 *  before they lead away: one that is in him, or on ground he is about to take, is let go on to a goal further out (without
 *  this it stood there, starting and stopping), but never into his body from outside it. */
function stopped(life: Life, a: Actor, to: P, goal = a.goal ?? to): boolean {
  if (!life.giant) return false;
  const k = life.kinds[a.kind];
  return firm(life.giant).some((g, i) => { const here = airTo(g, k, a), air = airTo(g, k, to); return air < 0 && air <= here && (here >= 0 || (i < 2 && airTo(g, k, goal) <= here)); });
}

/** What a figure covers in a step of a leg, floor units (a hopper: of the part of it that it is in the air for). */
const strideOf = (k: Kind, a: Actor): number => (k.speed * (a.hurry > 0 ? 1.7 : 1) * (k.travel ? 1 / (k.travel[1] - k.travel[0]) : 1)) / STEPS;

/** It stands where he is, or where he is about to be: it goes at once, and not back into him. True when it set out from
 *  rest. */
function makeWay(life: Life, a: Actor, i: number): boolean {
  const g = life.giant, k = life.kinds[a.kind];
  if (!g || i === g.held || a.kept > 0 || airTo(g, k, a) >= -1) return false; // (one he keeps waiting stays: it set out and was put back 185 times an hour)
  let from: P = g.at[0][0], near = Infinity;
  for (const s of g.at) { const p = nearOn(s, a), f = apart(p, a); if (f < near) { near = f; from = p; } }
  if (a.goal && (airTo(g, k, a.goal) > airTo(g, k, a) + 1 || apart(from, a.goal) > near + 1)) return false; // (it is on its way out)
  const { state, frame, hurry } = a;
  a.hurry = Math.max(hurry, 2 * STEPS);
  if (!leg(life, a, { p: from, away: true })) { a.hurry = hurry; return false; }
  a.more = 0; a.mind = null;
  if (state !== 'move') return true;
  a.frame = frame; // (it turns in its stride, and takes it at this step: choosing its way out anew at every one, it stood there for as long as he did)
  return false;
}

/** One leg from where it stands: the best of the four ways along the grain (a walker) or of eight (a floater), as
 *  far as the floor is free. Toward what the visitor sees, near the films, and toward `want` when it has one. */
function leg(life: Life, a: Actor, want: { p: P; away: boolean } | null): boolean {
  const k = life.kinds[a.kind], view = life.view;
  const [c0, r0] = cellAt(life.grid, a.u, a.v);
  const ways = k.gait === 'walk' ? DIRS : [...DIRS,
    { du: 1, dv: 1, facing: 'sw' as Facing }, { du: 1, dv: -1, facing: 'se' as Facing }, { du: -1, dv: 1, facing: 'sw' as Facing }, { du: -1, dv: -1, facing: 'ne' as Facing },
  ];
  let best: { p: P; facing: Facing; score: number } | null = null;
  for (const d of ways) {
    // (with somewhere to be, or to be away from, it goes as far as its legs take it)
    const reach = want ? k.legs[1] + (want.away ? 2 : 0) : Math.round(k.legs[0] + (k.legs[1] - k.legs[0]) * life.rand());
    let n = 0;
    // (a slanting way needs the cells on both sides of each step free too, or it would cut a film's corner)
    const open = (m: number): boolean => free(life, a.kind, c0 + d.du * m, r0 + d.dv * m) && !shut(life, a, centre(life.grid, c0 + d.du * m, r0 + d.dv * m), SPARE)
      && (d.du === 0 || d.dv === 0 || (free(life, a.kind, c0 + d.du * m, r0 + d.dv * (m - 1)) && free(life, a.kind, c0 + d.du * (m - 1), r0 + d.dv * m)));
    while (n < reach && open(n + 1)) n++;
    if (!n) continue;
    const far = (q: P): number => (want ? Math.hypot(q.u - want.p.u, q.v - want.p.v) : 0);
    if (want && !want.away) { // toward a place: it stops where this way brings it nearest
      let at = n;
      for (let m = n - 1; m >= 1; m--) if (far(centre(life.grid, c0 + d.du * m, r0 + d.dv * m)) < far(centre(life.grid, c0 + d.du * at, r0 + d.dv * at))) at = m;
      n = at;
    }
    const p = centre(life.grid, c0 + d.du * n, r0 + d.dv * n);
    let score = (0.6 + life.rand()) * Math.sqrt(n);
    const f = Math.hypot(p.u - a.u, p.v - a.v), t = f ? Math.min(1, strideOf(k, a) / f) : 0, first: P = { u: a.u + (p.u - a.u) * t, v: a.v + (p.v - a.v) * t };
    if (stopped(life, a, first, p)) continue; // (no way for it: it set out on such a one at every step, and got nowhere)
    score *= inView(view, p.u, p.v, 80) ? 3 : inView(view, a.u, a.v) ? 0.5 : 1;
    const films = toFilms(life.panes, p.u, p.v);
    score *= (films < 500 ? 2 : films < 1100 ? 1 : 0.5) * liking(life, k, p);
    if (!inView(view, a.u, a.v)) { // out of sight: come back to where someone is looking
      const mid = toFloor(view.x + view.w / 2, view.y + view.h / 2);
      if (Math.hypot(p.u - mid.u, p.v - mid.v) < Math.hypot(a.u - mid.u, a.v - mid.v)) score *= 3;
    }
    for (const o of life.actors) if (o !== a && Math.hypot(o.u - p.u, o.v - p.v) < 200) score *= 0.3;
    if (behindType(life.avoid, k, p)) score *= 0.04;
    if (shut(life, a, first, 0)) score *= 0.02; // (straight away from him, sooner than past him)
    if (want) {
      const gain = (far(p) - far({ u: a.u, v: a.v })) * (want.away ? 1 : -1);
      score *= gain > 0 ? 6 * (1 + gain / CELL) : 0.15;
      if (want.away && life.giant && airTo(life.giant, k, p) >= 0) score *= 6; // (clear of him altogether, sooner than along his way)
    }
    if (!best || score > best.score) best = { p, facing: d.facing, score };
  }
  if (!best) return false;
  a.goal = best.p; a.facing = best.facing; a.state = 'move'; a.frame = 0;
  return true;
}

const middle = (a: Actor, k: Kind): { x: number; y: number } => { const w = toWorld(a.u, a.v); return { x: w.x, y: w.y - (k.up - k.down) / 2 }; };
function perform(life: Life, a: Actor, after: Actor['after'], mind: P | null): void {
  const k = life.kinds[a.kind];
  a.cool = COOL * STEPS;
  a.after = after; a.mind = mind;
  if (k.frames.act) { a.state = 'act'; a.frame = 0; a.goal = null; a.more = 0; } else react(life, a);
}
/** What it does once its trick is over (or at once, if it has none). */
function react(life: Life, a: Actor): void {
  const k = life.kinds[a.kind];
  const [after, mind] = [a.after, a.mind];
  a.after = null; a.mind = null; a.kept = 0;
  a.state = 'idle'; a.frame = 0; a.wait = secs(life, k.rest);
  if (!after || !mind) return;
  a.hurry = (after === 'flee' ? 3 : 4) * STEPS;
  a.mind = mind; // (kept in mind for as long as it hurries)
  if (leg(life, a, { p: mind, away: after === 'flee' })) a.more = after === 'flee' ? 1 : 0;
}

/** A press on the floor's dark: the figure under it (if any) does its trick at once. */
export function poke(life: Life, x: number, y: number): boolean {
  let hit: Actor | null = null, best = NEAR;
  for (const a of life.actors) {
    const k = life.kinds[a.kind], m = middle(a, k), d = Math.hypot(m.x - x, m.y - y);
    if (d < best && a.state !== 'act') { best = d; hit = a; }
  }
  if (!hit) return false;
  const k = life.kinds[hit.kind];
  perform(life, hit, k.temper === 'shy' ? 'flee' : null, toFloor(x, y));
  return true;
}

/** The teddy pounced here (works/teddy/), or waits for it to go: whoever stands near `at` runs from him, whatever its temper. One that is
 *  on its way out already runs the faster and is not begun again (owner, 2026-12-29: "just keep being re-suspended mid animation"). */
export function startle(life: Life, at: P, from: P): void {
  for (const a of life.actors) {
    if (Math.hypot(a.u - at.u, a.v - at.v) > 260) continue;
    if (a.state === 'move' && a.goal && apart(a.goal, from) > apart(a, from) + CELL / 2) { a.hurry = Math.max(a.hurry, 3 * STEPS); a.more = 0; a.mind = null; continue; }
    a.after = 'flee'; a.mind = from; a.cool = COOL * STEPS;
    react(life, a);
    a.more = 0; a.mind = null; // (one dash: only the shy keep running from a thing they mind)
  }
}
/** It stands where it is for now: the teddy is coming for it. */
export function keep(a: Actor): void {
  a.goal = null; a.more = 0;
  if (a.state === 'move') { a.state = 'idle'; a.frame = 0; }
  a.wait = Math.max(a.wait, 4); a.kept = 4; // (his clock and theirs may be three steps apart)
}

/** One step of the 12-step clock for the whole cast. */
export function stepLife(life: Life, s: Senses): void {
  life.step++;
  life.view = s.view;
  life.avoid = s.avoid ?? [];
  life.giant = s.giant ?? null;
  // a film wakes: the showmen perform for it, the moths go to its light
  const woke = s.awake && (!life.awake || life.awake.u0 !== s.awake.u0 || life.awake.v0 !== s.awake.v0) ? s.awake : null;
  life.awake = s.awake;
  if (woke) {
    const mid = toWorld((woke.u0 + woke.u1) / 2, (woke.v0 + woke.v1) / 2);
    for (const a of life.actors) {
      const k = life.kinds[a.kind], m = middle(a, k);
      if (a.state === 'act' || Math.hypot(m.x - mid.x, m.y - mid.y) > NOTICE) continue;
      // (the back edge of the film: where a figure can stand closest to it)
      const perch: P = { u: (woke.u0 + woke.u1) / 2, v: woke.v0 - 60 };
      if (k.temper === 'show' && a.cool === 0) perform(life, a, null, null);
      else if (k.drawn) { a.hurry = 5 * STEPS; if (leg(life, a, { p: perch, away: false })) a.more = 2; a.mind = perch; }
    }
  }
  for (const [i, a] of life.actors.entries()) {
    const k = life.kinds[a.kind];
    if (a.cool > 0) a.cool--;
    if (a.hurry > 0) a.hurry--;
    if (a.kept > 0) a.kept--;
    // the pointer comes near: it answers once, in its own way
    if (s.pointer && a.state !== 'act' && a.cool === 0) {
      const m = middle(a, k);
      if (Math.hypot(m.x - s.pointer.x, m.y - s.pointer.y) < NEAR) {
        const at = toFloor(s.pointer.x, s.pointer.y);
        perform(life, a, k.temper === 'shy' ? 'flee' : k.temper === 'curious' ? 'seek' : null, at);
        if (k.temper === 'shy' && k.frames.act === 0) continue;
      }
    }
    if (a.state === 'act') {
      a.frame++;
      if (a.frame >= k.frames.act) react(life, a);
      continue;
    }
    if (makeWay(life, a, i)) continue;
    if (a.state === 'idle') {
      a.frame = (a.frame + 1) % Math.max(1, k.frames.idle);
      if (--a.wait > 0) continue;
      // two that rest side by side greet each other before going on
      const mate = life.actors.find((o) => o !== a && o.state === 'idle' && o.cool === 0 && Math.hypot(o.u - a.u, o.v - a.v) < 190);
      if (mate && a.cool === 0 && k.frames.act && life.rand() < 0.5) { perform(life, a, null, null); perform(life, mate, null, null); continue; }
      if (leg(life, a, a.mind && k.drawn ? { p: a.mind, away: false } : null)) a.more = life.rand() < 0.4 ? 1 : 0;
      else a.wait = secs(life, k.rest);
      continue;
    }
    // on a leg
    let turned = false;
    const n = Math.max(1, k.frames.move || k.frames.idle);
    a.frame = (a.frame + 1) % n;
    const part = a.frame / n;
    const covering = !k.travel || (part >= k.travel[0] && part < k.travel[1]);
    if (a.goal && covering) {
      const stride = strideOf(k, a), du = a.goal.u - a.u, dv = a.goal.v - a.v, d = Math.hypot(du, dv);
      const to: P = d <= stride ? a.goal : { u: a.u + (du / d) * stride, v: a.v + (dv / d) * stride };
      if (stopped(life, a, to)) { a.goal = null; a.more = Math.max(1, a.more); turned = true; } // (he is in the way: it goes another)
      else { a.u = to.u; a.v = to.v; if (d <= stride) a.goal = null; }
    }
    if (!a.goal) {
      const { frame } = a, want = a.hurry > 0 && a.mind ? { p: a.mind, away: k.temper === 'shy' } : null;
      if (a.more > 0 && leg(life, a, want)) { a.more--; if (turned) a.frame = frame; continue; }
      a.state = 'idle'; a.frame = 0; a.more = 0; a.wait = secs(life, k.rest);
      if (a.hurry === 0) a.mind = null;
    }
  }
}

/** The clip an actor is showing: `idle`, `act`, or `move.` and the way it faces. */
export const clipOf = (a: Actor): string => (a.state === 'move' ? `move.${a.facing}` : a.state);
