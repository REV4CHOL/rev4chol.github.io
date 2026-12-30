/** PACE: A SCREEN FASTER THAN 60 A SECOND IS PAINTED EVERY nth REFRESH (a tablet or laptop at 120, a monitor at 144, 165 or 240). At the
 *  display's own rate a floor did two to four times the work for pictures nobody could tell apart, and Pixi's own cap paints a 144 Hz
 *  screen after two refreshes, then after three. n is the largest that still gives what was asked for: 120 → every 2nd, 144 → 2nd,
 *  165 → 2nd, 240 → 4th. Pure; no Pixi. */

/** Refreshes are told this many at a time. The display's own are the middle one of them and those near it: a missed refresh or two
 *  moves nothing, and whole ms (5, 6, 5, 6 at 180 Hz) come out at what they stand for. */
const TOLD = 24;
/** Longer than this, ms, is a page that was hidden or a stall, no refresh. */
const GAP = 60;
/** A browser may tell whole ms only, and 120 is 119.88: this much short of the rate asked for is still that rate. */
const SHORT = 1.02;

/** Every nth refresh of a display that gives one each `period` ms, for `want` pictures a second or a little more. */
export const nth = (period: number, want: number): number => Math.max(1, Math.floor((1000 * SHORT) / want / period));

export class Pace {
  /** ms from one refresh to the next, as this page sees them; until it has seen enough, a 60 Hz screen's */
  period = 1000 / 60;
  private told: number[] = [];
  private seen = -Infinity;
  private last = -Infinity;

  /** At every refresh, `now` as the browser tells it: is this one to be painted? By the clock and not by counting, so that a picture
   *  which took longer than a refresh is followed by the next one in its turn. */
  due(now: number, want = 60): boolean {
    const gap = now - this.seen;
    this.seen = now;
    if (gap > 0 && gap < GAP && this.told.push(gap) === TOLD) {
      const middle = this.told.sort((a, b) => a - b)[TOLD >> 1], own = this.told.filter((g) => Math.abs(g - middle) < 0.3 * middle);
      this.period = own.reduce((s, g) => s + g, 0) / own.length;
      this.told = [];
    }
    const n = nth(this.period, want);
    if (n > 1 && now > this.last && now - this.last < (n - 0.5) * this.period) return false;
    this.last = now;
    return true;
  }
}
