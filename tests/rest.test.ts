import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { quality, tickFps, type Tier } from '../src/lib/quality';
import { changes, FloorRest, restCap, REST_AFTER, REST_FPS, type Stir } from '../src/works/rest';

/** A WEAK DEVICE AT REST (spec 2026-12-29-work-performance-design, 8): the one thing of that round a careful eye could name. */
describe('how often a floor draws', () => {
  it('a weak device at BALANCED or FULL draws thirty a second once nothing has stirred for 0.9 s', () => {
    for (const tier of [1, 2] as Tier[]) {
      expect(restCap(tier, true, REST_AFTER)).toBe(REST_FPS);
      expect(restCap(tier, true, REST_AFTER - 1)).toBe([30, 60, 0][tier]);
      expect(restCap(tier, true, 0)).toBe([30, 60, 0][tier]);
    }
    expect([REST_AFTER, REST_FPS]).toEqual([900, 30]);
  });
  it('a strong one never rests, and LITE keeps the cap it has', () => {
    for (const tier of [0, 1, 2] as Tier[]) expect(restCap(tier, false, 1e9)).toBe([30, 60, 0][tier]);
    expect(restCap(0, true, 1e9)).toBe(30);
  });
});

describe('what has changed since it was last asked', () => {
  it('says yes the first time, then only for a value that is another one', () => {
    const moved = changes();
    expect(moved(1, 'a', null)).toBe(true);
    expect(moved(1, 'a', null)).toBe(false);
    expect(moved(1, 'b', null)).toBe(true);
    expect(moved(1, 'b', undefined)).toBe(true);
    expect(moved(1, 'b', undefined)).toBe(false);
    expect(moved(NaN, 'b', undefined)).toBe(true);
    expect(moved(NaN, 'b', undefined)).toBe(false); // (a place not known yet is not a new one at every tick)
  });
});

describe('a floor that rests and is stirred', () => {
  afterEach(() => { vi.restoreAllMocks(); });
  /** a floor ticked every 16 ms for `ms`, then its cap and what the level was told */
  const floor = (weak: boolean, tier: Tier = 1) => {
    vi.spyOn(quality, 'tier').mockReturnValue(tier);
    const said = vi.spyOn(quality, 'rest').mockImplementation(() => {});
    const rest = new FloorRest(weak), ticker = { maxFPS: 0 }, at: Stir = { x: 10, y: 20, scale: 0.4, seen: null, busy: false };
    let now = 5000;
    const run = (ms: number, step = 16): number => { for (const end = now + ms; now < end;) { now += step; rest.tick(ticker, at, now); } return ticker.maxFPS; };
    return { at, run, resting: () => said.mock.lastCall![0], skip: (ms: number) => { now += ms; } };
  };
  const FULL_RATE = tickFps(60), RESTS = tickFps(REST_FPS);

  it('it opens at its own rate and comes to rest', () => {
    const f = floor(true);
    expect(f.run(800)).toBe(FULL_RATE); expect(f.resting()).toBe(false);
    expect(f.run(200)).toBe(RESTS); expect(f.resting()).toBe(true);
    expect(f.run(60_000, 33)).toBe(RESTS); expect(f.resting()).toBe(true); // (told at every tick: quality.ts lets the word lapse)
  });

  const stirs: [string, (s: Stir) => void][] = [
    ['a drag, a glide or an arrow key', (s) => { s.x += 0.5; }], ['a glide up or down', (s) => { s.y -= 0.5; }], ['a wheel or a pinch', (s) => { s.scale *= 1.01; }],
    ['a mouse that comes', (s) => { s.seen = { x: 3, y: 4 }; }], ['a hand on it, a film awake, a flight', (s) => { s.busy = true; }],
  ];
  it.each(stirs)('%s brings its own rate back at the next tick', (_name, stir) => {
    const f = floor(true);
    f.run(2000, 33);
    stir(f.at);
    expect(f.run(16)).toBe(FULL_RATE); expect(f.resting()).toBe(false);
    f.at.busy = false;
    expect(f.run(850)).toBe(FULL_RATE);
    expect(f.run(100)).toBe(RESTS);
  });

  it('as long as a hand is on it or a film is awake it does not rest; a mouse that lies still lets it', () => {
    const f = floor(true, 2);
    f.at.seen = { x: 5, y: 5 };
    f.at.busy = true;
    expect(f.run(10_000)).toBe(0);
    f.at.busy = false;
    f.run(500); f.at.seen = { x: 5, y: 5 }; // (seen again at the same place)
    expect(f.run(500)).toBe(RESTS);
  });

  it('a floor that stood still (THE LIST, a hidden page) begins again at its own rate', () => {
    const f = floor(true);
    expect(f.run(2000, 33)).toBe(RESTS);
    f.skip(30_000);
    expect(f.run(16)).toBe(FULL_RATE);
  });

  it('a strong machine is never slowed and never said to rest', () => {
    const f = floor(false, 2);
    expect(f.run(60_000)).toBe(0); expect(f.resting()).toBe(false);
  });

  it('the floor tells it all of that at every tick', () => {
    const world = readFileSync('src/works/world.ts', 'utf8'), from = world.indexOf('app.ticker.add((tk) => {'), tick = world.slice(from, world.indexOf('\n    });', from));
    expect(tick).toContain('w.rest.tick(app.ticker, {');
    for (const what of ['w.worldC.x', 'w.worldC.y', 'w.worldC.scale.x', 'seen: w.seen', 'w.pan.dragging', 'w.hoveredSlug !== null', 'w.entering', 'w.exiting', 'w.strayHold > 0']) expect(tick).toContain(what);
  });
});
