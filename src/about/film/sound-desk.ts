/** THE FILM'S SOUND DESK: the beds, the cues and the wheels as one graph, played as sound-mix.ts says. It takes any audio context, so that
 *  a check can render the whole ride without a loudspeaker; when it starts, stops and lets go is sound.ts's.
 *
 *      beds that are everywhere ----------(outside: dull before a room)--> under (the cues take it down) ----\
 *      him, the hole, the line, the house: a strip each (sound-strips.ts), its beds taken down there --------+
 *        (the first three outside, dull before a room) -> places (the flight takes it) ---------------------+--> film -> limiter -> out
 *      the open space (what the strips send) --^                                                             |
 *      the camera's own cues --------------------------------------------------------------------------------/
 *
 *  Every level goes by setTargetAtTime from where it is, and only when it is to change: nothing steps, so nothing clicks. */
import { AXLE, type Heard } from './heard';
import { AHEAD, BACKS_BY, Duck, DUCKED, LANDS_BY, LOOPS, Moments, moveAt, mixOf, newMix, OPEN_HZ, otherThan, OUTSIDE, Rails, RIDE_HZ, SHORTEST, SOFT_HZ, STANDS, TAKEN, type Cue, type Loop } from './sound-mix';
import type { Sounding } from './sound-map';
import { Score, type Back, type Said } from './sound-score';
import { newPlaces, PLACES, placesOf, type Where } from './sound-space';
import { both, glide, Space, Strip, twoEars } from './sound-strips';

type Files = Partial<Record<Loop | Cue, Sounding>>;
/** The whole film's level: the files are made to sound right as they are, and the site's own bus (SFX_LEVEL) takes 3 dB off. */
export const FILM = 1 / 0.7;
/** THE LIMITER: over this many dB it takes down 12 to 1; what still gets through is rounded off under full scale. Only the flight reaches it, and his
 *  energy at its nearest. */
const OVER = -4, RATIO = 12;
/** NO MORE THAN SO MANY of what comes by itself at once: over it the oldest that has had its moment goes, and what is small waits for the next time. */
export const MOST_VOICES = 10;
const SMALL: ReadonlySet<Cue> = new Set<Cue>(['strike', 'ripple', 'gaze', 'pulse-near']);

const fromDb = (db: number): number => Math.pow(10, db / 20);
interface Bed { at: number; file: Sounding; buffer: AudioBuffer; gain: GainNode; src: AudioBufferSourceNode | null; silent: number }
/** `hit`: when it is loudest; `due`: who is told, should it be silenced before that; `itself`: one of those that come by themselves */
interface Voice { cue: Cue; src: AudioBufferSourceNode; gain: GainNode; starts: number; ends: number; hit: number; due: Back | null; moment: number; itself: boolean }
interface How { wait?: number; skip?: number; rate?: number; gain?: number; until?: number; pan?: number; take?: number; under?: boolean; itself?: boolean }
export interface Means {
  /** MOTION OFF: nothing comes by itself */ calm: boolean;
  /** a weak machine: left and right alone, and no open space */ plain?: boolean;
  dice?: () => number;
}

export class Desk {
  private readonly under: GainNode; private readonly outside: BiquadFilterNode; private readonly film: GainNode; private readonly end: GainNode;
  private readonly places: GainNode; private readonly beyond: BiquadFilterNode; private readonly street: BiquadFilterNode; /** the camera's own sounds go through it: nothing sharp in them */ private readonly ways: BiquadFilterNode;
  private readonly strips: Readonly<Record<Where, Strip>>; private readonly space: Space | null;
  /** what the cues take down: the beds that are everywhere, and those of each place */
  private readonly lowered: readonly GainNode[];
  private readonly fixed: AudioNode[];
  private readonly beds: (Bed | null)[] = LOOPS.map(() => null);
  private readonly cues = new Map<Cue, AudioBuffer>();
  private readonly voices = new Set<Voice>();
  private readonly mix = newMix(); private readonly at = newPlaces();
  /** what each bed was last told */
  private readonly sentGain = new Float32Array(LOOPS.length);
  private sentOut = OPEN_HZ; private sentUnder = 1; private sentSteps = 1;
  private readonly rails = new Rails(); private readonly duck = new Duck(); private readonly moments = new Moments(); private readonly score = new Score();
  private readonly lastTake = new Map<Cue, number>(); private lastWords = -Infinity;
  private moving: Voice | null = null; private landing: Voice | null = null; private flight: Voice | null = null; private goes = NaN; private there = -Infinity;
  private open = false; private shut = -Infinity; /** the first look after a silence: nothing is heard yet, so everything stands where it belongs at once */ private fresh = false; private taken = false; private lettersOut = false;
  private readonly calm: boolean; private readonly dice: () => number;

  constructor(private readonly ctx: BaseAudioContext, private readonly out: AudioNode, private readonly files: Files, { calm, plain = false, dice = Math.random }: Means) {
    this.calm = calm; this.dice = dice;
    const gain = (v: number): GainNode => { const g = ctx.createGain(); g.gain.value = v; return g; };
    // (-3 is a filter without a hump at its corner)
    const lowpass = (): BiquadFilterNode => { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = -3; f.frequency.value = OPEN_HZ; return f; };
    this.under = gain(1); this.film = gain(0); this.end = gain(1); this.outside = lowpass(); this.places = gain(1); this.beyond = lowpass(); this.street = lowpass(); this.ways = lowpass(); this.ways.frequency.value = SOFT_HZ; this.street.frequency.value = RIDE_HZ;
    const limit = ctx.createDynamicsCompressor(), back = gain(fromDb(-MAKEUP)), round = ctx.createWaveShaper();
    limit.threshold.value = OVER; limit.knee.value = 0; limit.ratio.value = RATIO; limit.attack.value = 0.002; limit.release.value = 0.18;
    round.curve = CEILING;
    this.outside.connect(this.under).connect(this.film).connect(limit).connect(back).connect(round).connect(this.end);
    this.beyond.connect(this.places).connect(this.film); this.ways.connect(this.film);
    const simple = plain || !twoEars(ctx);
    this.space = simple ? null : new Space(ctx, this.beyond);
    this.strips = Object.fromEntries(PLACES.map((n) => [n, new Strip(ctx, n === 'house' ? this.places : this.beyond, this.space?.in ?? null, simple)])) as Record<Where, Strip>;
    this.street.connect(this.strips.house.beds);
    this.lowered = [this.under, ...PLACES.map((n) => this.strips[n].beds)];
    this.fixed = [this.under, this.film, this.outside, this.places, this.beyond, this.street, this.ways, limit, back, round, this.end];
  }
  /** The `k`-th piece of the open space's own answer, once that is made. */
  opens(answer: AudioBuffer, k: number): void { this.space?.open(answer, k); }
  get wantsSpace(): boolean { return !!this.space; }

  /* ---------------------------------------------------------------- what is held */
  has(name: Loop | Cue): boolean { const i = LOOPS.indexOf(name as Loop); return i < 0 ? this.cues.has(name as Cue) : !!this.beds[i]; }
  give(name: Loop | Cue, buffer: AudioBuffer): void {
    const file = this.files[name], at = LOOPS.indexOf(name as Loop), place = STANDS[name];
    if (!file || this.has(name)) return;
    if (at < 0) { this.cues.set(name as Cue, buffer); return; }
    const gain = this.ctx.createGain(), dull = OUTSIDE.has(name as Loop);
    gain.gain.value = 0;
    gain.connect(place ? (dull ? this.street : this.strips[place].beds) : dull ? this.outside : this.under);
    this.sentGain[at] = 0;
    this.beds[at] = { at, file, buffer, gain, src: null, silent: 0 };
  }
  /** Lets one go, unless a bed of it is still heard. True when it is gone. */
  take(name: Loop | Cue): boolean {
    const i = LOOPS.indexOf(name as Loop), b = this.beds[i];
    if (i < 0) this.cues.delete(name as Cue);
    if (!b) return true;
    if (b.src) return false;
    b.gain.disconnect();
    this.beds[i] = null;
    return true;
  }

  /* ---------------------------------------------------------------- on and off */
  /** Comes up over about `secs`. */
  start(secs: number): void {
    if (this.open) return;
    this.open = true;
    this.end.connect(this.out);
    const t = this.ctx.currentTime, g = this.film.gain;
    this.fresh = t - this.shut > 0.5;
    g.cancelScheduledValues(t);
    g.setTargetAtTime(FILM, t, secs / 3.3);
  }
  /** Goes down over about `secs`; every source ends with it, by the sound's own clock (a hidden tab's timers are late). */
  stop(secs: number): void {
    if (!this.open) return;
    this.open = false;
    const t = this.ctx.currentTime, g = this.film.gain;
    g.cancelScheduledValues(t);
    g.setTargetAtTime(0, t, secs / 5);
    this.shut = t + secs * 1.3;
    for (const b of this.beds) if (b?.src) this.end_(b, this.shut);
    for (const v of this.voices) { v.src.stop(t + secs * 1.3); this.unheard(v, t); }
    this.moving = this.landing = this.flight = null; this.goes = NaN;
  }
  /** Off the site's bus, once it is silent: a graph nobody hears costs nothing. */
  unplug(): void { if (!this.open) this.end.disconnect(); }
  free(): void {
    this.open = false;
    for (const b of this.beds) if (b) { if (b.src) this.end_(b, 0); b.gain.disconnect(); }
    for (const v of [...this.voices]) { const { src } = v; src.onended = null; try { src.stop(); } catch { /* not begun */ } this.gone(v); }
    this.voices.clear(); this.cues.clear(); this.beds.fill(null);
    for (const n of PLACES) this.strips[n].free();
    this.space?.free();
    for (const n of this.fixed) n.disconnect();
  }
  private end_(b: Bed, at: number): void {
    const src = b.src!;
    b.src = null; this.sentGain[b.at] = 0;
    src.onended = () => { src.disconnect(); src.buffer = null; };
    src.stop(at);
  }

  /* ---------------------------------------------------------------- fifteen times a second, thirty while the camera travels */
  tick(h: Heard): void {
    if (!this.open) return;
    const now = this.ctx.currentTime, m = mixOf(h, this.mix), at = placesOf(h, m.inside, m.led, this.at), fresh = this.fresh;
    // (the film's own rise is the only one: each of these gliding up from nothing under it made the opening take three seconds)
    this.fresh = false;
    for (const n of PLACES) this.strips[n].tell(at[n], now, fresh);
    for (let i = 0; i < this.beds.length; i++) { const b = this.beds[i]; if (b) this.lay(b, m.gain[i], now, fresh); }
    if (Math.abs(m.outCut / this.sentOut - 1) > 0.03) { this.sentOut = m.outCut; for (const f of [this.outside, this.beyond]) glide(f.frequency, m.outCut, now, 0.35, fresh); glide(this.street.frequency, Math.min(RIDE_HZ, m.outCut), now, 0.35, fresh); }
    const under = this.duck.level(now);
    if (!this.taken && Math.abs(under - this.sentUnder) > 0.004) { this.lower(under, now, under < this.sentUnder ? 0.09 : 0.9); this.sentUnder = under; }
    if (!this.taken && Math.abs(m.steps - this.sentSteps) > 0.01) { this.places.gain.setTargetAtTime(m.steps, now, 0.25); this.sentSteps = m.steps; }
    // (MOTION OFF: the train stands, and nothing comes by itself)
    if (this.calm) return;
    this.rails.follow(h.clock, now);
    // (a knock's own weight comes a little after its file begins: that is what meets the joint)
    const first = now + this.hitOf('knock-a');
    for (let t = this.rails.next(first, first + AHEAD); t === t; t = this.rails.next(first, first + AHEAD)) if (m.knock > 0.02) this.knock(t, m.knock);
    // (the letters go back, or are gone: whatever of theirs is under way goes with them)
    const { u, q } = h.facts, out = u < 0 || q > 0;
    if (out && !this.lettersOut) for (const v of this.voices) if (STANDS[v.cue] === 'line') this.fade(v, v.cue === 'line-back' ? 0.3 : 0.22);
    this.lettersOut = out;
    this.score.tell(h, now, this.rails.from, AHEAD, this.hitOf, this.said);
    const cue = this.moments.next(h, now, this.hitOf('surge'));
    if (cue) this.itself(cue, now + this.hitOf(cue), cue in LESS ? LESS[cue]! : 1);
  }
  private lower(to: number, now: number, tau: number): void { for (const g of this.lowered) g.gain.setTargetAtTime(to, now, tau); }
  private lay(b: Bed, share: number, now: number, fresh: boolean): void {
    const to = share * fromDb(b.file.db), was = this.sentGain[b.at];
    if (share > 0.004) { b.silent = 0; if (!b.src) this.begin(b, now); } else if (b.src) {
      if (!b.silent) b.silent = now;
      else if (now - b.silent > 2) { this.end_(b, now); return; }
    } else return;
    if (Math.abs(to - was) > 0.02 * Math.max(to, was) || (to === 0 && was > 0)) { glide(b.gain.gain, to, now, TAU, fresh); this.sentGain[b.at] = to; }
  }
  private begin(b: Bed, now: number): void {
    const src = this.ctx.createBufferSource(), [a, z] = b.file.loop ?? [0, b.buffer.duration];
    // (a decoder that gives a little less than the file says: both points move together, the loop's own sound stands on either side of them)
    const less = Math.min(a, Math.max(0, z - b.buffer.duration + 0.004));
    src.buffer = b.buffer; src.loop = true; src.loopStart = a - less; src.loopEnd = z - less;
    src.connect(b.gain);
    src.start(now, src.loopStart + this.dice() * (z - a));
    b.src = src;
  }

  /* ---------------------------------------------------------------- the cues */
  private play(cue: Cue, how: How = {}): Voice | null {
    const file = this.files[cue], buffer = this.cues.get(cue);
    if (!file || !buffer || !this.open) return null;
    const { ctx } = this, now = ctx.currentTime, { wait = 0, skip = 0, rate = 1, until = Infinity, pan = 0 } = how, level = fromDb(file.db) * (how.gain ?? 1), place = STANDS[cue];
    // (several takes in one file: another one than the last time, or the one that is asked for)
    const [first, long] = file.takes ? file.takes[how.take === undefined ? this.takeOf(cue, file.takes.length) : Math.min(how.take, file.takes.length - 1)] : [0, file.loop ? HOLDS : Math.max(file.secs, buffer.duration)];
    if (skip >= long) return null;
    const src = ctx.createBufferSource(), gain = ctx.createGain(), t = now + wait, ends = Math.min(t + (long - skip) / rate, now + until), side = pan ? ctx.createStereoPanner() : null;
    src.buffer = buffer; src.playbackRate.value = rate;
    const to = place ? (cue === 'pulse-near' ? this.strips[place].near : how.under ? this.strips[place].beds : this.strips[place].cues) : cue === 'land' || cue === 'back' || cue.startsWith('go-') ? this.ways : this.film;
    if (side) { both(side); side.pan.value = pan; src.connect(gain).connect(side).connect(to); } else src.connect(gain).connect(to);
    // (begun in its middle it comes up out of nothing; ended before its end it goes down first)
    if (skip > 0) { gain.gain.value = 0; gain.gain.setTargetAtTime(level, t, 0.05); } else gain.gain.value = level;
    if (now + until <= t + (long - skip) / rate) gain.gain.setTargetAtTime(0, Math.max(t, ends - 0.9), 0.18);
    else if (file.takes) gain.gain.setTargetAtTime(0, ends - 0.03, 0.006);
    // (one that goes round holds for as long as it takes, and goes by itself in the end if nobody ever takes it over)
    if (file.loop) { const [a, z] = file.loop; src.loop = true; src.loopStart = a; src.loopEnd = z; gain.gain.setTargetAtTime(0, Math.max(t, ends - 3), 0.8); }
    src.start(t, first + (file.loop && skip > file.loop[1] ? file.loop[0] + ((skip - file.loop[0]) % (file.loop[1] - file.loop[0])) : skip));
    src.stop(ends + 0.02);
    const v: Voice = { cue, src, gain, starts: t, ends, hit: t + (this.hitOf(cue) - skip) / rate, due: null, moment: 0, itself: how.itself ?? false };
    this.voices.add(v);
    src.onended = () => { this.voices.delete(v); if (this.moving === v) this.moving = null; if (this.flight === v) this.flight = null; this.gone(v); side?.disconnect(); };
    this.duck.hear(cue, now + Math.max(0, wait - 0.1));
    return v;
  }
  private gone(v: Voice): void { v.src.disconnect(); v.gain.disconnect(); v.src.buffer = null; }
  private takeOf(cue: Cue, n: number): number {
    const k = otherThan(this.lastTake.get(cue) ?? -1, n, this.dice());
    this.lastTake.set(cue, k);
    return k;
  }
  /** Silenced before its loudest moment it was not heard: that moment is given back. */
  private unheard(v: Voice, now: number): void { if (v.due && v.hit > now + 0.02) v.due.back(v.moment); v.due = null; }
  private fade(v: Voice | null, tau: number): void {
    if (!v || !this.voices.has(v)) return;
    const now = this.ctx.currentTime;
    this.unheard(v, now);
    if (v.starts >= now) { v.src.stop(now); return; }
    v.gain.gain.cancelScheduledValues(now);
    v.gain.gain.setTargetAtTime(0, now, tau);
    v.src.stop(now + tau * 7);
  }
  private knock(t: number, share: number): void {
    const now = this.ctx.currentTime, some = (by: number): number => 1 + by * (2 * this.dice() - 1);
    this.play('knock-a', { wait: Math.max(0, t - this.hitOf('knock-a') - now), rate: some(0.035), gain: share * some(0.16), under: true });
    this.play('knock-b', { wait: Math.max(0, t + AXLE - this.hitOf('knock-b') - now), rate: some(0.035), gain: share * some(0.16), under: true });
  }

  /* ---------------------------------------------------------------- what comes by itself */
  /** The score says: this one, so that it hits then. */
  private readonly said = (s: Said): void => {
    const n = this.files[s.cue]?.takes?.length ?? 1, v = this.itself(s.cue, s.at, s.gain, s.pan, s.heavy < 0 ? undefined : Math.round(s.heavy * (n - 1)));
    if (v) { v.due = s.due; v.moment = s.moment; }
  };
  /** Plays one so that it hits at `at`; too late for its beginning it starts in its middle. */
  private itself(cue: Cue, at: number, share: number, pan = 0, take?: number): Voice | null {
    const file = this.files[cue];
    if (!file || !this.cues.has(cue) || !this.room(cue)) return null;
    const now = this.ctx.currentTime, wait = at - this.hitOf(cue) - now, k = take ?? (file.takes ? this.takeOf(cue, file.takes.length) : undefined);
    const how: How = { wait: Math.max(0, wait), skip: Math.max(0, -wait), gain: share, pan, take: k, itself: true }, v = this.play(cue, how), place = STANDS[cue];
    if (v && place) this.duck.room(cue, v.hit, Math.min(1, share) * (place === 'house' ? 1 : Math.max(this.at[place].level, this.at[place].low)));
    // HIS NEAR LAYER goes with it: the same take, from the same moment; how much of it is heard is his place's to say
    if (v && cue === 'pulse' && this.at.him.close > 0.002 && this.room('pulse-near')) this.play('pulse-near', how);
    return v;
  }
  /** Makes room for one more of them, or says that there is none. */
  private room(cue: Cue): boolean {
    let n = 0, old: Voice | null = null;
    const now = this.ctx.currentTime;
    for (const v of this.voices) if (v.itself && v.ends > now) { n++; if (v.hit < now - 0.3 && (!old || v.hit < old.hit)) old = v; }
    if (n < MOST_VOICES) return true;
    if (SMALL.has(cue) || !old) return false;
    old.itself = false;
    this.fade(old, 0.12);
    return true;
  }

  /** The camera sets off for `to` and is there in `secs`. The same stop again is a hurry; a move under way goes down as the new one comes up. */
  go(from: number, to: number, secs: number): void {
    const now = this.ctx.currentTime, again = to === this.goes;
    this.fade(this.moving, 0.12); this.fade(this.landing, 0.05);
    this.moving = this.landing = null; this.goes = to; this.duck.forget(now);
    if (!again && to < from) this.play('back', { gain: BACKS_BY });
    if (this.calm) return;
    if (secs > SHORTEST) { const m = moveAt(from, to, secs, this.hitOf); this.moving = this.play(m.cue, m); }
    // (its weight comes down as the camera stands, not after it)
    const hit = this.hitOf('land'), wait = secs - hit;
    this.landing = this.play('land', { gain: LANDS_BY, wait: Math.max(0, wait), skip: Math.max(0, -wait) });
    this.there = now + secs;
  }
  /** The camera stands. It lands by itself (go); here only where it came much sooner than was said, or by a cut. */
  arrive(): void {
    const now = this.ctx.currentTime, due = this.there - now;
    this.goes = NaN; this.there = -Infinity;
    if (due > -1 && due < 0.3) return;
    this.fade(this.landing, 0.05);
    this.landing = this.play('land', { gain: LANDS_BY * (this.calm ? 0.8 : 1), skip: Math.max(0, this.hitOf('land') - 0.05) });
  }
  words(): void {
    const now = this.ctx.currentTime;
    if (now - this.lastWords < 0.2) return;
    this.lastWords = now;
    this.play('words');
  }
  /** The hand presses and the camera flies: `gone` s of the flight are over already. False: its sound has not come yet. */
  press(gone = 0): boolean {
    this.fade(this.moving, 0.12); this.fade(this.landing, 0.05);
    if (gone < 0.5) this.play('press');
    this.flight = this.play('fly', { skip: gone });
    // (at TAKEN s the hole has taken everything. Until then the world goes on past us as it sinks: the mix takes it down, tick by tick, and the flight's own river
    // comes up by as much; what little is left of it by then goes softly, never by a cut)
    const now = this.ctx.currentTime, cut = Math.max(now + 0.02, now + TAKEN - gone - 0.8);
    this.taken = true;
    this.lower(DUCKED, now, 0.4);
    for (const g of [...this.lowered, this.places]) g.gain.setTargetAtTime(0, cut, 0.2);
    return !!this.flight;
  }
  /** The last sound, and the beds go under it for good. The flight's own river has held for as long as it took until now: it goes down by OVER_TO, and the last
   *  sound's file comes up by just as much, the same river, so that nobody hears one take over from the other. How long the last one is, s. */
  mosh(): number {
    const now = this.ctx.currentTime;
    this.fade(this.flight, OVER_TO);
    for (const v of this.voices) if (v.itself || v.cue === 'press') this.fade(v, 0.3);
    this.places.gain.setTargetAtTime(0, now, 0.3);
    for (const b of this.beds) if (b?.src) { b.gain.gain.setTargetAtTime(0, now, 0.35); const src = b.src; b.src = null; src.onended = () => { src.disconnect(); src.buffer = null; }; src.stop(now + 2.4); }
    const v = this.play('mosh');
    this.cues.clear(); // (each source holds its own until it ends)
    return v ? v.ends - now + 0.1 : 0.6;
  }
  private readonly hitOf = (cue: Cue): number => this.files[cue]?.hit ?? 0;
}
const TAU = 0.22;
/** THE WAY INTO CONTACT IS ONE RIVER (owner, 2026-12-31: "Dont make it hurt my ear. Also I want the SFX constant"): `press`, `fly` and `mosh` play as their files say, at the
 *  scenes' own level from the press to CONTACT. `fly` goes over into `mosh` by this much, s: the file of `mosh` comes up by the counterpart of just this curve. */
export const OVER_TO = 0.18;
/** What goes round and is never taken over goes by itself after this long, s: longer than the page can wait for CONTACT (handover.ts: 6 s). */
export const HOLDS = 20;
/** What stays small beside the rest: his eyes are a detail of somebody close by, the bell rings from afar, the tide is a tide. */
const LESS: Partial<Record<Cue, number>> = { gaze: 0.5, call: 0.42, surge: 0.55, eclipse: 0.75 };

/** The browser's limiter turns up what it lets through, by this many dB (the standard: 0.6 of what it takes off full scale). */
const MAKEUP = -0.6 * OVER * (1 - 1 / RATIO);
/** The ceiling: a straight line up to 0.7 of full scale, then a bend that never gets over 0.82 of it (1.7 dB under full). */
const CEILING = (() => {
  const n = 4097, c = new Float32Array(n), knee = 0.7, top = 0.82;
  for (let i = 0; i < n; i++) { const x = (i / (n - 1)) * 2 - 1, a = Math.abs(x); c[i] = a <= knee ? x : Math.sign(x) * (knee + (top - knee) * Math.tanh((a - knee) / (top - knee))); }
  return c;
})();
