import { describe, expect, it } from 'vitest';
import city0 from '../src/works/overseer/city.json';
import { FLIGHT, HAND_MOST, LAP_SECS, STORY, flightAt, handheld, lapAt, legSecs, shotAt, type V3 } from '../src/about/film/story';
import { city, god, himAt, house, inWorld, nearest, rails, type Near } from './film-solids';

/** THE CAMERA GOES THROUGH NOTHING (owner, 2026-12-30: "camerawork must not clip through objects"), AND THE TRAIN NEVER WAITS ("the train just keep
 *  running on its own, never waiting for any cutscenes"): so every place of the camera is looked at from every place of the train. The lens cuts what is
 *  nearer than 2 dots, its corners stand 2.6 from the eye, the hand takes it HAND_MOST farther at most. */
const CLEAR = 6;
/** (his loose blocks float up to 4 dots about their places) */
const FLOATS = 4;
/** the city's moving parts, at moments spread over their whole round */
const MOMENTS = Array.from({ length: 6 }, (_, i) => city((city0.period * i) / 6));
/** HIM AS HE MOVES (rig.ts): his head as far round as it goes to either side, up and down, his arm, his fingers and the ring of blocks wherever they come */
const LOOKS: V3[] = [[0.9, 0.3, 0.3], [-0.9, 0.2, -0.3], [-0.2, 0.95, 0.2], [0.1, -0.6, 0.8]];
const BODIES = Array.from({ length: 12 }, (_, i) => himAt(3.1 + i * 13.7, () => LOOKS[i % 4]));
const least = (list: Near[]): Near => list.reduce((a, b) => (b.d < a.d ? b : a));
/** a camera that keeps its heading in the world, seen from the train, which has turned by `lap` under it */
const held = (e: V3, lap: number, hold: number): V3 => {
  const l = lap * hold * (Math.PI / 180), c = Math.cos(l), s = Math.sin(l);
  return [e[0] * c - e[2] * s, e[1], e[0] * s + e[2] * c];
};
interface Worst extends Near { at: string }
const worse = (w: Worst, n: Near, at: string): Worst => (n.d < w.d ? { ...n, at } : w);
const none: Worst = { d: 99, who: '', at: '' };

describe('the way of the camera', () => {
  it('would see a thing in the way', () => {
    expect(nearest([house.T[0], house.T[1], house.T[2]], house).d).toBeLessThan(0.01);
    expect(nearest([-57, 20, -8], MOMENTS[0], 24).d).toBeLessThan(4);
    expect(nearest([god.T[300], god.T[301], god.T[302]], god).who).toMatch(/^him, /);
  });

  it('keeps clear of the building and the city, whatever they are doing', () => {
    let worst = none;
    for (let q = 0; q <= (STORY.length - 1) * 40; q++) {
      const s = shotAt(q / 40);
      for (const lap of s.hold ? [-160, -120, -80, -40, 0, 40, 80, 120, 160, 200] : [0]) { const e = held(s.eye, lap, s.hold); worst = worse(worst, least([nearest(e, house, 24), ...MOMENTS.map((c) => nearest(e, c, 24))]), `${q / 40}, lap ${lap}`); }
    }
    expect(worst.d, `${worst.who} at ${worst.at}`).toBeGreaterThan(CLEAR);
  }, 60_000);

  it('keeps clear of him and of the rails at every place of the lap', () => {
    let worst = none;
    for (let q = 0; q <= (STORY.length - 1) * 16; q++) {
      const s = shotAt(q / 16);
      // (the engine counts the turn from the nearer whole round when a way begins, and a way lasts 45 degrees at most)
      for (let lap = -180; lap < (s.hold % 1 ? 226 : 180); lap += 2) { const w = inWorld(held(s.eye, lap, s.hold), lap); worst = worse(worst, least([nearest(w, god, 24), nearest(w, rails, 24)]), `${q / 16}, lap ${lap}`); }
    }
    expect(worst.d, `${worst.who} at ${worst.at}`).toBeGreaterThan(CLEAR + FLOATS);
  }, 60_000);

  it('keeps clear of him wherever he turns, reaches and drifts to', () => {
    let worst = none, looked = 0;
    for (let q = 0; q <= (STORY.length - 1) * 8; q++) {
      const s = shotAt(q / 8);
      for (let lap = -180; lap < (s.hold % 1 ? 226 : 180); lap += 4) { const w = inWorld(held(s.eye, lap, s.hold), lap); if (nearest(w, god, 110).d < 110) { looked++; worst = worse(worst, least(BODIES.map((b) => nearest(w, b, 60))), `${q / 8}, lap ${lap}`); } }
    }
    expect(worst.d, `${worst.who} at ${worst.at}`).toBeGreaterThan(CLEAR + FLOATS);
    expect(looked, 'places near him').toBeGreaterThan(150); expect(worst.d).toBeLessThan(60);
    worst = none; looked = 0;
    for (let lap = 0; lap < 360; lap += 6) for (let q = 0; q <= 25; q++) { const u = q / 25, on = lap + (u * FLIGHT * 360) / LAP_SECS, w = inWorld(held(flightAt(STORY[9], u, lap).eye, on, 1), on); if (nearest(w, god, 110).d < 110) { looked++; worst = worse(worst, least(BODIES.map((b) => nearest(w, b, 60))), `${u} of the flight, lap ${lap}`); } }
    expect(worst.d, `${worst.who} at ${worst.at}`).toBeGreaterThan(CLEAR + FLOATS);
    expect(looked, 'places of the flight near him').toBeGreaterThan(20);
  }, 60_000);

  it('flies into the hole past everything, wherever the train is at the press', () => {
    let worst = none;
    for (let lap = 0; lap < 360; lap += 3) for (let q = 0; q <= 50; q++) {
      const u = q / 50, on = lap + (u * FLIGHT * 360) / LAP_SECS, e = held(flightAt(STORY[9], u, lap).eye, on, 1), w = inWorld(e, on);
      worst = worse(worst, least([nearest(e, house, 24), nearest(e, MOMENTS[q % 6], 24), nearest(w, god, 24), nearest(w, rails, 24)]), `${u} of the flight, lap ${lap}`);
    }
    expect(worst.d, `${worst.who} at ${worst.at}`).toBeGreaterThan(CLEAR + FLOATS);
  }, 60_000);

  it('goes on for ever at the speed it has on WORK, whatever the story does', () => {
    expect(LAP_SECS).toBeGreaterThan(60); expect(LAP_SECS).toBeLessThan(72);
    expect(lapAt(20 + LAP_SECS) - lapAt(20)).toBeCloseTo(360, 6);
    for (let t = 0; t < 200; t += 7) expect(lapAt(t + 1) - lapAt(t)).toBeCloseTo(360 / LAP_SECS, 9);
  });

  it('rides along at the first eight stops and keeps to the hole at the last two', () => {
    expect(STORY.map((s) => s.hold)).toEqual([0, 0, 0, 0, 0, 0, 0, 0, 1, 1]);
  });

  it('takes a few seconds a way', () => {
    for (let i = 0; i < STORY.length - 1; i++) { expect(legSecs(i, i + 1)).toBeGreaterThan(2); expect(legSecs(i, i + 1)).toBeLessThan(9); expect(legSecs(i + 1, i)).toBe(legSecs(i, i + 1)); }
  });
});

describe('the hand that holds the camera', () => {
  it('sways, rumbles, and never leaves its place farther than it may', () => {
    let far = 0, turns = 0;
    for (let i = 0; i < 6000; i++) { const h = handheld(i / 50, 1.9, 400); far = Math.max(far, Math.hypot(...h.move)); turns = Math.max(turns, Math.abs(h.yaw), Math.abs(h.pitch)); }
    expect(far).toBeGreaterThan(0.6); expect(far).toBeLessThan(HAND_MOST * 2.4);
    expect(turns).toBeGreaterThan(0.4); expect(turns).toBeLessThan(1.6);
  });
  it('stands still with none of it', () => {
    const h = handheld(12.3, 0, 200);
    for (const v of [...h.move, h.yaw, h.pitch, h.roll]) expect(v).toBeCloseTo(0, 12);
  });
});
