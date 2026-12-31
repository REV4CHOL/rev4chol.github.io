import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { BREAKS, BREATH, COARSE, FIRST, LAG, MOST, OVER, PART, SLIP, TICK, breaksAt, gapAt, tell } from '../src/about/film/breaks';
import { FALL, FLIGHT, pullAt } from '../src/about/film/story';

// THE PICTURE COMES APART ON THE WAY INTO THE HOLE (owner, 2026-12-31: "a combination between glitching, datamosh, gaussian splat and pixelated", with "more of a build-up way
// before, like just after pressing initiate contact"): when, where, how much. The picture itself is checked in a browser.
const beats = [...new Set(BREAKS.map((b) => b.from))].map((n) => n / TICK), between = (a: number, b: number) => beats.filter((s) => s >= a && s < b).length;

describe('the breaks of the flight', () => {
  it('begin half a second after the press and are there until CONTACT comes, however late', () => {
    const over = readFileSync('src/about/film/handover.ts', 'utf8'), ms = (n: string) => Number(new RegExp(`const ${n} = (\\d+);`).exec(over)![1]);
    expect(OVER).toBeGreaterThanOrEqual(FLIGHT + FALL + ms('KIT_MS') / 1000);
    // (the sound of the fall is held for 1.2 s at the longest: the wait, the page painted, a frame of the film)
    expect(ms('READY_MS')).toBeLessThanOrEqual(1100);
    for (const s of [0, 0.2, 0.45, NaN]) expect(breaksAt(s)).toHaveLength(0);
    expect(beats[0]).toBe(FIRST);
    expect(breaksAt(OVER - 0.1).length).toBeGreaterThan(0);
  });
  it('come closer and closer together, on the beats the sound keeps: 0.6 s apart at 1 s, 0.05 at 4 s', () => {
    expect(gapAt(1)).toBeCloseTo(0.6, 6); expect(gapAt(4)).toBeCloseTo(0.05, 6);
    const n = [[0.5, 1.5], [1.5, 2.5], [2.5, 3.5], [3.5, 4.2]].map(([a, b]) => between(a, b) / (b - a));
    for (let i = 1; i < n.length; i++) expect(n[i]).toBeGreaterThan(n[i - 1]);
  });
  it('more of the picture is broken in each second than in the one before', () => {
    const share = (a: number, b: number): number => { let sum = 0, n = 0; for (let s = a; s < b; s += 1 / TICK, n++) sum += breaksAt(s).reduce((v, q) => v + q.w * q.h, 0); return sum / n; };
    const all = [share(0.5, 1.5), share(1.5, 2.5), share(2.5, 3.5), share(3.5, 4.2)];
    for (let i = 1; i < all.length; i++) expect(all[i]).toBeGreaterThan(all[i - 1]);
  });
  it('all four kinds are seen, one after the other, before they run together', () => {
    const order = BREAKS.slice(0, 4).map((b) => b.kind);
    expect(order).toEqual([SLIP, PART, COARSE, LAG]); expect(BREAKS[3].from / TICK).toBeLessThan(2.2);
  });
  it('hold their breath right before the last wave, as the sound does', () => {
    expect(breaksAt(BREATH[0] + 0.01)).toHaveLength(0); expect(breaksAt(BREATH[1] + 0.05).length).toBeGreaterThan(3);
  });
  it('none leaves the picture, none is so large that it could flash, and the card is never told more than it keeps', () => {
    const out = new Float32Array(MOST * 8);
    for (const b of BREAKS) { expect(b.x).toBeGreaterThanOrEqual(0); expect(b.y).toBeGreaterThanOrEqual(0); expect(b.x + b.w).toBeLessThanOrEqual(1 + 1e-9); expect(b.y + b.h).toBeLessThanOrEqual(1 + 1e-9); expect(b.w * b.h).toBeLessThan(0.25); expect(b.till).toBeGreaterThan(b.from); }
    for (let s = 0; s < OVER; s += 0.01) {
      const n = tell(s, (t) => pullAt(t / FLIGHT), out);
      expect(n).toBeLessThanOrEqual(MOST); expect(n).toBe(breaksAt(s).length); expect(out.every(Number.isFinite)).toBe(true);
      for (let i = 0; i < n; i++) if (out[(MOST + i) * 4] === LAG) { const z = out[(MOST + i) * 4 + 3]; expect(z).toBeGreaterThanOrEqual(1); expect(z).toBeLessThanOrEqual(1.7 + 1e-6); }
    }
  });
  it('is the same picture for a whole step of its clock', () => {
    for (let k = 12; k < 110; k++) expect(breaksAt((k + 0.05) / TICK)).toEqual(breaksAt((k + 0.95) / TICK));
  });
});
