/** WHAT OF HIM IS HEARD BEFORE IT IS SEEN (owner, 2026-12-31: "the SFX need to evoke the scale of GOD, like every of his movements sent rumbling sounds").
 *  What is as heavy as a mountain begins to be heard before it moves, so the sound has to know a few seconds ahead when his head sets off and when it arrives.
 *  It is read off the rig's own motion (rig.ts), looked at a little ahead: nothing here moves him. Pure; no DOM. */
import type { Turn } from './heard';
import { armAt, GRIP, handAt, LATE, shutAt } from './rig';

/** His head is seen to move from this much of its fastest on: half a degree a second. */
export const MOVES = 0.1;
/** how far ahead it looks (his longest turn and the charge before it), how finely, s; and how many such steps in one picture */
const SEES = 8, STEP = 0.25, A_LOOK = 2;

export interface Turns {
  /** The turns under way or coming at `t`. The same list each time, written over: nothing is made in a picture. */
  at(t: number): readonly Turn[];
}
/** `speed`: how fast his head turns at any moment, 0..1. */
export function openTurns(speed: (t: number) => number): Turns {
  const turns: Turn[] = [], spare: Turn[] = [];
  let last = NaN, seen = NaN, was = 0, began = NaN, most = 0;
  /** the moment between two at which it passes MOVES */
  const passes = (a: number, b: number): number => {
    const up = speed(b) > MOVES;
    for (let i = 0; i < 9; i++) { const m = (a + b) / 2; if (speed(m) > MOVES === up) b = m; else a = m; }
    return (a + b) / 2;
  };
  return {
    at(t) {
      // (set back, or on beyond what is known: begun anew. A turn under way then has no beginning, only its arrival)
      if (!(t >= last - 0.5 && t <= seen)) { while (turns.length) spare.push(turns.pop()!); seen = t; was = speed(t); began = was > MOVES ? -Infinity : NaN; most = was; }
      last = t;
      while (turns.length && turns[0].to < t - 1) spare.push(turns.shift()!);
      for (let i = 0; i < A_LOOK && seen < t + SEES; i++) {
        const to = seen + STEP, v = speed(to);
        if (v > MOVES) { if (was <= MOVES) { began = passes(seen, to); most = 0; } most = Math.max(most, v); }
        else if (was > MOVES) { const q = spare.pop() ?? { from: 0, to: 0, might: 0 }; q.from = began; q.to = passes(seen, to); q.might = most; turns.push(q); }
        seen = to; was = v;
      }
      return turns;
    },
  };
}

/* ------------------------------------------------------------------------------------ the arm, the hand, the ring */
const FINGERS = Object.values(LATE).slice(0, 4);
/** how fast his four fingers close at `t`, all together (1: one whole closing a second) */
const closing = (t: number): number => { let s = 0; for (const late of FINGERS) s += (shutAt(t + 0.05, late) - shutAt(t - 0.05, late)) / 0.1; return s; };
/** the moment of their round at which they close fastest, s: found once */
const GRIPS = (() => { let best = 0; for (let t = 0; t < GRIP; t += 0.05) if (closing(t) > closing(best)) best = t; return best; })();
/** the next time they do, after `t` */
export const nextGrip = (t: number): number => (Math.floor((t - GRIPS) / GRIP + 1e-9) + 1) * GRIP + GRIPS;

const apart = (a: readonly number[], b: readonly number[]): number => Math.hypot(a[0] - b[0], a[1] - b[1]);
/** HOW MUCH OF HIS MASS IS ON THE MOVE, 0..1: his head above all, then the raised arm (330 dots long, 0.4 of a degree a second), the hand and its fingers.
 *  The ring of blocks goes round for ever: that is the little that is left when all of him rests. `turning`: as the rig says it. */
export function massAt(t: number, turning: number): number {
  const arm = apart(armAt(t + 0.1), armAt(t - 0.1)) / 0.2, hand = apart(handAt(t + 0.1), handAt(t - 0.1)) / 0.2;
  return Math.min(1, 0.03 + 0.95 * Math.pow(turning, 0.8) + 0.16 * arm + 0.05 * hand + 0.1 * Math.abs(closing(t)));
}
