import { describe, expect, it } from 'vitest';
import { cbcr, normalise, parade, standIn, TARGETS, vector, vectorCell, waveform } from '../src/about/scope-data';

/** a w x h picture from a function of the pixel */
const pic = (w: number, h: number, f: (x: number, y: number) => [number, number, number]): Uint8ClampedArray => {
  const px = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) px.set([...f(x, y), 255], (y * w + x) * 4);
  return px;
};
const lit = (a: Uint8Array): number[] => [...a.keys()].filter((i) => a[i] > 0);

describe("ABOUT's scope: the sums", () => {
  it('a flat grey is one level line across the waveform, at its own height, all at full', () => {
    const w = waveform(pic(8, 10, () => [128, 128, 128]), 8, 10, 8, 101);
    expect(w).toHaveLength(8 * 101);
    expect(lit(w)).toEqual([0, 1, 2, 3, 4, 5, 6, 7].map((c) => 50 * 8 + c)); // (128 of 255, from the top)
    expect(lit(w).every((i) => w[i] === 255)).toBe(true);
  });
  it('white is the top row, black the bottom one', () => {
    const w = waveform(pic(4, 4, (x) => (x < 2 ? [255, 255, 255] : [0, 0, 0])), 4, 4, 4, 32);
    expect(lit(w)).toEqual([0, 1, 31 * 4 + 2, 31 * 4 + 3]);
  });
  it('weighs luma by Rec. 709: green stands far over red, red over blue', () => {
    const w = waveform(pic(3, 2, (x) => [[255, 0, 0], [0, 255, 0], [0, 0, 255]][x] as [number, number, number]), 3, 2, 3, 256);
    const row = (c: number): number => Math.floor(lit(w).find((i) => i % 3 === c)! / 3);
    expect([row(0), row(1), row(2)]).toEqual([255 - 54, 255 - 182, 255 - 18]);
  });
  it('folds a picture wider than the screen and spreads a narrower one, with no empty column either way', () => {
    const px = pic(16, 40, (x, y) => [x * 16, y * 6, 90]);
    for (const cols of [5, 16, 23, 64]) {
      const w = waveform(px, 16, 40, cols, 48);
      for (let c = 0; c < cols; c++) expect(lit(w).some((i) => i % cols === c), `${cols}:${c}`).toBe(true);
    }
  });
  it('the parade reads each channel apart', () => {
    const [r, g, b] = parade(pic(4, 4, () => [255, 0, 128]), 4, 4, 4, 11);
    expect([r, g, b].map((a) => Math.floor(lit(a)[0] / 4))).toEqual([0, 10, 5]);
  });
  it('the vectorscope: greys in the middle, red up, blue right, every target inside', () => {
    expect(lit(vector(pic(6, 6, (x) => [x * 40, x * 40, x * 40]), 6, 6, 65))).toEqual([32 * 65 + 32]);
    expect(cbcr(255, 0, 0)[1]).toBeCloseTo(0.5, 3);
    expect(cbcr(0, 0, 255)[0]).toBeCloseTo(0.5, 3);
    const [rx, ry] = vectorCell(255, 0, 0, 65), [bx, by] = vectorCell(0, 0, 255, 65);
    expect(ry).toBe(0); expect(rx).toBeLessThan(32);
    expect(bx).toBe(64); expect(by).toBeGreaterThan(32);
    expect(vectorCell(128, 128, 128, 65, 2)).toEqual([32, 32]);
    expect(vectorCell(160, 128, 96, 65, 2)[1] - 32).toBeCloseTo((vectorCell(160, 128, 96, 65)[1] - 32) * 2, -0.5);
    expect(TARGETS).toHaveLength(6);
    for (const [r, g, b] of TARGETS) for (const v of vectorCell(r, g, b, 65)) { expect(v).toBeGreaterThanOrEqual(0); expect(v).toBeLessThan(65); }
  });
  it('normalises 0 to 255, busier never dimmer, one pixel never lost, nothing from nothing', () => {
    const n = normalise(Uint32Array.from([0, 1, 5, 400, 90000]));
    expect(n[0]).toBe(0); expect(n[1]).toBeGreaterThan(0); expect(n[4]).toBe(255);
    expect([...n]).toEqual([...n].sort((a, b) => a - b));
    expect([...normalise(new Uint32Array(3))]).toEqual([0, 0, 0]);
  });
  it('the stand-in is seeded, opaque, and has a trace to show', () => {
    const a = standIn(7, 32, 40);
    expect(a).toEqual(standIn(7, 32, 40));
    expect(a).not.toEqual(standIn(8, 32, 40));
    expect(a[3]).toBe(255);
    const w = waveform(a, 32, 40, 32, 60);
    expect(new Set(lit(w).map((i) => Math.floor(i / 32))).size).toBeGreaterThan(20); // (spread over many levels)
  });
});
