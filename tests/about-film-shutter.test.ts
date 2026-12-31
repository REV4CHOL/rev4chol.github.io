import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { bank, CLOUDS } from '../src/about/film/clouds';
import { LONGEST, OPEN, opened, type Stand } from '../src/about/film/shutter';
import { BEHIND, heldAt, HOLE, leanOf, lookOf, NEARER, rolled, STORY, UPRIGHT } from '../src/about/film/story';
import { head } from './film-solids';

const ring = head.ring, read = (f: string): string => readFileSync(f, 'utf8').replace(/\r\n/g, '\n'), stage = read('src/about/film/stage.ts');
const dot = (a: readonly number[], b: readonly number[]): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a: readonly number[], b: readonly number[]): number[] => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], norm = (a: readonly number[]): number[] => { const l = Math.hypot(...a); return a.map((v) => v / l); };

/** THE SHUTTER (owner, 2026-12-31: "ALso include motion blur in our camera movements for all scenes"; their pick: "B: Strong") */
describe('the shutter', () => {
  const at = (x: number, t: number, more: Partial<Stand> = {}): Stand => ({ eye: [x, 0, 0], yaw: 10, pitch: 0, hold: 0, lean: 0, focal: 900, t, ...more });
  it('stands open as long on a slow screen as on a fast one', () => {
    for (const fps of [24, 30, 60, 120, 165]) { const dt = 1 / fps, was = opened(at(60 * dt, dt), at(0, 0))!; expect(60 * dt - was.eye[0]).toBeCloseTo(60 * OPEN, 6); expect(was.t).toBeCloseTo(dt - OPEN, 9); }
  });
  it('blurs nothing while the camera stands, at a cut, after a pause, at the first picture', () => {
    expect(opened(at(5, 1), at(5, 1 - 1 / 60))).toBeNull(); expect(opened(at(5, 1), null)).toBeNull(); expect(opened(at(5, 1), at(4, 0.5))).toBeNull();
    expect(opened(at(400, 1), at(0, 1 - 1 / 60))).toBeNull(); expect(opened(at(5, 1, { yaw: 100 }), at(5, 1 - 1 / 60))).toBeNull(); expect(opened(at(5, 1), at(4, 1))).toBeNull();
  });
  it('turns the short way round, and takes the zoom, the lean and the hold along', () => {
    const was = opened(at(0, 1 / 60, { yaw: 179.5, lean: 0.5, hold: 0.5, focal: 900 }), at(0, 0, { yaw: -179.5, lean: 0.4, hold: 0.4, focal: 890 }))!, k = OPEN * 60;
    expect(was.yaw).toBeCloseTo(179.5 + k, 6); expect(was.lean).toBeCloseTo(0.5 - 0.1 * k, 6); expect(was.hold).toBeCloseTo(0.5 - 0.1 * k, 6); expect(was.focal).toBeLessThan(890);
  });
  it('is never worked out with MOTION OFF, and draws nothing longer than a small part of the picture', () => { expect(stage).toContain('since_ = calm ? null : opened('); expect(LONGEST).toBeLessThan(0.1); });
});

/** RACCORD WITH WORK (owner, 2026-12-31): the hole behind him and as close as there; "not as tilted and uneven like the Work section reference" */
describe('the ring as on WORK', () => {
  it('slopes as there from the place WORK looks from, since the lens stands as upright as he does', () => {
    // (WORK looks along its own depth; the ring's far right end stands higher, by about 6.7 degrees across its picture)
    expect((Math.atan2(ring.right[1], ring.right[0]) * 180) / Math.PI).toBeCloseTo(7, 0);
    expect(Math.hypot(...UPRIGHT)).toBeCloseTo(1, 3);
    for (const n of [0, 1, 5, 8, 9]) expect(STORY[n].lean, `stop ${n}`).toBe(1);
    for (const n of [2, 3, 4, 6, 7]) expect(STORY[n].lean, `stop ${n}, before a room`).toBe(0);
  });
  it('is really seen sloping in the wide scenes, and never so steep that the house falls out of its frame', () => {
    for (const n of [0, 1, 5]) { const all = Array.from({ length: 72 }, (_, i) => Math.abs((leanOf(STORY[n].yaw, STORY[n].pitch, i * 5) * 180) / Math.PI)); expect(Math.max(...all)).toBeGreaterThan(12); expect(Math.max(...all)).toBeLessThan(14); }
    for (const n of [8, 9]) expect((leanOf(STORY[n].yaw, STORY[n].pitch, 0) * 180) / Math.PI).toBeGreaterThan(7);
  });
  it('turns the lens only about the way it looks, until he stands upright in it', () => {
    for (let lap = 0; lap < 360; lap += 30) { const f = lookOf(-60, -8), r0 = norm(cross(f, [0, 1, 0])), a = leanOf(-60, -8, lap), [r, u] = rolled(r0, cross(r0, f), -a), h = heldAt(UPRIGHT, lap, 1); expect(dot(r, f)).toBeCloseTo(0, 9); expect(dot(r, u)).toBeCloseTo(0, 9); expect(Math.abs(dot(h, r))).toBeLessThanOrEqual(Math.abs(dot(h, r0)) + 1e-9); }
  });
  it('its clouds lie in banks and hollows: high ones and low ones all round, open places far out, and hardly anything beside the rails', () => {
    const far = CLOUDS.filter((q) => q.off > 180), near = CLOUDS.filter((q) => Math.abs(q.off) < 90), of = (q: (typeof CLOUDS)[number]): number => bank(q.a, q.off);
    expect(Math.max(...far.map((q) => q.up)) - Math.min(...far.map((q) => q.up))).toBeGreaterThan(120);
    const mean = (l: readonly number[]): number => l.reduce((a, b) => a + b, 0) / l.length, high = far.filter((q) => of(q) > 0.3), low = far.filter((q) => of(q) < -0.1);
    expect(high.length).toBeGreaterThan(8); expect(low.length).toBeGreaterThan(8); expect(mean(high.map((q) => q.k))).toBeGreaterThan(1.25 * mean(low.map((q) => q.k))); expect(mean(high.map((q) => q.lit))).toBeGreaterThan(mean(low.map((q) => q.lit)));
    for (const q of far) expect(of(q)).toBeGreaterThan(-0.34);
    for (const q of near) expect(Math.max(q.up, q.up + q.lift)).toBeLessThan(-30);
  });
  it('the hole stands behind him and low over the clouds, as large as there, and its border has no edge of its own', () => {
    expect(BEHIND).toBe(47); expect(NEARER).toBe(1.5); expect(HOLE[1]).toBeLessThan(0.05);
    const sky = read('src/about/film/shaders.ts'); expect(sky).toContain('float shadow = 1.0 - smoothstep(0.180, 0.226, length(z))'); expect(sky).toContain('uHalo');
  });
});
