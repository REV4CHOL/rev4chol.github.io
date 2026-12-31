/** WHAT ABOUT'S FILM MAY COST A PHONE: a slowed screen is no slow machine (pace.ts), and how finely a phone opens (tablet.ts). */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { dueAt, everyNth, HELD, ownRate, SLOWED } from '../src/about/film/pace';
import { CRAWL, crawled, CRAWLS } from '../src/about/film/tablet';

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
  it('the stage asks before it blames, everywhere it can fall without the card\'s own word', () => {
    expect(stage.match(/blame\((dt|mean), /g)).toHaveLength(3);
    // (every fall there is: in the three, and the one the card's clock gives the reason for)
    expect(stage.match(/regrade\((0|grade - 1|Math\.max\(0, grade - [^)]*\)\)|to), (at|now)\)/g)).toHaveLength(4);
  });
});
