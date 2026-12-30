/** REST (owner, 2026-12-29: "optimise overall performance ... especially for older devices or low-end devices"; of the ways
 *  shown they took "Same look, deeper fix"). A weak device THAT DOES NOT KEEP UP (lib/quality.ts Keeps, since 2026-12-31)
 *  draws thirty pictures a second while nothing is touched and nothing moves; the first touch, move, wheel, drag, film awake or flight brings the tier's own rate back with the next
 *  picture. Everything that lives on the floor goes by time, not by pictures, so it goes on at its own pace. A machine of
 *  the strong class never rests, and at LITE thirty is the cap already.
 *
 *  Here too: `changes`, for what is drawn the same as long as nothing it is drawn from has moved. No Pixi. */
import { maxFpsFor, quality, tickFps, type Tier } from '../lib/quality';

/** The floor has been still for this long before it rests, ms. */
export const REST_AFTER = 900;
/** ...and then draws this often, a second. */
export const REST_FPS = 30;
/** A gap between two ticks as long as this is no slow frame: the floor stood still (THE LIST, a hidden page) and begins again. */
const STOOD = 500;

/** How often a floor may draw, pictures a second (0: as often as the screen), nothing having stirred for `still` ms. `tired`: weak, and
 *  it does not keep up. */
export function restCap(tier: Tier, tired: boolean, still: number): number {
  return tired && tier > 0 && still >= REST_AFTER ? REST_FPS : maxFpsFor(tier);
}

/** Has any of these changed since it was last asked? The first time, yes. */
export function changes(): (...now: unknown[]) => boolean {
  let was: unknown[] | null = null;
  return (...now) => {
    let moved = was === null || was.length !== now.length;
    for (let i = 0; !moved && i < now.length; i++) moved = !Object.is(now[i], was![i]);
    was = now;
    return moved;
  };
}

/** What stirs a floor: where it stands and how near (a drag, a glide, a wheel, a pinch), where the pointer or the last
 *  finger was seen, and whether a hand is on it, a film is awake or opening, or its panes are in flight. */
export interface Stir { x: number; y: number; scale: number; seen: { x: number; y: number } | null; busy: boolean }

export class FloorRest {
  private moved = changes();
  private stirred = -Infinity;
  private ticked = -Infinity;

  constructor(private weak = quality.report().weak !== null) {}

  /** At every tick of the floor's: how often the next pictures come. */
  tick(ticker: { maxFPS: number }, s: Stir, now = performance.now()): void {
    // (where it was seen, not when: a mouse that lies still may go on telling)
    const moved = this.moved(s.x, s.y, s.scale, s.seen?.x, s.seen?.y);
    if (moved || s.busy || now - this.ticked > STOOD) this.stirred = now;
    this.ticked = now;
    const tier = quality.tier(), cap = restCap(tier, this.weak && !quality.keepsUp(), now - this.stirred);
    ticker.maxFPS = tickFps(cap);
    quality.rest(cap !== maxFpsFor(tier));
  }
}
