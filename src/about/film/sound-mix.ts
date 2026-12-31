/** HOW THE FILM'S SOUND IS MIXED, as numbers: how loud each bed is for what the lens sees, when a wheel meets a joint, which move is
 *  heard and from where in its file, what comes by itself. Pure: no Web Audio and no DOM, so that all of it is tested
 *  (tests/about-film-sound.test.ts). sound-desk.ts plays what is said here. Where a thing stands and how far off it is, is sound-space.ts's; what is heard
 *  to the moment, sound-score.ts's.
 *  - One bed a place, never cut: they cross-fade under each other. In front of a room its own bed is up and the world outside goes
 *    dull and low; on the wide stops the wind, the universe, he and the hole lead.
 *  - IT BLOWS UP HERE (owner, 2026-12-30: "the sounds need to have ambiance of the wind too. I bet the wind up here is strong wind, since we are high
 *    up"): the wind is there wherever the lens is outside, gusts over it, more of both as the camera goes; before a room it is heard through the walls.
 *  - The words are read while it plays: everything here only ever turns a sound DOWN from the level its file is made for.
 *  - NOTHING LEAPS AT THE EAR AS THE SCENE CHANGES, AND THE TRAIN IS AS LOUD EVERYWHERE AS IN SCENE 3 (owner, 2026-12-31: "THE SFX when changing scenes are too loud and hurt my
 *    ears / THe train noise is loud too. In scenes like scene 3, the train noise is actually very ok, so we can benchmark on this"): a way was up to 11 dB over the scenes on either
 *    side of it, its own sound, the wind and the wheels all rising at once. */
import { FACTS_AT } from './facts-ride';
import { BEAT, type Heard } from './heard';
import { massAt } from './his-moves';
import type { Where } from './sound-space';
import { FLIGHT as FLIES, STORY } from './story';

/** The beds, by their files' names, in the order in which they are fetched after those of the stop on show. */
export const LOOPS = ['space', 'wind', 'gusts', 'hole', 'hole-deep', 'him', 'mass', 'train', 'city', 'house', 'r-grade', 'r-cut', 'r-hall', 'r-creative', 'r-technical', 'holo', 'aura'] as const;
export const CUES = ['go-short', 'go-long', 'go-in', 'go-out', 'land', 'knock-a', 'knock-b', 'press', 'fly', 'mosh', 'words', 'back', 'holo-on', 'pulse', 'pulse-near', 'heave', 'settle', 'grip', 'eclipse', 'gaze', 'surge', 'call',
  'line-fly', 'line-land', 'strike', 'bolt', 'ripple', 'leap', 'line-back'] as const;
export type Loop = (typeof LOOPS)[number];
export type Cue = (typeof CUES)[number];
const at = Object.fromEntries(LOOPS.map((n, i) => [n, i])) as Record<Loop, number>;
/** those that are outside the building: dull and low while the lens stands before a room */
export const OUTSIDE: ReadonlySet<Loop> = new Set<Loop>(['space', 'wind', 'gusts', 'hole-deep', 'train', 'city']);
/** WHAT BELONGS TO A PLACE, and is played into it. (The hole's own weight, `hole-deep`, is everywhere: it has no side.) The rest is the camera's: its ways,
 *  its landing, the words, the flight. */
export const STANDS: Readonly<Partial<Record<Loop | Cue, Where>>> = {
  him: 'him', mass: 'him', pulse: 'him', 'pulse-near': 'him', heave: 'him', settle: 'him', grip: 'him', eclipse: 'him', gaze: 'him',
  hole: 'hole', surge: 'hole',
  aura: 'line', 'line-fly': 'line', 'line-land': 'line', strike: 'line', bolt: 'line', ripple: 'line', leap: 'line', 'line-back': 'line',
  train: 'house', city: 'house', house: 'house', holo: 'house', 'holo-on': 'house', call: 'house', 'knock-a': 'house', 'knock-b': 'house',
};

/** WHAT CARRIES US, at the most: measured, so that train, city and wheels come to what they are in scene 3 wherever the lens is. */
const RIDE = { train: 0.42, city: 0.42, house: 0.55, knock: 0.36 } as const;
/** AND AS DULL AS THERE, NEARLY: before a room the walls take all over 520 Hz of train and city; in the open they never have more than this, Hz. */
export const RIDE_HZ = 1300;
/** While the camera travels all that stands somewhere steps back by this much: him, the hole, what carries us. */
export const TRAVELS = 0.42;

const clamp = (v: number, a = 0, b = 1): number => Math.min(b, Math.max(a, v));
const smooth = (v: number): number => { const t = clamp(v); return t * t * (3 - 2 * t); };

/* ---------------------------------------------------------------------------------------------------- the beds -- */

/** Which rooms each room bed belongs to (the building's own order), and the stop where it is heard. */
const ROOMS = [{ of: [0], stop: 2 }, { of: [3], stop: 3 }, { of: [5], stop: 4 }, { of: [6, 7, 8, 9], stop: 6 }, { of: [10, 11, 12, 13], stop: 7 }] as const;
const FIRST_ROOM = at['r-grade'];
/** 1 at a stop before a room, 0 at the wide ones */
const INDOORS: readonly number[] = STORY.map((_, i) => (ROOMS.some((r) => r.stop === i) ? 1 : 0));
/** The holograms that stand over the roof at each stop: the photo hums a little, the signal more. */
const HOLO: readonly number[] = STORY.map((s) => Math.max(0.34 * Math.min(1, s.face), 0.5 * Math.min(1, s.signal)));
export const LAST = STORY.length - 1;

/** How much the lens is before a room, by the place alone. Between two rooms it draws back a little. */
export function indoors(place: number): number {
  const p = clamp(place, 0, LAST), i = Math.min(LAST - 1, Math.floor(p)), t = p - i, a = INDOORS[i], b = INDOORS[i + 1];
  return a && b ? 1 - 0.4 * Math.sin(Math.PI * t) : a + (b - a) * smooth(t);
}
/** How much of a hologram there is: as its picture comes and goes (mixShots in story.ts), in the last third of a way and the first. */
export function holoAt(place: number): number {
  const p = clamp(place, 0, LAST), i = Math.min(LAST - 1, Math.floor(p)), t = p - i, a = HOLO[i], b = HOLO[i + 1];
  return a && b ? a + (b - a) * t : Math.max(a * (1 - smooth(t * 3)), b * smooth(t * 3 - 2));
}
/** THE FLIGHT TAKES EVERYTHING DOWN and leads alone: from the press on the world is drawn down, slowly at first, and goes on past us as it sinks; at TAKEN
 *  s, a little after the hole's ring, there is nothing left of it (sound-desk.ts lets the last of it go there by the sound's own clock). The flight's own river
 *  comes up as much as this goes down, so that the two together stand still. */
export const TAKEN = FLIES + 0.6;
export const ledBy = (flying: number): number => (flying < 0 ? 1 : 1 - smooth(flying / TAKEN));

export interface Mix {
  /** one a bed, in the order of LOOPS: how much of its own level (what stands somewhere has the rest from its place: sound-space.ts) */
  gain: Float32Array;
  /** how much the lens is before a room; where the world outside loses its brightness there, Hz; how much the flight has left of all of it */
  inside: number; outCut: number; led: number;
  /** how much of the wheels' knocks */
  knock: number;
  /** how much of what stands somewhere, for the camera's going */
  steps: number;
}
export const newMix = (): Mix => ({ gain: new Float32Array(LOOPS.length), inside: 0, outCut: 18000, led: 1, knock: 0, steps: 1 });
export const OPEN_HZ = 18000;
/** Hz between two ends, evenly to the ear */
const pitch = (lo: number, hi: number, t: number): number => lo * Math.pow(hi / lo, clamp(t));

/** Writes the mix for what is heard now. Nothing is made here: it is asked for 15 times a second. */
export function mixOf(h: Heard, m: Mix): Mix {
  const g = m.gain, near = clamp(h.house.near), close = clamp((near - 0.5) / 0.25), inside = Math.min(indoors(h.place), smooth(close)), led = ledBy(h.flying);
  const facing = clamp((h.hole.ahead + 1) / 2), high = clamp(1 - near * 1.4), rush = clamp(h.rush);
  g[at.space] = (0.62 + 0.38 * high) * (1 - 0.45 * inside);
  // (together with the wind no louder than the film was before they were made anew: the words are read over them)
  g[at.him] = 0.9; g[at.hole] = 0.56;
  g[at['hole-deep']] = (0.36 + 0.18 * facing) * (1 - 0.72 * inside);
  g[at.mass] = 0.75 * massAt(h.clock, h.turning);
  // (before a room the walls have the brightness of it, so there it may have more)
  const carries = (open: number, most: number, room: number): number => Math.min(open, most) * (1 - inside) + open * room * inside;
  g[at.train] = carries(0.3 + 0.7 * smooth(near * 1.5), RIDE.train, 0.65);
  g[at.wind] = (0.57 + 0.11 * high + 0.06 * rush) * (1 - 0.7 * inside);
  g[at.gusts] = (0.36 + 0.15 * high + 0.18 * rush) * (1 - 0.87 * inside);
  g[at.city] = carries(smooth(near * 1.9), RIDE.city, 0.4);
  g[at.house] = carries(smooth((near + 0.08) / 0.7), RIDE.house, 0.7);

  // a room is heard by its light against the others', and only close by: on the wide stops all of them are lit
  let all = 0;
  for (let i = 0; i < ROOMS.length; i++) all += lightOf(h.rooms, ROOMS[i].of);
  for (let i = 0; i < ROOMS.length; i++) {
    const own = lightOf(h.rooms, ROOMS[i].of), others = (all - own) / (ROOMS.length - 1);
    g[FIRST_ROOM + i] = clamp((own - others - 0.12) / 0.6) * smooth(close);
  }
  g[at.holo] = holoAt(h.place) * (h.flying < 0 ? 1 : 1 - smooth(h.flying * 3));
  g[at.aura] = auraAt(h);
  // (what stands somewhere is drawn down by its place)
  for (let i = 0; i < g.length; i++) if (!STANDS[LOOPS[i]]) g[i] *= led;

  m.inside = inside; m.led = led;
  m.outCut = pitch(OPEN_HZ, 520, inside);
  m.knock = carries(0.35 + 0.65 * smooth(near * 1.8), RIDE.knock, 0.45) * led;
  m.steps = 1 - (1 - TRAVELS) * smooth(rush);
  return m;
}
/** The letters' own field for as long as they stand: up as the first of them lands, gone as they go back; it breathes a little as the heat round them does
 *  (shaders.ts, uAuraT: 3.3 and 2.6). MOTION OFF: they stand, and it is still. */
export function auraAt(h: Heard): number {
  const { u, q } = h.facts;
  if (u < 0) return 0;
  return smooth((u - 1.2) / 1.6) * (1 - smooth(q * 2.5)) * (u > 900 ? 0.8 : 0.8 + 0.12 * Math.sin(h.clock * 3.3) + 0.08 * Math.sin(h.clock * 2.6));
}
function lightOf(rooms: readonly number[], of: readonly number[]): number {
  let l = 0;
  for (let i = 0; i < of.length; i++) l = Math.max(l, rooms[of[i]] ?? 0);
  return l;
}

/* ------------------------------------------------------------------------------------- what stands in memory -- */

/** SOUND UNPACKED IS FIFTY TIMES ITS FILE, so only what can be heard from here is held: a room's bed from the stop before it to the one
 *  after it, the holograms' hum where one stands, the signal from the stop before the last. `to` is where the camera goes. The flight's own
 *  three are held all the way (3.5 MB): a visitor may go straight to the signal and press before anything could be unpacked there. */
export const FLIGHT: readonly (Loop | Cue)[] = ['press', 'fly', 'mosh'];
export function heldAt(name: Loop | Cue, place: number, to: number): boolean {
  if (name === 'call') return Math.max(place, to) > LAST - 1.05;
  // (the letters' sounds, 10 MB, are held on the way to their scene and there, and go as the camera leaves it for the signal; those they come with stand
  //  ready from the stop before)
  if (STANDS[name] === 'line') return Math.round(to) === FACTS_AT || (place > FACTS_AT - (LINES.includes(name) ? 1.05 : 0.95) && place < FACTS_AT + 0.4);
  if (name === 'holo') { const p = clamp(place, 0, LAST); return HOLO[clamp(Math.round(to), 0, LAST)] > 0 || HOLO[Math.floor(p)] > 0 || HOLO[Math.ceil(p)] > 0; }
  const i = (at[name as Loop] ?? -1) - FIRST_ROOM;
  if (i < 0 || i >= ROOMS.length) return true;
  return round(ROOMS[i].stop, place, to);
}
/** from the stop before it to the one after (one the camera leaves behind it is not waited for) */
const round = (stop: number, place: number, to: number): boolean => { const off = stop - place; return stop === Math.round(to) || (Math.abs(off) < 1.05 && off * Math.sign(to - place) > -0.5); };
/** A tablet and a machine the site calls weak unpack one step coarser and go without these two; the weak one without his near layer too. */
export const SPARED: ReadonlySet<Loop | Cue> = new Set<Loop | Cue>(['city', 'house']), SPARED_WEAK: ReadonlySet<Loop | Cue> = new Set<Loop | Cue>(['pulse-near']);
const RATES = [12000, 16000, 24000, 32000, 48000] as const;
export const rateFor = (rate: number, coarse: boolean): number => (coarse ? RATES[Math.max(0, RATES.indexOf(rate as (typeof RATES)[number]) - 1)] : rate);

/** WHAT IS FETCHED, WHEN: nothing on a line or by a visitor that asks for little, nothing with the SOUND switch off, nothing in a tab
 *  nobody looks at; then the beds, those of this place first, and then the cues. */
export interface Asks { sfx: boolean; hidden: boolean; saves: boolean }
export const mayLoad = (a: Asks): boolean => a.sfx && !a.hidden && !a.saves;
const ALL: readonly (Loop | Cue)[] = [...LOOPS, ...CUES];
/** the first of the letters' sounds: they set out as the camera arrives, so these are unpacked on the way there too */
export const LINES: readonly (Loop | Cue)[] = ['line-fly', 'line-land', 'bolt', 'aura', 'strike'];
/** The next file that is wanted here and `has` not come, or null. At the signal the flight's own come before all: the press may be next
 *  (Back from CONTACT opens the film there); before the hole the letters' come first: they set out as the camera arrives. */
export function nextFor(place: number, to: number, coarse: boolean, has: (name: Loop | Cue) => boolean, weak = false): Loop | Cue | null {
  if (Math.round(to) === LAST) for (const n of FLIGHT) if (!has(n)) return n;
  if (Math.round(to) === FACTS_AT) for (const n of LINES) if (!has(n)) return n;
  for (const n of ALL) if (!(coarse && SPARED.has(n)) && !(weak && SPARED_WEAK.has(n)) && heldAt(n, place, to) && !has(n)) return n;
  return null;
}

/** WHAT THE FILM OPENS WITH at `place` (owner, 2026-12-31: "the moment our About page spring up, i want SFX playing immediately"): every bed that is heard there,
 *  the wheels, and what has to be there at once. All of it is fetched together and unpacked under the loading screen; the rest comes one by one after it. */
export function opensWith(place: number, coarse: boolean, weak = false): (Loop | Cue)[] {
  const all: (Loop | Cue)[] = [], here = Math.round(place);
  for (let n = nextFor(place, place, coarse, (x) => all.includes(x), weak); n; n = nextFor(place, place, coarse, (x) => all.includes(x), weak)) all.push(n);
  return all.filter((n) => n in at || n === 'knock-a' || n === 'knock-b' || (here === LAST && FLIGHT.includes(n)) || (here === FACTS_AT && LINES.includes(n)));
}

/* --------------------------------------------------------------------------------------------------- the wheels -- */

/** WHEN THE WHEELS KNOCK. The film's clock is as of its last frame, so the way from it to the sound's own clock is followed slowly and
 *  the knocks stand exactly BEAT apart; where the film's clock jumps (a hold-up, a hidden tab) it is taken anew. A joint is only ever
 *  met once: what was missed is left out, and what was heard is not heard again. */
export class Rails {
  private lead = NaN;
  /** the joint that is due, and when the last one was heard */
  private due = 0;
  private heardAt = -Infinity;

  /** from the film's clock to the sound's */
  get from(): number { return this.lead; }
  /** the film's clock is `clock` as the sound's is `now` */
  follow(clock: number, now: number): void {
    const off = now - clock;
    if (Math.abs(off - this.lead) < JUMP) { this.lead += (off - this.lead) * 0.08; return; }
    this.lead = off;
    const next = Math.ceil(clock / BEAT - 1e-6);
    // (set back by more than a joint: the ride begins again there; otherwise never one that has been heard)
    this.due = next < this.due - 2 ? next : Math.max(next, this.due);
  }
  /** The next joint that is met before `until`, on the sound's clock, or NaN. Ask until there is none. */
  next(now: number, until: number): number {
    for (;;) {
      const t = this.lead + this.due * BEAT;
      if (!(t <= until)) return NaN;
      this.due++;
      if (t < now || t - this.heardAt < BEAT * 0.6) continue;
      this.heardAt = t;
      return t;
    }
  }
}
/** a clock this far off is another clock, s */
const JUMP = 0.09;
/** How far ahead the knocks are handed to the sound's own clock, s: a busy moment of the page makes none of them late. */
export const AHEAD = 0.2;
/** One of `n` takes at random, never the one before it. */
export function otherThan(last: number, n: number, dice: number): number {
  if (n < 2) return 0;
  const k = Math.floor(dice * (last < 0 ? n : n - 1));
  return last >= 0 && k >= last ? k + 1 : k;
}

/* ------------------------------------------------------------------------------------------- the camera's moves -- */

export interface Move { cue: Cue; /** played at this speed */ rate: number; /** how much of its own level */ gain: number; /** s from now until it starts, and how much of its beginning is left out */ wait: number; skip: number; /** s from now until it has faded */ until: number }
/** The camera's way in this many s is a long one. */
const LONG = 5.9;
/** Too little of a way left for a sound of its own. */
export const SHORTEST = 0.6;
/** HOW LOUD THE CAMERA'S OWN SOUNDS ARE, against their files: a breath of air and a weight that comes to rest, never a blow (sound-desk.ts takes their brightness from `SOFT_HZ` up too).
 *  They were at 1. */
export const WAY = 0.32, LANDS_BY = 0.42, BACKS_BY = 0.35, SOFT_HZ = 3200;
/** Which sound the way from `from` to `to` has. */
export function moveFor(from: number, to: number, secs: number): Cue {
  const a = INDOORS[clamp(Math.round(from), 0, LAST)], b = INDOORS[clamp(Math.round(to), 0, LAST)];
  if (secs > LONG) return 'go-long';
  if (a !== b && secs > 1.6) return b ? 'go-in' : 'go-out';
  return 'go-short';
}
/** Its loudest moment (`hit` s into the file) lies where the camera is fastest: half-way. A hurried way is played a little faster. */
export function moveAt(from: number, to: number, secs: number, hitOf: (cue: Cue) => number): Move {
  const cue = moveFor(from, to, secs), hit = hitOf(cue), fastest = secs / 2, rate = clamp(hit / fastest, 1, 1.14);
  return { cue, rate, gain: secs < 2 ? 0.8 * WAY : WAY, wait: Math.max(0, fastest - hit / rate), skip: Math.max(0, hit - fastest * rate), until: secs + 1.1 };
}

/* --------------------------------------------------------------------------------------- what a cue takes down -- */

/** A cue takes the beds down by 3 dB while it speaks, for as long as this, s; they come back slowly. The rest are small, and leave them be. */
const TAKES: Partial<Record<Cue, number>> = { 'go-short': 2.6, 'go-long': 5.5, 'go-in': 3, 'go-out': 3, land: 0.9, eclipse: 5.4, press: 1, fly: TAKEN + 0.1, mosh: 2.6 };
/** THE GREAT ONES HAVE ROOM: a held breath before their loudest moment (HELD s before it) and as long after it as they speak; the less, the farther off
 *  they are, for what comes from afar takes nothing from us. (His energy always a little: it is to be heard from the other side of the ring too.) */
const ROOM: Partial<Record<Cue, number>> = { pulse: 1.5, heave: 1.2, settle: 1.6, surge: 2.4, 'line-land': 0.9, bolt: 1.3, leap: 1 };
export const DUCKED = 0.708, HELD = 0.4;
const SLOTS = 12;
export class Duck {
  /** when each of the last ones speaks, from and to, how far down it takes the beds, and whether it is the camera's own */
  private readonly from = new Float64Array(SLOTS).fill(Infinity); private readonly to = new Float64Array(SLOTS).fill(-Infinity); private readonly down = new Float64Array(SLOTS).fill(1); private readonly own = new Uint8Array(SLOTS);
  private i = 0;
  hear(cue: Cue, when: number): void { const secs = TAKES[cue]; if (secs) this.put(when, secs, DUCKED, cue === 'land' || cue.startsWith('go-')); }
  /** One of the great ones hits at `at`; `loud`: how much of its level reaches us. */
  room(cue: Cue, at: number, loud: number): void { const secs = ROOM[cue]; if (cue === 'pulse') loud = 0.3 + 0.7 * loud; if (secs && loud > 0.15) this.put(at - HELD, HELD + secs, 1 - (1 - DUCKED) * Math.min(1, loud), false); }
  private put(from: number, secs: number, down: number, own: boolean): void {
    const i = this.i;
    this.from[i] = from; this.to[i] = from + secs; this.down[i] = down; this.own[i] = own ? 1 : 0;
    this.i = (i + 1) % SLOTS;
  }
  /** What the camera had still to come is not coming: it goes another way. */
  forget(now: number): void { for (let i = 0; i < SLOTS; i++) if (this.own[i] && this.from[i] > now) this.to[i] = -Infinity; }
  level(now: number): number {
    let l = 1;
    for (let i = 0; i < SLOTS; i++) if (now >= this.from[i] && now < this.to[i]) l = Math.min(l, this.down[i]);
    return l;
  }
}

/* ------------------------------------------------------------------------------------------ what comes by itself -- */

/** What the universe does whatever the visitor does: he passes before the hole once a lap, his eyes turn with his head, the hole's gravity rises over
 *  whoever comes to stand before it, the signal rings once for whoever comes to stand under it, a hologram comes up. At most one thing a call: what is
 *  left comes at the next. */
const LAP_LEAST = 20, GAZE_LEAST = 14;
/** THE HOLE'S TIDE: at most one in so many s; and the light is back from behind him so long after he began to pass (measured: 5.7 s at the wide stops) */
export const SURGE_LEAST = 20, LIGHT_BACK = 5.7;
/** his head turns slowly: at its fastest `turning` is a little under a half (measured over three laps), so a turn is heard from here on */
const TURNS = 0.25;
export class Moments {
  private eclipse = 1; private passed = -Infinity;
  private stands = true;
  private stood = true; private surged = -Infinity; private light = NaN;
  private turning = 1; private turned = -Infinity;
  private called = false; private due = NaN;
  /** `surges`: how long the tide rises before it opens into light, s (its file's `hit`) */
  next(h: Heard, now: number, surges = 4): Cue | null {
    if (h.flying >= 0) return null;
    const up = holoAt(h.place), rests = Math.abs(h.place - Math.round(h.place)) < 1e-3;
    if (up < 0.02) this.stands = false;
    else if (up > 0.2 && !this.stands) { this.stands = true; return 'holo-on'; }

    const dark = h.eclipse > 0.004 && this.eclipse <= 0.004;
    this.eclipse = h.eclipse;
    if (dark && now - this.passed > LAP_LEAST) { this.passed = now; this.light = now + LIGHT_BACK - surges; return 'eclipse'; }

    // (the tide: as the camera comes to rest before the hole, and as its light comes back; only where it is before the lens and nothing hides it)
    const looks = h.hole.ahead > 0.55 && indoors(h.place) < 0.5, came = rests && !this.stood, back = now >= this.light;
    this.stood = rests;
    if (back) this.light = NaN;
    if (looks && now - this.surged >= SURGE_LEAST && ((came && h.eclipse < 0.3) || (back && rests))) { this.surged = now; return 'surge'; }

    // (heard where he is before the lens, and not under the camera's own way)
    const turns = h.turning > TURNS && this.turning <= TURNS;
    this.turning = h.turning;
    if (turns && rests && h.him.ahead > 0.1 && now - this.turned >= GAZE_LEAST) { this.turned = now; return 'gaze'; }

    // (one ring as the signal comes up, and no more while somebody stands there: the owner, "only one bell ring at the start is enough")
    if (!rests || Math.round(h.place) !== LAST) { this.called = false; this.due = NaN; return null; }
    if (Number.isNaN(this.due)) this.due = now + 1.6;
    if (this.called || now < this.due) return null;
    this.called = true;
    return 'call';
  }
}
