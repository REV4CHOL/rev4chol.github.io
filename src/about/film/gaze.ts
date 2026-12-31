/** HIS NINETEEN EYES, ALIVE (owner, 2026-12-30: "his eyes looking elsewhere around the universe, never at our train"; "he is a god beyond our
 *  comprehension"). Each eye looks about on its own at what stands in the sky and at the empty places between, blinks now and then, and is gone from a
 *  place before the train comes there; twice a lap all of them turn to one and the same thing, hold it, and part again.
 *
 *  Everything is worked out from the moment and from where the train is, nothing is remembered: the same moment is always the same picture. Between two
 *  of those common looks lies an ACT, planned at once: which looks follow each other, and where the lids shut because a dart would pass over the train.
 *  An iris stands on whole texels, and what an eye seems to look at is read off that very place: what is checked is what is painted. No DOM. */
import eyes from './his-eyes.json';
import { makePieces, type Pieces } from './life/pieces';
import { openRig } from './rig';
import { LAP_SECS, type V3 } from './story';

export interface Eye { at: V3; u: V3; v: V3; n: V3; rx: number; ry: number; lens: boolean; iris: number[]; name: string }
export const EYES = eyes as unknown as readonly Eye[];
/** where the train is at any moment, in the world's dots */
export type TrainAt = (t: number) => readonly number[];
type Dir = readonly number[];
export interface Rect { x: number; y: number; w: number; h: number }
export interface Gaze {
  /** its sheet, RGBA, and where each eye lies on it (its rows run upwards, as those of all his sheets) */
  readonly w: number; readonly h: number; readonly px: Uint8Array; readonly rects: readonly Rect[];
  /** The nineteen quads as he stands at rest, in the order of `EYES`; and a twentieth, which never changes: the grille and the lamps under the great lens
   *  of the metal head (baked with the eyes; it goes where that lens goes). */
  readonly pieces: Pieces;
  /** paints what has changed at `t` and says which eyes (the first time: all; the list is written over by the next call). With `calm` one still look, away
   *  from where `trainAt(0)` says the train stands */
  tick(t: number, trainAt: TrainAt, calm: boolean): readonly number[];
  /** what his head turns after: a unit direction in the world, slow, never within 60 degrees of the train */
  follow(t: number, trainAt: TrainAt): V3;
}

const RAD = Math.PI / 180, clamp = (v: number, a = 0, b = 1): number => Math.min(b, Math.max(a, v)), smooth = (p: number): number => p * p * (3 - 2 * p);
const dot = (a: Dir, b: Dir): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
/** a number 0..1 that belongs to three whole ones */
export function hash(a: number, b = 0, c = 0): number {
  let h = Math.imul(a + 0x3c6ef35f, 0x5bd1e995) ^ Math.imul(b + 0x1f83d9ab, 0x2545f491) ^ Math.imul(c + 0x5be0cd19, 0x27d4eb2f);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d); h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
}

/* ---------------------------------------------------------------- an eye, and what it seems to look at */
/** texels a dot, as he is painted; pictures a second of a dart or a blink */
const RES = 1.5, FPS = 24;
/** An iris at the end of its way looks this far off the eye's own line, degrees; how long that way is, in parts of the eye (the lids cut it above and
 *  below: a look up has to be read from far away). */
const RIM = 40, WAY = 0.42, WAY_UP = 0.56, WAY_LENS = 0.32;
/** the way in texels, across and up; how heavy it is, 0 the smallest, 1 the greatest */
const ROOM = EYES.map((e) => ({ x: e.rx * (e.lens ? WAY_LENS : WAY) * RES, y: e.ry * (e.lens ? WAY_LENS : WAY_UP) * RES, big: clamp((e.rx - 14) / 34) }));
/** the direction so many degrees right and down of the way an eye faces */
function aside({ u, v, n }: Eye, a: number, b: number): V3 {
  const off = Math.hypot(a, b) || 1e-9, c = Math.cos(off * RAD), s = Math.sin(off * RAD) / off;
  return [n[0] * c + (u[0] * a + v[0] * b) * s, n[1] * c + (u[1] * a + v[1] * b) * s, n[2] * c + (u[2] * a + v[2] * b) * s];
}
/** what an iris standing `x`, `y` texels off the middle looks at */
const lookOf = (i: number, x: number, y: number): V3 => aside(EYES[i], (x / ROOM[i].x) * RIM, (y / ROOM[i].y) * RIM);
type Spot = readonly [x: number, y: number];
/** the texel an iris stands on for so many degrees right and down of the eye's middle: at the rim, if it is farther */
function spotAt(i: number, a: number, b: number): Spot {
  const k = Math.min(1, RIM / (Math.hypot(a, b) || 1)) / RIM;
  return [Math.round(a * k * ROOM[i].x), Math.round(b * k * ROOM[i].y)];
}
export function spotOf(i: number, to: Dir): Spot {
  const { u, v, n } = EYES[i], x = dot(to, u), y = dot(to, v), off = Math.acos(clamp(dot(to, n), -1, 1)) / RAD / (Math.hypot(x, y) || 1);
  return spotAt(i, x * off, y * off);
}
/** degrees between two places of an iris */
const apart = (i: number, a: Spot, b: Spot): number => Math.hypot((a[0] - b[0]) / ROOM[i].x, (a[1] - b[1]) / ROOM[i].y) * RIM;

/* ---------------------------------------------------------------- the lids */
/** how far an eye is open at each of five steps */
const OPEN = [0, 0.2, 0.46, 0.76, 1] as const, WIDE = 4;
/** a blink, a step a picture: a small eye's, a great one's, a lens's shutter */
const BLINKS = [[3, 1, 0, 0, 1, 2, 3], [3, 2, 1, 0, 0, 0, 1, 2, 3, 3], [3, 2, 1, 0, 0, 2, 3]] as const;
const blinkOf = (i: number): readonly number[] => BLINKS[EYES[i].lens ? 2 : ROOM[i].big > 0.6 ? 1 : 0];
/** A round of blinks, s: every eye has a place of its own in it, so that two seldom shut at once, and changes places with another every round. */
const ROUND = 8, TURNS = EYES.map((_, i) => i).sort((a, b) => hash(a, 71) - hash(b, 71)), TURN = EYES.map((_, i) => TURNS.indexOf(i));
function blinking(i: number, frame: number): number {
  const steps = blinkOf(i), now = Math.floor(frame / (ROUND * FPS));
  for (let k = now; k >= now - 1; k--) {
    const by = 1 + Math.floor(hash(k, 72) * 4), r = TURN[i], odd = Math.floor(r / by) % 2, to = odd ? r - by : r + by < EYES.length ? r + by : r;
    const n = frame - Math.round((k + (to + 0.3 * hash(i, k, 73)) / EYES.length) * ROUND * FPS);
    if (n >= 0) return n < steps.length ? steps[n] : WIDE;
  }
  return WIDE;
}

/* ---------------------------------------------------------------- the plan */
/** ALL OF THEM TURN TO ONE THING twice a lap, as he is seen best: the first time a little over a quarter of a minute after the film opens. Each time it may come `SLACK` s
 *  sooner or later; they turn within `TURNED` s of each other, and hold it `HOLD` s and up to `HOLD_MORE` longer. */
const EVERY = LAP_SECS / 2, FIRST = 6.2, SLACK = 3.4, TURNED = 0.42, THERE = 0.85, HOLD = 4, HOLD_MORE = 1.4, PARTS = 0.9;
/** His head is slower than his eyes: it is on its way so long before them and comes so long after them, s. Then an act begins. */
const HEAD_FROM = 1.2, HEAD_TO = 3.4, ACT_FROM = 3.6;
/** Degrees kept from the train: a look's (the freest there is, should none have so many), a dart's, or the lids shut over it; and his head's. The rule
 *  is 32: the rest is for what lies between two samples, and a common look, which is chosen before it is known how his head will turn. */
const FREE = 48, PASS = 45, HEAD_FREE = 64;
/** An iris in the middle of a painted eye looks at everybody, wherever they stand: while the train is before an eye, it looks this far to a side. */
const ASIDE = 17, BEFORE = Math.cos(82 * RAD);
/** the train's places are taken this often, from this long before the middle of an act's first common look */
const EACH = 4, LEAD = 5, SAMPLES = Math.ceil((EVERY + LEAD + SLACK + 10) * EACH);
/** whence the way to the train is seen: each eye, his face, the middle of the ring */
const HEAD = EYES.length, FACE = EYES[16], FACES = EYES.filter((e) => e.name.endsWith('head'));
const PLACES: readonly Dir[] = [...EYES.map((e) => e.at), [0, 1, 2].map((r) => FACES.reduce((s, e) => s + e.at[r], 0) / FACES.length), [-100, 206, 0]];

/** THE BLOCKS THAT CARRY HIS EYES turn (rig.ts), his head by up to 14 degrees, and the eyes on them turn along: a look is chosen by where the train is seen
 *  from an eye as it is carried, not as he stands at rest. */
const CARRIERS = [...new Set(EYES.map((e) => e.name))], CARRIER = EYES.map((e) => CARRIERS.indexOf(e.name));
/** From picture `s` on an eye goes to `x`, `y` in `d` pictures, its lids shut meanwhile or not; then it holds it, drifting by `dx`, `dy` until the next. */
interface Look { s: number; d: number; shut: boolean; x: number; y: number; dx: number; dy: number }
interface Moment { at: number; hold: number; to: Dir; from: number }
/** his head goes towards `to` from `s` to `e`, s */
interface Leg { s: number; e: number; to: Dir }
/** `ways`: as a slot's, but by each eye's own right, down and out as it is carried */
interface Act { looks: Look[][]; legs?: Leg[]; ways?: Float32Array }
interface Slot { from: number; first: readonly number[]; ways: Float32Array; moment?: Moment; act?: Act }

const between = (a: Dir, b: Dir, p: number): V3 => {
  const w = Math.acos(clamp(dot(a, b), -0.9999, 1)), s = Math.sin(w), k = w < 1e-3 ? 1 - p : Math.sin((1 - p) * w) / s, l = w < 1e-3 ? p : Math.sin(p * w) / s;
  const x = a[0] * k + b[0] * l, y = a[1] * k + b[1] * l, z = a[2] * k + b[2] * l, q = Math.hypot(x, y, z) || 1;
  return [x / q, y / q, z / q];
};
const softly = (p: number): number => p * p * p * (p * (p * 6 - 15) + 10);
/** the way of a dart, 0..1: a small eye's is quick; a great one's starts slowly and ends softly; a lens goes straight, a little too far, and settles */
function dart(i: number, p: number): number {
  if (EYES[i].lens) return p < 0.7 ? (p / 0.7) * 1.06 : 1 + 0.06 * (1 - smooth((p - 0.7) / 0.3));
  return ROOM[i].big > 0.4 ? 1 - (1 - smooth(p)) ** 1.7 : smooth(p);
}
/** the iris on its way from one place to another, `n` pictures after it began */
function passing(i: number, a: Spot, b: Spot, n: number, d: number): Spot {
  const p = dart(i, (n + 1) / (d + 1));
  return [Math.round(a[0] + (b[0] - a[0]) * p), Math.round(a[1] + (b[1] - a[1]) * p)];
}
const endOf = (l: Look): Spot => [l.x + l.dx, l.y + l.dy];

class Plan {
  private readonly slots = new Map<number, Slot>();
  private readonly rig = openRig(CARRIERS, CARRIERS.map(() => [0, 0, 0]));
  constructor(private readonly things: readonly Dir[], private trainAt: TrainAt) {}

  /** The train's way is asked for again and again by a function that may be another one each time: the plan holds as long as it says the same. */
  use(trainAt: TrainAt): void {
    this.trainAt = trainAt;
    for (const { from, first } of this.slots.values()) {
      const p = trainAt(from);
      if (Math.abs(p[0] - first[0]) + Math.abs(p[1] - first[1]) + Math.abs(p[2] - first[2]) > 0.01) { this.slots.clear(); return; }
    }
  }
  private slot(m: number): Slot {
    let s = this.slots.get(m);
    if (s) return s;
    // (what was, what is, what comes and the one that is planned next: with three, the first and the last put each other out at every new act)
    for (const k of this.slots.keys()) if (Math.abs(k - m) > 3) this.slots.delete(k);
    const from = FIRST + m * EVERY - LEAD, ways = new Float32Array(PLACES.length * SAMPLES * 3), first = [...this.trainAt(from)];
    for (let q = 0; q < SAMPLES; q++) {
      const p = this.trainAt(from + q / EACH);
      PLACES.forEach((at, w) => {
        const x = p[0] - at[0], y = p[1] - at[1], z = p[2] - at[2], l = Math.hypot(x, y, z) || 1, o = (w * SAMPLES + q) * 3;
        ways[o] = x / l; ways[o + 1] = y / l; ways[o + 2] = z / l;
      });
    }
    this.slots.set(m, (s = { from, first, ways }));
    return s;
  }
  /** the least angle between a direction and the way to the train from place `w`, from `a` to `b` s: its cosine */
  private near(s: Slot, w: number, d: Dir, a: number, b: number, ways = s.ways): number {
    const q0 = clamp(Math.floor((a - s.from) * EACH), 0, SAMPLES - 1), q1 = clamp(Math.ceil((b - s.from) * EACH), 0, SAMPLES - 1), o = w * SAMPLES;
    let most = -1;
    for (let q = (o + q0) * 3; q <= (o + q1) * 3; q += 3) { const c = d[0] * ways[q] + d[1] * ways[q + 1] + d[2] * ways[q + 2]; if (c > most) most = c; }
    return most;
  }

  /** the m-th common look: the first of its times and things that is free of the train for every eye, or the best there is */
  private moment(m: number): Moment {
    const s = this.slot(m);
    if (s.moment) return s.moment;
    // (only what lies before all of them; should there be no such thing, a place in the sky over his face)
    const all = this.things.filter((d) => EYES.every((e) => dot(d, e.n) > 0.12)), of = all.length ? all : [aside(FACE, 0, -45)];
    const hold = HOLD + HOLD_MORE * hash(m, 11), time = Math.floor(hash(m, 12) * 9), thing = Math.floor(hash(m, 13) * of.length);
    const free = Math.cos(FREE * RAD), more = free - Math.cos(HEAD_FREE * RAD);
    let best: Moment | null = null, least = 2;
    for (let q = 0; q < 9 * of.length; q++) {
      const at = Math.round((s.from + LEAD + (((q + time) % 9) / 4 - 1) * SLACK) * FPS), a = at / FPS, b = a + THERE + hold + PARTS + 0.25;
      const to = of[(Math.floor(q / 9) + thing) % of.length];
      let worst = Math.max(this.near(s, HEAD, to, a, b), this.near(s, HEAD + 1, to, a, b)) + more;
      for (let i = 0; i < EYES.length && worst < least; i++) worst = Math.max(worst, this.near(s, i, lookOf(i, ...spotOf(i, to)), a, b));
      if (worst < least) { least = worst; best = { at, hold, to, from: Math.floor(hash(m, 14) * EYES.length) }; }
      if (least < free) break;
    }
    return (s.moment = best!);
  }
  /** when eye `i` turns to it: it spreads over him from one of them */
  private turns(k: Moment, i: number): number {
    const a = EYES[k.from].at, far = (e: Eye): number => Math.hypot(e.at[0] - a[0], e.at[1] - a[1], e.at[2] - a[2]);
    return k.at + Math.round((TURNED * FPS * far(EYES[i])) / Math.max(...EYES.map(far)));
  }

  /** A look for eye `i`: the first that is free of the train (`near` gives the cosine for a place of the iris), differs from the one before and after and is
   *  not the middle while the train is before the eye; else the freest. `mind` is what his head follows: near to it every second look falls. */
  private choose(i: number, seed: number, near: (at: Spot) => number, facing: boolean, before: Spot | null, after: Spot | null, mind: Dir | null): Spot {
    const { n } = EYES[i], free = Math.cos(FREE * RAD);
    let best: Spot = [0, 0], least = 2;
    const other = (at: Spot): number => Math.min(before ? apart(i, at, before) : 99, after ? apart(i, at, after) : 99);
    for (let q = mind && hash(i, seed, 21) < 0.5 ? -1 : 0; q < 14; q++) {
      const h = hash(i * 31 + q, seed, 22), g = hash(i * 31 + q, seed, 23), turn = g * 2 * Math.PI;
      let at: Spot;
      if (q < 0) {
        const w = spotOf(i, mind!), k = 9 * hash(i, seed, 24);
        at = spotAt(i, (w[0] / ROOM[i].x) * RIM + k * Math.cos(turn), (w[1] / ROOM[i].y) * RIM + k * Math.sin(turn));
      } else if (h < 0.5 && this.things.length) {
        const d = this.things[Math.floor(g * this.things.length)];
        if (dot(d, n) < 0.05) continue;
        at = spotOf(i, d);
      } else { const r = 12 + 28 * Math.sqrt(hash(i * 31 + q, seed, 25)); at = spotAt(i, r * Math.cos(turn), r * Math.sin(turn)); }
      if (other(at) < 15 || (facing && apart(i, at, [0, 0]) < ASIDE)) continue;
      const c = near(at);
      if (c < free) return at;
      if (c < least) { least = c; best = at; }
    }
    for (let q = 0; q < 16; q++) {
      const at = spotAt(i, RIM * Math.cos((q * Math.PI) / 8), RIM * Math.sin((q * Math.PI) / 8)), c = near(at) + (other(at) < 12 ? 0.5 : 0);
      if (c < least) { least = c; best = at; }
    }
    return best;
  }
  /** the way to a look: how long it takes, and whether the lids shut over it because it passes the train */
  private go(slot: Slot, ways: Float32Array, i: number, s: number, a: Spot, b: Spot, quick = false): Pick<Look, 's' | 'd' | 'shut'> {
    const secs = (0.09 + 0.3 * ROOM[i].big) * (0.75 + (0.45 * apart(i, a, b)) / RIM), d = Math.max(3, Math.round(Math.min(secs, quick ? 0.4 : 0.5) * FPS));
    for (let n = 0; n < d; n++) {
      const t = (s + n) / FPS;
      if (this.near(slot, i, lookOf(i, ...passing(i, a, b, n, d)), t, t, ways) > Math.cos(PASS * RAD)) return { s, d: blinkOf(i).length, shut: true };
    }
    return { s, d, shut: false };
  }

  /** a leg's nearest to the train, seen from his face and from the middle of the ring, until `until`: a cosine; it stops asking beyond `enough` */
  private legNear(slot: Slot, a: Dir, b: Dir, s: number, e: number, until: number, enough: number): number {
    let c = -1;
    for (let t = s; t < until && c < enough; t += 1 / EACH) {
      const d = between(a, b, softly(clamp((t - s) / (e - s))));
      c = Math.max(c, this.near(slot, HEAD, d, t, t + 1 / EACH), this.near(slot, HEAD + 1, d, t, t + 1 / EACH));
    }
    return c;
  }
  /** Where his head turns between two common looks: a few slow ways, each free of the train from end to end. (While it passes before him he looks up.) */
  private legs(m: number): Leg[] {
    const slot = this.slot(m), act = this.act(m), free = Math.cos(HEAD_FREE * RAD);
    if (act.legs) return act.legs;
    const a = this.moment(m), b = this.moment(m + 1), from = a.at / FPS + THERE + a.hold, to = b.at / FPS - HEAD_FROM;
    const n = Math.max(1, Math.round((to - from) / 7)), each = (to - from) / n, begin: Leg = { s: a.at / FPS - HEAD_FROM, e: a.at / FPS + HEAD_TO, to: a.to };
    let best: Leg[] = [begin], least = 2;
    for (let go = 0; go < 16 && least > free; go++) {
      const legs = [begin];
      let all = -1;
      for (let k = 0; k <= n && all < least; k++) {
        const s = from + k * each, e = s + (k < n ? Math.min(5.8, each - 0.5) : HEAD_FROM + HEAD_TO), was = legs[k].to;
        let mine = b.to, mark = 2;
        if (k === n) mark = this.legNear(slot, was, mine, s, e, s + HEAD_FROM + THERE + b.hold + 0.5, least);
        else for (let q = 0; q < 14 && mark > free; q++) {
          const seed = go * 1000 + k * 20 + q, thing = this.things[Math.floor(hash(m, seed, 33) * this.things.length)];
          const d = q < 4 && thing && dot(thing, FACE.n) > 0.35 ? thing : aside(FACE, 100 * hash(m, seed, 31) - 50, 76 * hash(m, seed, 32) - 74);
          // (never far at once: he is heavy)
          if (dot(d, was) > 0.985 || dot(d, was) < 0.64 || (k === n - 1 && dot(d, b.to) < 0.64)) continue;
          const c = this.legNear(slot, was, d, s, e, s + each, mark);
          if (c < mark) { mark = c; mine = d; }
        }
        legs.push({ s, e, to: mine }); all = Math.max(all, mark);
      }
      if (all < least) { least = all; best = legs; }
    }
    return (act.legs = best);
  }
  private headAt(legs: readonly Leg[], t: number): V3 {
    let k = legs.length - 1;
    while (k > 0 && legs[k].s > t) k--;
    const l = legs[k];
    return k ? between(legs[k - 1].to, l.to, softly(clamp((t - l.s) / (l.e - l.s)))) : (l.to as V3);
  }

  /** the way from eye `i`, as his body now carries it, to a place, told as if he stood at rest: that is how the looks are told */
  private carried(i: number, [x, y, z]: Dir, to: Float32Array, o: number): void {
    const m = this.rig.moves[CARRIER[i]], [a, b, c] = EYES[i].at;
    const dx = x - (m[0] * a + m[1] * b + m[2] * c + m[3]), dy = y - (m[4] * a + m[5] * b + m[6] * c + m[7]);
    const dz = z - (m[8] * a + m[9] * b + m[10] * c + m[11]), l = Math.hypot(dx, dy, dz) || 1;
    for (let r = 0; r < 3; r++) to[o + r] = (m[r] * dx + m[4 + r] * dy + m[8 + r] * dz) / l;
  }
  private ways(m: number): Float32Array {
    const act = this.act(m), { from } = this.slot(m), legs = this.legs(m);
    if (act.ways) return act.ways;
    const ways = new Float32Array(EYES.length * SAMPLES * 3), head = (t: number): V3 => this.headAt(legs, t);
    for (let q = 0; q < SAMPLES; q++) {
      const t = from + q / EACH, p = this.trainAt(t);
      this.rig.pose(t, head, false);
      for (let i = 0; i < EYES.length; i++) this.carried(i, p, ways, (i * SAMPLES + q) * 3);
    }
    return (act.ways = ways);
  }
  private act(m: number): Act { return (this.slot(m).act ??= { looks: [] }); }
  private looks(m: number, i: number): Look[] {
    const { looks } = this.act(m);
    if (looks[i]) return looks[i];
    const slot = this.slot(m), a = this.moment(m), b = this.moment(m + 1), legs = this.legs(m), ways = this.ways(m), { big, x: rx, y: ry } = ROOM[i];
    const first = spotOf(i, a.to), last = spotOf(i, b.to), end = this.turns(b, i);
    const list: Look[] = [{ s: a.at, d: 0, shut: false, x: first[0], y: first[1], dx: 0, dy: 0 }];
    let s = a.at + Math.round((THERE + a.hold + PARTS * hash(i, m, 41)) * FPS);
    for (let k = 0; s < end; k++) {
      // (a small eye is quick, a great one slow; what is left at the end is one look more, or half of it two)
      let n = Math.round((1.4 + 0.9 * big + (2.9 + 0.4 * big) * hash(i, m, 100 + k)) * FPS);
      const left = end - s, seed = m * 64 + k;
      if (left - n < 1.5 * FPS) n = left > 6.2 * FPS ? Math.round(left / 2) : left;
      const t0 = s / FPS, was = endOf(list[k]);
      let at: Spot = first;
      for (;;) {
        const t1 = (s + n) / FPS + 0.3, near = (p: Spot): number => this.near(slot, i, lookOf(i, ...p), t0, t1, ways), facing = near([0, 0]) > BEFORE;
        at = this.choose(i, seed, near, facing, was, s + n >= end ? last : null, this.headAt(legs, (t0 + t1) / 2));
        // (no place is free for so long, the train is passing: a shorter look)
        if (n < 2.8 * FPS || near(at) < Math.cos(FREE * RAD)) break;
        n = Math.round(n / 2);
      }
      // (it is never quite still; where a texel is many degrees, it is)
      const w = hash(i, seed, 42) * 2 * Math.PI, far = 1.5 + 1.5 * hash(i, seed, 43), still = (r: number): number => (RIM / r > 3 ? 0 : (far * r) / RIM);
      const dx = Math.round(still(rx) * Math.cos(w)), dy = Math.round(still(ry) * Math.sin(w));
      list.push({ ...this.go(slot, ways, i, s, was, at), x: at[0], y: at[1], dx, dy });
      s += n;
    }
    list.push({ ...this.go(slot, ways, i, end, endOf(list[list.length - 1]), last, true), x: last[0], y: last[1], dx: 0, dy: 0 });
    return (looks[i] = list);
  }
  /** The act that comes is planned a little at a time, in pictures that paint nothing: no picture has to wait for all of it. */
  ahead(frame: number): void {
    const m = this.actAt(frame) + 1, { act } = this.slot(m);
    if (!act?.legs) { this.legs(m); return; }
    if (!act.ways) { this.ways(m); return; }
    for (let i = 0; i < EYES.length; i++) if (!act.looks[i]) { this.looks(m, i); return; }
  }
  private actAt(frame: number): number {
    const m = Math.round((frame / FPS - FIRST) / EVERY);
    return frame < this.moment(m).at + ACT_FROM * FPS ? m - 1 : m;
  }

  /** eye `i` at a picture: where its iris stands and how far it is open, written into `to` */
  eye(i: number, frame: number, to: Int16Array): void {
    const list = this.looks(this.actAt(frame), i);
    let k = list.length - 1;
    while (k > 0 && list[k].s > frame) k--;
    const l = list[k], n = frame - l.s;
    let x = l.x, y = l.y, open = WIDE;
    if (n < l.d) {
      const was = endOf(list[k - 1]);
      if (l.shut) { const steps = blinkOf(i); open = steps[n]; if (n < steps.indexOf(0)) [x, y] = was; } else [x, y] = passing(i, was, [x, y], n, l.d);
    } else if (l.dx || l.dy) { const p = (n - l.d) / Math.max(1, list[k + 1].s - l.s - l.d); x += Math.round(l.dx * p); y += Math.round(l.dy * p); }
    to[0] = x; to[1] = y; to[2] = Math.min(open, blinking(i, frame));
  }
  head(t: number): V3 { return this.headAt(this.legs(this.actAt(Math.floor(t * FPS))), t); }

  /** the looks of a house without motion: open, and away from where the train stands, his head as it is then */
  still(train: Dir): Spot[] {
    const to = new Float32Array(3);
    this.rig.pose(0, (t) => this.head(t), true);
    return EYES.map((e, i) => {
      this.carried(i, train, to, 0);
      const way = [...to];
      return this.choose(i, 5, (p) => dot(lookOf(i, ...p), way), dot(e.n, way) > BEFORE, null, null, null);
    });
  }
}

/* ---------------------------------------------------------------- the painting: his own way of drawing them, a texel at a time */
const ink = (r: number, g: number, b: number): number => ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0;
const inkOf = (c: number): number => ink((c >> 16) & 255, (c >> 8) & 255, c & 255);
const LINE = ink(6, 6, 6), WHITE = ink(241, 235, 255), SHADE = ink(183, 156, 255), SPARK = ink(255, 255, 255);
const RING = ink(217, 203, 255), RING_IN = ink(81, 71, 176), WELL = ink(10, 10, 20), GLASS = ink(28, 26, 90);
/** the lids: the violet dark of his own blocks, the upper one a little lighter, a line of light along its edge; a shutter's six blades */
const LID = ink(38, 34, 104), LID_LOW = ink(26, 23, 74), LID_EDGE = ink(118, 101, 214), BLADES = [ink(40, 36, 108), ink(26, 23, 74), ink(33, 30, 92)] as const;
/** half as wide as the opening is at height `y`, its lids `ry` high; below nought where it is shut */
const halfAt = (rx: number, ry: number, y: number): number => (Math.abs(y) < ry ? rx * (1 - (Math.abs(y) / ry) ** 1.35) ** (1 / 1.7) : -1);
/** the glass of a lens: what the iris never leaves */
const PANE = 0.9;

/** what of an eye never changes: everything but the iris, where its opening begins and ends in each row, and the iris by itself */
interface Kit { w: number; h: number; base: Uint32Array; from: Int16Array; to: Int16Array; iris: Uint32Array; ix: number; iy: number; iw: number; ih: number }
function kitOf(e: Eye): Kit {
  const w = Math.ceil((e.rx + 4) * 2 * RES), h = Math.ceil((e.ry + 4) * 2 * RES), base = new Uint32Array(w * h);
  const from = new Int16Array(h).fill(w), to = new Int16Array(h);
  const X = (i: number): number => (i + 0.5) / RES - e.rx - 4, Y = (j: number): number => (j + 0.5) / RES - e.ry - 4;
  /** whether a texel lies in the eye's shape, `g` dots larger: a circle for a lens, else an almond (its powers are taken once a row and once a column) */
  const shape = (g: number): ((i: number, j: number) => boolean) => {
    const across = Float64Array.from({ length: w }, (_, i) => (Math.abs(X(i)) / (e.rx + g)) ** (e.lens ? 2 : 1.7));
    const down = Float64Array.from({ length: h }, (_, j) => (Math.abs(Y(j)) / (e.ry + g)) ** (e.lens ? 2 : 1.35));
    return (i, j) => across[i] + down[j] <= 1;
  };
  const line = shape(2.6), eye = shape(0), ring = shape(1.9), within = shape(0.4);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const x = X(i), y = Y(j);
    let c = line(i, j) ? LINE : 0;
    if (e.lens && ring(i, j)) c = within(i, j) ? RING_IN : RING;
    if (eye(i, j)) {
      c = !e.lens ? (y < -e.ry * 0.3 ? SHADE : WHITE) : Math.hypot(x - 0.07 * e.rx, y - 0.1 * e.ry) <= e.rx * 0.88 ? GLASS : WELL;
      if (!e.lens || Math.hypot(x, y) <= e.rx * PANE) { from[j] = Math.min(from[j], i); to[j] = i + 1; }
    }
    base[j * w + i] = c;
  }
  const r = e.lens ? e.rx * 0.72 : Math.min(e.rx * 0.62, e.ry * 0.88), I = e.iris.map(inkOf), g = Math.max(0.8, r * 0.16);
  const ix = Math.floor((e.rx + 4 - r) * RES) - 1, iy = Math.floor((e.ry + 4 - r) * RES) - 1, iw = w - 2 * ix, ih = h - 2 * iy, iris = new Uint32Array(iw * ih);
  for (let j = 0; j < ih; j++) for (let i = 0; i < iw; i++) {
    const x = X(i + ix), y = Y(j + iy), d = Math.hypot(x, y);
    if (d > r) continue;
    let c = I[1];
    if (d > r - Math.max(0.9, r * 0.14)) c = I[0];
    if (d < r * 0.7) c = y > r * 0.2 ? I[3] : I[2];
    if (d > r * 0.5 && d < r * 0.84 && Math.floor(((Math.atan2(y, x) + Math.PI) / (2 * Math.PI)) * 16) % 2 === 0) c = I[1];
    if (e.lens ? d <= r * 0.38 : Math.abs(x) / (r * 0.24 + 0.5) + Math.abs(y) / (r * 0.66 + 0.5) <= 1.12) c = LINE;
    if (Math.abs(x + r * 0.36) <= g && Math.abs(y + r * 0.4) <= g) c = SPARK;
    iris[j * iw + i] = c;
  }
  return { w, h, base, from, to, iris, ix, iy, iw, ih };
}

/** which way the six blades of a shutter look, written over for each picture */
const WAYS = new Float64Array(12);
/** paints an eye at `at` of the sheet: its iris `x`, `y` texels off the middle, its lids at a step of `OPEN` */
function paint(e: Eye, k: Kit, out: Uint32Array, wide: number, at: Rect, x: number, y: number, step: number): void {
  const { w, h, base, iris, ix, iy, iw, ih } = k, open = OPEN[step], high = e.ry * open, shut = step < WIDE;
  if (shut && e.lens) for (let q = 0; q < 6; q++) { const a = (1 - open) * 0.9 + (q * Math.PI) / 3; WAYS[q * 2] = Math.cos(a); WAYS[q * 2 + 1] = Math.sin(a); }
  for (let j = 0; j < h; j++) {
    const row = (at.y + h - 1 - j) * wide + at.x, own = j * w, Y = (j + 0.5) / RES - e.ry - 4;
    for (let i = 0; i < w; i++) out[row + i] = base[own + i];
    let a = k.from[j], b = k.to[j];
    if (a >= b) continue;
    if (shut && !e.lens) {
      // the lids: their skin, the line of light and the dark line along their edge, and what is still open between them
      const lit = halfAt(e.rx + 3.4, high + 3.2, Y), dark = halfAt(e.rx + 1.6, high + 1.5, Y), half = halfAt(e.rx, high, Y), upper = Y < 0;
      for (let i = a; i < b; i++) {
        const X = Math.abs((i + 0.5) / RES - e.rx - 4);
        out[row + i] = X <= half ? (Y < -high * 0.3 ? SHADE : WHITE) : X <= dark ? LINE : upper && X <= lit ? LID_EDGE : upper ? LID : LID_LOW;
      }
      const middle = (e.rx + 4) * RES - 0.5;
      b = half < 0 ? a : Math.min(b, Math.floor(middle + half * RES) + 1); a = Math.max(a, Math.ceil(middle - half * RES));
    }
    const v = j - y - iy;
    if (v >= 0 && v < ih && step > 0) {
      for (let i = Math.max(a, ix + x), to = Math.min(b, ix + x + iw); i < to; i++) { const c = iris[v * iw + i - x - ix]; if (c) out[row + i] = c; }
    }
    if (shut && e.lens) for (let i = a; i < b; i++) {
      // a shutter: six blades that turn as they close
      const X = (i + 0.5) / RES - e.rx - 4;
      let most = -1, next = -1, n = 0;
      for (let q = 0; q < 6; q++) {
        const c = X * WAYS[q * 2] + Y * WAYS[q * 2 + 1];
        if (c > most) { next = most; most = c; n = q; } else if (c > next) next = c;
      }
      const edge = most - e.rx * PANE * open;
      if (edge > 0) out[row + i] = edge < 1.2 || most - next < 0.7 ? RING_IN : BLADES[n % 3];
    }
  }
}

/* ---------------------------------------------------------------- the whole */
/** (as wide as leaves the least of it empty) */
const WIDE_SHEET = 428, GRILLE = EYES.length;
/** the great ones first, row by row */
function layOut(): { rects: Rect[]; h: number } {
  const size = [...EYES.map((e) => [Math.ceil((e.rx + 4) * 2 * RES), Math.ceil((e.ry + 4) * 2 * RES)]), [120, 90]], rects: Rect[] = [];
  let x = 0, y = 0, high = 0;
  for (const i of size.map((_, n) => n).sort((a, b) => size[b][1] - size[a][1] || a - b)) {
    const [w, h] = size[i];
    if (x + w > WIDE_SHEET) { x = 0; y += high; high = 0; }
    rects[i] = { x, y, w, h }; x += w; high = Math.max(high, h);
  }
  return { rects, h: y + high };
}
/** five lamps, the middle one out, and four slits over them, as they were baked */
function paintGrille(out: Uint32Array, at: Rect): void {
  const LAMP = ink(200, 255, 0), DEAD = ink(79, 102, 0), FRAME = ink(6, 6, 10);
  for (let j = 0; j < at.h; j++) for (let i = 0; i < at.w; i++) {
    const x = (i + 0.5 - 60) / 0.7, y = (j + 0.5) / 1.4 + 50;
    let c = 0;
    for (let q = 0; q < 5; q++) {
      const far = Math.abs(x + 44 - q * 22), up = Math.abs(y - 92);
      if (far < 7.4 && up < 12) c = far < 4.4 && up < 8.6 ? (q === 2 ? DEAD : LAMP) : FRAME;
    }
    if (Math.abs(x) < 34 && Math.abs(y - 63) < 8 && Math.floor((y + 200) / 3.6) % 2 === 0) c = RING_IN;
    out[(at.y + at.h - 1 - j) * WIDE_SHEET + at.x + i] = c;
  }
}
/** his eyes as the engine draws everything: a corner low on the left, then round; 0.35 dots before the block they are painted on */
function quadsOf(rects: readonly Rect[]): Pieces {
  const p = makePieces(rects.length);
  rects.forEach(({ x, y, w, h }, q) => {
    // (the grille hangs under the great lens: so many dots right and down of its middle, its texels 1 dot wide and half a dot high)
    const e = EYES[q] ?? FACE, [a, b, right, down] = q < GRILLE ? [w / 2 / RES, h / 2 / RES, 0, 0] : [60, 22.5, -1.4, 68];
    [[-a, b, x, y], [a, b, x + w, y], [a, -b, x + w, y + h], [-a, -b, x, y + h]].forEach(([to, under, s, t], c) => {
      const v = q * 4 + c;
      for (let r = 0; r < 3; r++) {
        p.P[v * 3 + r] = e.at[r] + e.u[r] * (right + to) + e.v[r] * (down + under) + e.n[r] * 0.35;
        p.N[v * 4 + r] = Math.round(e.n[r] * 127);
      }
      p.T[v * 2] = s + (s > x ? -0.001 : 0.001); p.T[v * 2 + 1] = t + (t > y ? -0.001 : 0.001);
      p.B[v * 2] = 1; p.B[v * 2 + 1] = 5090;
    });
  });
  p.quads = rects.length;
  return p;
}

/** `things`: unit directions in the world of what stands in the sky */
export function openGaze(things: readonly Dir[]): Gaze {
  const { rects, h } = layOut(), px = new Uint8Array(WIDE_SHEET * h * 4), out = new Uint32Array(px.buffer), kits = EYES.map(kitOf);
  const news: number[] = [], now = new Int16Array(3);
  /** what is on the sheet, an eye a number */
  const on = new Int32Array(EYES.length).fill(-1);
  let plan: Plan | null = null, last = NaN, stood: readonly number[] | null = null;
  const put = (i: number, x: number, y: number, step: number): void => {
    const key = ((x + 128) << 12) | ((y + 128) << 4) | step;
    if (on[i] === key) return;
    on[i] = key; news.push(i);
    paint(EYES[i], kits[i], out, WIDE_SHEET, rects[i], x, y, step);
  };
  paintGrille(out, rects[GRILLE]);
  const planned = (trainAt: TrainAt): Plan => { plan?.use(trainAt); return (plan ??= new Plan(things, trainAt)); };
  return {
    w: WIDE_SHEET, h, px, rects, pieces: quadsOf(rects),
    tick(t, trainAt, calm) {
      news.length = 0;
      if (calm) {
        const p = trainAt(0);
        if (stood && last === -1 && p[0] === stood[0] && p[1] === stood[1] && p[2] === stood[2]) return news;
        stood = [p[0], p[1], p[2]]; last = -1;
        planned(trainAt).still(stood).forEach((at, i) => put(i, at[0], at[1], WIDE));
        return news;
      }
      const frame = Math.floor(t * FPS + 1e-6);
      if (frame === last) return news;
      const s = planned(trainAt);
      last = frame;
      for (let i = 0; i < EYES.length; i++) { s.eye(i, frame, now); put(i, now[0], now[1], now[2]); }
      if (!news.length) s.ahead(frame);
      return news;
    },
    follow: (t, trainAt) => planned(trainAt).head(t),
  };
}

let asked: { things: readonly Dir[]; plan: Plan } | null = null;
/** For the tests: what eye `i` seems to look at in the picture of `t`, by where its iris stands on it, and how far it is open. (Told as he stands at rest,
 *  as the quads are: what carries the eye turns its look too.) */
export function looks(i: number, t: number, trainAt: TrainAt, things: readonly Dir[]): { dir: V3; open: number } {
  const frame = Math.floor(t * FPS + 1e-6), now = new Int16Array(3);
  if (asked?.things === things) asked.plan.use(trainAt); else asked = { things, plan: new Plan(things, trainAt) };
  asked.plan.eye(i, frame, now);
  const d = lookOf(i, now[0], now[1]), l = Math.hypot(...d);
  return { dir: [d[0] / l, d[1] / l, d[2] / l], open: OPEN[now[2]] };
}
