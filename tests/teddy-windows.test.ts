import { describe, expect, it } from 'vitest';
import { CHANNELS } from '../src/works/channels';
import { K } from '../src/works/life-cast';
import { ACTS, nearestToy, sees, SHELVED, shown, sideOf, trimOf, type Act } from '../src/works/teddy/plan';
import { chapterFloor } from './chapter-floor';
import { opened } from './floor-view';
import { EDGE, LIFTED, overFilm } from './teddy-outline';
import { stage } from './teddy-stage';

/** THE TEDDY IN EVERY WINDOW: 283 px tall on the owner's PC (2026-12-30: "bear 50% bigger is enough, no more 75%"), and beside the films of any other as large
 *  (2026-12-31: "taking my PC as benchmark, to look the same"), a quarter less on laptops and tablets. What gives way is where he goes. */
const WINDOWS = [[1366, 657, true], [1600, 789, true], [1600, 900, true], [1707, 830, true], [1920, 950, true], [1920, 1080, true], [2560, 1329, true], [1180, 820, false], [820, 1180, false]] as const;
describe('at his new size he has a place in every window', () => {
  const did = new Set<string>(), well: number[] = [];
  it.concurrent.each(CHANNELS.flatMap(({ key }) => WINDOWS.map(([w, h, fine]) => [key, w, h, fine] as const)))('%s in a window of %i x %i: a quarter of an hour, never over a film, never in a robot, and to be seen', async (key, w, h, fine) => {
    const s = stage(key, w, h, fine, 90 + w % 7), d = s.bear, at = s.senses(), steps = 10_800, sides = new Set<string>(); let good = 0, freed = -1;
    { const o = opened(chapterFloor(key), w, h, fine); expect(157 * K * d.z * o.scale, 'px tall').toBeCloseTo((282.6 * trimOf(o.scale / o.home) * o.scale) / o.home, 6); }
    for (let i = 0; i < steps; i++) {
      s.step();
      const b = d.bear;
      if (!EDGE.has(b.act) && !LIFTED.test(b.clip) && overFilm(d, 0)) throw new Error(`step ${i}: ${b.act} ${b.clip} ${b.frame} over a film`);
      if (!b.sunk && !b.fx.mask && sees(d, at, b) > 0.6) good++;
      sides.add(sideOf(d, b));
      const hugs = b.act === 'hug' ? b.fx.hold : -1;
      if (hugs >= 0) freed = hugs; else if (b.act !== 'hug') freed = -1;
      if (b.sunk || b.fx.mask) continue;
      for (const [k, t] of d.toys.entries()) if (k !== hugs && k !== b.fx.lent && k !== freed) { const { air } = nearestToy({ ...d, toys: [t], bear: { ...b, fx: { ...b.fx, hold: -1, lent: -1 } } }); if (air < -2) throw new Error(`step ${i}: ${b.act} ${b.clip}, ${t.figure} ${Math.round(air)} floor units inside him`); }
    }
    for (const a of d.bear.done) did.add(a);
    well.push(good / steps);
    expect(good / steps, 'of the time he is seen as well as this window allows').toBeGreaterThan(0.08); // (one quarter of an hour is not like another: all of them below)
    expect(sides.size, `${[...sides]}`).toBeGreaterThan(1);
  }, 60_000);
  it('and he still does all he did there, half of his time where he is seen best', () => {
    expect(well.reduce((a, b) => a + b) / well.length).toBeGreaterThan(0.45);
    expect([...ACTS, 'chase'].filter((a) => a !== 'lake' && !SHELVED.has(a as Act) && !did.has(a))).toEqual([]);
  });
  it('is first seen where this window shows the most of him: the whole of him from 1600 x 900 up on COLORIST, the tab the page opens on', () => {
    for (const { key } of CHANNELS) for (const [w, h, fine] of WINDOWS) for (let seed = 1; seed <= 6; seed++) {
      const { bear: d, senses } = stage(key, w, h, fine, seed), s = senses(), much = shown(s, d.bear);
      expect(sees(d, s, d.bear), `${key} ${w} x ${h} ${seed}: ${much.toFixed(2)}`).toBeGreaterThan(0.7);
      if (key === 'human' && w >= 1600 && h >= 900) expect(much, `${w} x ${h} ${seed}`).toBeGreaterThan(0.8);
    }
  }, 60_000);
});
