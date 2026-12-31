/** WHAT IS HEARD TO THE MOMENT (owner, 2026-12-31: "when the texts fly in at scene 9, I want SFX design for them. Its entrance, the energy pulsing,
 *  electrictiy lighting etc."; and of him: "every of his movements sent rumbling sounds"). His energy, his head, his hand and the facts' letters all go by
 *  known clocks, so what is heard of them is not a reaction: each sound's loudest moment (`hit` s into its file) is laid on the very moment of the picture,
 *  and it is begun as long before as it needs. What began too late starts in its middle and still hits in time.
 *  Nothing is heard twice and nothing is left out: every kind has one `Due`, which knows the last moment it gave out; a sound that was silenced before its
 *  hit gives its moment back. Pure: no Web Audio, no DOM. */
import { BEAT, CALMS, landsAt, lot, RIPPLE, RIPPLES } from './facts-ride';
import type { Heard } from './heard';
import { nextGrip } from './his-moves';
import { nextFront } from './rig';
import type { Cue } from './sound-mix';

/** One kind of thing that happens at moments of a clock. */
export class Due {
  private last = -Infinity;
  /** The next moment that has to be given out now, being no more than `reach` ahead of `clock`, or NaN. `after` says which is the first one after a moment. */
  next(clock: number, reach: number, after: (t: number) => number): number {
    // (the clock was set back: the ride begins again there)
    if (this.last > clock + reach + 0.5) this.last = -Infinity;
    const at = after(Math.max(this.last, clock));
    if (!(at - clock <= reach)) return NaN;
    this.last = at;
    return at;
  }
  /** It was not heard after all. */
  back(at: number): void { if (at <= this.last) this.last = at - 1e-4; }
  forget(): void { this.last = -Infinity; }
}

/** who is told when a sound was silenced before its hit */
export interface Back { back(at: number): void }
/** One sound to be played: `at` the moment on the sound's own clock when it hits, `moment` the same on its kind's; `heavy`: which of its takes, 0 the first
 *  .. 1 the last, or -1 any. The desk copies what it needs. */
export interface Said { cue: Cue; at: number; gain: number; pan: number; heavy: number; due: Back | null; moment: number }
type Say = (s: Said) => void;
type HitOf = (cue: Cue) => number;

/** How loud he does what he does at so much of its might, against what its file says. All of it is over that: under a strong wind, from the other side of
 *  the ring, he was not heard at all (12 dB under it where the ear is best), and at his nearest there is room for it. */
export const pulseGain = (might: number): number => 1.65 * might, turnGain = (might: number): number => 1.5 * Math.sqrt(might), GRIPS_AT = 1.4;
/** the least time between two great strokes, s */
export const BOLTS = 9;

export class Score {
  private readonly pulse = new Due(); private readonly heave = new Due(); private readonly settle = new Due(); private readonly grip = new Due();
  private readonly fly = new Due(); private readonly land = new Due(); private readonly first = new Due(); private readonly strike = new Due(); private readonly ripple = new Due();
  private readonly front = { at: 0, might: 0 }; private might = 0; private n = 0; private line = 0;
  private readonly out: Said = { cue: 'pulse', at: 0, gain: 1, pan: 0, heavy: -1, due: null, moment: 0 };
  private seen = NaN; private bolted = -Infinity; private wasOut = 0; private over = NaN; private overAt = NaN; private speed = 0;
  private readonly fronts = (t: number): number => { nextFront(t, this.front); this.might = this.front.might; return this.front.at; };

  /** `lead`: from the film's clock to the sound's; `ahead`: how far ahead a sound is handed over. */
  tell(h: Heard, now: number, lead: number, ahead: number, hitOf: HitOf, say: Say): void {
    // (a clock that stands, under the loading screen or between two pictures: nothing comes nearer, so nothing is begun)
    const stood = !(Math.abs(h.clock - this.seen) > 0);
    this.seen = h.clock;
    if (stood || h.flying >= 0) return;
    this.his(h, lead, ahead, hitOf, say);
    this.letters(h, now, ahead, hitOf, say);
  }
  private give(say: Say, cue: Cue, at: number, gain: number, due: Back | null, moment: number, pan = 0, heavy = -1): void {
    const o = this.out;
    o.cue = cue; o.at = at; o.gain = gain; o.due = due; o.moment = moment; o.pan = pan; o.heavy = heavy;
    say(o);
  }

  /* ---- him: by the train's clock */
  private his(h: Heard, lead: number, ahead: number, hitOf: HitOf, say: Say): void {
    const t = h.clock;
    for (let at = this.pulse.next(t, hitOf('pulse') + ahead, this.fronts); at === at; at = this.pulse.next(t, hitOf('pulse') + ahead, this.fronts)) this.give(say, 'pulse', lead + at, pulseGain(this.might), this.pulse, at);
    this.turn(h, 'heave', this.heave, lead, hitOf('heave') + ahead, say);
    this.turn(h, 'settle', this.settle, lead, hitOf('settle') + ahead, say);
    const at = this.grip.next(t, hitOf('grip') + ahead, nextGrip);
    if (at === at) this.give(say, 'grip', lead + at, GRIPS_AT, this.grip, at);
  }
  private turns: Heard['turns'] = [];
  private readonly setsOff = (t: number): number => { for (const q of this.turns) if (q.from > t) { this.might = q.might; return q.from; } return Infinity; };
  private readonly arrives = (t: number): number => { for (const q of this.turns) if (q.to > t) { this.might = q.might; return q.to; } return Infinity; };
  private turn(h: Heard, cue: 'heave' | 'settle', due: Due, lead: number, reach: number, say: Say): void {
    this.turns = h.turns;
    const at = due.next(h.clock, reach, cue === 'heave' ? this.setsOff : this.arrives);
    if (at === at) this.give(say, cue, lead + at, turnGain(this.might), due, at);
  }

  /* ---- the letters: by their own */
  private many = 0;
  private readonly lands = (u: number): number => { for (let l = 0; l < this.many; l++) if (landsAt(l) > u) { this.line = l; return landsAt(l); } return Infinity; };
  /** the great strokes of the arrival: with the first landing and with the last */
  private readonly great = (u: number): number => (landsAt(0) > u ? landsAt(0) : this.many > 1 && landsAt(this.many - 1) > u ? landsAt(this.many - 1) : Infinity);
  /** the small lightning that is drawn (facts-ride.ts, strikeAt): one place in each BEAT, some of them empty */
  private readonly strikes = (u: number): number => {
    const calm = landsAt(this.many - 1) + CALMS;
    for (let b = Math.max(0, Math.floor((u - calm) / BEAT + 1e-6) + (u >= calm ? 1 : 0)); ; b++) { this.n = this.many + b; if (lot(this.n) >= 0.3) { this.line = Math.floor(lot(this.n * 3 + 1) * this.many); return calm + b * BEAT; } }
  };
  private rises = 0;
  private readonly rings = (t: number): number => (Math.floor((t - this.rises) / RIPPLE + 1e-9) + 1) * RIPPLE + this.rises;

  private letters(h: Heard, now: number, ahead: number, hitOf: HitOf, say: Say): void {
    const { u, q, many, near, over } = h.facts, out = this.wasOut;
    this.wasOut = u < 0 ? 0 : q;
    if (u < 0) { this.fly.forget(); this.land.forget(); this.first.forget(); this.strike.forget(); this.over = NaN; this.leapt.at = -Infinity; return; }
    // (the camera leaves: all of them go back at once, heard once, and nothing more is begun)
    if (q > 0) { this.over = NaN; if (out <= 0 && u > 0.35 && near.length) this.give(say, 'line-back', now + hitOf('line-back'), 1, null, 0); return; }
    this.many = many;
    if (!many) return;
    const from = now - u, last = landsAt(many - 1);
    // each line: its flight ends on its landing; the last lands the heaviest
    for (let at = this.fly.next(u, hitOf('line-fly') + ahead, this.lands); at === at; at = this.fly.next(u, hitOf('line-fly') + ahead, this.lands)) this.give(say, 'line-fly', from + at, this.line === many - 1 ? 0.7 : 0.55, this.fly, at);
    for (let at = this.land.next(u, hitOf('line-land') + ahead, this.lands); at === at; at = this.land.next(u, hitOf('line-land') + ahead, this.lands)) this.give(say, 'line-land', from + at, 0.42 + (0.24 * (this.line + 1)) / many, this.land, at, 0, many > 1 ? this.line / (many - 1) : 1);
    for (let at = this.first.next(u, hitOf('bolt') + ahead, this.great); at === at; at = this.first.next(u, hitOf('bolt') + ahead, this.great)) { this.bolted = now; this.give(say, 'bolt', from + at, at === last ? 0.66 : 0.46, this.first, at); }
    // the lightning along the letters: each as strong as its own lot says; now and then a great stroke in its place
    for (let at = this.strike.next(u, Math.max(hitOf('strike'), hitOf('bolt')) + ahead, this.strikes); at === at; at = this.strike.next(u, Math.max(hitOf('strike'), hitOf('bolt')) + ahead, this.strikes)) {
      if ((near[this.line] ?? 0) < 0.9) continue; // (it is not drawn while its line is not in the open)
      const k = lot(this.n * 5 + 3), side = 0.6 * (2 * lot(this.n) - 1);
      if (lot(this.n * 11 + 5) < 0.14 && now - this.bolted >= BOLTS) { this.bolted = now; this.give(say, 'bolt', from + at, 0.36 + 0.2 * k, this.strike, at, side); }
      else this.give(say, 'strike', from + at, 0.12 + 0.5 * k * k, this.strike, at, side);
    }
    // the ring that runs out over the disc: by the train's clock, loudest as it comes up
    this.rises = Math.min(RIPPLE / 4, hitOf('ripple'));
    if (u > last + RIPPLES - 0.3) {
      const at = this.ripple.next(h.clock, hitOf('ripple') + ahead, this.rings);
      if (at === at) this.give(say, 'ripple', now + at - h.clock, 0.7 + 0.3 * lot(Math.round(at / RIPPLE)), this.ripple, at);
    }
    this.leaps(h.clock, over, u > last, now, hitOf('leap') + ahead, say);
  }
  /** THE LEAP goes by how far his face has come, not by a clock: how soon it is half-way over is told by how fast it comes. */
  private leaps(clock: number, over: number, stand: boolean, now: number, reach: number, say: Say): void {
    const dt = clock - this.overAt;
    if (over === over && this.over === this.over && dt > 0 && dt < 0.5) { const v = (this.over - over) / dt; this.speed = this.speed ? this.speed + (v - this.speed) * 0.2 : v; } else if (dt !== 0) this.speed = 0;
    this.over = over; this.overAt = clock;
    if (!stand || !(over > 0) || !(this.speed > 0.01)) return;
    const at = clock + over / this.speed;
    // (one a passing: the next is a whole lap away)
    if (at - clock > reach || Math.abs(at - this.leapt.at) < 20) return;
    this.leapt.at = at;
    this.give(say, 'leap', now + at - clock, 1, this.leapt, at);
  }
  private readonly leapt = { at: -Infinity, back(): void { this.at = -Infinity; } };
}
