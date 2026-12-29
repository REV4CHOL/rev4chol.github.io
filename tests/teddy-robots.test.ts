import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import cast from '../src/lib/cast.json';
import { CHANNELS } from '../src/works/channels';
import { castFor, spotsFor, USUAL, type BakedFigure } from '../src/works/life-cast';
import { airTo, createLife, keep, startle, stepLife, stream, toFloor, type Giant, type Life } from '../src/works/life-plan';
import { radiusOf, slabBox } from '../src/works/slab';
import { ACTS, createDen, giant, nearestToy, SHELVED, stepBear, type Act, type BearSenses, type Den, type Toy } from '../src/works/teddy/plan';
import sheet from '../src/works/teddy/sheet.json';
import { chapterFloor } from './chapter-floor';
import { opened } from './floor-view';

/** THE TEDDY AND THE ROBOTS, one floor, both plans as the page runs them (owner, 2026-12-29: "make the bear have a hitbox
 *  detection, so he would automatically avoid colliding and phasing through the robots"). Before it he walked into one
 *  of them about 400 to 700 times an hour and stood in one for a quarter of it and more. */
const clips = sheet.clips as Record<string, number[]>;
interface Stage { life: Life; bear: Den; step(): void; toys(): Toy[] }
function stage(key: (typeof CHANNELS)[number]['key'], w: number, h: number, fine: boolean, seed: number): Stage {
  const f = chapterFloor(key), c = f.carpet, m = toFloor((c.minX + c.maxX) / 2, (c.minY + c.maxY) / 2), o = opened(f, w, h, fine);
  const { kinds, counts } = castFor(cast.figures as unknown as Record<string, BakedFigure>, USUAL, o.castDot), closed = [slabBox(c)];
  const life = createLife(f.panes, f.world, kinds, counts, o.view, seed, spotsFor(c), o.avoid, closed);
  const toys = (): Toy[] => life.actors.map((a) => { const k = kinds[a.kind]; return { figure: k.figure, u: a.u, v: a.v, walks: k.gait === 'walk', body: k.body }; });
  const senses = (): BearSenses => ({ pointer: null, awake: null, view: o.view, avoid: o.avoid, toys: toys(), dot: o.dot, toyDot: o.toyDot });
  const bear = createDen({ panes: f.panes, films: f.films, closed, world: f.world, ring: { ...m, r: (1.58 * radiusOf(c)) / 0.8 }, len: (k) => clips[k].length, rand: stream(seed), senses: senses() })!;
  return {
    life, bear, toys,
    step() { // (the order of a frame: works/world.ts ticks the cast, then him)
      stepLife(life, { ...senses(), giant: giant(bear) });
      stepBear(bear, senses());
      const b = bear.bear;
      if (b.startle) { startle(life, b.startle, b); b.startle = null; }
      if (b.fx.hold >= 0) keep(life.actors[b.fx.hold]);
      bear.toys = toys();
    },
  };
}

describe('he and the robots are solid to each other', () => {
  const seen = new Set<string>();
  const rooms = [...CHANNELS.flatMap(({ key }) => [[key, 1920, 950, true, 1], [key, 1440, 790, true, 2], [key, 1366, 939, false, 3]] as const), ['human', 1024, 1270, false, 5], ['human', 1024, 1270, false, 7]] as const; // (the last two: where the sheep he had hugged stood between him and his way out)
  it.concurrent.each(rooms)('%s in a window of %i x %i: forty minutes, and neither is ever inside the other', async (key, w, h, fine, seed) => {
    const s = stage(key, w, h, fine, seed), d = s.bear;
    let went = 0, waited = 0, freed = -1, was = -Infinity;
    for (let i = 0; i < 28_800; i++) {
      s.step();
      const { bear: b } = d;
      seen.add(b.act);
      if (b.queue[0]?.k === 'go') went++;
      if (d.wait) waited++;
      const hugs = b.act === 'hug' ? b.fx.hold : -1;
      if (hugs >= 0) { freed = hugs; was = -Infinity; } else if (b.act !== 'hug') freed = -1;
      if (b.sunk || b.fx.mask) continue; // (behind a film's edge, where no robot goes)
      for (const [k, t] of d.toys.entries()) {
        if (k === hugs || k === b.fx.lent) continue;
        const { air } = nearestToy({ ...d, toys: [t], bear: { ...b, fx: { ...b.fx, hold: -1, lent: -1 } } });
        // (the one he has just let out of his arms stands at his side till one of them goes, and never nearer)
        if (k === freed && air >= Math.max(-22, was - 0.01)) { was = air; continue; }
        if (air < -2) throw new Error(`step ${i}: ${b.act} ${b.clip}, ${t.figure} ${Math.round(air)} floor units inside him`);
      }
    }
    expect(went / 28_800, 'he still gets about').toBeGreaterThan(0.25); // (0.35 until he had a home, and the box to go to its other sides in)
    expect(waited / 28_800, 'he hardly ever stands waiting').toBeLessThan(0.08);
  }, 60_000);
  it('and he still does all he did', () => {
    expect([...ACTS, 'chase'].filter((a) => a !== 'lake' && !SHELVED.has(a as Act) && !seen.has(a))).toEqual([]); // (the lake lies past the screen's edge at the opening: tests/teddy.test.ts)
  });
  it('one that stands where he sits down leaves, and not through him', () => {
    const slow: string[] = [];
    let met = 0, penned = 0;
    for (const { key } of CHANNELS) for (let seed = 1; seed <= 4; seed++) {
      const { life, bear: d } = stage(key, 1920, 950, true, seed);
      for (const [n, a] of life.actors.entries()) { // (he takes the free ground nearest to it)
        const k = life.kinds[a.kind], g0 = giant(d), back = { u: d.bear.u - g0.at[0][0].u, v: d.bear.v - g0.at[0][0].v };
        let at = null, far = Infinity;
        for (let i = 0; i < d.blocked.length; i++) {
          if (d.blocked[i]) continue;
          const p = { u: d.grid.u0 + ((i % d.grid.cols) + 0.5) * 80 - back.u, v: d.grid.v0 + (Math.floor(i / d.grid.cols) + 0.5) * 80 - back.v }, f = Math.hypot(p.u - a.u, p.v - a.v);
          if (f > 60 && f < far) { far = f; at = p; }
        }
        const g: Giant = { ...g0, at: [[at!, at!]], held: -1 };
        let air = airTo(g, k, a), steps = 0;
        if (air > -10) continue;
        met++;
        Object.assign(a, { state: 'idle', goal: null, wait: 50, more: 0, hurry: 0 });
        for (; steps < 120 && air < -1; steps++) {
          stepLife(life, { pointer: null, awake: null, view: life.view, giant: g });
          const now = airTo(g, k, a);
          expect(now, `${key} ${seed} ${k.figure} ${n} step ${steps}`).toBeGreaterThan(air - 12);
          air = now;
        }
        if (steps < 72) continue;
        // (shut in between him and the films, with no free cell beside it further off, it has to wait for him to go)
        const { grid } = life, c = Math.floor((a.u - grid.u0) / 80), r = Math.floor((a.v - grid.v0) / 80);
        const out = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([x, y]) => !life.blocked[a.kind][(r + y) * grid.cols + c + x] && airTo(g, k, { u: grid.u0 + (c + x + 0.5) * 80, v: grid.v0 + (r + y + 0.5) * 80 }) > air + 5);
        if (out) slow.push(`${key} ${seed} ${k.figure} ${n}: ${Math.round(air)} after ${steps}`); else penned++;
      }
    }
    expect(met).toBeGreaterThan(80);
    expect(slow).toEqual([]);
    expect(penned).toBeLessThan(met / 25);
  });
  it('the page tells the robots where he is at every step of his, moving or not', () => {
    const view = readFileSync('src/works/teddy/view.ts', 'utf8');
    expect(view).toMatch(/const mind = \(\): void => \{ if \(den\) o\.life\.mind\(/);
    expect(view.match(/\bmind\(\);/g)!.length).toBe(2);
  });
});
