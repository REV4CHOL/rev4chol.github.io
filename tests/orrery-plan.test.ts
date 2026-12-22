import { describe, expect, it } from 'vitest';
import { gridFor } from '../src/about/art-grid';
import { HOP, INK, meets, orbitsFor, PAD, placeFree, planOrrery, rideAt, seen, type Box, type Plan } from '../src/about/orrery-plan';

const px = (k: number, bs: [number, number, number, number][]): Box[] => bs.map(([x, y, w, h]) => ({ x: x / k, y: y / k, w: w / k, h: h / k }));
/** three heroes, as the page lays them out (CSS px): a computer, a short computer screen (the name up), a phone */
const HEROES: Record<string, { W: number; H: number; p: Box; keep: Box[] }> = {
  pc: { W: 640, H: 364, p: px(3, [[1316, 168, 560, 700]])[0], keep: px(3, [[28, 97, 285, 15], [25, 735, 955, 115], [28, 880, 385, 27], [28, 935, 470, 45], [1316, 877, 255, 14], [1663, 888, 214, 14], [1316, 918, 560, 30], [1875, 180, 14, 275], [1470, 40, 420, 20]]) },
  short: { W: 480, H: 364, p: px(3, [[836, 168, 560, 700]])[0], keep: px(3, [[28, 97, 285, 15], [25, 168, 720, 95], [28, 281, 385, 27], [28, 334, 470, 45], [836, 877, 255, 14], [836, 918, 560, 30], [1395, 180, 14, 275]]) },
  phone: { W: 215, H: 514, p: px(2, [[18, 350, 394, 492]])[0], keep: px(2, [[0, 0, 430, 122], [16, 130, 398, 15], [18, 155, 394, 46], [18, 222, 385, 27], [18, 275, 394, 32], [18, 851, 255, 14], [18, 880, 214, 14], [18, 903, 394, 30], [18, 948, 225, 14], [413, 366, 14, 275]]) },
};
const plan = (k: string): Plan => { const h = HEROES[k]; return planOrrery(h.W, h.H, h.p, h.keep); };

describe.each(Object.keys(HEROES))("ABOUT's orrery, planned: %s", (k) => {
  const { W, H, p, keep } = HEROES[k], P = plan(k);
  const clear = (b: Box): boolean => !keep.some((q) => meets(b, q, PAD));

  it('nothing that is drawn meets a worded box, with 3 art px of room', () => {
    for (const d of P.dots) for (let i = 0; i < d.n; i++) expect(clear({ x: d.x[i], y: d.y[i], w: 2, h: 2 })).toBe(true);
    for (const d of P.beams) for (let i = 0; i < d.n; i++) expect(clear({ x: d.x[i], y: d.y[i], w: 2, h: 2 })).toBe(true);
    for (let i = 0; i < P.stars.n; i++) expect(clear({ x: P.stars.x[i], y: P.stars.y[i], w: 1, h: 1 })).toBe(true);
    for (const s of P.stands) expect(clear(s), s.name).toBe(true);
    for (const { ride: r } of P.rides) for (let i = 0; i < r.n; i++) if (r.lvl[i]) {
      expect(clear({ x: r.x[i], y: r.y[i] - HOP, w: INK[r.name].w, h: INK[r.name].h + HOP })).toBe(true);
    }
  });
  it('no dot, beam or star lies on the portrait', () => {
    for (const d of [...P.dots, ...P.beams]) for (let i = 0; i < d.n; i++) expect(meets({ x: d.x[i], y: d.y[i], w: 2, h: 2 }, p)).toBe(false);
    for (let i = 0; i < P.stars.n; i++) expect(meets({ x: P.stars.x[i], y: P.stars.y[i], w: 1, h: 1 }, p)).toBe(false);
  });
  it('the three riders are there, each seen for a good part of its way', () => {
    expect(P.rides.map((r) => r.ride.name).sort()).toEqual(['set-blue', 'set-white', 'sheep']);
    for (const { ride: r } of P.rides) expect(r.lvl.filter((l) => l > 0).length / r.n, r.name).toBeGreaterThan(k === 'phone' ? 0.4 : 0.6);
  });
  it('a rider moves by small steps while it is seen', () => {
    for (const { ride: r } of P.rides) for (let i = 1; i < r.n; i++) {
      if (r.lvl[i] && r.lvl[i - 1]) expect(Math.hypot(r.x[i] - r.x[i - 1], r.y[i] - r.y[i - 1]), `${r.name} ${i}`).toBeLessThan(6);
    }
  });
  it('the standing figures are on the stage and apart', () => {
    expect(P.stands.map((s) => s.name)).toEqual(expect.arrayContaining(['set-eye', 'moon', 'plus']));
    P.stands.forEach((a, i) => {
      expect(a.x >= 0 && a.y >= 0 && a.x + a.w <= W && a.y + a.h <= H).toBe(true);
      P.stands.slice(i + 1).forEach((b) => expect(meets(a, b)).toBe(false));
    });
  });
  it('no figure shows as a mere strip in a margin beside the photo', () => {
    for (const { ride: r } of P.rides) for (let i = 0; i < r.n; i++) {
      const { w, h } = INK[r.name], mid = r.y[i] + h / 2;
      if (!r.lvl[i] || mid < p.y || mid > p.y + p.h) continue;
      if (r.x[i] < p.x) expect(p.x).toBeGreaterThanOrEqual(w);
      if (r.x[i] + w > p.x + p.w) expect(W - p.x - p.w).toBeGreaterThanOrEqual(w);
    }
  });
  it('gives the same plan for the same hero', () => expect(plan(k)).toEqual(P));
});

describe("ABOUT's orrery: the pieces", () => {
  it('an upright stage has tall orbits round the portrait, a wide one sweeps the free field', () => {
    const a = HEROES.phone, b = HEROES.pc;
    for (const o of orbitsFor(a.W, a.H, a.p)) { expect(o.ry).toBeGreaterThan(o.rx); expect(o.cx).toBeCloseTo(a.p.x + a.p.w / 2); expect(o.cy).toBeCloseTo(a.p.y + a.p.h / 2); expect(o.ry).toBeGreaterThan(a.p.h / 2); }
    const w = orbitsFor(b.W, b.H, b.p);
    expect(w[0].rx).toBeGreaterThan(w[0].ry * 2);
    expect(w[0].cx - w[0].rx).toBeLessThan(b.p.x / 3);
    expect(w.map((o) => o.c)).toEqual(['lime', 'lilac', 'blue']);
  });
  it('on a computer the prism throws its three beams to the eye', () => {
    const P = plan('pc');
    expect(P.beams.map((x) => x.ink)).toEqual(['pink', 'lime', 'blue']);
    expect(P.beams.every((x) => x.n > 8)).toBe(true);
  });
  it('how much is seen: behind the frame and off the stage do not count', () => {
    const p = { x: 40, y: 40, w: 20, h: 20 };
    expect(seen({ x: 0, y: 0, w: 10, h: 10 }, p, 100, 100)).toBe(1);
    expect(seen({ x: 45, y: 45, w: 10, h: 10 }, p, 100, 100)).toBe(0);
    expect(seen({ x: 35, y: 45, w: 10, h: 10 }, p, 100, 100)).toBe(0.5);
    expect(seen({ x: -5, y: 0, w: 10, h: 10 }, p, 100, 100)).toBe(0.5);
    expect(seen({ x: 200, y: 0, w: 10, h: 10 }, p, 100, 100)).toBe(0);
  });
  it('finds the nearest free place, or none, and a full page plans nothing in it', () => {
    const p = { x: 60, y: 0, w: 40, h: 100 };
    expect(placeFree(10, 10, 20, 20, [], p, 100, 100)).toMatchObject({ w: 10, h: 10 });
    expect(placeFree(10, 10, 20, 20, [{ x: 0, y: 0, w: 60, h: 100 }], p, 100, 100)).toBeNull();
    const full = planOrrery(100, 100, p, [{ x: 0, y: 0, w: 100, h: 100 }]);
    expect(full.stands).toEqual([]); expect(full.rides).toEqual([]); expect(full.stars.n + full.dots.reduce((a, d) => a + d.n, 0)).toBe(0);
  });
  it('a rider goes round for ever', () => {
    expect(rideAt(100, 10, 0.5, 0)).toBe(50); expect(rideAt(100, 10, 0.5, 5)).toBe(0); expect(rideAt(100, 10, 0.5, 1e5)).toBeLessThan(100);
  });
  it('one art px is a whole number of device px and the picture fills its host', () => {
    expect(gridFor(1920, 1090, 1, 3, 'cover')).toEqual({ w: 640, h: 364 });
    expect(gridFor(430, 1042, 2, 2, 'cover')).toEqual({ w: 215, h: 521 });
    expect(gridFor(520, 390, 1.5, 3, 'contain')).toEqual({ w: 156, h: 117 }); // (5 device px: 780 / 5)
    expect(gridFor(0.2, 0.2, 1, 3, 'contain')).toEqual({ w: 1, h: 1 });
  });
});
