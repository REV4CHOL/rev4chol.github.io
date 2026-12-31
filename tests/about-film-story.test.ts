/** ABOUT as a film (owner, 2026-12-30): the camera's way, the treadmill, and the baked world it all stands in. */
import { existsSync, readFileSync, statSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { CLOUDS, cloudAt } from '../src/about/film/clouds';
import { STOPS } from '../src/about/film/contract';
import * as shaders from '../src/about/film/shaders';
import { FALL, FLIGHT, HOLE, STORY, WALLS_AT, beamsAt, between, flightAt, goneBy, inHouse, lookOf, pullAt, shotAt, sideOf, onHim } from '../src/about/film/story';
import { read } from '../src/about/film/world';
import { LAP, SPEED } from '../src/works/overseer/city-plan';

const far = (a: readonly number[], b: readonly number[]): number => Math.hypot(...a.map((v, i) => v - b[i]));
const places = Array.from({ length: 9 * 60 + 1 }, (_, i) => i / 60);

describe('the story', () => {
  it('has ten stops and stands exactly on each', () => {
    expect(STORY).toHaveLength(STOPS);
    STORY.forEach((s, i) => expect(shotAt(i)).toBe(s));
    expect(shotAt(-3)).toBe(STORY[0]);
    expect(shotAt(99)).toBe(STORY[9]);
  });
  it('goes from stop to stop without a jump', () => {
    for (let i = 1; i < places.length; i++) {
      const a = shotAt(places[i - 1]), b = shotAt(places[i]);
      expect(far(a.eye, b.eye)).toBeLessThan(9);
      expect(Math.abs(a.yaw - b.yaw)).toBeLessThan(4);
      expect(Math.abs(a.pitch - b.pitch)).toBeLessThan(2.5);
    }
  });
  it('never goes through the building: outside its walls wherever it is lower than the roof', () => {
    const half = 130 * 0.118, roof = inHouse([130, 130, 518])[1];
    for (const p of places) { const [x, y, z] = shotAt(p).eye; if (y < roof + 4) expect(Math.max(Math.abs(x), Math.abs(z))).toBeGreaterThan(half + 2); }
  });
  it('the shot behind the building and the one before the hole are sharp on HIM wherever the ride has him in the picture, and on the building when he is not (owner 2026-12-30: "This shot should have focus on GOD instead", "This shot too")', () => {
    expect(STORY.map((s) => s.his)).toEqual([0, 0, 0, 0, 0, 1, 0, 0, 1, 0]);
    for (const [x, y] of [[0.5, 0.5], [0.2, 0.4], [0.95, 0.5], [0.4, 0.95]]) expect(onHim(1, x, y, 500), `${x} ${y}`).toBe(1);
    for (const [x, y, far] of [[1.4, 0.5, 500], [-0.4, 0.5, 500], [0.5, 0.5, -300], [0.5, 0.5, 100]]) expect(onHim(1, x, y, far), `${x} ${y} ${far}`).toBe(0);
    // (he goes out of the picture and comes back: the lens turns to him and away without a jump)
    let was = onHim(1, 0.5, 0.5, 500);
    for (let x = 0.5; x < 1.5; x += 0.01) { const now = onHim(1, x, 0.5, 500); expect(Math.abs(now - was)).toBeLessThan(0.08); was = now; }
    expect(onHim(0, 0.5, 0.5, 500)).toBe(0);
  });
  it('the last shot and the second are in deep focus: only outer space is soft there (owner 2026-12-31, of the city beside the building: "Shot 2: This part of train should also be in focus"); and the flight out of it goes back to a lens (owner 2026-12-30: "I want DEEP focus on everything! Except for the outer spaces")', () => {
    expect(STORY.map((s) => s.deep)).toEqual([0, 1, 0, 0, 0, 0, 0, 0, 0, 1]);
    expect(flightAt(STORY[9], 0).deep).toBe(1); expect(flightAt(STORY[9], 0.6).deep).toBe(0);
    const stage = readFileSync('src/about/film/stage.ts', 'utf8');
    expect(stage).toContain('uLensK: 1 - s.deep'); expect(stage).toContain('uSkyR: (1.2 + SPACE_SOFT * s.deep) * U');
  });
  it('he, the rails and the clouds are never soft, in no scene (owner 2026-12-31: "GOD Must always be in focus, along with the track and clouds in scene 1 and 9 too")', () => {
    // (his cubes say 4 and 6, the rails 3 and 7; a cloud takes the softness of what it covers away. His nineteen eyes are painted by the building's painter, which has to be told
    // that they are his: they stood soft in a sharp face until it was)
    expect(shaders.GODF).toContain('glow ? 6 : 4'); expect(shaders.HOUSEF).toContain('uHis > 0.5 ? 6 : 1');
    const stage = readFileSync('src/about/film/stage.ts', 'utf8'); expect(stage).toMatch(/uSheet: eyesT,[^}]*uHis: 1/); expect(stage).toMatch(/const house: Values = \{[^\n]*uHis: 0/);
    expect(shaders.INKF).toContain('keep = his || how == 3 || how == 7 ? 0.0 : uLensK;'); expect(shaders.INKF).toContain('his = how == 4 || how == 6;');
    expect(shaders.INKF).toContain('soft(n / w) * keep'); expect(shaders.INKF).toContain('r * (1.0 - k.a * step(0.2, k.a))');
  });
  it('keeps something sharp in front of the lens all the way', () => { for (const p of places) expect(shotAt(p).sharp).toBeGreaterThanOrEqual(9); });
  it('shows the photo only outside, the signal at its own stop', () => {
    expect(STORY.map((s) => s.face)).toEqual([1, 1, 0, 0, 0, 1, 0, 0, 0, 1]);
    expect(STORY.map((s) => s.signal)).toEqual([0, 0, 0, 0, 0, 0, 0, 0, 0, 1]);
    expect(shotAt(8.4).signal).toBe(0);
  });
  it('goes round between two places, not across', () => { expect(Math.hypot(between([20, 0, 0], [-20, 0, 1], 0.5)[0], between([20, 0, 0], [-20, 0, 1], 0.5)[2])).toBeGreaterThan(19); });
});

describe('the way into the hole', () => {
  it('starts where the camera stands and ends looking straight into it', () => {
    const s = STORY[9], a = flightAt(s, 0), b = flightAt(s, 1);
    expect(far(a.eye, s.eye)).toBeLessThan(1e-6);
    expect(a.yaw).toBeCloseTo(s.yaw, 6);
    const l = Math.hypot(...HOLE);
    lookOf(b.yaw, b.pitch).forEach((v, i) => expect(v).toBeCloseTo(HOLE[i] / l, 2));
    expect(b.wide).toBeGreaterThan(15);
    expect(b.signal + b.face).toBe(0);
  });
  it('opens it faster and faster', () => {
    const wide = Array.from({ length: 21 }, (_, i) => flightAt(STORY[9], i / 20).wide);
    for (let i = 2; i < wide.length; i++) expect(wide[i] - wide[i - 1]).toBeGreaterThan(wide[i - 1] - wide[i - 2] - 1e-9);
    // (the clock the film's sound keeps too: through the ring at 4.2 s, nothing left outside at 4.8, CONTACT from 5.2 on)
    expect([FLIGHT, FALL, WALLS_AT + FALL]).toEqual([4.2, 1, 4.8]);
    // (and no stretch of it stands still: from the first second on it is seen to grow, by more in every half second than in the one before)
    const grows = [1, 1.5, 2, 2.5, 3, 3.5, 4].map((s) => pullAt((s + 0.2) / FLIGHT) / pullAt(s / FLIGHT));
    expect(grows[0]).toBeGreaterThan(1.04);
    for (let i = 1; i < grows.length; i++) expect(grows[i]).toBeGreaterThan(grows[i - 1]);
  });
});

describe('the hole on the glass', () => {
  it('never flies off to no end, never comes back mirrored, and its beams are gone before it goes by', () => {
    let was = sideOf(0, 0.1, 1, 0.7, 0.4), lit = beamsAt(1);
    for (let a = 0; a <= 180; a += 0.25) {
      const s = Math.sin((a * Math.PI) / 180), z = Math.cos((a * Math.PI) / 180), p = sideOf(s, 0.1, z, 0.7, 0.4), k = beamsAt(z);
      expect(p[0]).toBeGreaterThanOrEqual(0.5); expect(Math.abs(p[0])).toBeLessThan(40);
      // (a place far out may move fast only where no beam is drawn from it)
      if (k > 0) expect(Math.abs(p[0] - was[0])).toBeLessThan(0.6);
      expect(Math.abs(k - lit)).toBeLessThan(0.05); was = p; lit = k;
      if (a > 86) expect(k).toBe(0);
    }
  });
});

describe('the treadmill', () => {
  it('blows the clouds along without a break: no picture of an hour has them all thrown back', () => {
    // (the wind is put on the time. On the angle, which starts again at every round, it moved every cloud by a sixteenth of the ring at once, about every 66 s)
    const stage = readFileSync(new URL('../src/about/film/stage.ts', import.meta.url), 'utf8'), wind = Number(stage.match(/const WIND = ([\d.]+);/)?.[1]);
    expect(stage).toContain('goneBy(t * WIND, ring.r)'); expect(stage).not.toMatch(/goneBy\([^)]*\) \*/);
    const ring = { c: [0, 0, 0], r: 530, right: [1, 0, 0], up: [0, 1, 0], out: [0, 0, 1] }, at = (t: number) => cloudAt(ring, CLOUDS[7], goneBy(t * wind, ring.r));
    let was = at(0); for (let t = 0.25; t < 3600; t += 0.25) { const now = at(t); expect(far(was, now)).toBeLessThan(2); was = now; }
  });

  it('goes by at the train\'s own speed on WORK, once round in its own lap, and nothing jumps at the seam', () => {
    expect(goneBy(1, 530)).toBeCloseTo(SPEED / 530, 9);
    expect(goneBy(LAP * (530 / 530), 530) % (2 * Math.PI)).toBeCloseTo(0, 1);
    const ring = { c: [0, 0, 0], r: 530, right: [1, 0, 0], up: [0, 1, 0], out: [0, 0, 1] };
    for (const q of CLOUDS) expect(far(cloudAt(ring, q, 0), cloudAt(ring, q, 2 * Math.PI))).toBeLessThan(1e-6);
  });
});

describe('the baked world', () => {
  const at = (f: string): string => new URL(`../public/content/film/${f}`, import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
  const raw = gunzipSync(readFileSync(at('world.bin'))), { head, data } = read(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength) as ArrayBuffer);
  it('is whole: every mesh inside its file, every bone inside the table', () => {
    for (const [name, m] of Object.entries(head.meshes)) {
      for (const [k, bytes] of [['P', 12], ['N', 4], ['T', 8], ['B', 4]] as const) expect(m[k] + m.vertices * bytes, `${name} ${k}`).toBeLessThanOrEqual(data.byteLength);
      if (m.I === undefined) expect(m.vertices).toBe(m.quads * 4);
    }
    expect(head.plates).toHaveLength(7);
    expect(head.god.names.length).toBeLessThanOrEqual(59);
    expect(head.bones.length).toBeLessThanOrEqual(64);
    expect(head.poses + (head.bones.length - 7) * 64 * 24).toBeLessThanOrEqual(data.byteLength);
  });
  it('comes light: 1.3 MB for all of it', () => {
    const files = ['world.bin', ...['tower', 'god', 'track', 'city', 'hole', 'turn', 'clouds'].map((n) => `${n}.webp`)];
    files.forEach((f) => expect(existsSync(at(f)), f).toBe(true));
    expect(files.reduce((s, f) => s + statSync(at(f)).size, 0)).toBeLessThan(1.3 * 1024 * 1024);
  });
});

it('no shader has a hole where a number should be', () => { for (const [n, s] of Object.entries(shaders)) if (typeof s === 'string') expect(s, n).not.toMatch(/undefined|NaN|\$\{/); });
