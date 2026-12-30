/** THE FILM'S SOUND DESK: the beds, the cues and the wheels as one graph, played as sound-mix.ts says. It takes any audio context, so that
 *  a check can render the whole ride without a loudspeaker; when it starts, stops and lets go is sound.ts's.
 *
 *      outside beds -> dull (a low-pass, before a room) \
 *      inside beds, knocks -------------------------------+-> under (the cues take it down) -> film -> limiter -> out
 *      cues ------------------------------------------------------------------------------/
 *
 *  Every level goes by setTargetAtTime from where it is, and only when it is to change: nothing steps, so nothing clicks. */
import { AXLE, type Heard } from './heard';
import { AHEAD, Duck, DUCKED, LOOPS, Moments, moveAt, mixOf, newMix, OPEN_HZ, otherThan, OUTSIDE, PLACED, Rails, SHORTEST, TAKEN, type Cue, type Loop } from './sound-mix';
import type { Sounding } from './sound-map';

type Files = Partial<Record<Loop | Cue, Sounding>>;
/** The whole film's level: the files are made to sound right as they are, and the site's own bus (SFX_LEVEL) takes 3 dB off. */
export const FILM = 1 / 0.7;
/** THE LIMITER: over this many dB it takes down 12 to 1; what still gets through is rounded off under full scale. Only the flight reaches it. */
const OVER = -2.5, RATIO = 12;

const fromDb = (db: number): number => Math.pow(10, db / 20);
interface Bed { at: number; file: Sounding; buffer: AudioBuffer; in: AudioNode; gain: GainNode; pan: StereoPannerNode | null; src: AudioBufferSourceNode | null; silent: number }
interface Voice { src: AudioBufferSourceNode; gain: GainNode; starts: number; ends: number }
interface How { wait?: number; skip?: number; rate?: number; gain?: number; until?: number; pan?: number; dull?: number; under?: boolean }

export class Desk {
  private readonly under: GainNode; private readonly outside: BiquadFilterNode; private readonly holes: BiquadFilterNode; private readonly film: GainNode; private readonly end: GainNode;
  private readonly fixed: AudioNode[];
  private readonly beds: (Bed | null)[] = LOOPS.map(() => null);
  private readonly cues = new Map<Cue, AudioBuffer>();
  private readonly voices = new Set<Voice>();
  private readonly mix = newMix();
  /** what each bed was last told */
  private readonly sentGain = new Float32Array(LOOPS.length); private readonly sentPan = new Float32Array(LOOPS.length);
  private sentHole = OPEN_HZ; private sentOut = OPEN_HZ; private sentUnder = 1;
  private readonly rails = new Rails(); private readonly duck = new Duck(); private readonly moments = new Moments();
  private readonly lastTake = new Map<Cue, number>(); private lastWords = -Infinity;
  private moving: Voice | null = null; private landing: Voice | null = null; private goes = NaN; private there = -Infinity;
  private open = false; private taken = false;

  constructor(private readonly ctx: BaseAudioContext, private readonly out: AudioNode, private readonly files: Files, private readonly calm: boolean, private readonly dice: () => number = Math.random) {
    const gain = (v: number): GainNode => { const g = ctx.createGain(); g.gain.value = v; return g; };
    // (-3 is a filter without a hump at its corner)
    const lowpass = (): BiquadFilterNode => { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = -3; f.frequency.value = OPEN_HZ; return f; };
    this.under = gain(1); this.film = gain(0); this.end = gain(1); this.outside = lowpass(); this.holes = lowpass();
    const limit = ctx.createDynamicsCompressor(), back = gain(fromDb(-MAKEUP)), round = ctx.createWaveShaper();
    limit.threshold.value = OVER; limit.knee.value = 0; limit.ratio.value = RATIO; limit.attack.value = 0.002; limit.release.value = 0.18;
    round.curve = CEILING;
    this.outside.connect(this.under).connect(this.film).connect(limit).connect(back).connect(round).connect(this.end);
    this.fixed = [this.under, this.film, this.outside, this.holes, limit, back, round, this.end];
  }

  /* ---------------------------------------------------------------- what is held */
  has(name: Loop | Cue): boolean { const i = LOOPS.indexOf(name as Loop); return i < 0 ? this.cues.has(name as Cue) : !!this.beds[i]; }
  give(name: Loop | Cue, buffer: AudioBuffer): void {
    const file = this.files[name], at = LOOPS.indexOf(name as Loop);
    if (!file || this.has(name)) return;
    if (at < 0) { this.cues.set(name as Cue, buffer); return; }
    const gain = this.ctx.createGain(), pan = PLACED.has(name as Loop) ? this.ctx.createStereoPanner() : null, to = OUTSIDE.has(name as Loop) ? this.outside : this.under;
    gain.gain.value = 0;
    if (pan) gain.connect(pan).connect(to); else gain.connect(to);
    if (name === 'hole') this.holes.connect(gain);
    this.sentGain[at] = 0; this.sentPan[at] = 0;
    this.beds[at] = { at, file, buffer, in: name === 'hole' ? this.holes : gain, gain, pan, src: null, silent: 0 };
  }
  /** Lets one go, unless a bed of it is still heard. True when it is gone. */
  take(name: Loop | Cue): boolean {
    const i = LOOPS.indexOf(name as Loop), b = this.beds[i];
    if (i < 0) this.cues.delete(name as Cue);
    if (!b) return true;
    if (b.src) return false;
    b.gain.disconnect(); b.pan?.disconnect();
    if (b.in !== b.gain) b.in.disconnect();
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
    for (const b of this.beds) if (b?.src) this.end_(b, t + secs * 1.3);
    for (const v of this.voices) v.src.stop(t + secs * 1.3);
    this.moving = this.landing = null; this.goes = NaN;
  }
  /** Off the site's bus, once it is silent: a graph nobody hears costs nothing. */
  unplug(): void { if (!this.open) this.end.disconnect(); }
  free(): void {
    this.open = false;
    for (const b of this.beds) if (b) { if (b.src) this.end_(b, 0); b.gain.disconnect(); b.pan?.disconnect(); }
    for (const v of [...this.voices]) { v.src.onended = null; try { v.src.stop(); } catch { /* not begun */ } v.src.disconnect(); v.gain.disconnect(); v.src.buffer = null; }
    this.voices.clear(); this.cues.clear(); this.beds.fill(null);
    for (const n of this.fixed) n.disconnect();
  }
  private end_(b: Bed, at: number): void {
    const src = b.src!;
    b.src = null; this.sentGain[b.at] = 0;
    src.onended = () => { src.disconnect(); src.buffer = null; };
    src.stop(at);
  }

  /* ---------------------------------------------------------------- fifteen times a second */
  tick(h: Heard): void {
    if (!this.open) return;
    const now = this.ctx.currentTime, m = mixOf(h, this.mix);
    for (let i = 0; i < this.beds.length; i++) { const b = this.beds[i]; if (b) this.lay(b, m.gain[i], m.pan[i], now); }
    if (Math.abs(m.holeCut / this.sentHole - 1) > 0.03) this.holes.frequency.setTargetAtTime((this.sentHole = m.holeCut), now, 0.25);
    if (Math.abs(m.outCut / this.sentOut - 1) > 0.03) this.outside.frequency.setTargetAtTime((this.sentOut = m.outCut), now, 0.35);
    const under = this.duck.level(now);
    if (!this.taken && under !== this.sentUnder) { this.under.gain.setTargetAtTime(under, now, under < this.sentUnder ? 0.09 : 0.9); this.sentUnder = under; }
    // (MOTION OFF: the train stands, and nothing comes by itself)
    if (this.calm) return;
    this.rails.follow(h.clock, now);
    // (a knock's own weight comes a little after its file begins: that is what meets the joint)
    const first = now + this.hitOf('knock-a');
    for (let t = this.rails.next(first, first + AHEAD); t === t; t = this.rails.next(first, first + AHEAD)) if (m.knock > 0.02) this.knock(t, m.knock, 0.3 * h.house.pan);
    const cue = this.moments.next(h, now, this.dice);
    if (!cue) return;
    const his = cue in HIS;
    this.play(cue, his ? { pan: 0.7 * h.him.pan, dull: m.outCut, gain: (HIS[cue] ?? 1) * (0.45 + 0.55 * Math.min(1, m.outCut / 6000)) } : cue === 'call' ? { pan: 0.15, gain: 0.42 } : { pan: 0.4 * h.house.pan });
  }
  private lay(b: Bed, share: number, pan: number, now: number): void {
    const to = share * fromDb(b.file.db), was = this.sentGain[b.at];
    if (share > 0.004) { b.silent = 0; if (!b.src) this.begin(b, now); } else if (b.src) {
      if (!b.silent) b.silent = now;
      else if (now - b.silent > 2) { this.end_(b, now); return; }
    } else return;
    if (Math.abs(to - was) > 0.02 * Math.max(to, was) || (to === 0 && was > 0)) { b.gain.gain.setTargetAtTime(to, now, TAU); this.sentGain[b.at] = to; }
    if (b.pan && Math.abs(pan - this.sentPan[b.at]) > 0.01) { b.pan.pan.setTargetAtTime(pan, now, 0.12); this.sentPan[b.at] = pan; }
  }
  private begin(b: Bed, now: number): void {
    const src = this.ctx.createBufferSource(), [a, z] = b.file.loop ?? [0, b.buffer.duration];
    // (a decoder that gives a little less than the file says: both points move together, the loop's own sound stands on either side of them)
    const less = Math.min(a, Math.max(0, z - b.buffer.duration + 0.004));
    src.buffer = b.buffer; src.loop = true; src.loopStart = a - less; src.loopEnd = z - less;
    src.connect(b.in);
    src.start(now, src.loopStart + this.dice() * (z - a));
    b.src = src;
  }

  /* ---------------------------------------------------------------- the cues */
  private play(cue: Cue, how: How = {}): Voice | null {
    const file = this.files[cue], buffer = this.cues.get(cue);
    if (!file || !buffer || !this.open) return null;
    const { ctx } = this, now = ctx.currentTime, { wait = 0, skip = 0, rate = 1, until = Infinity, pan = 0, dull = OPEN_HZ } = how, level = fromDb(file.db) * (how.gain ?? 1);
    // (several takes in one file: another one than the last time)
    const [first, long] = file.takes ? file.takes[this.takeOf(cue, file.takes.length)] : [0, Math.max(file.secs, buffer.duration)];
    const src = ctx.createBufferSource(), gain = ctx.createGain(), t = now + wait, ends = Math.min(t + (long - skip) / rate, now + until);
    src.buffer = buffer; src.playbackRate.value = rate;
    let last: AudioNode = src.connect(gain);
    const extra: AudioNode[] = [];
    if (dull < 15000) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = -3; f.frequency.value = Math.max(900, dull); last = last.connect(f); extra.push(f); }
    if (pan) { const p = ctx.createStereoPanner(); p.pan.value = pan; last = last.connect(p); extra.push(p); }
    last.connect(how.under ? this.under : this.film);
    // (begun in its middle it comes up out of nothing; ended before its end it goes down first)
    if (skip > 0) { gain.gain.value = 0; gain.gain.setTargetAtTime(level, t, 0.05); } else gain.gain.value = level;
    if (now + until <= t + (long - skip) / rate) gain.gain.setTargetAtTime(0, Math.max(t, ends - 0.9), 0.18);
    else if (file.takes) gain.gain.setTargetAtTime(0, ends - 0.03, 0.006);
    src.start(t, first + skip);
    src.stop(ends + 0.02);
    const v: Voice = { src, gain, starts: t, ends };
    this.voices.add(v);
    src.onended = () => { this.voices.delete(v); if (this.moving === v) this.moving = null; src.disconnect(); gain.disconnect(); for (const n of extra) n.disconnect(); src.buffer = null; };
    this.duck.hear(cue, now + Math.max(0, wait - 0.1));
    return v;
  }
  private takeOf(cue: Cue, n: number): number {
    const k = otherThan(this.lastTake.get(cue) ?? -1, n, this.dice());
    this.lastTake.set(cue, k);
    return k;
  }
  private fade(v: Voice | null, tau: number): void {
    if (!v || !this.voices.has(v)) return;
    const now = this.ctx.currentTime;
    if (v.starts >= now) { v.src.stop(now); return; }
    v.gain.gain.cancelScheduledValues(now);
    v.gain.gain.setTargetAtTime(0, now, tau);
    v.src.stop(now + tau * 7);
  }
  private knock(t: number, share: number, pan: number): void {
    const now = this.ctx.currentTime, some = (by: number): number => 1 + by * (2 * this.dice() - 1);
    this.play('knock-a', { wait: Math.max(0, t - this.hitOf('knock-a') - now), rate: some(0.035), gain: share * some(0.16), pan, under: true });
    this.play('knock-b', { wait: Math.max(0, t + AXLE - this.hitOf('knock-b') - now), rate: some(0.035), gain: share * some(0.16), pan, under: true });
  }

  /** The camera sets off for `to` and is there in `secs`. The same stop again is a hurry; a move under way goes down as the new one comes up. */
  go(from: number, to: number, secs: number): void {
    const now = this.ctx.currentTime, again = to === this.goes;
    this.fade(this.moving, 0.12); this.fade(this.landing, 0.05);
    this.moving = this.landing = null; this.goes = to; this.duck.forget(now);
    if (!again && to < from) this.play('back', { gain: 0.7 });
    if (this.calm) return;
    if (secs > SHORTEST) { const m = moveAt(from, to, secs, this.hitOf); this.moving = this.play(m.cue, m); }
    // (its weight comes down as the camera stands, not after it)
    const hit = this.hitOf('land'), wait = secs - hit;
    this.landing = this.play('land', { wait: Math.max(0, wait), skip: Math.max(0, -wait) });
    this.there = now + secs;
  }
  /** The camera stands. It lands by itself (go); here only where it came much sooner than was said, or by a cut. */
  arrive(): void {
    const now = this.ctx.currentTime, due = this.there - now;
    this.goes = NaN; this.there = -Infinity;
    if (due > -1 && due < 0.3) return;
    this.fade(this.landing, 0.05);
    this.landing = this.play('land', { gain: this.calm ? 0.6 : 1, skip: Math.max(0, this.hitOf('land') - 0.05) });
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
    const flies = this.play('fly', { skip: gone });
    // (at TAKEN s the hole has taken everything: beds and wheels end with the flight's own cut, not with the next look)
    const now = this.ctx.currentTime, g = this.under.gain, cut = now + Math.max(0, TAKEN - gone);
    this.taken = true;
    g.setTargetAtTime(DUCKED, now, 0.09);
    g.setTargetAtTime(0, Math.max(now + 0.02, cut - 0.08), 0.015);
    return !!flies;
  }
  /** The last sound, and the beds go under it for good. How long it is, s. */
  mosh(): number {
    const now = this.ctx.currentTime;
    for (const b of this.beds) if (b?.src) { b.gain.gain.setTargetAtTime(0, now, 0.35); const src = b.src; b.src = null; src.onended = () => { src.disconnect(); src.buffer = null; }; src.stop(now + 2.4); }
    const v = this.play('mosh');
    return v ? v.ends - now + 0.1 : 0.6;
  }
  private readonly hitOf = (cue: Cue): number => this.files[cue]?.hit ?? 0;
}
const TAU = 0.22;
/** What he does by himself, and how much of its level: a front of energy goes through him most of the time, so it lies with the beds. */
const HIS: Partial<Record<Cue, number>> = { eclipse: 1, gaze: 0.55, pulse: 0.5 };

/** The browser's limiter turns up what it lets through, by this many dB (the standard: 0.6 of what it takes off full scale). */
const MAKEUP = -0.6 * OVER * (1 - 1 / RATIO);
/** The ceiling: a straight line up to 0.8 of full scale, then a bend that never gets over 0.98 of it. */
const CEILING = (() => {
  const n = 4097, c = new Float32Array(n), knee = 0.8, top = 0.98;
  for (let i = 0; i < n; i++) { const x = (i / (n - 1)) * 2 - 1, a = Math.abs(x); c[i] = a <= knee ? x : Math.sign(x) * (knee + (top - knee) * Math.tanh((a - knee) / (top - knee))); }
  return c;
})();
