import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';

vi.stubGlobal('navigator', { userAgent: 'node' });
const { nth, Pace } = await import('../src/lib/pace');
const { tickFps } = await import('../src/lib/quality');
const { Ticker } = await import('pixi.js');
const { paced } = await import('../src/works/engine');

/** A SCREEN FASTER THAN 60 HZ IS PAINTED EVERY nth REFRESH (src/lib/pace.ts). */
const N: [hz: number, n: number][] = [[60, 1], [59.94, 1], [75, 1], [90, 1], [100, 1], [119.88, 2], [120, 2], [144, 2], [165, 2], [180, 3], [240, 4]];
describe('the pace of a fast screen', () => {
  /** the refreshes a floor paints in a few seconds, once it knows the screen; `coarse`: a browser that tells whole ms */
  const painted = (hz: number, want = 60, coarse = false): number[] => {
    const p = new Pace(), out: number[] = [];
    for (let i = 0; i < hz * 5; i++) { const t = (i * 1000) / hz; if (p.due(1000 + (coarse ? Math.floor(t) : t), want) && i > 60) out.push(i); }
    return out;
  };
  const steps = (list: number[]): number[] => [...new Set(list.slice(1).map((v, i) => v - list[i]))];
  it.each(N)('%d Hz: every refresh in %d, evenly, and never under 60 a second', (hz, n) => {
    expect(nth(1000 / hz, 60)).toBe(n);
    expect(steps(painted(hz))).toEqual([n]);
    expect(steps(painted(hz, 60, true)), 'told in whole ms').toEqual([n]);
    expect(hz / n).toBeGreaterThan(59.9);
  });
  it('a floor at rest, and one at LITE, take every second refresh of 60 and every fourth of 120', () => {
    expect([60, 120, 240].map((hz) => steps(painted(hz, 30)))).toEqual([[2], [4], [8]]);
  });
  it('a picture that took longer than a refresh is followed in its turn, not one later', () => {
    // (120 Hz; each picture's own work makes the browser miss the refresh after it)
    const p = new Pace(), out: number[] = [];
    for (let i = 0; i < 60; i++) p.due((i * 1000) / 120);
    for (let i = 60; i < 300; i++) if (p.due((i * 1000) / 120)) { out.push(i); i++; }
    expect(Math.max(...steps(out))).toBeLessThanOrEqual(2);
  });
  it('one stall, or a page that was hidden, moves nothing', () => {
    const p = new Pace(); let t = 0;
    for (let i = 0; i < 100; i++) p.due(t += 1000 / 120);
    expect(p.due(t += 9000)).toBe(true);
    for (let i = 0; i < 100; i++) p.due(t += i % 9 ? 1000 / 120 : 25);
    expect(nth(p.period, 60)).toBe(2);
  });
});

describe("the floor's ticker", () => {
  const run = (hz: number, cap: number, secs = 4): { ticks: number; ms: number } => {
    const t = new Ticker(); let ticks = 0, ms = 0;
    paced(t); t.maxFPS = cap; t.lastTime = 0;
    t.add(() => { ticks++; ms += t.deltaMS; });
    for (let i = 1; i <= hz * secs; i++) t.update((i * 1000) / hz);
    return { ticks: ticks / secs, ms };
  };
  it('paints 60 at FULL and at BALANCED on a 120 Hz screen, 72 on 144, and its time goes on whole', () => {
    for (const cap of [0, tickFps(60)]) {
      expect(run(120, cap).ticks).toBeGreaterThan(59); expect(run(120, cap).ticks).toBeLessThan(65); // (the first few before it knows)
      expect(run(144, cap).ticks).toBeLessThan(77); expect(run(60, cap).ticks).toBe(60);
      expect(run(120, cap).ms).toBeCloseTo(4000, -2);
    }
    expect(run(60, tickFps(30)).ticks).toBeLessThan(32); expect(run(60, tickFps(30)).ticks).toBeGreaterThan(29);
  });
  it('is the one the engine makes; the level is judged from picture to picture', () => {
    expect(readFileSync('src/works/engine.ts', 'utf8')).toContain('paced(app.ticker);');
    expect(readFileSync('src/lib/quality.ts', 'utf8')).toMatch(/const took = now - picture;\s+picture = now;\s+const v = this\.frames\.take\(now, took\);/);
  });
});
