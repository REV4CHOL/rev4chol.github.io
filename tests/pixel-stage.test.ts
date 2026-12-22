import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { stageForBox, stepsFor } from '../src/lib/pixel-stage';

// THE PIXEL STAGE (owner, 2026-12-23: "re-design the ABOUT+ CONTACT PAGE. Make it more artsy, with more animated motions
// and stuff, in line with our overall art direction"): the host of the animated pixel art on ordinary pages.

const SPEC = { w: 200, h: 120 };
const BOXES: [number, number][] = [[390, 260], [844, 390], [1280, 720], [613.5, 402.25], [360, 640], [200, 120]];
const DPRS = [1, 1.5, 2, 3];

describe('stageForBox: the art px grid in a box', () => {
  it('contain: the largest whole U that keeps the whole picture inside', () => {
    for (const [w, h] of BOXES) for (const d of DPRS) {
      const L = stageForBox(w, h, d, SPEC), at = `${w}x${h}@${d}`;
      expect(Number.isInteger(L.U), at).toBe(true);
      expect([L.dw, L.dh], at).toEqual([Math.round(w * d), Math.round(h * d)]);
      expect(L.ox, at).toBeGreaterThanOrEqual(0);
      expect(L.oy, at).toBeGreaterThanOrEqual(0);
      expect(L.aw * L.U, at).toBeLessThanOrEqual(L.dw);
      expect(L.ah * L.U, at).toBeLessThanOrEqual(L.dh);
      expect(L.aw * (L.U + 1) > L.dw || L.ah * (L.U + 1) > L.dh, at).toBe(true);
    }
  });
  it('cover: the smallest whole U that leaves no edge of the box bare', () => {
    for (const [w, h] of BOXES) for (const d of DPRS) {
      const L = stageForBox(w, h, d, SPEC, 'cover'), at = `${w}x${h}@${d}`;
      expect(Number.isInteger(L.U), at).toBe(true);
      expect(L.ox, at).toBeLessThanOrEqual(0);
      expect(L.oy, at).toBeLessThanOrEqual(0);
      expect(L.ox + L.aw * L.U, at).toBeGreaterThanOrEqual(L.dw);
      expect(L.oy + L.ah * L.U, at).toBeGreaterThanOrEqual(L.dh);
      expect(L.U === 1 || L.aw * (L.U - 1) < L.dw || L.ah * (L.U - 1) < L.dh, at).toBe(true);
    }
  });
  it('centred to the device px, on whole device px', () => {
    for (const fit of ['contain', 'cover'] as const) for (const [w, h] of BOXES) for (const d of DPRS) {
      const L = stageForBox(w, h, d, SPEC, fit), at = `${fit} ${w}x${h}@${d}`;
      expect(Number.isInteger(L.ox) && Number.isInteger(L.oy), at).toBe(true);
      const right = L.dw - L.aw * L.U - L.ox, foot = L.dh - L.ah * L.U - L.oy;
      expect(right - L.ox === 0 || right - L.ox === 1, at).toBe(true);
      expect(foot - L.oy === 0 || foot - L.oy === 1, at).toBe(true);
    }
  });
  it('the numbers, once', () => {
    expect(stageForBox(400, 300, 2, SPEC)).toMatchObject({ dpr: 2, vw: 400, vh: 300, dw: 800, dh: 600, U: 4, aw: 200, ah: 120, ox: 0, oy: 60, portrait: false });
    expect(stageForBox(400, 300, 2, SPEC, 'cover')).toMatchObject({ U: 5, ox: -100, oy: 0 });
    expect(stageForBox(300, 400, 1, SPEC).portrait).toBe(true);
  });
  it('a tiny or an empty box: U is 1, never 0, and every number stands', () => {
    for (const fit of ['contain', 'cover'] as const) for (const [w, h] of [[20, 12], [1, 1], [0, 0], [0, 50]]) {
      const L = stageForBox(w, h, 1, SPEC, fit), at = `${fit} ${w}x${h}`;
      expect(L.U, at).toBe(1);
      for (const v of [L.dw, L.dh, L.ox, L.oy]) expect(Number.isFinite(v), at).toBe(true);
    }
    expect(stageForBox(100, 100, 1, { w: 0, h: 0 })).toMatchObject({ aw: 1, ah: 1, U: 100 });
  });
});

describe('the clock', () => {
  it('12 steps a second at FULL and BALANCED, 6 at LITE', () => {
    expect([stepsFor(2), stepsFor(1), stepsFor(0)]).toEqual([12, 12, 6]);
  });
});

describe('what the file may touch', () => {
  const src = readFileSync('src/lib/pixel-stage.ts', 'utf8');
  it("never the loading screen's own hooks: its one callback and its shared clock", () => {
    expect(src).not.toContain('setOnAsset');
    expect(src).not.toContain('setPicT');
  });
  it('stillness is the MOTION switch, never the system flag', () => {
    expect(src).toContain('reducedMotion()');
    expect(src).not.toContain('prefers-reduced-motion');
  });
});
