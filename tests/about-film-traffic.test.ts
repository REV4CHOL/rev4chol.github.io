import { describe, expect, it } from 'vitest';
import { roadsOf, seenOf } from '../src/about/film/traffic';
import { UNIT } from '../src/about/film/world';
import { MOMENTS, partAt } from '../src/works/overseer/city-plan';
import city from '../src/works/overseer/city.json';
import { data, head } from './film-solids';

const still = head.plates.length, n = head.bones.length - still, plate = head.bones.slice(still), half = head.half.slice(still);
const poses = new Int16Array(data.slice(head.poses, head.poses + n * MOMENTS * 24)), roads = roadsOf(poses, plate, UNIT), out = new Float32Array(12);
/** where the middle of part p is, and how much of it is seen */
const at = (p: number, t: number): [number, number] => { partAt(poses, p, t, out, 0); return [out[3], seenOf(roads[p], out[3], half[p])]; };

describe("the city's cars and trams", () => {
  it('are found, and only by the building and at the two ends of the train does a road end', () => {
    const cars = roads.flatMap((r, p) => (r ? [{ ...r, plate: plate[p] }] : [])), house = [0, 1, 2, 3, 4, 5, 6].find((q) => !cars.some((c) => c.plate === q));
    expect(cars.length).toBe(18); expect(house).toBe(3);
    for (const c of cars) {
      expect([c.plate, 'ends', c.ends]).toEqual([c.plate, 'ends', c.way > 0 ? c.plate === 0 || c.plate === 4 : c.plate === 6 || c.plate === 2]);
      expect([c.plate, 'starts', c.starts]).toEqual([c.plate, 'starts', c.way > 0 ? c.plate === 6 || c.plate === 2 : c.plate === 0 || c.plate === 4]);
    }
  });
  it('are never gone and never there at once: no end of one leaps where its road ends', () => {
    const step = 1 / 60;
    for (let p = 0; p < n; p++) {
      const r = roads[p]; if (!r) continue;
      let was = at(p, 0);
      for (let t = step; t <= city.period; t += step) {
        const now = at(p, t), [a, b] = [was, now].map(([x, s]) => [x - half[p] * s, x + half[p] * s]);
        // (at the leap itself what is left of it is a dot or two long, where the road ends; elsewhere it goes on)
        if (Math.abs(now[0] - was[0]) > 10) { if (r.ends) expect(was[1] * half[p]).toBeLessThan(0.7); if (r.starts) expect(now[1] * half[p]).toBeLessThan(0.7); }
        else { expect(Math.abs(b[0] - a[0])).toBeLessThan(0.6); expect(Math.abs(b[1] - a[1])).toBeLessThan(0.6); }
        was = now;
      }
    }
  });
  it('never stop before they leap', () => {
    for (let p = 0; p < n; p++) if (roads[p]) for (let i = 0, still = 0; i < 16 * 20; i++) {
      const go = Math.abs(at(p, (i + 1) / 20)[0] - at(p, i / 20)[0]);
      still = go < 1e-4 ? still + 1 : 0;
      if (go > 10) expect(still).toBe(0);
    }
  });
});
