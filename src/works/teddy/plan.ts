/** THE TEDDY, the part that thinks (owner, 2026-12-28: "super cute, curious like a baby bear cub", "mischiveous and
 *  playful", a "small giant" to whom the robots are toys). Pure: where he is, which picture he shows, what comes next.
 *  works/teddy/view.ts draws what this decides.
 *
 *  He is one actor with a queue of BEATS (play a clip, walk a leg, leap, sink behind an edge). When the queue is empty he
 *  takes the next act from a shuffled deck, finds a place for it and queues the way there and the act. An act with no
 *  place on this floor is passed over.
 *
 *  THE FILMS ARE NEVER COVERED. He walks only where his whole picture is clear of every pane (`mayStand`, the cast's own
 *  rule). Four mischiefs bring him to a film's edge: there the panes lie over him, so what would cover a film is hidden
 *  by it, and `mask` keeps him out of the seams between two panes.
 *
 *  THE ROBOTS ARE SOLID TO HIM, AND HE TO THEM (owner, 2026-12-29: "make the bear have a hitbox detection, so he would
 *  automatically avoid colliding and phasing through the robots"). He takes up a disc of the floor as wide as he sits,
 *  each of them one as wide as it is drawn; `airTo` (works/life-plan.ts) measures between them, for both sides. His way
 *  goes round them and is laid anew when one steps into it (`detour`); they keep off him, his next steps and the places
 *  his act needs (`giant`), and one that stands there leaves. A stride that would still take him into one waits
 *  (`barred`), a second at the most; then he lets that way be (`giveWay`). In his arms, or about to be, a robot is let
 *  through: the hug.
 *
 *  HIS HOME is a band round the wall of films (owner, 2026-12-29: "Dont let the bear go too far from the center. Keep him
 *  around in a prefix vicinity"): every place he stands, sits, leaps to or lands at lies in it (`homeOf`). To its other
 *  sides he goes in a CARDBOARD BOX (`box`): he hides in it, is gone, and it lands on another side with him in it.
 *
 *  HE IS PETTED by a hand that moves over him (`stroked`, `pet`), and answers a press with a cuddle and a trick (`poke`). What he
 *  does under a hand he does of his own accord too (`TENDER`), dealt with all the rest; a hand is answered at once all the same. */
import { airTo, CELL, girth, gridFor, keepOut, mayStand, SPARE, toFloor, toWorld, type Box, type Giant, type Grid, type P, type Senses, type Stretch, type WorldRect } from '../life-plan';
import { K } from '../life-cast';

/** His dots are the floor figures' own; he was drawn small and grown by this much (scripts/teddy/bake.py). */
export const GROWN = 1.5;
/** HIS SIZE, MEASURED BESIDE THE FILMS AS THEY STAND ON THE OWNER'S OWN PC (owner, 2026-12-31, of a MacBook: "the bear was too large too, same problem as
 *  tablet. We need to develop some ways to ensure all bear's size, taking my PC as benchmark, to look the same"). There a dot of his is 1.35 px of the page, so he sits
 *  212 px tall in every chapter. `home` is the scale this very wall would open at on that PC (opening.ts, `atHome`), whatever window it is in now: his size is a part
 *  of the floor, like a film's, and there is no other number to keep right for a new screen. It comes to 121 px on a MacBook Air, 142 on a 16-inch, 112 on an iPad Pro.
 *  (It was a third more, 283 px, from 2026-12-30: "bear 50% bigger is enough, no more 75%". Then laptops and tablets had a quarter less, "still have the bear looking
 *  too large for my taste. Maybe shrink the size about 25%", and an hour later: "Actually, I want my bear on PC to also be shrink like the others too". One size to
 *  the films, then, on every screen there is.) World px, never past `MOST`. */
const DOT = 1.35, MOST = K * 2.4;
export const dotFor = (home: number): number => Math.min(MOST, DOT / home);
/** World px from a drawn px of his (before the growing), at the size a dot is K. `z` below is his size against that one. */
const PX = GROWN * K;
/** Floor units covered by one drawn px along the floor's grain. */
const U = PX / 0.8;
/** How near he may come to a film, world px from his foot at a dot of K: HIS OUTLINE, NOT HIS BOX. A film's edges all slant
 *  (a dot down for two across), and he is round at the top: his ears touch such an edge 197 dots over his foot at the most (at
 *  the top of a bounce; 180 to 188 as he sits, walks or plays), his feet one 29 dots below it (measured on his pictures:
 *  tests/teddy.test.ts). `up` + half of `half` is the first, `down` + half of `half` the second, each with a little air. (Until
 *  he grew, his widest box and a third more kept him 265 dots off: at this size that is under the foot of most windows.)
 *  `side`: his widest, lying down, past a film's left or right corner. */
export const REACH = { up: 169 * K, down: 3 * K, half: 62 * K, side: 96 * K };
type Reach = { up: number; down: number; half: number; side?: number };
const by = (z: number, r: Reach): Reach => ({ up: r.up * z, down: r.down * z, half: r.half * z, side: (r.side ?? r.half) * z });
/** ...and at his size. */
export const reach = (z: number): Reach => by(z, REACH);
/** So many cells of the floor, in his own steps: a way, a stretch or a door is as near to him as he is large. */
const cells = (d: { z: number }, n: number): number => n * CELL * Math.max(1, d.z);

export type Gait = 'waddle' | 'cub' | 'bounce' | 'run' | 'tight' | 'creep';
export const GAITS = ['waddle', 'cub', 'bounce'] as const;
/** What he does under the visitor's hand (`pet`, `poke`), by himself (owner, 2026-12-30: "I want the animations that play when the bear
 *  is pet join the random roster of animations too"): he nuzzles, holds on with both paws, melts asleep, is tickled, sneezes, and has a
 *  quick cuddle; the hearts and the sneeze are in the pictures. */
export const TENDER = ['nuzzle', 'hold', 'melt', 'tickle', 'boop', 'squish'] as const;
export const ACTS = [
  'wave', 'under', 'peek', 'hug', 'butterfly', 'pop', 'roll', 'film', 'tug', 'look', 'light', 'sniff', 'line', 'doze', 'lake', ...TENDER,
] as const;
/** ...and the box, which comes by the clock and not by the deck. */
export type Act = (typeof ACTS)[number] | 'box';
/** Put away for now, not taken out (owner 2026-12-29: "remove and shelf the bear turning off light feature for now"): he never
 *  chooses one of these. `perform` still plays it when it is asked for by name, so its tests go on. Emptied, it is back. */
export const SHELVED: ReadonlySet<Act> = new Set<Act>(['light']);
/** What he is first seen doing: the next of these at every load (view.ts counts them), at the place where he is. (Of what he does under
 *  a hand the three that need one sheet and are long enough to be seen.) */
export const OPENINGS: readonly Act[] = (['wave', 'box', 'roll', 'nuzzle', 'peek', 'butterfly', 'boop', 'sniff', 'look', 'hold', 'light', 'doze'] as Act[]).filter((a) => !SHELVED.has(a));
/** Acts that look much alike: never one right after the other, any more than the same one twice. */
const KIN: readonly (readonly Act[])[] = [['roll', 'tickle'], ['doze', 'melt'], ['nuzzle', 'hold', 'melt', 'squish']];
export const akin = (a: string, b: string): boolean => a === b || KIN.some((k) => k.includes(a as Act) && k.includes(b as Act));
/** The clips he faces the visitor in, each from this frame on: his approved face is never shown mirrored there, whichever way he
 *  walked last (owner 2026-12-29: "whenever the bear look straight at me, I want his eye to always be like this"). */
export const FACING: Readonly<Record<string, number>> = {
  rest: 0, 'gaze.l': 0, 'gaze.m': 0, 'gaze.r': 0, look: 0, wave: 0, peek: 0, butterfly: 0, roll: 0, doze: 0, pop: 0, hug: 0, reach: 0, dark: 0, giggle: 0, up: 0, down: 2, tug: 44,
  nuzzle: 0, hold: 0, melt: 0, tickle: 0, boop: 0, squish: 0, 'box.on': 0, 'box.bang': 0, 'box.poof': 0, 'box.none': 0, 'box.in': 0,
};
/** The clip an act cannot begin without, where it is not named after its act (its sheet may still be on its way). */
export const NEEDS: Partial<Record<Act, string>> = { under: 'wave', light: 'reach', line: 'tight', box: 'box.on' };
/** ...and one from another sheet that it goes on or ends with. */
export const THEN: Partial<Record<Act, string>> = { hug: 'wave', tickle: 'roll', melt: 'doze' };
type Pose = 'sit' | 'stand' | 'four';

/** Drawn px he covers in a step of each gait; the bounce covers ground only while he is in the air. */
const PACE: Record<Gait, number> = { waddle: 2, cub: 2, bounce: 0, run: 5, tight: 2, creep: 0.75 };
const HOP = [0, 0, 0, 3, 4, 4, 4, 4, 3, 0, 0, 0];
const POSE: Record<Gait, Pose> = { waddle: 'stand', run: 'stand', tight: 'stand', cub: 'four', creep: 'four', bounce: 'sit' };
/** How far a pounce carries him, floor units (at size 1). */
export const LEAP = 320;
/** How far down he has to sink to be gone behind an edge, dots: his height, and what the edge falls away by across him. */
const GONE = 222;

export interface Toy { figure: string; u: number; v: number; walks: boolean; /** how wide it is drawn to either side, world px at a dot of K */ body?: number }
export interface BearSenses extends Senses {
  toys: Toy[];
  /** how large a dot of his is, world px (`dotFor`; K when it is not said) */
  dot?: number;
  /** ...and a dot of the robots' at this zoom */
  toyDot?: number;
  /** the visitor's hand on the bare floor: the mouse, or a finger that began on him */
  hand?: { x: number; y: number } | null;
}
/** The half of the floor he is drawn on: `axis` beyond `at` (sign 1) or short of it (sign -1). */
export interface Mask { axis: 'u' | 'v'; at: number; sign: 1 | -1 }
export interface Fx {
  mask: Mask | null;
  /** the cord he hops for: 0 none, 1 hanging, 2 pulled */
  cord: 0 | 1 | 2;
  dark: boolean;
  /** the film he has hold of, and how far it has given, floor units along `axis` (away from its middle) */
  pane: { i: number; axis: 'u' | 'v'; d: number } | null;
  /** a robot that stands still for him, and one that is in his arms (hidden where it stood) */
  hold: number;
  lent: number;
}
const noFx = (): Fx => ({ mask: null, cord: 0, dark: false, pane: null, hold: -1, lent: -1 });

type Beat =
  | { k: 'play'; clip: string; from?: number; n?: number; flip?: boolean; calm?: boolean; each?: (b: Bear, n: number) => void }
  | Rub
  | { k: 'hop' }
  | { k: 'go'; gait: Gait; to: P; calm?: boolean; way?: boolean }
  | { k: 'ring'; from: number; to: number }
  | { k: 'leap'; to: P }
  | { k: 'sink'; clip: string; from: number; to: number; n: number; frame?: number }
  | { k: 'watch'; n: number }
  | Out
  | { k: 'set'; run: (b: Bear, s: BearSenses) => void };

/** Under the visitor's hand: a clip that goes round from frame `loop` on for as long as the hand strokes him, `least` steps and
 *  `most`; kept up that long, `more` takes the place of what was to come. */
interface Rub { k: 'rub'; clip: string; loop: number; least: number; most: number; more?: (q: Script) => void }
/** Out of sight at a film's edge: he comes out at one of these, the first where no robot stands on the ground `way` names. */
interface Out { k: 'out'; among: Edge[]; way: (e: Edge) => P[]; then: (q: Script, e: Edge) => void }
export interface Bear {
  u: number; v: number;
  /** dots sunk below his place (behind an edge) */
  sunk: number;
  clip: string; frame: number; flip: boolean;
  pose: Pose;
  queue: Beat[];
  /** steps into the beat he is on */
  at: number;
  fx: Fx;
  /** a point a robot should run from, taken by whoever moves the robots */
  startle: P | null;
  act: Act | 'rest' | 'chase' | 'pounce' | 'poke' | 'pet';
  done: string[];
}
export interface Den {
  bear: Bear;
  /** his size: a dot of his over K */
  z: number;
  panes: Box[]; films: number; closed: Box[]; world: WorldRect;
  /** what his home lies round, and keeps off: the films, or on a floor without any the room they would take (in the middle of an open
   *  floor he would sit on the god's rails, and the city run through him) */
  round: Box[];
  grid: Grid; blocked: Uint8Array; area: Int32Array;
  /** the cells he may stand on, one after the other */
  ground: number[];
  /** the most of him the visitor could see anywhere on them, for the view it was looked up in (`sees`) */
  best: { x: number; y: number; w: number; h: number; z: number; words: number; most: number } | null;
  ring: { u: number; v: number; r: number };
  /** the band round the wall he keeps to */
  home: Box;
  len: (clip: string) => number;
  ready: (clip: string) => boolean;
  rand: () => number;
  deck: Act[]; last: string; /** he has waved at a robot in his way since */ hailed: boolean;
  opening: Act | null; patience: number; gait: (typeof GAITS)[number] | null;
  /** how far every cell is from the one he last set out from */
  flood: { from: number; toys: Toy[]; still: number; far: Int32Array } | null;
  cool: { pointer: number; film: number; chase: number; box: number; nose: number };
  /** the hand at the last step; steps it has moved over him without leaving him, and steps since it last did */
  hand: { x: number; y: number } | null; strokes: number; rub: number;
  /** the sides of the wall the box has taken him to, the last at the end; how he vanished last */
  sides: Side[]; vanish: 'box.poof' | 'box.none';
  still: number; was: { x: number; y: number } | null;
  woke: number; awake: Box | null; roused: Box | null;
  /** the robots as they stand at this step, a dot of theirs over K, the ground his act needs, steps he has waited for one */
  toys: Toy[]; toy: number; claims: Stretch[]; wait: number;
  /** the robot that holds him up: which one, where he stood, how long in all (steps let through between do not begin it anew), how often he
   *  has thought of something else because of it there, and steps since it last did */
  bar: { toy: number; at: P; n: number; times: number; off: number } | null;
  /** where he was hidden last, and how he came out from there: he goes back when a robot stands in the way */
  lair: { p: P; out: Out } | null;
}

/** Half his width as he sits, and how far behind his foot the middle of his body is, dots (measured on his pictures). */
export const BACK = 16;
const BODY = 54;
/** The middle of his body when his foot is at p. */
const core = (d: Den, p: P): P => { const by = (BACK * K * d.z) / 0.8; return { u: p.u - by, v: p.v - by }; };
const stretch = (d: Den, a: P, b: P): Stretch => [core(d, a), core(d, b)];
/** ...`half` dots wider to either side than he sits (he lies down, or puts his nose to the ground). */
const broad = (d: Den, p: P, half: number): Stretch => { const by = (half * K * d.z) / 1.6; return stretch(d, { u: p.u - by, v: p.v + by }, { u: p.u + by, v: p.v - by }); };
/** The robot he may touch: the one he hugs. (One he stalks waits for him too, but it is as solid as the others.) */
const held = (b: Bear): number => (b.act === 'hug' && b.fx.hold >= 0 ? b.fx.hold : b.fx.lent);
const kindOf = (t: Toy): { half: number } => ({ half: t.body ?? 24 * K });
const solid = (d: Den, at: Stretch[]): Giant => ({ r: girth(BODY * K * d.z), at, toy: d.toy, held: held(d.bear) });
/** How far ahead of him the robots make way, drawn px of his (a good three of his own widths: round the wall there is not much room to
 *  pass; at a third of that he stood waiting two to three times as long). */
const CLEARS = 100;
/** Where the beat takes him in a while (a hop, a leap: all of it): the robots make room for that too. */
function ahead(d: Den): P {
  const b = d.bear, n = b.queue[0];
  if (n?.k === 'leap') return n.to;
  if (n?.k !== 'go' || d.wait) return b; // (while he waits he lays claim to nothing before him: the robot may leave through it)
  const f = b.at % 12, hop = HOP.slice(f).reduce((x, y) => x + y, 0), next = n.gait === 'bounce' && f > 2 && hop ? hop : CLEARS; // (in the air: to where he lands, no further)
  const du = n.to.u - b.u, dv = n.to.v - b.v, far = Math.hypot(du, dv), t = far ? Math.min(1, (next * U * d.z) / far) : 0;
  return { u: b.u + du * t, v: b.v + dv * t };
}
/** What of the floor is his just now: where he is, his next steps, and the ground his act needs. */
export const giant = (d: Den): Giant => solid(d, [stretch(d, d.bear, d.bear), stretch(d, d.bear, ahead(d)), ...d.claims]);
/** The air between him and the nearest robot (none in his arms), were he on this stretch; and which one it is. */
export function nearestToy(d: Den, at: Stretch[] = [stretch(d, d.bear, d.bear)]): { i: number; air: number } {
  const g = solid(d, at);
  let i = -1, air = Infinity;
  d.toys.forEach((t, k) => { if (k !== g.held) { const a = airTo(g, kindOf(t), t); if (a < air) { air = a; i = k; } } });
  return { i, air };
}
const roomy = (d: Den, a: P, b: P = a): boolean => nearestToy(d, [stretch(d, a, b)]).air > 0;

const within = (b: Box, p: P): boolean => p.u > b.u0 && p.u < b.u1 && p.v > b.v0 && p.v < b.v1;
/** Is an upright picture of this reach, standing at p, clear of every film? The cast's rule (`keepOut`) and one more
 *  look: past a film's left or right corner the two may be apart on the screen though not along the grain. */
export function clearOf(panes: Box[], k: Reach, p: P): boolean {
  const { x } = toWorld(p.u, p.v), side = k.side ?? k.half;
  return !panes.some((b) => within(keepOut(b, k), p) && x + side > toWorld(b.u0, b.v1).x - 8 && x - side < toWorld(b.u1, b.v0).x + 8);
}
/** The meadow is no film: in front of it he is drawn over it, so only his feet keep off it. */
const FEET = { up: 24 * K, down: 8 * K, half: 40 * K };
/** Does he stand in front of the meadow, where his picture rises over it? */
export const before = (d: Den): boolean => d.closed.some((c) => (d.bear.u > c.u1 || d.bear.v > c.v1) && within(keepOut(c, reach(d.z)), d.bear));
const cell = (g: Grid, u: number, v: number): number => {
  const c = Math.floor((u - g.u0) / CELL), r = Math.floor((v - g.v0) / CELL);
  return c < 0 || r < 0 || c >= g.cols || r >= g.rows ? -1 : r * g.cols + c;
};
const mid = (g: Grid, i: number): P => ({ u: g.u0 + ((i % g.cols) + 0.5) * CELL, v: g.v0 + (Math.floor(i / g.cols) + 0.5) * CELL });
const free = (d: Den, p: P): boolean => { const i = cell(d.grid, p.u, p.v); return i >= 0 && d.blocked[i] === 0; };

/** How much of his picture, standing at p, the visitor sees clear of the page's type: 1 all, 0 none. (`tall`: dots; on all fours he is `LOW`.) */
export function shown(s: { view: Senses['view']; avoid?: Senses['avoid']; dot?: number }, p: P, tall = 165): number {
  const w = toWorld(p.u, p.v), dot = s.dot ?? K, up = tall * dot, half = 55 * dot, v = s.view;
  const x0 = Math.max(w.x - half, v.x), x1 = Math.min(w.x + half, v.x + v.w), y0 = Math.max(w.y - up, v.y), y1 = Math.min(w.y, v.y + v.h);
  if (x1 <= x0 || y1 <= y0) return 0;
  let seen = (x1 - x0) * (y1 - y0);
  for (const r of s.avoid ?? []) seen -= Math.max(0, Math.min(x1, r.x + r.w) - Math.max(x0, r.x)) * Math.max(0, Math.min(y1, r.y + r.h) - Math.max(y0, r.y));
  return Math.max(0, seen / (2 * half * up));
}

/** ...and as this window goes: 1 where he is seen as well as anywhere on this floor just now. He is up to four tenths of a window tall
 *  (owner, 2026-12-30), and the wall of films fills it: a laptop has no place at all where the whole of him shows, feet and all, and he
 *  plays at the best there is. Where next to nothing of his ground is in view (`LEAST_SEEN`) he does not take that for a stage. */
const LEAST_SEEN = 0.5, LOOKS = 1500;
/** Seen so well of that, a place is one to play at; and how tall he is on all fours, dots. */
const STAGE = 0.7, LOW = 105;
/** Is this robot in sight, all of it? (It is small beside him.) */
const spied = (s: BearSenses, t: Toy): boolean => shown({ ...s, dot: 0.3 * (s.toyDot ?? K) }, t) > 0.9;
export function sees(d: Den, s: BearSenses, p: P, tall?: number): number {
  const v = s.view, a = d.best;
  if (!a || a.x !== v.x || a.y !== v.y || a.w !== v.w || a.h !== v.h || a.z !== d.z || a.words !== (s.avoid?.length ?? 0)) {
    let most = LEAST_SEEN;
    for (let i = 0, by = Math.max(1, Math.floor(d.ground.length / LOOKS)); i < d.ground.length && most < 1; i += by) most = Math.max(most, shown(s, mid(d.grid, d.ground[i])));
    d.best = { x: v.x, y: v.y, w: v.w, h: v.h, z: d.z, words: s.avoid?.length ?? 0, most };
  }
  return Math.min(1, shown(s, p, tall) / d.best!.most);
}

const sizeOf = (s: BearSenses): number => (s.dot ?? K) / K;
/** HIS HOME (owner, 2026-12-29, of two pictures: "B: Round the whole wall"): the wall of films and the floor round it, on every
 *  side as near as his picture may stand to it and `BAND` dots beyond: the 192 px of the page they picked, on their PC. */
const BAND = 142;
export function homeOf(panes: Box[], z: number): Box {
  const r = reach(z), far = r.half / 1.6 + BAND * K * z, near = r.up / 0.8 + BAND * K * z;
  return { u0: Math.min(...panes.map((p) => p.u0)) - far, v0: Math.min(...panes.map((p) => p.v0)) - far, u1: Math.max(...panes.map((p) => p.u1)) + near, v1: Math.max(...panes.map((p) => p.v1)) + near };
}
/** The ground he may stand on at his size, in pieces he can walk about in: his home, off the films and the meadow. */
function groundFor(o: { round: Box[]; closed: Box[]; world: WorldRect }, z: number): Pick<Den, 'grid' | 'blocked' | 'area' | 'home' | 'ground' | 'best'> & { sizes: number[] } {
  // (the floor's bounds are the camera's, not his: his home alone holds him, and the grid is as large as that)
  const h = homeOf(o.round, z), a = reach(z), corners = [toWorld(h.u0, h.v0), toWorld(h.u1, h.v0), toWorld(h.u0, h.v1), toWorld(h.u1, h.v1)], xs = corners.map((p) => p.x), ys = corners.map((p) => p.y);
  const roam = { minX: Math.min(...xs) - a.half - CELL, maxX: Math.max(...xs) + a.half + CELL, minY: Math.min(...ys) - a.up - CELL, maxY: Math.max(...ys) + a.down + CELL };
  const grid = gridFor(roam), n = grid.cols * grid.rows, blocked = new Uint8Array(n), area = new Int32Array(n).fill(-1), r = a, feet = by(z, FEET), home = h;
  for (let i = 0; i < n; i++) { const p = mid(grid, i); if (!within(home, p) || !mayStand([], roam, r, p.u, p.v) || !clearOf(o.round, r, p) || o.closed.some((c) => within(keepOut(c, feet), p))) blocked[i] = 1; }
  const sizes: number[] = [];
  for (let i = 0; i < n; i++) {
    if (blocked[i] || area[i] >= 0) continue;
    const id = sizes.length, st = [i];
    let size = 0;
    area[i] = id;
    while (st.length) {
      const c = st.pop()!;
      size++;
      for (const q of around(grid, c)) if (!blocked[q] && area[q] < 0) { area[q] = id; st.push(q); }
    }
    sizes.push(size);
  }
  return { grid, blocked, area, sizes, home, best: null, ground: [...blocked.keys()].filter((i) => !blocked[i]) };
}
/** The floor opens at another scale (the window's new size): he is another size to it, and starts again from where he is.
 *  True when he had to; asked at every step. */
export function sized(d: Den, dot = K): boolean {
  const z = dot / K;
  if (Math.abs(z - d.z) < 0.001) return false;
  const { sizes: _, ...ground } = groundFor(d, z);
  Object.assign(d, ground, { z, flood: null });
  calm(d);
  return true;
}

export function createDen(o: {
  panes: Box[]; round?: Box[]; films: number; closed: Box[]; world: WorldRect; ring: Den['ring'];
  len: Den['len']; ready?: Den['ready']; rand: () => number; senses: BearSenses; opening?: Act; gait?: (typeof GAITS)[number];
}): Den | null {
  const z = sizeOf(o.senses), round = o.round ?? o.panes, { grid, blocked, area, sizes, home, ground } = groundFor({ ...o, round }, z);
  // where he is first seen: whole, in the middle of things, on ground wide enough to wander
  let best = -1, score = 0;
  const seat = { z, toys: o.senses.toys, toy: (o.senses.toyDot ?? K) / K, bear: { fx: noFx() } } as unknown as Den; // (what `roomy` reads)
  const m = toFloor(o.senses.view.x + o.senses.view.w / 2, o.senses.view.y + o.senses.view.h / 2);
  const places = ground.map((i) => ({ i, p: mid(grid, i) })).filter(({ p }) => roomy(seat, p)).map((q) => ({ ...q, seen: shown(o.senses, q.p) })), most = Math.max(0.01, ...places.map((q) => q.seen));
  for (const { i, p, seen } of places) { // (as well seen as this window allows: near its middle he would stand with his feet cut off, or his ears)
    const w = (0.0002 + (seen / most) ** 24) * (o.opening && !airy({ panes: o.panes, z }, o.opening, p) ? 0.2 : 1) * Math.sqrt(sizes[area[i]]) * (0.7 + 0.6 * o.rand()) / (1 + Math.hypot(p.u - m.u, p.v - m.v) / 2500);
    if (w > score) { score = w; best = i; }
  }
  if (best < 0) return null; // (a floor with no room for him goes without)
  const at = mid(grid, best);
  return {
    bear: { ...at, sunk: 0, clip: 'rest', frame: 0, flip: false, pose: 'sit', queue: [], at: 0, fx: noFx(), startle: null, act: 'rest', done: [] },
    z, panes: o.panes, round, films: o.films, closed: o.closed, world: o.world, grid, blocked, area, home, ground, best: null, ring: o.ring, len: o.len, ready: o.ready ?? (() => true), rand: o.rand,
    deck: [], last: '', hailed: false, opening: o.opening ?? null, patience: 60, flood: null, gait: o.gait ?? null, cool: { pointer: 60, film: 0, chase: 0, box: 240, nose: 0 }, hand: null, strokes: 0, rub: 99, sides: [], vanish: 'box.none', still: 0, was: null, woke: 0, awake: null, roused: null,
    toys: o.senses.toys, toy: (o.senses.toyDot ?? K) / K, claims: [], wait: 0, bar: null, lair: null,
  };
}
function around(g: Grid, i: number): number[] {
  const c = i % g.cols, r = Math.floor(i / g.cols), out: number[] = [];
  if (c > 0) out.push(i - 1);
  if (c < g.cols - 1) out.push(i + 1);
  if (r > 0) out.push(i - g.cols);
  if (r < g.rows - 1) out.push(i + g.cols);
  return out;
}

/** The cells a robot near him has: no way of his goes through them. (Further off they will have moved by the time, but not `still`, the one
 *  he stalks: it waits for him.) */
function taken(d: Den, from: P, still: number): Uint8Array {
  const g = d.grid, out = new Uint8Array(g.cols * g.rows), h = held(d.bear), here = solid(d, [stretch(d, from, from)]);
  d.toys.forEach((t, k) => {
    if (k !== still && (k === h || Math.hypot(t.u - from.u, t.v - from.v) > cells(d, 16))) return;
    const kind = kindOf(t), now = airTo(here, kind, t), wide = here.r + girth(kind.half * d.toy) + SPARE + CELL, c = core(d, { u: 0, v: 0 });
    const c0 = Math.max(0, Math.floor((t.u - c.u - wide - g.u0) / CELL)), c1 = Math.min(g.cols - 1, Math.floor((t.u - c.u + wide - g.u0) / CELL));
    const r0 = Math.max(0, Math.floor((t.v - c.v - wide - g.v0) / CELL)), r1 = Math.min(g.rows - 1, Math.floor((t.v - c.v + wide - g.v0) / CELL));
    for (let r = r0; r <= r1; r++) for (let q = c0; q <= c1; q++) {
      const i = r * g.cols + q, p = mid(g, i), air = airTo(solid(d, [stretch(d, p, p)]), kind, t);
      if (air < SPARE && air <= now) out[i] = 1; // (one he stands too near already: only ways further off)
    }
  });
  return out;
}
/** The way from where he is to p over free ground, round the robots near him, as straight legs along the grain; null when
 *  there is none. (Never through one, trusting it to make way: of the hold-ups that were left two in five began so.) */
export function route(d: Den, from: P, to: P, still = -1): P[] | null {
  const g = d.grid, a = nearest(d, from), b = cell(g, to.u, to.v);
  if (a < 0 || b < 0 || d.blocked[b] || d.area[a] !== d.area[b]) return null;
  if (d.flood?.from !== a || d.flood.toys !== d.toys || d.flood.still !== still) { // one flood over the free ground answers every way out of this cell
    const far = new Int32Array(g.cols * g.rows).fill(-1), queue = [a], shut = taken(d, from, still);
    far[a] = 0;
    for (let h = 0; h < queue.length; h++) for (const q of around(g, queue[h])) if (!d.blocked[q] && !shut[q] && far[q] < 0) { far[q] = far[queue[h]] + 1; queue.push(q); }
    d.flood = { from: a, toys: d.toys, still, far };
  }
  const { far } = d.flood, cells = [b];
  if (far[b] < 0) return null;
  for (let c = b, was = 0; c !== a;) { // back along it, straight on wherever it can
    const next = around(g, c).filter((q) => far[q] === far[c] - 1), on = next.find((q) => q - c === was) ?? next[0];
    was = on - c; c = on; cells.unshift(c);
  }
  const legs: P[] = [];
  for (let i = 0; i < cells.length; i++) {
    const turn = i > 0 && i < cells.length - 1 && cells[i + 1] - cells[i] === cells[i] - cells[i - 1];
    if (!turn && (i > 0 || cells.length === 1)) legs.push(mid(g, cells[i]));
    else if (i === 0) { const p = mid(g, a); if (Math.hypot(p.u - from.u, p.v - from.v) > CELL * 0.8) legs.push(p); }
  }
  return legs;
}
/** The free cell he is on, or the nearest to it (he may stand off the grid after a leap or at a film's edge). */
function nearest(d: Den, p: P, clear = false): number {
  const at = cell(d.grid, p.u, p.v);
  if (at >= 0 && !d.blocked[at] && !clear) return at;
  let best = -1, far = Infinity;
  for (let i = 0; i < d.blocked.length; i++) {
    if (d.blocked[i]) continue;
    const q = mid(d.grid, i), f = Math.hypot(q.u - p.u, q.v - p.v);
    if (f < far && (!clear || roomy(d, q))) { far = f; best = i; }
  }
  return far < cells(d, 26) ? best : -1;
}
const length = (from: P, legs: P[]): number => { let n = 0, a = from; for (const p of legs) { n += Math.abs(p.u - a.u) + Math.abs(p.v - a.v); a = p; } return n; };

// ---- building a queue
class Script {
  readonly beats: Beat[] = [];
  /** the ground this act needs clear of robots: every step of it off the way there */
  readonly claims: Stretch[] = [];
  constructor(readonly d: Den, public pose: Pose, public p: P) {}
  rub(clip: string, loop: number, least: number, most: number, more?: Rub['more']): this { this.beats.push({ k: 'rub', clip, loop, least, most, more }); return this; }
  play(clip: string, o: Partial<Extract<Beat, { k: 'play' }>> = {}): this { this.beats.push({ k: 'play', clip, ...o }); return this; }
  set(run: (b: Bear, s: BearSenses) => void): this { this.beats.push({ k: 'set', run }); return this; }
  fx(f: Partial<Fx>): this { return this.set((b) => { Object.assign(b.fx, f); }); }
  to(pose: Pose): this {
    if (pose === this.pose) return this;
    if (this.pose === 'sit') this.play(pose === 'stand' ? 'up' : 'crouch');
    else if (this.pose === 'stand') { this.play('down'); if (pose === 'four') this.play('crouch'); } else { this.play('plop'); if (pose === 'stand') this.play('up'); }
    this.pose = pose;
    return this;
  }
  go(gait: Gait, legs: P[], calm = true, way = calm): this {
    for (const to of legs) {
      if (Math.hypot(to.u - this.p.u, to.v - this.p.v) < 2) continue;
      this.to(POSE[gait]);
      this.beats.push({ k: 'go', gait, to, calm, way });
      if (!way) this.claims.push(stretch(this.d, this.p, to));
      this.p = to;
    }
    return this;
  }
  /** he stays here a while, `half` dots wider to either side than he sits */
  here(half = 0): this { this.claims.push(broad(this.d, this.p, half)); return this; }
  /** out of sight behind an edge, he comes out at another */
  out(among: Edge[], way: Out['way'], then: Out['then']): this { this.beats.push({ k: 'out', among, way, then }); return this; }
}

/** He turns to something else: what he was on his way to is let go (a robot kept waiting for him walks on). */
function take(b: Bear, q: Script, act: Bear['act']): void { b.queue = q.beats; b.at = 0; b.act = act; b.fx.hold = -1; q.d.claims = q.claims; q.d.lair = null; }

const pick = <T,>(d: Den, list: T[]): T | undefined => list[Math.floor(d.rand() * list.length)];
function shuffled(d: Den): Act[] {
  const a: Act[] = ACTS.filter((q) => !SHELVED.has(q));
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(d.rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  // (none twice running nor beside its like, over the seam of two deals too: such a one changes places with one that stands well there)
  const well = (i: number, act: Act): boolean => (i + 1 === a.length ? !akin(act, d.last) : !akin(act, a[i + 1])) && (i === 0 || !akin(act, a[i - 1]));
  for (let i = a.length - 1; i >= 0; i--) if (!well(i, a[i])) { const j = a.findIndex((q, k) => Math.abs(k - i) > 1 && well(i, q) && well(k, a[i])); if (j >= 0) [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
/** The best of some places, by what the visitor sees there and how long the way is. */
function reachable<T extends { p: P }>(d: Den, s: BearSenses, list: T[], most = 90): (T & { legs: P[] })[] {
  const here = d.bear, sight = sees(d, s, here);
  const seen = list.map((t) => ({ t, w: (0.05 + sees(d, s, t.p)) * (0.5 + d.rand()) / (1 + Math.hypot(t.p.u - here.u, t.p.v - here.v) / 3000) })).sort((a, b) => b.w - a.w);
  const out: (T & { legs: P[] })[] = [];
  for (const { t, w } of seen.slice(0, 14)) {
    if (sight > 0.6 && w < 0.12) break; // (what is out of sight waits until he is)
    const legs = route(d, here, t.p);
    if (legs && length(here, legs) < cells(d, most)) out.push({ ...t, legs });
    if (out.length >= 3) break;
  }
  return out;
}
function gaitFor(d: Den, s: BearSenses, legs: P[]): Gait {
  if (d.gait) { const g = d.gait; d.gait = null; return g; }
  if (shown(s, d.bear) < 0.25) return 'run'; // (the visitor has gone on without him)
  const far = length(d.bear, legs) / cells(d, 1);
  if (far > 26 || (far > 9 && d.rand() < 0.3)) return 'run'; // (a long way: he cannot wait to be there)
  return GAITS[Math.floor(d.rand() * GAITS.length)];
}
/** A journey; now and then he falls over his own feet on the way. */
function journey(d: Den, q: Script, gait: Gait, legs: P[]): void {
  const long = legs.findIndex((p, i) => { const a = i ? legs[i - 1] : d.bear; return Math.abs(p.u - a.u) + Math.abs(p.v - a.v) > cells(d, 5) && p.u + p.v > a.u + a.v; });
  if (long >= 0 && (gait === 'waddle' || gait === 'run') && d.rand() < 0.3) {
    const a = long ? legs[long - 1] : d.bear, b = legs[long], half = { u: (a.u + b.u) / 2, v: (a.v + b.v) / 2 };
    q.go(gait, [...legs.slice(0, long), half]).here().play('trip');
    q.pose = 'sit';
    q.set((x) => { x.done.push('trip'); }).go(gait, legs.slice(long));
  } else q.go(gait, legs);
}
/** Free cells, a handful at random: enough to choose a place among. */
function somewhere(d: Den, n: number): P[] {
  const out: P[] = [], home = d.area[nearest(d, d.bear)];
  for (let t = 0; t < n * 4 && out.length < n; t++) {
    const i = d.ground[Math.floor(d.rand() * d.ground.length)];
    if (d.area[i] === home) out.push(mid(d.grid, i));
  }
  return out;
}
/** ...and every one he could walk to. */
const everywhere = (d: Den): P[] => { const home = d.area[nearest(d, d.bear)]; return d.ground.filter((i) => d.area[i] === home).map((i) => mid(d.grid, i)); };
/** Points a step apart along a film's side, past its corners by none, clear by `off` beyond (or short of) it. */
interface Edge { i: number; axis: 'u' | 'v'; side: 'far' | 'near'; edge: P; p: P }
function along(d: Den, axis: 'u' | 'v', side: 'far' | 'near', films = false, hides = false): Edge[] {
  const out: Edge[] = [], r = reach(d.z), off = (r.half / 1.6 + 20) + (side === 'far' ? 0 : r.up / 0.8);
  d.panes.forEach((b, i) => {
    if (films && i >= d.films) return;
    const at = side === 'far' ? (axis === 'v' ? b.v0 : b.u0) : (axis === 'v' ? b.v1 : b.u1), dir = side === 'far' ? -1 : 1;
    const [lo, hi] = axis === 'v' ? [b.u0, b.u1] : [b.v0, b.v1];
    for (let t = lo + cells(d, 2); t <= hi - cells(d, 2); t += CELL) {
      const edge = axis === 'v' ? { u: t, v: at } : { u: at, v: t };
      if (hides && !whole(d, axis, side, edge)) continue;
      for (let k = off; k <= off + 3 * CELL; k += CELL / 2) {
        const p = axis === 'v' ? { u: t, v: at + dir * k } : { u: at + dir * k, v: t };
        if (free(d, p)) { out.push({ i, axis, side, edge, p }); break; }
      }
    }
  });
  return out;
}
/** Is a film's side unbroken as wide as he is? Where he goes behind the line, a film must do the hiding. */
function whole(d: Den, axis: 'u' | 'v', side: 'far' | 'near', edge: P): boolean {
  const w = toWorld(edge.u, edge.v), dir = side === 'near' ? -1 : 1, body = 58 * K * d.z;
  for (let x = -body; x <= body; x += body / 6) for (const y of [16, 60]) {
    const f = toFloor(w.x + x, w.y + (axis === 'v' ? x / 2 : -x / 2) + dir * y);
    if (!d.panes.some((p) => f.u > p.u0 - 14 && f.u < p.u1 + 14 && f.v > p.v0 - 14 && f.v < p.v1 + 14)) return false;
  }
  return true;
}
/** Is this place in his home? A spring may carry him `SPRING` floor units (at size 1) past its edge: he walks back in. */
const SPRING = 240;
const athome = (d: Den, p: P, slack = 0): boolean => p.u > d.home.u0 - slack && p.u < d.home.u1 + slack && p.v > d.home.v0 - slack && p.v < d.home.v1 + slack;
/** How far from the water's edge he sits, floor units (at size 1): his paw just reaches the water. */
const SHORE = 440;
/** Is his picture there clear of every film? By his own outline, broad below and his head above, where the grid keeps the
 *  whole box of his widest frame away: for the few places (the ring, the water) that lie closer in than that. (`down` below 0: so many
 *  dots of his feet under a film's far edge.) */
const fits = (d: Den, p: P, slack = 0, down = 4): boolean => athome(d, p, slack) && clearOf(d.round, by(d.z, { up: 90 * K, down: down * K, half: 48 * K }), p) && clearOf(d.round, by(d.z, { up: 170 * K, down: down * K, half: 40 * K }), p);
/** The free ground nearest to such a place, when it is near enough to step in from. */
function door(d: Den, at: P, n: number): P | null {
  const i = nearest(d, at), p = i < 0 ? null : mid(d.grid, i);
  return p && Math.hypot(p.u - at.u, p.v - at.v) < cells(d, n) ? p : null;
}
/** Is he clear of every film all the way along such a step off the grid, not only at its ends? (2026-12-31: on his way round a corner to a robot, and back off his
 *  tightrope, a film stood in the bend, and he walked over it.) */
const clean = (d: Den, ...at: P[]): boolean => at.slice(1).every((b, i) => { const a = at[i], n = Math.max(1, Math.ceil(Math.hypot(b.u - a.u, b.v - a.v) / (CELL / 2))); return Array.from({ length: n + 1 }, (_, k) => k / n).every((t) => fits(d, { u: a.u + (b.u - a.u) * t, v: a.v + (b.v - a.v) * t })); });
/** ...and where he turns on it, along the grain: by the one corner, or by the other. */
const corner = (d: Den, a: P, b: P): P | null => [{ u: b.u, v: a.v }, { u: a.u, v: b.v }].find((c) => clean(d, a, c, b)) ?? null;
const both = (d: Den, side: 'far' | 'near', films = false, hides = false): Edge[] => [...along(d, 'u', side, films, hides), ...along(d, 'v', side, films, hides)];
/** A point `far` floor units beyond a film's edge, under the film (or before it, below 0). */
const past = (e: Edge, far: number): P => { const by = e.side === 'near' ? -far : far; return e.axis === 'v' ? { u: e.edge.u, v: e.edge.v + by } : { u: e.edge.u + by, v: e.edge.v }; };
/** The shortest walk from the edge to the place he takes the floor up again. */
const step = (e: Edge): P => (e.axis === 'v' ? { u: e.edge.u, v: e.p.v } : { u: e.p.u, v: e.edge.v });
const maskOf = (e: Edge): Mask => ({ axis: e.axis, at: e.edge[e.axis], sign: e.side === 'near' ? 1 : -1 });
/** How far beyond the edge he is out of sight on all fours: in from the front his feet go first, from behind his head goes last. */
const deep = (e: Edge, z: number): P => past(e, (e.side === 'near' ? 320 : 840) * z);

/** Where he sits down to take the sheep up, on the floor from it: at its left or right hand; or below it, as far off, where a film is too near behind it. */
const BESIDE: readonly { x: 1 | -1; y: 0 | 1; u: number; v: number }[] = [{ x: -1, y: 0, u: 0, v: 0 }, { x: 1, y: 0, u: 0, v: 0 }, { x: -1, y: 1, u: -0.38, v: 0.92 }, { x: 1, y: 1, u: 0.92, v: -0.38 }, { x: -1, y: 1, u: 0, v: 1 }, { x: 1, y: 1, u: 1, v: 0 }];
/** A dot of the robot's against one of his, at the most, and his against its: what he can hold. */
const ARMFUL = { most: 1.55, least: 2.7 };
/** What an act would have clear of the films beyond that, by the same measure (dots over his foot, under it, to either side): a butterfly,
 *  a Z and the hearts of a quick cuddle fly higher than his ears (where no place in sight has the room they pass behind the film: he is
 *  under every one), and the cardboard box has corners (it stands nowhere else). */
const AIRS: Partial<Record<Act, { up: number; down: number; half: number }>> = { butterfly: { up: 214, down: 3, half: 62 }, squish: { up: 192, down: 3, half: 62 }, doze: { up: 180, down: 3, half: 62 }, box: { up: 169, down: 8, half: 72 } };
const airy = (o: { panes: Box[]; z: number }, act: Act, p: P): boolean => { const a = AIRS[act]; return !a || clearOf(o.panes, by(o.z, { up: a.up * K, down: a.down * K, half: a.half * K, side: REACH.side }), p); };
/** How much wider than he sits an act of his is, dots to either side. */
const WIDE: Partial<Record<Act, number>> = { roll: 40, tickle: 40, sniff: 47, box: 20 };
/** Tickled he rolls over up to this frame of the roll, and back up from that one; out of his melting sleep he starts at this one of the doze. */
const TICKLE = { over: 20, back: 54 }, WAKES = 66;

/** One act, from where he is: the way to its place and what he does there; false when this floor has no place for it. */
export function perform(d: Den, s: BearSenses, act: Act, here = false): boolean {
  const b = d.bear, z = d.z, q = new Script(d, b.pose, { u: b.u, v: b.v });
  const begin = (legs: P[]): void => journey(d, q, gaitFor(d, s, legs), legs);
  const ok = (): boolean => { take(b, q, act); if (act !== 'box') { d.last = act; d.hailed = false; } b.done.push(act); return true; };
  switch (act) {
    case 'under': { // in under a film on all fours, out from under another stretch, before the films or behind them
      const gates = [...both(d, 'near', false, true), ...both(d, 'far', false, true)], way = pick(d, reachable(d, s, gates));
      if (!way) return false;
      const outs = gates.filter((o) => Math.hypot(o.edge.u - way.edge.u, o.edge.v - way.edge.v) > 420 * z), across = outs.filter((o) => o.side !== way.side);
      begin(way.legs);
      q.to('four').go('cub', [step(way)], false).fx({ mask: maskOf(way) }).go('cub', [deep(way, z)], false).play('cub', { n: 8 });
      q.out(d.rand() < 0.7 && across.some((o) => sees(d, s, o.p) > STAGE) ? [...across, way] : [...outs, way], (o) => [deep(o, z), step(o), o.p], (r, o) => {
        r.fx({ mask: maskOf(o) }).go('cub', [step(o)], false).fx({ mask: null }).to('sit').play('wave');
      });
      return ok();
    }
    case 'pop': { // behind a film's far edge: down, eyes, down, up somewhere else, a wave
      const all = both(d, 'far', false, true), way = pick(d, reachable(d, s, all));
      if (!way) return false;
      begin(way.legs);
      q.go('waddle', [step(way), past(way, -24 * z)], false).to('sit').fx({ mask: maskOf(way) });
      q.beats.push({ k: 'sink', clip: 'rest', from: 0, to: GONE, n: 9 }, { k: 'sink', clip: 'rest', from: GONE, to: GONE, n: 8 });
      const at = (o: Edge): P[] => [past(o, -24 * z), step(o)], rise = (r: Script, o: Edge, to: number): void => {
        r.fx({ mask: maskOf(o) }).beats.push({ k: 'sink', clip: 'pop', from: GONE, to: 96, n: 5, frame: 0 }, { k: 'sink', clip: 'pop', from: 96, to: 96, n: 12, frame: 0 });
        r.beats.push({ k: 'sink', clip: 'pop', from: 96, to, n: 4, frame: 12 }, { k: 'sink', clip: 'pop', from: to, to, n: 12, frame: 12 });
      };
      q.out(all, at, (r, o) => {
        rise(r, o, 60);
        r.beats.push({ k: 'sink', clip: 'pop', from: 60, to: GONE, n: 4, frame: 12 }, { k: 'sink', clip: 'pop', from: GONE, to: GONE, n: 9 });
        r.out(all, at, (t, e) => { rise(t, e, 0); t.fx({ mask: null }).go('waddle', [step(e)], false).to('sit'); });
      });
      return ok();
    }
    case 'tug': { // from behind a film: its edge in both paws; it gives a little, slips back, and down he sits
      const way = pick(d, reachable(d, s, both(d, 'far', true).filter((o) => !s.awake || !same(d.panes[o.i], s.awake))));
      if (!way) return false;
      const { axis, i } = way;
      begin(way.legs);
      q.go('waddle', [step(way), past(way, -16 * z)], false).to('stand').play('tug', {
        flip: axis === 'u',
        each: (x, n) => { x.fx.pane = n < 50 ? { i, axis, d: -36 * z * pull(n) } : null; if (n === 44) x[axis] -= 40 * z; },
      });
      q.pose = 'sit';
      q.p = past(way, -56 * z);
      q.go('waddle', [step(way)], false).to('sit');
      return ok();
    }
    case 'film': { // beside a film, its light on him
      const way = pick(d, reachable(d, s, both(d, 'far', true)));
      if (!way) return false;
      begin(way.legs);
      q.go('waddle', [step(way), past(way, -140 * z)], false).to('sit').play('film', { flip: way.axis === 'v', calm: true }).go('waddle', [step(way)], false).to('sit');
      return ok();
    }
    case 'line': { // the lime ring is his tightrope
      const r = d.ring, on = (a: number): P => ({ u: r.u + Math.cos(a) * r.r, v: r.v + Math.sin(a) * r.r }), span = (56 * PACE.tight * U * z) / r.r;
      const starts: { a: number; p: P; on: P; turn: P; off: [P, P] }[] = [];
      for (let i = 0; i < 48; i++) {
        const a = (i / 48) * Math.PI * 2;
        for (const to of [a + span, a - span]) {
          if (sees(d, s, on(to)) < 0.4 || ![0, 0.2, 0.4, 0.6, 0.8, 1].every((t) => fits(d, on(a + (to - a) * t)))) continue;
          if (nearestToy(d, [stretch(d, on(a), on((a + to) / 2)), stretch(d, on((a + to) / 2), on(to))]).air < 0) continue; // (a robot stands on it)
          const p = door(d, on(a), 6), off = door(d, on(to), 6), turn = p && corner(d, p, on(a)), last = off && corner(d, off, on(to));
          if (p && off && turn && last) starts.push({ a: to > a ? a : -a - 1e-9, p, on: on(a), turn, off: [last, off] });
        }
      }
      const way = pick(d, reachable(d, s, starts));
      if (!way) return beam(d, s, q, 0.6 * span * r.r) && ok(); // (no stretch of the ring has room for him and is in sight)
      const back = way.a < 0, a = back ? -way.a - 1e-9 : way.a, to = back ? a - span : a + span, half = (a + to) / 2;
      begin(way.legs);
      q.go('waddle', [way.turn, way.on], false).to('stand');
      q.beats.push({ k: 'ring', from: a, to: half });
      q.play('wobble').beats.push({ k: 'ring', from: half, to });
      for (let i = 0; i < 6; i++) q.claims.push(stretch(d, on(a + ((to - a) * i) / 6), on(a + ((to - a) * (i + 1)) / 6)));
      q.p = on(to);
      q.play('giggle').go('waddle', way.off, false).to('sit');
      return ok();
    }
    case 'hug': { // a robot in his arms, squeezed, let go
      const toy = (s.toyDot ?? K) / K; // (the one in his arms is drawn as large as it stands on the floor: larger it hides his face, much smaller it is lost under his paws)
      if (toy / z > ARMFUL.most || z / toy > ARMFUL.least) return false;
      for (const [i, t] of s.toys.entries()) for (const at of BESIDE) { // (it stands beside him, on either hand, or at his shoulder: any sheep in sight with the room for it)
        if (t.figure !== 'sheep' || !spied(s, t)) continue;
        const w = toWorld(t.u, t.v), right = at.x < 0, arm = (47 * z + 20 * toy) * K, back = (BACK * K * z) / 0.8, off = toFloor(-arm, -(BACK + 8) * K * z), far = Math.hypot(off.u, off.v);
        const p = at.y ? { u: t.u + far * at.u + back, v: t.v + far * at.v + back } : toFloor(w.x + at.x * arm, w.y - 8 * K * z), side = Math.sign(p.u - t.u) * cells(d, 2);
        if (sees(d, s, p) < STAGE || !fits(d, p)) continue;
        // (his way out leads past it nowhere: with a film behind it the two stood there, each in the other's way)
        const near = (a: P, c: P): number => airTo(solid(d, [stretch(d, a, c)]), kindOf(t), t), clear = near(p, p) - 0.01;
        const ways = [p, { u: p.u + side, v: p.v - side }, { u: p.u + side, v: p.v }, { u: p.u, v: p.v - side }].flatMap((o) => { const from = door(d, o, 10); return from ? [{ from, turn: { u: p.u, v: from.v } }, { from, turn: { u: from.u, v: p.v } }] : []; });
        // (and his way there goes round it: it waits for him)
        const way = ways.filter((o) => Math.min(near(p, o.turn), near(o.turn, o.from)) >= clear && clean(d, o.from, o.turn, p)).find((o) => route(d, b, o.from, i)), legs = way && route(d, b, way.from, i);
        if (!way || !legs || length(b, legs) > cells(d, 60)) continue;
        q.fx({ hold: i });
        begin(legs);
        q.go('waddle', [way.turn, p], false).to('sit').play(right ? 'gaze.r' : 'gaze.l', { n: 14 }).fx({ lent: i }).play('hug').fx({ lent: -1, hold: -1 });
        q.set((x, now) => { const o = now.toys[i]; if (o) x.startle = { u: o.u, v: o.v }; }).play('wave').go('waddle', [way.turn, way.from], false).to('sit');
        return ok();
      }
      return false;
    }
    case 'lake': { // at the water's edge, his back to us: along the slab's front, or round its corner as far as the lake goes
      const c = d.closed[0];
      if (!c) return false;
      const all: { p: P; at: P; turn: P; flip: boolean }[] = [];
      const seat = (at: P, flip: boolean): void => { const p = sees(d, s, at) > 0.6 && fits(d, at) ? door(d, at, 12) : null, turn = p && corner(d, p, at); if (p && turn) all.push({ p, at, turn, flip }); };
      for (const off of [320 * z, SHORE * z]) {
        for (let u = c.u0 + 200; u < c.u1; u += CELL) seat({ u, v: c.v1 + off }, false);
        for (let v = c.v1; v > (c.v0 + c.v1) / 2; v -= CELL) seat({ u: c.u1 + off, v }, true);
      }
      const way = pick(d, reachable(d, s, all));
      if (!way) return false;
      begin(way.legs);
      q.go('waddle', [way.turn, way.at], false).to('sit').play('lake', { flip: way.flip }).go('waddle', [way.turn, way.p], false).to('sit');
      return ok();
    }
    case 'box': { // he hides in a cardboard box, is gone, and it lands on another side of the wall
      if (here) { q.here(WIDE.box).to('sit').play('box.in'); b.done.push('landed'); d.sides.push(sideOf(d, b)); return ok(); } // (the floor opens: it lands)
      if (!elsewhere(d, s).length) return false;
      const by = shown(s, b) < UNSEEN ? undefined : roomForBox(d, s);
      if (by === null) return false;
      if (by) begin(by);
      if (shown(s, b) < UNSEEN) { q.to('sit').play('box.none', { from: 43 }).beats.push({ k: 'hop' }); return ok(); } // (nobody sees him go)
      d.vanish = d.vanish === 'box.poof' ? 'box.none' : 'box.poof';
      q.here(WIDE.box).to('sit').play('box.on').play(d.vanish).beats.push({ k: 'hop' });
      return ok();
    }
    default: { // what he can do anywhere
      // (every place of his ground is looked at, not some of them: where he is seen whole there may be few. What he does flies high: rather there)
      const all = here ? [] : everywhere(d).filter((p) => Math.hypot(p.u - b.u, p.v - b.v) > cells(d, 4)).map((p) => ({ p, w: sees(d, s, p) })).filter((o) => o.w > STAGE), high = all.filter(({ p }) => airy(d, act, p));
      const from = (list: typeof all): typeof all => { const most = Math.max(...list.map((o) => o.w)); return list.filter((o) => o.w > most - 0.08); };
      const way = pick(d, reachable(d, s, from(high))) ?? pick(d, reachable(d, s, from(all))) ?? pick(d, reachable(d, s, all));
      if (!here && (way ? sees(d, s, way.p) : free(d, b) ? sees(d, s, b) : 0) < STAGE) return false; // (he plays where he is seen as well as this window allows, and on free ground)
      if (way) begin(way.legs);
      q.here(WIDE[act] ?? 0);
      if (act === 'light') {
        q.to('stand').fx({ cord: 1 }).play('reach', { flip: false, each: (x, n) => { x.fx.cord = n >= 15 && n <= 18 ? 2 : 1; x.fx.dark = n >= 16; } });
        q.play('dark', { flip: false }).play('reach', { flip: false, each: (x, n) => { x.fx.cord = n >= 15 && n <= 18 ? 2 : 1; x.fx.dark = n < 16; } }).fx({ cord: 0, dark: false }).play('giggle');
      } else if (act === 'sniff') q.to('four').play('sniff', { calm: true });
      else if (act === 'tickle') q.to('sit').play('roll', { n: TICKLE.over, calm: true }).play('tickle', { calm: true }).play('roll', { from: TICKLE.back, calm: true });
      else if (act === 'melt') q.to('sit').play('melt', { calm: true }).play('doze', { from: WAKES, calm: true });
      else q.to('sit').play(act, { calm: true });
      return ok();
    }
  }
}
/** His other tightrope: since he is half as large again the ring runs too near the films for him, or out of the window, wherever a PC opens.
 *  Then he balances along the films' own line, clear of them: `far` floor units, straight, as he walks the ring. */
function beam(d: Den, s: BearSenses, q: Script, far: number): boolean {
  const all: { p: P; to: P }[] = [];
  for (const p of somewhere(d, 160)) for (const to of [{ u: p.u + far, v: p.v }, { u: p.u - far, v: p.v }, { u: p.u, v: p.v + far }, { u: p.u, v: p.v - far }]) {
    if (Math.min(sees(d, s, p), sees(d, s, to)) < 0.6 || !roomy(d, p, to)) continue;
    if ([0.2, 0.4, 0.6, 0.8, 1].every((t) => free(d, { u: p.u + (to.u - p.u) * t, v: p.v + (to.v - p.v) * t }))) all.push({ p, to });
  }
  const way = pick(d, reachable(d, s, all));
  if (!way) return false;
  const { p, to } = way;
  journey(d, q, gaitFor(d, s, way.legs), way.legs);
  q.to('stand').go('tight', [{ u: (p.u + to.u) / 2, v: (p.v + to.v) / 2 }], false).play('wobble').go('tight', [to], false).play('giggle').to('sit');
  return true;
}
/** The four sides of the wall, as the screen shows them: upper left, upper right, lower right, lower left. */
type Side = 'ul' | 'ur' | 'lr' | 'll';
export function sideOf(d: Den, p: P): Side {
  const h = d.home, u = (p.u - (h.u0 + h.u1) / 2) / (h.u1 - h.u0), v = (p.v - (h.v0 + h.v1) / 2) / (h.v1 - h.v0);
  return Math.abs(u) > Math.abs(v) ? (u < 0 ? 'ul' : 'lr') : v < 0 ? 'ur' : 'll';
}
/** Over his head the box stands higher than he does, and in front of the wall it goes behind a film's edge there (he is under every film):
 *  how much of it, 0 to 1. */
function behind(d: Den, p: P): number {
  const w = toWorld(p.u, p.v), dot = K * d.z;
  let n = 0;
  for (const x of [-50, 0, 50]) for (const up of [150, 200, 250, 290]) { const f = toFloor(w.x + x * dot, w.y - up * dot); if (d.panes.some((q) => within(q, f))) n++; }
  return n / 12;
}
/** How much of the box, broader than he is, the window's sides would cut off there. */
const cutOff = (s: BearSenses, p: P): number => { const { x } = toWorld(p.u, p.v), half = 72 * (s.dot ?? K); return Math.max(0, s.view.x - x + half, x + half - s.view.x - s.view.w) / (2 * half); };
/** What a place is worth to him for the box: where he is seen, the box hides few of the page's words, and no film hides much of it, nor the window's side. */
const worth = (d: Den, s: BearSenses, p: P): number => sees(d, s, p) - 2 * words(s, p) - 0.6 * behind(d, p) - 1.5 * cutOff(s, p);
/** The way to a place near by where the box has room, none when he stands well; null when there is no such place. */
function roomForBox(d: Den, s: BearSenses): P[] | undefined | null {
  const b = d.bear, own = free(d, b) && airy(d, 'box', b) ? worth(d, s, b) : -9;
  const near = d.ground.map((i) => mid(d.grid, i)).filter((p) => Math.hypot(p.u - b.u, p.v - b.v) < cells(d, 8) && airy(d, 'box', p)).map((p) => ({ p, w: worth(d, s, p) })).sort((x, y) => y.w - x.w);
  if (near.length && near[0].w > own + 0.15) for (const { p } of near.slice(0, 4)) { const legs = route(d, b, p); if (legs) return legs; }
  return own > -9 ? undefined : null;
}
/** How much of the box, as it is lifted over his head, would stand behind the page's words, dots by dots of him. */
function words(s: BearSenses, p: P): number {
  const w = toWorld(p.u, p.v), dot = s.dot ?? K, x0 = w.x - 72 * dot, x1 = w.x + 72 * dot, y0 = w.y - 290 * dot;
  let over = 0;
  for (const r of s.avoid ?? []) over += Math.max(0, Math.min(x1, r.x + r.w) - Math.max(x0, r.x)) * Math.max(0, Math.min(w.y, r.y + r.h) - Math.max(y0, r.y));
  return over / (110 * 165 * dot * dot);
}
/** Where the box may land: places a way off with no robot by. Of the other sides the visitor sees him on, the one he has been away
 *  from longest, where it hides the fewest words; else further along on this one; else (`any`: after a while, or when nobody sees him here either) anywhere.
 *  (A side counts from `ASIDE` on: since he is so tall the wall leaves most windows one side where all of him shows,
 *  and on the others he looks up from under the window's foot or stands with his ears at its head. "go around all sides" is their word:
 *  a side where a third of him shows still counts.) */
const ASIDE = 0.34;
function elsewhere(d: Den, s: BearSenses, any = false): { p: P; side: Side }[] {
  const b = d.bear, from = sideOf(d, b), old = (o: Side): number => d.sides.lastIndexOf(o), lost = shown(s, b) < UNSEEN;
  // (every place is looked at: in a small window the ones he is seen at are few. Out of sight himself, one near by does as well)
  const all = d.ground.map((i) => mid(d.grid, i)).filter((p) => (lost || Math.hypot(p.u - b.u, p.v - b.v) > cells(d, 8)) && airy(d, 'box', p)).map((p) => ({ p, side: sideOf(d, p), w: sees(d, s, p) }));
  const bare = (list: typeof all): typeof all => list.filter((o) => nearestToy(d, [broad(d, o.p, WIDE.box!)]).air > 0);
  const seen = bare(all.filter((o) => o.w > ASIDE)), side = [...new Set(seen.map((o) => o.side))].filter((o) => o !== from).sort((x, y) => old(x) - old(y))[0] ?? from;
  const there = seen.filter((o) => o.side === side).map((o) => ({ ...o, w: worth(d, s, o.p) })), best = Math.max(...there.map((o) => o.w));
  if (there.length) return there.filter((o) => o.w > best - 0.08);
  return any || lost ? bare(all) : [];
}
/** How far the film has given at step n of the tug: the numbers of scripts/teddy/acts.py `pull`. */
export function pull(n: number): number {
  const ks = [[12, 0], [20, 0.4], [24, 0.3], [32, 1], [36, 0.8], [42, 1.2]];
  if (n >= 44) return [0, -0.35, 0.2, -0.1, 0][Math.min(4, n - 44)];
  if (n <= 12) return 0;
  for (let i = 1; i < ks.length; i++) if (n <= ks[i][0]) { const t = (n - ks[i - 1][0]) / (ks[i][0] - ks[i - 1][0]); return ks[i - 1][1] + (ks[i][1] - ks[i - 1][1]) * t * t * (3 - 2 * t); }
  return 1.2;
}
const same = (a: Box, b: Box): boolean => Math.abs(a.u0 - b.u0) < 1 && Math.abs(a.v0 - b.v0) < 1;

/** The end of a play: wiggle, leap, land; what he was after gets away, and he watches where it went. */
function pounce(q: Script, axis: 'u' | 'v', from: P, prey: P | null): void {
  const far = LEAP * q.d.z, to = axis === 'u' ? { u: from.u + far, v: from.v } : { u: from.u, v: from.v + far };
  q.to('four').play('wiggle', { flip: axis === 'v' }).beats.push({ k: 'leap', to });
  q.claims.push(stretch(q.d, from, to));
  q.p = to;
  q.set((x) => { x.startle = prey; x.fx.hold = -1; }).play('land', { flip: axis === 'v' }).to('sit').beats.push({ k: 'watch', n: 40 });
}
/** A robot near by: he follows it on all fours and pounces; it gets away. */
export function chase(d: Den, s: BearSenses): boolean {
  const b = d.bear, z = d.z, far = LEAP * z, near = s.toys.map((t, i) => ({ t, i, f: Math.hypot(t.u - b.u, t.v - b.v) })).filter((o) => o.t.walks && o.f < cells(d, 30) && spied(s, o.t)).sort((x, y) => x.f - y.f).slice(0, 6);
  // (straight at it, or landing at its side: they like to be closer to the films than he may stand)
  for (const { t, i } of near) for (const aside of [0, 0.5, -0.5, 0.85, -0.85]) for (const axis of ['u', 'v'] as const) {
    const by = (BACK * K * d.z) / 0.8, touch = girth(BODY * K * d.z) + girth(kindOf(t).half * d.toy) + 10, off = aside * touch; // (he lands with his paws at it, never in it)
    const back = far + Math.sqrt(Math.max(0, touch * touch - (off - by) * (off - by))) - by, from = axis === 'u' ? { u: t.u - back, v: t.v + off } : { u: t.u + off, v: t.v - back }, to = axis === 'u' ? { u: from.u + far, v: from.v } : { u: from.u, v: from.v + far };
    if (sees(d, s, from, LOW) < STAGE || sees(d, s, to, LOW) < STAGE || !clear(d, from, to) || !fits(d, to, SPRING * z)) continue;
    const start = door(d, from, 9), legs = start && route(d, b, start, i);
    if (!start || !legs || length(b, legs) > cells(d, 40)) continue;
    const near = axis === 'u' ? { u: start.u, v: from.v } : { u: from.u, v: start.v }, path = [b, ...legs, near, from];
    if (airTo(solid(d, path.slice(1).map((p, k) => stretch(d, path[k], p))), kindOf(t), t) < 0) continue; // (it stands still for him: a way through it he could never go)
    const q = new Script(d, b.pose, { u: b.u, v: b.v });
    q.fx({ hold: i }).go('cub', legs, false, true).go('cub', [near], false).go('creep', [from], false);
    pounce(q, axis, from, { u: t.u, v: t.v });
    take(b, q, 'chase'); b.done.push('chase');
    return true;
  }
  return false;
}
/** On all fours he is low and long: he may spring closer to a film than he may stand (its edge would meet his back 155 dots over his foot at
 *  the most, in the air). */
const low = (d: Den, p: P): boolean => athome(d, p, SPRING * d.z) && clearOf(d.round, by(d.z, { up: 126 * K, down: 3 * K, half: 62 * K, side: 74 * K }), p) && !d.closed.some((c) => within(keepOut(c, by(d.z, FEET)), p));
const clear = (d: Den, a: P, b: P): boolean => [0, 0.25, 0.5, 0.75, 1].every((t) => low(d, { u: a.u + (b.u - a.u) * t, v: a.v + (b.v - a.v) * t }));

/** Everything put back as it was: the lights, the film, the robot, his place on free ground. */
export function calm(d: Den): void {
  const b = d.bear, odd = b.fx.mask !== null || b.fx.pane !== null || b.sunk > 0;
  b.fx = noFx(); b.queue = []; b.at = 0; b.sunk = 0; b.act = 'rest'; b.pose = 'sit'; b.clip = 'rest'; b.frame = 0; d.claims = []; d.wait = 0; d.bar = null; d.lair = null;
  if (odd || !free(d, b)) { const clear = nearest(d, b, true), i = clear < 0 ? nearest(d, b) : clear; if (i >= 0) { const p = mid(d.grid, i); b.u = p.u; b.v = p.v; } }
}
/** A film wakes, or the floor leaves: the lights come on at once, and he is found out. */
export function relight(d: Den): boolean {
  const b = d.bear;
  if (!b.fx.dark && !b.fx.cord) return false;
  b.fx = noFx(); b.pose = 'stand'; b.queue = [{ k: 'play', clip: 'giggle' }]; b.at = 0; show(b, 'giggle', 0);
  return true;
}
/** Is he at something that may be broken off (resting, wandering, an idle, a hand on him)? */
const idle = (b: Bear): boolean => { const n = b.queue[0]; return !n || n.k === 'watch' || n.k === 'rub' || ((n.k === 'play' || n.k === 'go') && n.calm === true); };
/** May the visitor's hand stop him? At all of that, and in the middle of a mischief too ("each time user touch the bear") for as
 *  long as he holds nothing, hides behind nothing, and walks or sits quietly where no film lies over more of him than his feet. */
function loose(d: Den): boolean {
  const b = d.bear, f = b.fx, n = b.queue[0];
  return idle(b) || ((n.k === 'go' || n.k === 'ring' || /^(rest|wave|look|film|gaze|giggle|wobble)/.test(b.clip)) && !f.mask && !f.pane && !f.cord && !f.dark && f.lent < 0 && f.hold < 0 && b.sunk === 0 && (free(d, b) || fits(d, b, 0, -20)));
}

/** Where on him this point of the world falls: his head, his nose, his tummy, the box he hides in; null beside him. */
export type Touch = 'head' | 'nose' | 'tum' | 'box';
export function touches(d: Den, x: number, y: number): Touch | null {
  const b = d.bear, w = toWorld(b.u, b.v), dot = K * d.z, dx = (x - w.x) / dot, up = (w.y - y) / dot;
  const flat = b.clip === 'tickle' || (b.clip === 'roll' && b.frame > 12 && b.frame < 62), boxed = b.clip === 'box.on' ? b.frame >= 28 : /^box\.(bang|poof|none)$/.test(b.clip) || (b.clip === 'box.in' && b.frame < 30);
  if (b.sunk > 0 || Math.abs(dx) > (flat ? 100 : boxed ? 70 : 55) || up < -6 || up > (flat ? 80 : b.pose === 'four' ? 105 : 165)) return null;
  if (boxed) return 'box';
  if (flat) return 'tum';
  if (b.pose !== 'four' && Math.hypot(dx, up - NOSE) < 13) return 'nose';
  return b.pose === 'four' || up > NECK ? 'head' : 'tum';
}
/** So little of him in view is out of the visitor's sight. */
const UNSEEN = 0.15;
/** How high his nose and his neck are as he sits, dots. */
const NOSE = 112, NECK = 88;
/** A hand that has left him, or lies still, for so many steps has stopped petting him; so many strokes over him begin it (a hand
 *  that only crosses him makes one or two). */
const STILL = 9, STROKES = 4;
/** ...and how far it moves in a step at the least, dots: two and a half px of the page, however large he is (it is the hand's own pace). */
const STROKE = 1.2;
/** Is a hand moving over him? Counted at every step. */
function stroked(d: Den, s: BearSenses): void {
  const h = s.hand ?? null, on = h !== null && touches(d, h.x, h.y) !== null, moved = h !== null && d.hand !== null && Math.hypot(h.x - d.hand.x, h.y - d.hand.y) > STROKE * K * d.z;
  d.strokes = !on ? 0 : moved ? d.strokes + 1 : d.strokes;
  d.rub = on && moved ? 0 : Math.min(d.rub + 1, 99);
  const was = d.hand && touches(d, d.hand.x, d.hand.y);
  d.hand = h && { ...h };
  if (!on || !moved || d.strokes < STROKES || d.opening) return;
  const now = touches(d, h!.x, h!.y)!, at = now === 'nose' && was !== 'nose' ? 'head' : now; // (a hand that strokes his whole face crosses his nose)
  if (at === 'box') found(d); else if (loose(d) && d.bear.act !== 'pet' && d.bear.act !== 'poke' && d.ready('nuzzle')) pet(d, at);
}
/** Petted (owner, 2026-12-29: "they can pet the bear and it will react in cute ways"): his head in the hand, and kept up the hand in
 *  both paws, then asleep under it; his tummy tickled; his nose touched. */
function pet(d: Den, at: Touch): void {
  const b = d.bear, q = new Script(d, b.pose, { u: b.u, v: b.v }), more = d.ready('melt'), lies = d.ready('roll'); // (each asks for its sheet)
  if (at === 'nose' && more && d.cool.nose === 0) { q.here().to('sit').play('boop', { calm: true }); d.cool.nose = 96; d.last = 'boop'; }
  else if (at === 'tum' && more && lies) { q.here(WIDE.roll).to('sit').play('roll', { n: TICKLE.over }).rub('tickle', 0, 20, 360).play('roll', { from: TICKLE.back }); d.last = 'tickle'; }
  else { q.here().to('sit').rub('nuzzle', 0, 14, 60, (h) => h.rub('hold', 6, 40, 96, !more ? undefined : (m) => { m.rub('melt', 24, 48, 480); if (lies) m.play('doze', { from: WAKES }); }).play('hold', { from: 54, calm: true })); d.last = 'nuzzle'; }
  take(b, q, 'pet'); b.done.push(`pet ${at}`); // (and by himself he goes on with something else: `last`)
}
/** Found in his box: it jumps, and he is off. */
function found(d: Den): void {
  const b = d.bear, n = b.queue[0];
  if (n?.k === 'play' && n.clip === 'box.on' && b.frame >= 32) { b.queue[0] = { k: 'play', clip: 'box.bang' }; b.at = 0; b.done.push('found'); }
}
/** A press at this world point: when it is on him he answers, a quick cuddle first (owner, 2026-12-29: "react in cute ways, before
 *  playing the acompanying animation whenever user click on it"). */
export function poke(d: Den, x: number, y: number): boolean {
  const b = d.bear, at = touches(d, x, y);
  if (!at) return false;
  if (at === 'box') { found(d); return true; }
  if (!loose(d)) return true;
  const act = pick(d, (['wave', 'peek', 'roll'] as const).filter((a) => d.ready(a) && !akin(a, d.last))), cute = at === 'nose' && d.ready('boop') ? 'boop' : d.ready('squish') ? 'squish' : null;
  if (!act && !cute) return true;
  const q = new Script(d, b.pose, { u: b.u, v: b.v });
  if (cute) q.to('sit').play(cute);
  if (act) { q.here(WIDE[act] ?? 0).to('sit').play(act); d.last = act; }
  take(b, q, 'poke');
  return true;
}

const can = (d: Den, act: Act): boolean => { const own = d.ready(NEEDS[act] ?? act), then = THEN[act]; return (!then || d.ready(then)) && own; }; // (each asks for its sheet)
/** Was that what he did last, or its like, or has he just waved at a robot in his way? */
const again = (d: Den, act: Act): boolean => akin(act, d.last) || (d.hailed && act === 'wave');
function decide(d: Den, s: BearSenses): void {
  const b = d.bear;
  if (d.opening) { // the first thing he is seen to do, another at every load
    const act = d.opening;
    if (!can(d, act) && d.patience > 0) { b.queue = [{ k: 'play', clip: 'rest', calm: true }]; b.at = 0; return; } // (he sits and breathes until it is here)
    d.opening = null;
    if (can(d, act) && perform(d, s, act, true)) return;
  }
  const rest = b.act !== 'rest' && b.pose === 'sit' && shown(s, b) > 0.25;
  d.claims = [];
  if (d.strokes > 0 && d.rub <= STILL && b.pose === 'sit') { b.act = 'rest'; b.queue = [{ k: 'play', clip: 'rest', n: 6, calm: true }]; b.at = 0; return; } // (a hand comes to him: he stays for it)
  if (rest) { b.act = 'rest'; b.queue = [{ k: 'play', clip: 'rest', n: 10 + Math.floor(d.rand() * 34), calm: true }]; b.at = 0; return; }
  // the box: about once a minute, and at once when the visitor has gone on and he is out of sight
  const lost = shown(s, b) < 2 * UNSEEN;
  if ((d.cool.box === 0 || (lost && d.cool.box < 600)) && can(d, 'box') && (!lost || elsewhere(d, s).some((o) => sees(d, s, o.p) > 0.9))) {
    if (perform(d, s, 'box')) { d.cool.box = 480 + Math.floor(d.rand() * 360); return; }
    d.cool.box = 60;
  }
  // (tried at 0.4 of his turns until 2026-12-29: one he could only have reached through itself is let be now, and he stalks as often as he did)
  if (d.cool.chase === 0 && d.rand() < 0.7 && chase(d, s)) { d.cool.chase = 420; return; }
  for (let t = 0; t < ACTS.length; t++) {
    if (!d.deck.length) d.deck = shuffled(d);
    const act = d.deck.pop()!;
    if (again(d, act)) { d.deck.unshift(act); if (d.deck.every((a) => again(d, a))) d.deck.push(...shuffled(d)); continue; } // (its turn comes, not now)
    if (can(d, act) && !(act === 'light' && s.awake) && perform(d, s, act)) return;
  }
  // no act has a place, or a way to it that no robot stands in: the nearest is told to go, and the box takes him out of it before long
  const { i, air } = nearestToy(d);
  if (air < 6 * CELL) b.startle = { u: d.toys[i].u, v: d.toys[i].v };
  d.cool.box = Math.min(d.cool.box, 96);
  b.act = 'rest'; b.queue = [{ k: 'play', clip: 'rest', n: 30, calm: true }]; b.at = 0;
}

/** One step of the 12-step clock. */
export function stepBear(d: Den, s: BearSenses): void {
  d.toys = s.toys; d.toy = (s.toyDot ?? K) / K;
  sized(d, s.dot);
  const b = d.bear, c = d.cool;
  if (c.pointer > 0) c.pointer--;
  if (c.film > 0) c.film--;
  if (c.chase > 0) c.chase--;
  if (c.box > 0) c.box--;
  if (c.nose > 0) c.nose--;
  // how long the pointer has lain still, and how long the same film has been awake
  d.still = s.pointer && d.was && Math.hypot(s.pointer.x - d.was.x, s.pointer.y - d.was.y) < 6 * K ? d.still + 1 : 0;
  d.was = s.pointer ? { ...s.pointer } : null;
  d.woke = s.awake && d.awake && same(s.awake, d.awake) ? d.woke + 1 : 0;
  d.awake = s.awake;
  if (s.awake) relight(d);
  stroked(d, s);
  if (d.opening && b.queue.length && (can(d, d.opening) || --d.patience <= 0)) { b.queue = []; b.at = 0; }
  if (idle(b) && !d.opening) {
    if (d.woke >= 9 && c.film === 0 && !(d.roused && same(d.roused, s.awake!)) && d.ready('film')) { // a film plays: he runs to watch it
      const i = d.panes.findIndex((p) => same(p, s.awake!));
      const all = both(d, 'far', true).filter((o) => o.i === i), way = pick(d, reachable(d, s, all, 24));
      if (way) {
        const q = new Script(d, b.pose, { u: b.u, v: b.v });
        q.go('run', way.legs, false, true).here().to('sit').play('film', { flip: way.axis === 'v', calm: true });
        take(b, q, 'film'); b.done.push('run', 'film'); c.film = 240; d.roused = s.awake;
      } else c.film = 36;
    } else if (s.pointer && !s.awake && d.still > 9 && c.pointer === 0) { // the pointer lies still near him: he has to have it
      const w = toWorld(b.u, b.v), dx = s.pointer.x - w.x, dot = K * d.z, dy = s.pointer.y - (w.y - 40 * dot), far = LEAP * d.z;
      if (Math.abs(dx) > 40 * dot && Math.abs(dx) < 190 * dot && dy > -90 * dot && dy < 130 * dot) {
        const axis = dx > 0 ? 'u' : 'v', from = { u: b.u, v: b.v }, to = axis === 'u' ? { u: b.u + far, v: b.v } : { u: b.u, v: b.v + far };
        c.pointer = 200;
        const q = new Script(d, b.pose, from);
        if (clear(d, from, to) && fits(d, to, SPRING * d.z) && sees(d, s, to, LOW) > STAGE && roomy(d, from, to)) { pounce(q, axis, from, null); take(b, q, 'pounce'); b.done.push('pounce'); } else { q.to('sit').play(dx > 0 ? 'gaze.r' : 'gaze.l', { n: 24 }).play('wave'); take(b, q, 'poke'); }
      }
    }
  }
  for (let guard = 0; guard < 60; guard++) {
    if (!b.queue.length) decide(d, s);
    if (b.queue[0].k !== 'set') detour(d);
    const n = b.queue[0];
    if (n.k === 'set') { n.run(b, s); b.queue.shift(); b.at = 0; continue; } // (takes no time: it belongs to the beat after it)
    const stop = barred(d);
    if (stop === 'wait') return;
    if (stop === 'off') continue;
    if (beat(d, s, n)) { b.queue.shift(); b.at = 0; }
    return;
  }
}
const show = (b: Bear, clip: string, frame: number): void => { b.clip = clip; b.frame = frame; if (frame >= FACING[clip]) b.flip = false; };
const settle: Record<string, Pose> = { up: 'stand', down: 'sit', crouch: 'four', plop: 'sit', trip: 'sit', tug: 'sit' };

/** What he covers at this step of a gait, floor units. */
const strideOf = (d: Den, gait: Gait, f: number): number => (gait === 'bounce' ? HOP[f] : PACE[gait]) * U * d.z;
/** On his way, a robot has come to stand in it: the rest of the way is laid round it. */
function detour(d: Den): void {
  const b = d.bear, n = b.queue[0];
  if (n.k !== 'go' || !n.way || (d.wait ? d.wait % 6 !== 1 : n.gait === 'bounce' ? b.at % 12 !== 0 : b.at % 6 !== 0)) return;
  const du = n.to.u - b.u, dv = n.to.v - b.v, far = Math.hypot(du, dv), t = far ? Math.min(1, cells(d, 6) / far) : 0;
  const way = nearestToy(d, [stretch(d, b, { u: b.u + du * t, v: b.v + dv * t })]);
  if (way.air > 4 || way.air >= nearestToy(d).air - 1) return; // (nothing nearer on the way than where he is)
  let k = 1;
  while (b.queue[k]?.k === 'go' && (b.queue[k] as { way?: boolean }).way) k++;
  const end = (b.queue[k - 1] as { to: P }).to, legs = route(d, b, end, b.fx.hold); // (round the one that waits for him too)
  if (!legs) return; // (no way round: he goes on, and it makes way)
  const next = legs.filter((p, i) => i === legs.length - 1 || Math.hypot(p.u - b.u, p.v - b.v) > 2).map((to) => ({ ...n, to }));
  if (next.length === k && next.every((q, i) => Math.hypot(q.to.u - (b.queue[i] as { to: P }).to.u, q.to.v - (b.queue[i] as { to: P }).to.v) < 2)) return;
  b.queue.splice(0, k, ...next);
}
/** Would this stride take him into a robot? Then he stands, in one picture, and it is told to go, once. He sets out again when there is
 *  room for more than a stride; after `PATIENCE` in all he gives way. (Owner, 2026-12-29: "These two just keep pushing at each other hit
 *  boxes, and they cant move for around 6-7 seconds". Every stride let through began his wait anew: at the heels of a slow one he set out
 *  and stopped for up to 35 s, five times a second; before one that could not go he stood 9 s, and 27 at a film's edge.) */
function barred(d: Den): 'wait' | 'off' | null {
  const b = d.bear, n = b.queue[0], room = d.wait ? GO_ON * d.z * (n.k === 'go' && n.gait === 'bounce' ? 2 : 1) : 0;
  let to: P | null = null;
  if (b.sunk === 0 && n.k === 'leap' && b.at === 0) to = n.to;
  else if (n.k === 'go') {
    const f = b.at % d.len(n.gait), du = n.to.u - b.u, dv = n.to.v - b.v, far = Math.hypot(du, dv);
    const stride = n.gait === 'bounce' ? (f === 2 ? 30 * U * d.z : 0) : strideOf(d, n.gait, f), t = far > Math.max(stride, room) ? Math.max(stride, room) / far : 1;
    if (stride) to = { u: b.u + du * t, v: b.v + dv * t };
  } else if (n.k === 'ring') {
    const r = d.ring, a = n.from + Math.sign(n.to - n.from) * Math.min(Math.abs(n.to - n.from), ((PACE.tight * U * d.z) / r.r) * (b.at + 1) + room / r.r);
    to = { u: r.u + Math.cos(a) * r.r, v: r.v + Math.sin(a) * r.r };
  }
  const here = solid(d, [stretch(d, b, b)]), next = to && solid(d, [stretch(d, b, to)]); // (a hop, a leap: all of the way there)
  const i = next ? d.toys.findIndex((o, k) => { if (k === here.held) return false; const air = airTo(next, kindOf(o), o); return air < 0 && air < airTo(here, kindOf(o), o) - 0.01; }) : -1;
  const pause = i < 0 && to !== null && d.wait > 0 && d.wait < LEAST;
  if (i < 0 && !pause) {
    if (d.wait) { d.wait = 0; if (n.k === 'go') b.at = 0; } // (the walk begins with its first picture)
    if (d.bar && ++d.bar.off > FORGETS && (d.bar.off > 8 * FORGETS || Math.hypot(b.u - d.bar.at.u, b.v - d.bar.at.v) > girth(BODY * K * d.z))) d.bar = null;
    return null;
  }
  const bar = (d.bar ??= { toy: -1, at: { u: b.u, v: b.v }, n: 0, times: 0, off: 0 });
  if (!pause && bar.toy !== i) { bar.toy = i; b.startle = { u: d.toys[i].u, v: d.toys[i].v }; }
  bar.off = 0; d.wait++;
  if (!pause && (++bar.n > PATIENCE || i === b.fx.hold)) { giveWay(d); return 'off'; } // (the one he stalks stands still for him: no use waiting for that)
  const [clip, last] = b.pose === 'sit' ? ['gaze.m', false] : b.pose === 'stand' ? ['up', true] : ['crouch', true];
  show(b, clip as string, last ? d.len(clip as string) - 1 : d.wait % d.len('gaze.m'));
  return 'wait';
}
/** How long a robot may hold him up, steps, and how long he stands at the least once he has stopped; how much room he wants before he sets
 *  out again, floor units (at size 1); how long after it he has forgotten it, steps, once he is elsewhere. */
const PATIENCE = 12, LEAST = 4, GO_ON = 240, FORGETS = 36;
/** How long he waits out of sight for a place with room for him, steps (the beats `out` and `hop`, by this many times). */
const WAITS = 36;
/** It will not go, or cannot: he lets that way be. Hidden just now, he goes back in and comes out elsewhere. Else he sits down and looks at
 *  it, waves now and then, and thinks of something else; off his free ground (at a film's edge, on the ring) he steps back onto it first,
 *  and shut in there he sits where he is until the box takes him out of it. */
function giveWay(d: Den): void {
  // (on free ground and clear of the films, both: a few units short of a cell's middle an ear of his may still lie over one, and the mask
  // that hides it there comes off only where he is clear)
  const b = d.bear, bar = d.bar!, stands = (): boolean => free(d, b) && clearOf(d.round, by(d.z, { up: 165 * K, down: 4 * K, half: 40 * K }), b), ground = stands(), times = ++bar.times;
  d.wait = 0; bar.toy = -1; bar.at = { u: b.u, v: b.v };
  b.done.push('gave way');
  if (b.fx.mask && d.lair) { b.queue = [{ k: 'go', gait: 'cub', to: d.lair.p }, d.lair.out]; b.at = 0; d.claims = []; bar.n = 0; return; }
  if (times > (ground ? 1 : 3) && d.cool.box < 360) d.cool.box = 0; // (shut in: the box takes him out of it)
  if (!ground && (times > 3 || !door(d, b, 12))) { // (no ground of his near by: he is in under a film)
    const out = b.queue.findIndex((q) => q.k === 'out');
    if (b.fx.mask && out > 0) { b.queue = b.queue.slice(out); b.at = 0; bar.n = 0; return; } // (hidden there: he comes out elsewhere, as he was about to)
    calm(d);
  }
  const q = new Script(d, b.pose, { u: b.u, v: b.v }), back = stands() ? null : door(d, b, 12), open = back && !blocks(d, b, back);
  const home = (): void => { if (back) q.go(q.pose === 'four' ? 'cub' : 'waddle', [back], false).fx({ mask: null }); else q.fx({ mask: null }); };
  if (open || !back) home();
  q.to('sit').beats.push({ k: 'watch', n: 16 + Math.floor(d.rand() * 16) });
  if (!d.hailed && d.last !== 'wave' && d.ready('wave') && d.rand() < 0.4) { q.play('wave'); d.hailed = true; }
  if (back && !open) { home(); q.to('sit'); }
  take(b, q, ground ? 'rest' : b.act);
}
/** Does a robot stand in this stretch of his, nearer to it than to where he is? */
const blocks = (d: Den, a: P, to: P): boolean => { const w = nearestToy(d, [stretch(d, a, to)]); return w.air < 0 && w.air < nearestToy(d).air - 0.01; };

/** One step of one beat; true when it is over. */
function beat(d: Den, s: BearSenses, n: Exclude<Beat, { k: 'set' }>): boolean {
  const b = d.bear, at = b.at++;
  switch (n.k) {
    case 'play': {
      const len = d.len(n.clip), from = n.from ?? 0, last = (n.n ?? len - from) - 1;
      if (n.flip !== undefined) b.flip = n.flip;
      show(b, n.clip, (from + at) % len);
      n.each?.(b, at);
      if (at < last) return false;
      if (settle[n.clip]) b.pose = settle[n.clip];
      return true;
    }
    case 'go': {
      const du = n.to.u - b.u, dv = n.to.v - b.v, far = Math.hypot(du, dv), x = du - dv, back = du + dv < -1e-6 && n.gait !== 'creep';
      if (Math.abs(x) > 1e-6) b.flip = x < 0;
      b.pose = POSE[n.gait];
      const clip = n.gait + (back ? '.b' : ''), f = at % d.len(clip), stride = strideOf(d, n.gait, f);
      show(b, clip, f);
      if (far > stride) { b.u += (du / far) * stride; b.v += (dv / far) * stride; return false; }
      b.u = n.to.u; b.v = n.to.v;
      return n.gait !== 'bounce' || f > 8 || f < 3; // (he lands before he stops)
    }
    case 'ring': {
      const r = d.ring, turn = (PACE.tight * U * d.z) / r.r, a = n.from + Math.sign(n.to - n.from) * Math.min(Math.abs(n.to - n.from), turn * (at + 1));
      const p = { u: r.u + Math.cos(a) * r.r, v: r.v + Math.sin(a) * r.r }, du = p.u - b.u, dv = p.v - b.v;
      if (Math.abs(du - dv) > 1e-6) b.flip = du - dv < 0;
      show(b, du + dv < 0 ? 'tight.b' : 'tight', at % 10);
      b.u = p.u; b.v = p.v; b.pose = 'stand';
      return Math.abs(a - n.to) < 1e-9;
    }
    case 'leap': {
      const len = d.len('leap'), left = len - at;
      if (at === 0) b.flip = n.to.v > b.v;
      show(b, 'leap', at);
      b.u += (n.to.u - b.u) / left; b.v += (n.to.v - b.v) / left;
      return at >= len - 1;
    }
    case 'sink': {
      const t = Math.min(1, (at + 1) / n.n);
      b.sunk = Math.round(n.from + (n.to - n.from) * t * t * (3 - 2 * t));
      show(b, n.clip, ((n.frame ?? 0) + at % 12) % d.len(n.clip));
      return at >= n.n - 1;
    }
    case 'out': { // out of sight, he looks where there is room for him to come up
      if (at % 4) return false;
      const all = n.among.filter((e) => sees(d, s, e.p) > STAGE), ways = (e: Edge): Stretch[] => { const w = n.way(e); return w.map((p, i) => stretch(d, i ? w[i - 1] : p, p)); };
      const air = (o: Edge): number => nearestToy(d, ways(o)).air, clear = (o: Edge): boolean => air(o) > 0;
      // (none free for long: one out of the visitor's sight; none at all for very long: the one with the most room)
      const e = pick(d, all.filter(clear)) ?? (at > 4 * WAITS ? pick(d, n.among.filter(clear)) : undefined) ?? (at > 12 * WAITS ? [...n.among].sort((x, y) => air(y) - air(x))[0] : undefined);
      if (!e) return false;
      const p = n.way(e)[0], q = new Script(d, b.pose, p);
      n.then(q.set((x) => { x.u = p.u; x.v = p.v; }), e);
      b.queue.splice(1, b.queue.length - 1, ...q.beats);
      d.claims = [...ways(e), ...q.claims]; d.lair = { p, out: n };
      return true;
    }
    case 'rub': {
      const len = d.len(n.clip);
      show(b, n.clip, at < len ? at : n.loop + ((at - n.loop) % (len - n.loop)));
      if (at + 1 < n.least || (d.rub <= STILL && at + 1 < n.most)) return false;
      if (d.rub <= STILL && n.more) { const q = new Script(d, b.pose, { u: b.u, v: b.v }); n.more(q); b.queue.splice(1, b.queue.length - 1, ...q.beats); }
      return true;
    }
    case 'hop': { // gone: the box lands on the side he has been away from longest
      if (at % 4) return false;
      const to = pick(d, elsewhere(d, s, at > 4 * WAITS)) ?? (at > 8 * WAITS ? { p: { u: b.u, v: b.v }, side: sideOf(d, b) } : null); // (nowhere to go for long: here)
      if (!to) return false;
      b.u = to.p.u; b.v = to.p.v;
      d.sides = [...d.sides.slice(-7), to.side];
      const q = new Script(d, 'sit', to.p);
      q.here(WIDE.box).play('box.in');
      b.queue.splice(1, b.queue.length - 1, ...q.beats);
      d.claims = q.claims; b.done.push('landed');
      return true;
    }
    case 'watch': { // he looks after the nearest robot
      const w = toWorld(b.u, b.v), t = s.toys.map((o) => { const p = toWorld(o.u, o.v); return { x: p.x - w.x, f: Math.hypot(p.x - w.x, p.y - w.y) }; }).sort((x, y) => x.f - y.f)[0];
      const way = !t || t.f > 420 * K * d.z || Math.abs(t.x) < 24 * K * d.z ? 'm' : t.x > 0 ? 'r' : 'l';
      b.flip = false;
      show(b, `gaze.${way}`, at % d.len('gaze.m'));
      return at >= n.n;
    }
  }
}
