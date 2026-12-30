import { execFileSync } from 'node:child_process';
import { describe, expect, it } from 'vitest';
import { everyNth, middle } from '../src/about/film/pace';
import { FACES, WHOLE, wholeWalls } from '../src/about/film/walls';
// @ts-expect-error a baker's own script: no types
import { wholeFaces } from '../scripts/film-walls.mjs';

const has = (tool: string): boolean => { try { execFileSync(tool, ['-version'], { stdio: 'ignore' }); return true; } catch { return false; } };

describe("the building's whole walls, laid down before anything is painted", () => {
  it.skipIf(!has('ffmpeg') || !has('ffprobe'))('are those of the building as it is baked now (else: node scripts/film-walls.mjs)', () => {
    const now = wholeFaces();
    expect(now.quads).toBe(FACES);
    expect(now.bits).toBe(WHOLE);
  }, 60000);
  it('are most of it, each a face there is, and none for a building of another count', () => {
    const all = wholeWalls(FACES);
    expect(all.length).toBeGreaterThan(FACES * 0.5);
    expect(new Set(all).size).toBe(all.length);
    expect(Math.max(...all)).toBeLessThan(FACES);
    expect(wholeWalls(FACES + 1)).toEqual([]);
  });
});

describe('how often it is painted', () => {
  const hz = (v: number): number => 1000 / v;
  it('every picture of an ordinary screen', () => { for (const v of [50, 60, 75, 90]) expect(everyNth(hz(v), 60)).toBe(1); });
  it('about sixty a second of a faster one, evenly', () => {
    expect([120, 144, 165, 240, 360].map((v) => everyNth(hz(v), 60))).toEqual([2, 2, 2, 4, 6]);
    for (let v = 40; v < 400; v += 5) if (everyNth(hz(v), 60) > 1) expect(v / everyNth(hz(v), 60)).toBeGreaterThan(55);
  });
  it('all of them where the card has them to give away', () => {
    expect(everyNth(hz(144), 60, 1.5)).toBe(1);
    expect(everyNth(hz(120), 60, 6)).toBe(2);
    expect(everyNth(hz(240), 60, 2.2)).toBe(2);
  });
  it('about thirty at the lowest grade', () => {
    expect([60, 120, 144, 240].map((v) => everyNth(hz(v), 30))).toEqual([2, 4, 5, 8]);
    expect(everyNth(hz(30), 30)).toBe(1);
    expect(everyNth(hz(50), 30)).toBe(2);
  });
  it('by what the screen does, not by the late ones; nothing known: all of them', () => {
    expect(middle([16.6, 16.7, 40, 16.7, 100, 16.6, 16.7, 33.3])).toBeCloseTo(16.7, 1);
    expect(everyNth(0, 60)).toBe(1);
    expect(everyNth(middle([]), 60)).toBe(1);
  });
});
