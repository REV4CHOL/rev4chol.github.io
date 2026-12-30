import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { METER_BARS, METER_SEED, meterLevels, meterScale, restLevels } from '../src/contact/meter';

// CONTACT'S METER, A STEPPED INSTRUMENT (owner, 2026-12-23: "more animated motions and stuff"): a carrier wave walks
// along the bars twelve times a second, the page's own sounds push it up, and at rest it is the seeded skyline.
const at = (step: number, push = 0) => [...meterLevels(step, METER_SEED, METER_BARS, push)];
const sum = (a: number[]) => a.reduce((s, x) => s + x, 0);

describe('meterLevels', () => {
  it('gives one whole level from 0 to 7 a bar, whatever the push', () => {
    for (const push of [0, 0.3, 1, 5, -1]) for (let s = 0; s < 200; s++) {
      const L = at(s, push);
      expect(L).toHaveLength(METER_BARS);
      for (const l of L) { expect(Number.isInteger(l)).toBe(true); expect(l).toBeGreaterThanOrEqual(0); expect(l).toBeLessThanOrEqual(7); }
    }
  });

  it('is the same for the same step and seed, and another for another seed', () => {
    expect(at(37)).toEqual(at(37));
    expect([...meterLevels(37, 1, METER_BARS, 0)]).not.toEqual([...meterLevels(37, 2, METER_BARS, 0)]);
  });

  it('is alive when the visitor is silent: it walks, with a crest and a trough on the bars', () => {
    let moved = 0;
    for (let s = 0; s < 120; s++) {
      const L = at(s);
      if (L.some((l, i) => l !== at(s + 1)[i])) moved++;
      expect(Math.max(...L) - Math.min(...L), `step ${s}`).toBeGreaterThanOrEqual(2);
    }
    expect(moved).toBeGreaterThan(100);
  });

  it('leaves room for a sound: silent it never reaches the top, and a push only ever raises a bar', () => {
    let quiet = 0, loud = 0;
    for (let s = 0; s < 120; s++) {
      const a = at(s), b = at(s, 1);
      expect(Math.max(...a)).toBeLessThanOrEqual(5);
      b.forEach((l, i) => expect(l).toBeGreaterThanOrEqual(a[i]));
      quiet += sum(a); loud += sum(b);
    }
    expect(loud).toBeGreaterThan(quiet * 1.6);
  });

  it('writes into the array it is handed (no new one a step)', () => {
    const out = new Uint8Array(METER_BARS);
    expect(meterLevels(5, METER_SEED, METER_BARS, 0, out)).toBe(out);
    expect([...out]).toEqual(at(5));
  });
});

describe('at rest', () => {
  it("is the page's seeded skyline, a level a bar", () => {
    const L = [...restLevels(METER_BARS)];
    expect(L).toEqual([...restLevels(METER_BARS)]);
    expect(L).toHaveLength(METER_BARS);
    expect(new Set(L).size).toBeGreaterThan(2);
    expect(Math.max(...L)).toBeLessThanOrEqual(4);
  });

  it('a level is one more eighth of the bar', () => {
    expect([0, 3, 7].map(meterScale)).toEqual([0.125, 0.5, 1]);
  });
});

describe("the page's loop", () => {
  const TS = readFileSync('src/contact/mount.ts', 'utf8').replace(/\r\n/g, '\n');
  it('runs only in view, on a page that is shown, with MOTION on, and follows the switch live', () => {
    expect(TS).toContain('const running = () => meterSeen && !document.hidden && !reducedMotion();');
    expect(TS).toContain('if (!running()) { raf = 0; return; }');
    expect(TS).toContain("document.addEventListener('visibilitychange', syncMeter);");
    expect(TS).toContain('new MutationObserver(syncMeter)');
    expect(TS).toMatch(/marks\.observe\(document\.documentElement, \{ attributes: true, attributeFilter: \['class'\] \}\)/);
  });
  it('writes a bar only when its level changed', () => {
    expect(TS).toContain('if (shown[i] === levels[i]) continue;');
  });
});
