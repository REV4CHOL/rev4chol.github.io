import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { quality, tickFps, type Tier } from '../src/lib/quality';
import { changes, FloorRest, restCap, REST_AFTER, REST_FPS, type Stir } from '../src/works/rest';

/** A WEAK DEVICE AT REST (spec 2026-12-29-work-performance-design, 8): the one thing of that round a careful eye could name. */
describe('how often a floor draws', () => {
  it('a weak device that does not keep up, at BALANCED or FULL, draws thirty a second once nothing has stirred for 0.9 s', () => {
    for (const tier of [1, 2] as Tier[]) {
      expect(restCap(tier, true, REST_AFTER)).toBe(REST_FPS);
      expect(restCap(tier, true, REST_AFTER - 1)).toBe([30, 60, 0][tier]);
      expect(restCap(tier, true, 0)).toBe([30, 60, 0][tier]);
    }
    expect([REST_AFTER, REST_FPS]).toEqual([900, 30]);
  });
  it('any other never rests, and LITE keeps the cap it has', () => {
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

// (they step twelve times a second and were placed sixty)
describe('the cast and the teddy are placed again only when they or the view moved', () => {
  const life = readFileSync('src/works/life.ts', 'utf8'), teddy = readFileSync('src/works/teddy/view.ts', 'utf8');
  const guard = (s: string): string => { const at = s.indexOf('if (!moved('); expect(at).toBeGreaterThan(s.indexOf('function place(settled')); return s.slice(at, s.indexOf('stepped = false;', at)); };
  it('by everything they are placed from', () => {
    for (const what of ['settled', 's, res', 'worldC.x, worldC.y', 'layer.x, layer.y', 'over, over?.x, over?.y', 'by.x, by.y', ') && !stepped) return;']) expect(guard(life), what).toContain(what);
    for (const what of ['settled', 'worldC.scale.x', 'renderer.resolution', 'worldC.x, worldC.y', 'layer.x, layer.y', 'front.x, front.y', "desk.inked === ''", ') && !stepped) return;']) expect(guard(teddy), what).toContain(what);
  });
  it('and at once after a step, and after anything else that changes how they stand', () => {
    for (const change of ['stepLife(life, senses);', 'startle(life, at, from);', 'keep(a);']) expect(life).toContain(`${change} stepped = true;`);
    expect(life).toMatch(/poke: \(x, y\) => \{ stepped = true;/);
    expect(teddy).toMatch(/poke: \(x, y\) => \{ stepped = true;/);
    expect(teddy).toMatch(/bases\.set\(i, t\); stepped = true;/);
    expect(teddy).toMatch(/function touch\(\): void \{\s+if \(!den\) return;\s+stepped = true;/); // (every step of his, his lights, his size)
    expect(teddy).toMatch(/den\.opening = null;\s+stepped = true;/);
  });
  it('his larger picture is drawn at one desk for each renderer, and drawn again when the card has lost it', () => {
    // (Pixi keeps the buffers of whatever a renderer has drawn for as long as that renderer lives, and it outlives the floors)
    expect(teddy.match(/new Sprite\(\)/g)).toHaveLength(1); // (himself)
    expect(teddy.match(/new (?:Plain|Fine)Pen\(\)/g)).toHaveLength(2); // (the pens of the desk: a tablet's, a PC's)
    expect(teddy).toMatch(/const desks = new WeakMap<Renderer, Desk>\(\);/);
    expect(teddy).toMatch(/front\.once\('destroyed', \(\) => \{ for \(const pen of desk\.pens\.children\) pen\.rest\(\); desk\.inked = '';/);
    for (const lost of ["once('unload', () => { if (desk.large === large) { desk.lost = true; desk.inked = ''; } });", 'desk.large && !desk.lost &&', "'webglcontextrestored', () => { made.inked = ''; }"]) expect(teddy).toContain(lost);
  });
});

describe('a floor that rests and is stirred', () => {
  afterEach(() => { vi.restoreAllMocks(); });
  /** a floor ticked every 16 ms for `ms`, then its cap and what the level was told */
  const floor = (weak: boolean, tier: Tier = 1, keepsUp = false) => {
    vi.spyOn(quality, 'tier').mockReturnValue(tier);
    vi.spyOn(quality, 'keepsUp').mockReturnValue(keepsUp);
    const said = vi.spyOn(quality, 'rest').mockImplementation(() => {});
    const rest = new FloorRest(weak), ticker = { maxFPS: 0 }, at: Stir = { x: 10, y: 20, scale: 0.4, seen: null, busy: false };
    let now = 5000;
    const run = (ms: number, step = 16): number => { for (const end = now + ms; now < end;) { now += step; rest.tick(ticker, at, now); } return ticker.maxFPS; };
    return { at, run, resting: () => said.mock.lastCall![0], skip: (ms: number) => { now += ms; } };
  };
  const FULL_RATE = tickFps(60), RESTS = tickFps(REST_FPS);

  it('a tablet or a small laptop that keeps up is never slowed, however long nobody touches it (owner, 2026-12-31: "super laggy")', () => {
    for (const tier of [1, 2] as Tier[]) { const f = floor(true, tier, true); expect(f.run(60_000)).toBe(tickFps([30, 60, 0][tier])); expect(f.resting()).toBe(false); }
  });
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
    const world = readFileSync('src/works/world.ts', 'utf8').replace(/\r\n/g, '\n'), from = world.indexOf('const tick = (tk: Ticker): void => {'), tick = world.slice(from, world.indexOf('\n    };', from));
    expect(tick).toContain('w.rest.tick(app.ticker, {');
    for (const what of ['w.worldC.x', 'w.worldC.y', 'w.worldC.scale.x', 'seen: w.seen', 'w.pan.dragging', 'w.hoveredSlug !== null', 'w.entering', 'w.exiting', 'w.strayHold > 0']) expect(tick).toContain(what);
  });
});
