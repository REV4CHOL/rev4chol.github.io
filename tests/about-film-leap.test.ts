import { describe, expect, it } from 'vitest';
import city0 from '../src/works/overseer/city.json';
import { LAP_SECS, STORY, heldAt, leapSecs, leapShot, shotAt, type Shot } from '../src/about/film/story';
import { city, god, house, inWorld, nearest, rails } from './film-solids';

/** STRAIGHT TO ANY SCENE (owner, 2026-12-31: "just bring the camera straight to that scene, no need to go through each scene in backward fashion again"),
 *  AND STILL THROUGH NOTHING (owner, 2026-12-30: "camerawork must not clip through objects"): every pair of scenes, and from the middle of the film's own
 *  long ways, at places all round the lap. A leap back is the same line the other way. The margins are tests/about-film-way.test.ts's own. */
const CLEAR = 6, FLOATS = 4, STEPS = 12;
const MOMENTS = Array.from({ length: 3 }, (_, i) => city((city0.period * i) / 3));
const starts: [string, Shot][] = [...STORY.map((s, i): [string, Shot] => [String(i + 1), s]), ...[0.5, 4.3, 4.6, 7.4, 7.6].map((p): [string, Shot] => [`half-way, ${p + 1}`, shotAt(p)])];

describe('a leap', () => {
  it('goes through nothing, from any scene to any other', () => {
    let near = { d: 99, who: '', at: '' }, him = near;
    starts.forEach(([name, a], i) => STORY.forEach((b, j) => {
      if (j >= i || a === b) return;
      const turns = a.hold || b.hold;
      for (let q = 0; q <= STEPS; q++) {
        const s = leapShot(a, b, q / STEPS);
        for (let lap = -180; lap < 180; lap += 45) {
          const e = heldAt(s.eye, lap, s.hold), at = `${name} to ${j + 1}, ${q / STEPS} of it, lap ${lap}`;
          if (turns || lap === -180) for (const n of [nearest(e, house, 24), nearest(e, MOMENTS[(q + i + j) % 3], 24)]) if (n.d < near.d) near = { ...n, at };
          const w = inWorld(e, lap);
          for (const n of [nearest(w, god, 24), nearest(w, rails, 24)]) if (n.d < him.d) him = { ...n, at };
        }
      }
    }));
    expect(near.d, `${near.who} at ${near.at}`).toBeGreaterThan(CLEAR);
    expect(him.d, `${him.who} at ${him.at}`).toBeGreaterThan(CLEAR + FLOATS);
  }, 60_000);

  it('takes two to a little over four seconds, longer the farther it goes, and is never a whip', () => {
    for (const a of STORY) for (const b of STORY) if (a !== b) for (let lap = -180; lap <= 180; lap += 30) {
      const secs = leapSecs(a, b, lap);
      expect(secs).toBeGreaterThanOrEqual(2); expect(secs).toBeLessThanOrEqual(4.2);
      let was = heldAt(leapShot(a, b, 0).eye, lap, a.hold);
      for (let t = 1 / 60; t <= secs; t += 1 / 60) {
        const s = leapShot(a, b, t / secs), e = heldAt(s.eye, lap + ((t * 360) / LAP_SECS), s.hold), far = Math.hypot(e[0] - was[0], e[1] - was[1], e[2] - was[2]);
        // (the film's own flight into the hole goes three times as fast)
        expect(far * 60, `dots a second, ${t} s`).toBeLessThan(330);
        was = e;
      }
    }
  });
  it('begins and ends as the scenes themselves are', () => {
    for (const a of STORY) for (const b of STORY) { const s = leapShot(a, b, 1), o = leapShot(a, b, 0); expect(o.lean).toBeCloseTo(a.lean, 9); expect(s.lean).toBeCloseTo(b.lean, 9); for (let i = 1; i <= 60; i++) expect(Math.abs(leapShot(a, b, i / 60).lean - leapShot(a, b, (i - 1) / 60).lean)).toBeLessThan(0.05); expect(s.pitch).toBeCloseTo(b.pitch, 9); s.eye.forEach((v, i) => expect(v).toBeCloseTo(b.eye[i], 9)); expect(Math.cos(((s.yaw - b.yaw) * Math.PI) / 180)).toBeCloseTo(1, 9); }
  });
});
