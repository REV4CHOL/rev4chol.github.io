import { describe, expect, it } from 'vitest';
import {
  APART, FADE, INNER, MIDDLE, RATE, REST, TURN, armDeg, armStep, blipAt, dialOf, litAt, placeLabels, planBlips, type Box,
} from '../src/contact/radar-plan';
import { FREQ_KEY } from '../src/contact/art-contract';

const gap = (a: number, b: number): number => { const d = Math.abs(a - b) % 360; return Math.min(d, 360 - d); };
const channels = (n: number) => [{ key: FREQ_KEY, label: 'FREQ' }, ...Array.from({ length: n }, (_, i) => ({ key: `ch${i}`, label: `CHANNEL ${i}` }))];
const meets = (a: Box, b: Box): boolean => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

describe("the radar's blips", () => {
  it('stand at least 50 degrees apart for up to six channels, and as evenly as a full dial allows beyond that', () => {
    for (let n = 0; n <= 12; n++) for (const seed of [1, 7, 99, 4242]) {
      const b = planBlips(channels(n), seed), want = Math.min(APART, 360 / (n + 1)) - 1e-6;
      expect(b).toHaveLength(n + 1);
      for (let i = 0; i < b.length; i++) for (let j = i + 1; j < b.length; j++) expect(gap(b[i].deg, b[j].deg), `${n} ${seed} ${i}-${j}`).toBeGreaterThanOrEqual(want);
    }
  });
  it('the address on the inner ring, every channel on the middle one', () => {
    for (const b of planBlips(channels(4))) expect(b.r).toBe(b.key === FREQ_KEY ? INNER : MIDDLE);
    expect(INNER).toBeLessThan(MIDDLE);
    expect(MIDDLE).toBeLessThan(1);
  });
  it('are the same at every visit, and keep the order they were given', () => {
    expect(planBlips(channels(3))).toEqual(planBlips(channels(3)));
    expect(planBlips(channels(2)).map((b) => b.key)).toEqual([FREQ_KEY, 'ch0', 'ch1']);
  });
});

describe('the arm', () => {
  it('turns once in 72 steps, six seconds, clockwise from north', () => {
    expect(TURN).toBe(72);
    expect(TURN / RATE).toBe(6);
    expect(armDeg(0)).toBe(0);
    expect(armDeg(18)).toBe(90);
    expect(armDeg(72)).toBe(0);
    expect(armStep(0.5)).toBe(6);
    const d = { cx: 50, cy: 60, R: 40 };
    expect(blipAt(d, 0, 0.5)).toEqual({ x: 50, y: 40 });
    expect(blipAt(d, 90, 0.5)).toEqual({ x: 70, y: 60 });
  });
  it('a blip is full at the pass, fades over six steps, and never falls under its resting glow', () => {
    expect(FADE).toBe(6);
    expect(litAt(18, 90)).toBe(1);
    for (let s = 19; s <= 24; s++) expect(litAt(s, 90)).toBeLessThan(litAt(s - 1, 90));
    expect(litAt(24, 90)).toBeCloseTo(REST);
    for (let s = 0; s < 2 * TURN; s++) for (const deg of [0, 33, 90, 359]) {
      expect(litAt(s, deg)).toBeGreaterThanOrEqual(REST);
      expect(litAt(s, deg)).toBeLessThanOrEqual(1);
    }
    expect(litAt(17, 90)).toBeCloseTo(REST);
  });
});

describe('the dial', () => {
  it('leaves the runner its room: beside the rim and above it, whole px, inside the square', () => {
    for (const a of [146, 150, 161, 200, 291]) {
      const d = dialOf(a);
      for (const v of [d.cx, d.cy, d.R]) expect(Number.isInteger(v)).toBe(true);
      expect(d.cx - d.R).toBeGreaterThanOrEqual(15);
      expect(d.cy - d.R).toBeGreaterThanOrEqual(26);
      expect(d.cy + d.R).toBeLessThan(a);
    }
  });
});

describe("the blips' labels", () => {
  const lay = (n: number, side: number, w: number) => {
    const d = dialOf(150), k = side / 150;
    const at = planBlips(channels(n)).map((b) => { const p = blipAt(d, b.deg, b.r); return { x: p.x * k, y: p.y * k }; });
    const size = at.map(() => ({ w, h: 13 }));
    return { at, size, got: placeLabels(at, size, side, side, [], 8) };
  };
  it('never leave the square and never lie over one another or over a blip', () => {
    for (const n of [0, 1, 3, 4, 6]) for (const side of [250, 300, 440]) for (const w of [30, 74, 90]) {
      const { at, got } = lay(n, side, w), boxes = got.flatMap((p) => (p ? [{ ...p, w, h: 13 }] : []));
      expect(boxes.length, `${n} ${side} ${w}`).toBe(n + 1);
      for (const [i, b] of boxes.entries()) {
        expect(b.x).toBeGreaterThanOrEqual(0); expect(b.y).toBeGreaterThanOrEqual(0);
        expect(b.x + b.w).toBeLessThanOrEqual(side); expect(b.y + b.h).toBeLessThanOrEqual(side);
        for (let j = i + 1; j < boxes.length; j++) expect(meets(b, boxes[j]), `${n} ${side} ${w}: ${i} over ${j}`).toBe(false);
        for (const p of at) expect(meets(b, { x: p.x - 3, y: p.y - 3, w: 6, h: 6 })).toBe(false);
      }
    }
  });
  it('keep off what they are told to, and one with no room is left out', () => {
    const wall = { x: 58, y: 0, w: 42, h: 100 };
    const [p] = placeLabels([{ x: 50, y: 50 }], [{ w: 20, h: 10 }], 100, 100, [wall], 6);
    expect(p && meets({ ...p, w: 20, h: 10 }, wall)).toBe(false);
    expect(placeLabels([{ x: 50, y: 50 }], [{ w: 200, h: 10 }], 100, 100, [], 6)).toEqual([null]);
  });
});
