/** HOW THE FILM'S SOUND IS MIXED, as numbers: how loud each bed is for what the lens sees, when a wheel meets a joint, which move is
 *  heard and from where in its file, what comes by itself. Pure: no Web Audio and no DOM, so that all of it is tested
 *  (tests/about-film-sound.test.ts). sound-desk.ts plays what is said here.
 *  - One bed a place, never cut: they cross-fade under each other. In front of a room its own bed is up and the world outside goes
 *    dull and low; on the wide stops the wind, the universe, he and the hole lead.
 *  - IT BLOWS UP HERE (owner, 2026-12-30: "the sounds need to have ambiance of the wind too. I bet the wind up here is strong wind, since we are high
 *    up"): the wind is there wherever the lens is outside, gusts over it, more of both as the camera goes; before a room it is heard through the walls.
 *  - The words are read while it plays: everything here only ever turns a sound DOWN from the level its file is made for. */
import { BEAT, type Heard } from './heard';
import { STORY } from './story';

/** The beds, by their files' names, in the order in which they are fetched after those of the stop on show. */
export const LOOPS = ['space', 'wind', 'gusts', 'hole', 'him', 'train', 'city', 'house', 'r-grade', 'r-cut', 'r-hall', 'r-creative', 'r-technical', 'holo'] as const;
export const CUES = ['go-short', 'go-long', 'go-in', 'go-out', 'land', 'knock-a', 'knock-b', 'press', 'fly', 'mosh', 'words', 'back', 'holo-on', 'eclipse', 'pulse', 'gaze', 'call'] as const;
export type Loop = (typeof LOOPS)[number];
export type Cue = (typeof CUES)[number];
const at = Object.fromEntries(LOOPS.map((n, i) => [n, i])) as Record<Loop, number>;
/** those that are outside the building: dull and low while the lens stands before a room */
export const OUTSIDE: ReadonlySet<Loop> = new Set<Loop>(['space', 'wind', 'gusts', 'hole', 'him', 'train', 'city']);
/** those that stand somewhere, and are heard from there */
export const PLACED: ReadonlySet<Loop> = new Set<Loop>(['hole', 'him', 'train', 'city', 'house', 'holo']);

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
/** THE FLIGHT TAKES EVERYTHING DOWN and leads alone: the beds sink with the press, and at TAKEN s, where its own sound is cut, there is
 *  nothing left of them or of the wheels (sound-desk.ts cuts them there by the sound's own clock). */
export const TAKEN = 3.3;
export const ledBy = (flying: number): number => (flying < 0 ? 1 : 1 - 0.55 * smooth(flying / 0.5) - 0.45 * smooth((flying - 0.8) / (TAKEN - 0.8)));

export interface Mix {
  /** one a bed, in the order of LOOPS: how much of its own level, and where from */
  gain: Float32Array; pan: Float32Array;
  /** where the hole's sound and the world outside lose their brightness, Hz */
  holeCut: number; outCut: number;
  /** how much of the wheels' knocks */
  knock: number;
}
export const newMix = (): Mix => ({ gain: new Float32Array(LOOPS.length), pan: new Float32Array(LOOPS.length), holeCut: 18000, outCut: 18000, knock: 0 });
export const OPEN_HZ = 18000;
/** Hz between two ends, evenly to the ear */
const pitch = (lo: number, hi: number, t: number): number => lo * Math.pow(hi / lo, clamp(t));

/** Writes the mix for what is heard now. Nothing is made here: it is asked for 15 times a second. */
export function mixOf(h: Heard, m: Mix): Mix {
  const g = m.gain, near = clamp(h.house.near), close = clamp((near - 0.5) / 0.25), inside = Math.min(indoors(h.place), smooth(close)), led = ledBy(h.flying);
  // (what is behind the lens is there, but darker and lower)
  const facing = clamp((h.hole.ahead + 1) / 2), his = clamp((h.him.ahead + 1) / 2), high = clamp(1 - near * 1.4), rush = clamp(h.rush);
  g[at.space] = (0.62 + 0.38 * high) * (1 - 0.45 * inside);
  g[at.hole] = (0.17 + 0.53 * facing * Math.sqrt(facing)) * (1 - 0.45 * inside);
  g[at.him] = (0.25 + 0.75 * clamp(h.him.near)) * (0.4 + 0.6 * his) * (1 - 0.6 * inside);
  g[at.train] = (0.3 + 0.7 * smooth(near * 1.5)) * (1 - 0.35 * inside);
  g[at.wind] = Math.min(1, 0.76 + 0.14 * high + 0.3 * rush) * (1 - 0.78 * inside);
  g[at.gusts] = Math.min(1, 0.48 + 0.2 * high + 0.5 * rush) * (1 - 0.9 * inside);
  g[at.city] = smooth(near * 1.9) * (1 - 0.6 * inside);
  g[at.house] = smooth((near + 0.08) / 0.7) * (1 - 0.3 * inside);

  // a room is heard by its light against the others', and only close by: on the wide stops all of them are lit
  let all = 0;
  for (let i = 0; i < ROOMS.length; i++) all += lightOf(h.rooms, ROOMS[i].of);
  for (let i = 0; i < ROOMS.length; i++) {
    const own = lightOf(h.rooms, ROOMS[i].of), others = (all - own) / (ROOMS.length - 1);
    g[FIRST_ROOM + i] = clamp((own - others - 0.12) / 0.6) * smooth(close);
  }
  g[at.holo] = holoAt(h.place) * (h.flying < 0 ? 1 : 1 - smooth(h.flying * 3));
  for (let i = 0; i < g.length; i++) g[i] *= led;

  const p = m.pan;
  p[at.hole] = 0.85 * h.hole.pan; p[at.him] = 0.7 * h.him.pan;
  p[at.train] = 0.25 * h.house.pan; p[at.city] = 0.4 * h.house.pan; p[at.house] = 0.5 * h.house.pan; p[at.holo] = 0.4 * h.house.pan;
  m.holeCut = pitch(420, OPEN_HZ, facing * 1.08);
  m.outCut = pitch(OPEN_HZ, 520, inside);
  m.knock = (0.35 + 0.65 * smooth(near * 1.8)) * (1 - 0.55 * inside) * (h.flying < 0 ? 1 : 1 - smooth(h.flying));
  return m;
}
function lightOf(rooms: readonly number[], of: readonly number[]): number {
  let l = 0;
  for (let i = 0; i < of.length; i++) l = Math.max(l, rooms[of[i]] ?? 0);
  return l;
}

/* ------------------------------------------------------------------------------------- what stands in memory -- */

/** SOUND UNPACKED IS FIFTY TIMES ITS FILE, so only what can be heard from here is held: a room's bed from the stop before it to the one
 *  after it, the holograms' hum where one stands, the signal from the stop before the last. `to` is where the camera goes. The flight's own
 *  three are held all the way (1.6 MB): a visitor may go straight to the signal and press before anything could be unpacked there. */
export const FLIGHT: readonly (Loop | Cue)[] = ['press', 'fly', 'mosh'];
export function heldAt(name: Loop | Cue, place: number, to: number): boolean {
  if (name === 'call') return Math.max(place, to) > LAST - 1.05;
  if (name === 'holo') { const p = clamp(place, 0, LAST); return HOLO[clamp(Math.round(to), 0, LAST)] > 0 || HOLO[Math.floor(p)] > 0 || HOLO[Math.ceil(p)] > 0; }
  const i = (at[name as Loop] ?? -1) - FIRST_ROOM;
  if (i < 0 || i >= ROOMS.length) return true;
  const off = ROOMS[i].stop - place;
  // (a room the camera leaves behind it is not waited for)
  return ROOMS[i].stop === Math.round(to) || (Math.abs(off) < 1.05 && off * Math.sign(to - place) > -0.5);
}
/** A machine the site calls weak unpacks one step coarser and goes without these two. */
export const SPARED: ReadonlySet<Loop | Cue> = new Set<Loop | Cue>(['city', 'house']);
const RATES = [12000, 16000, 24000, 32000, 48000] as const;
export const rateFor = (rate: number, weak: boolean): number => (weak ? RATES[Math.max(0, RATES.indexOf(rate as (typeof RATES)[number]) - 1)] : rate);

/** WHAT IS FETCHED, WHEN: nothing on a line or by a visitor that asks for little, nothing with the SOUND switch off, nothing in a tab
 *  nobody looks at; then the beds, those of this place first, and then the cues. */
export interface Asks { sfx: boolean; hidden: boolean; saves: boolean }
export const mayLoad = (a: Asks): boolean => a.sfx && !a.hidden && !a.saves;
const ALL: readonly (Loop | Cue)[] = [...LOOPS, ...CUES];
/** The next file that is wanted here and `has` not come, or null. At the signal the flight's own come before all: the press may be next
 *  (Back from CONTACT opens the film there). */
export function nextFor(place: number, to: number, weak: boolean, has: (name: Loop | Cue) => boolean): Loop | Cue | null {
  if (Math.round(to) === LAST) for (const n of FLIGHT) if (!has(n)) return n;
  for (const n of ALL) if (!(weak && SPARED.has(n)) && heldAt(n, place, to) && !has(n)) return n;
  return null;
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
  return { cue, rate, gain: secs < 2 ? 0.8 : 1, wait: Math.max(0, fastest - hit / rate), skip: Math.max(0, hit - fastest * rate), until: secs + 1.1 };
}

/* --------------------------------------------------------------------------------------- what a cue takes down -- */

/** A cue takes the beds down by 3 dB while it speaks, for as long as this, s; they come back slowly. The rest are small, and leave them be. */
const TAKES: Partial<Record<Cue, number>> = { 'go-short': 2.6, 'go-long': 5.5, 'go-in': 3, 'go-out': 3, land: 0.9, eclipse: 5.4, press: 1, fly: 3.4, mosh: 1.6 };
export const DUCKED = 0.708;
export class Duck {
  /** when each of the last four speaks, from and to */
  private readonly from = new Float64Array(4).fill(Infinity); private readonly to = new Float64Array(4).fill(-Infinity);
  private i = 0;
  hear(cue: Cue, when: number): void {
    const secs = TAKES[cue];
    if (!secs) return;
    this.from[this.i] = when; this.to[this.i] = when + secs;
    this.i = (this.i + 1) % this.from.length;
  }
  /** What was still to come is not coming: the camera goes another way. */
  forget(now: number): void { for (let i = 0; i < this.from.length; i++) if (this.from[i] > now) this.to[i] = -Infinity; }
  level(now: number): number {
    for (let i = 0; i < this.from.length; i++) if (now >= this.from[i] && now < this.to[i]) return DUCKED;
    return 1;
  }
}

/* ------------------------------------------------------------------------------------------ what comes by itself -- */

/** What the universe does whatever the visitor does: he passes before the hole once a lap, the energy goes through him, his head turns,
 *  the signal rings once for whoever comes to stand before it, a hologram comes up. At most one thing a call: what is left comes at
 *  the next. */
const LAP_LEAST = 20, PULSE_LEAST = 1.5, GAZE_LEAST = 14;
/** his head turns slowly: at its fastest `turning` is a little under a half (measured over three laps), so a turn is heard from here on */
const TURNS = 0.25;
export class Moments {
  private eclipse = 1; private passed = -Infinity;
  private stands = true;
  private pulses = NaN; private pulsed = -Infinity;
  private turning = 1; private turned = -Infinity;
  private called = false; private due = NaN;
  next(h: Heard, now: number): Cue | null {
    if (h.flying >= 0) return null;
    const up = holoAt(h.place), rests = Math.abs(h.place - Math.round(h.place)) < 1e-3;
    if (up < 0.02) this.stands = false;
    else if (up > 0.2 && !this.stands) { this.stands = true; return 'holo-on'; }

    const dark = h.eclipse > 0.004 && this.eclipse <= 0.004;
    this.eclipse = h.eclipse;
    if (dark && now - this.passed > LAP_LEAST) { this.passed = now; return 'eclipse'; }

    const fronts = h.pulse > this.pulses;
    this.pulses = h.pulse;
    if (fronts && now - this.pulsed >= PULSE_LEAST) { this.pulsed = now; return 'pulse'; }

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
