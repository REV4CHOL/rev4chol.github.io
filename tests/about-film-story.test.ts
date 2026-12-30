/** ABOUT as a film (owner, 2026-12-30): the camera's way, the treadmill, and the baked world it all stands in. */
import { existsSync, readFileSync, statSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { CLOUDS, cloudAt } from '../src/about/film/clouds';
import { STOPS } from '../src/about/film/contract';
import * as shaders from '../src/about/film/shaders';
import { FLIGHT, HOLE, STORY, between, flightAt, goneBy, inHouse, lookOf, shotAt } from '../src/about/film/story';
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
  it('keeps something sharp in front of the lens all the way', () => { for (const p of places) expect(shotAt(p).sharp).toBeGreaterThanOrEqual(9); });
  it('shows the photo only outside, the facts and the signal each at its own stop', () => {
    expect(STORY.map((s) => s.face)).toEqual([1, 1, 0, 0, 0, 1, 0, 0, 0, 1]);
    expect(STORY.map((s) => s.facts)).toEqual([0, 0, 0, 0, 0, 0, 0, 0, 1, 0]);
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
    expect(FLIGHT).toBeLessThanOrEqual(3);
  });
});

describe('the treadmill', () => {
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
    const files = ['world.bin', ...['tower', 'eyes', 'god', 'track', 'city', 'hole', 'turn', 'clouds'].map((n) => `${n}.webp`)];
    files.forEach((f) => expect(existsSync(at(f)), f).toBe(true));
    expect(files.reduce((s, f) => s + statSync(at(f)).size, 0)).toBeLessThan(1.3 * 1024 * 1024);
  });
});

it('no shader has a hole where a number should be', () => { for (const [n, s] of Object.entries(shaders)) if (typeof s === 'string') expect(s, n).not.toMatch(/undefined|NaN|\$\{/); });
