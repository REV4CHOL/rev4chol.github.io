/** WHAT ABOUT'S FILM MAY COST A PHONE: a slowed screen is no slow machine (pace.ts), and how finely a phone opens (tablet.ts). */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { dueAt, everyNth, HELD, ownRate, SLOWED } from '../src/about/film/pace';
import { CRAWL, crawled, CRAWLS, FINEST, opensAt, phoneFor, tabletFor } from '../src/about/film/tablet';

const stage = readFileSync('src/about/film/stage.ts', 'utf8');
/** the calls of a browser: the screen gives one every `screen` ms, a picture painted takes the card `card` ms and holds the next call until it is done */
function calls(screen: number, card: number, empties: number): number[] {
  const next = (from: number, busy: number): number => (Math.floor((Math.max(from, busy - 0.01)) / screen) + 1) * screen, gaps: number[] = [];
  let at = screen, busy = at + card, was = next(at, busy);
  for (let i = 0; i < empties; i++) { at = was; was = next(at, busy); gaps.push(was - at); }
  return gaps;
}
const asked = (screen: number, card: number): number => { for (let n = 1; ; n++) { const own = ownRate(calls(screen, card, n)); if (own !== null) return own; } };

describe('a slowed screen is no slow machine', () => {
  it('Low Power Mode, a battery saver: 30 or 40 a second, whatever a picture takes', () => {
    for (const card of [2, 12, 30, 45]) for (const hz of [30, 40]) { const own = asked(1000 / hz, card); expect(own).toBeCloseTo(1000 / hz, 1); expect(own > SLOWED && own <= HELD).toBe(true); }
  });
  it('a machine that is late on an ordinary screen is found out, though its pictures come as evenly', () => {
    for (const card of [18, 25, 33, 60]) for (const hz of [50, 60, 120]) expect(asked(1000 / hz, card), `${card} ms at ${hz}`).toBeLessThanOrEqual(SLOWED);
  });
  it('the first empty call may still wait for the last picture: a slow screen takes two, a fast one is known at once', () => {
    expect([ownRate([33.3]), ownRate([33.3, 33.4]), ownRate([33.3, 16.7]), ownRate([16.7])]).toEqual([null, 33.3, 16.7, 16.7]);
    expect(ownRate([33.3], 1)).toBe(33.3);
  });
  it('a picture may take what the grade asks for, or the slowed screen\'s own time; an ordinary screen changes nothing', () => {
    expect([dueAt(60, 0), dueAt(30, 0)]).toEqual([1000 / 60, 1000 / 30]);
    expect([dueAt(60, 33.3), dueAt(60, 25), dueAt(30, 33.3), dueAt(30, 25)]).toEqual([33.3, 25, 1000 / 30, 1000 / 30]);
    expect([everyNth(33.3, 60), everyNth(33.3, 30), everyNth(25, 60)]).toEqual([1, 1, 1]);
  });
  it('one refresh missed is no crawl there, two are', () => {
    const ride = (dt: number, slowed: number): number => { let c = 0; for (let i = 0; i < 100; i++) c = crawled(c, dt, slowed); return c; };
    expect([ride(66.7, 33.3), ride(100, 33.3) > CRAWLS, ride(66.7, 0) > CRAWLS, ride(CRAWL, 0)]).toEqual([0, true, true, 0]);
  });
  it('the stage asks before it blames, wherever it can fall, unless the card itself says that it was busy all the while', () => {
    expect(stage.match(/blame\((dt|mean), /g)).toHaveLength(4);
    expect(stage).toContain('if (card > 0.6 * mean) fall(now); else blame(mean, fall, now);');
    // (every fall there is)
    expect(stage.match(/regrade\((0|grade - 1|Math\.max\(0, grade - [^)]*\)\)|to), (at|now)\)/g)).toHaveLength(4);
  });
});

describe('how finely a phone opens', () => {
  const at = (...a: Parameters<typeof opensAt>): number[] => { const { grade, ceiling } = opensAt(...a); return [grade, ceiling]; };
  it('an iPhone at 900 rows and never finer, another at 720 and up to 900, 4 GB at the least and up to 720', () => {
    expect([at(1, true, 'Apple GPU', true), at(2, false, 'Apple GPU', true), at(0, true, 'Apple GPU', true)]).toEqual([[2, 2], [2, 2], [1, 2]]);
    expect([at(1, false, 'ANGLE (Qualcomm, Adreno (TM) 740)', true), at(1, true, 'Mali-G57', true), at(0, false, undefined, true)]).toEqual([[1, 2], [0, 1], [0, 2]]);
  });
  it('a tablet as before', () => { for (const gpu of ['Apple GPU', 'Mali-G57', undefined]) for (const tier of [0, 1, 2]) for (const small of [true, false]) { const t = opensAt(tier, small, gpu); expect(t.ceiling).toBe(small && gpu !== 'Apple GPU' ? 2 : FINEST); expect(opensAt(tier, small, gpu, true).grade).toBe(t.grade); } });
  it('is told by the screen, whichever way it is held, and nobody is both', () => {
    for (const [w, h] of [[390, 844], [844, 390], [430, 932], [375, 667], [800, 360], [690, 829]]) expect(phoneFor(w, h), `${w} x ${h}`).toBe(true);
    for (const [w, h] of [[744, 1133], [1366, 1024], [800, 1280]]) { expect(phoneFor(w, h), `${w} x ${h}`).toBe(false); expect(tabletFor(w, h, w)).toBe(true); }
  });
  it('a turn leaves the size of a px as it is: by its screen\'s short side, not by the window\'s', () => { expect(stage).toContain('phone ? Math.min(screen.width, screen.height) : tablet ? Math.min(boxW, boxH)'); });
});
