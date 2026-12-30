import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
// @ts-expect-error (the baker's own reader: plain JavaScript)
import { readPng } from '../scripts/meadow/png.mjs';
import { toFloor } from '../src/works/life-plan';
import {
  BOAT_AT, DAY, FISHING, FPS, H, HOOK, LP, LQ, MARK, movers, OUT, OX, OY, playing, reaches, shore, standing, STILL, W, type Loop, type Pose,
} from '../src/works/meadow/plan';
import scene from '../src/works/meadow/scene.json';
import { radiusOf, SLAB, slabBox, slabPlace } from '../src/works/slab';

type Cut = [number, number, number, number, number, number];
const figures = scene.figures as unknown as Record<string, { w: number; h: number; anchor: number[]; clips: Record<string, Cut[]> }>;
const cast = movers(scene.loops as Record<string, Loop>);
const day = (m: (typeof cast)[number]): (Pose | null)[] => Array.from({ length: DAY }, (_, f) => m.at(f));
/** a picture's pixel back on the slab */
const back = (x: number, y: number): [number, number] => { const a = x - OX, b = (y - OY) * 2; return [(b + a) / 2, (b - a) / 2]; };

describe('the meadow\'s day', () => {
  it('is 24 seconds long, and the robot\'s clips fill it', () => {
    expect(DAY / FPS).toBe(24);
    expect(FISHING.reduce((n, [, frames]) => n + frames, 0)).toBe(DAY);
  });

  it('closes on itself: nobody jumps from its last frame to its first', () => {
    for (const m of cast) {
      const a = m.at(DAY - 1), b = m.at(0);
      if (a && b) expect(Math.hypot(a.x - b.x, a.y - b.y), m.fig).toBeLessThan(8);
    }
  });

  it('has one catch: the fish is gone from the water the moment it is out, and comes again', () => {
    const row = Array.from({ length: DAY }, (_, f) => playing(FISHING, f).now[0]);
    expect(row.filter((c, f) => c === 'catch' && row[(f + DAY - 1) % DAY] !== 'catch')).toHaveLength(1);
    const chased = cast.find((m) => m.fig === 'robokoi')!, there = day(chased).map((p) => p !== null);
    expect(there[OUT - 1]).toBe(true);
    expect(there[OUT]).toBe(false);
    expect(there.filter((v, f) => v && !there[(f + DAY - 1) % DAY])).toHaveLength(1);
    // (hooked, it fights at the end of the line)
    const p = chased.at(OUT - 10)!, [hx, hy] = [OX + HOOK[0] - HOOK[1], OY + (HOOK[0] + HOOK[1]) / 2];
    expect(Math.hypot(p.x - hx, p.y - hy)).toBeLessThan(16);
  });

  it('stands still, with MOTION OFF, on a frame where the fish is out of the water', () => {
    expect(playing(FISHING, STILL).now[0]).toBe('catch');
    expect(STILL).toBeGreaterThanOrEqual(OUT);
  });
});

describe('who is in it', () => {
  it('has a picture for every figure and every clip the day plays', () => {
    for (const s of standing()) expect(figures[s.fig]?.clips.idle?.length, s.fig).toBeGreaterThan(0);
    for (const m of cast) for (const p of day(m)) if (p) expect(figures[m.fig]?.clips[p.clip]?.length, `${m.fig} ${p.clip}`).toBeGreaterThan(0);
  });

  it('has what the owner asked for: the house at the top right, the meadow round it, the lake by the films, the robot in its middle', () => {
    const all = standing(), house = all.find((s) => s.fig === 'houseboiler')!;
    const [hp, hq] = back(house.x, house.y);
    expect(house.x).toBeGreaterThan(OX); // (right of the slab's far corner)
    expect(hq).toBeLessThan(LQ / 2);
    expect(hq).toBeLessThan(shore(hp));
    for (let p = 0; p <= LP; p += 10) { expect(shore(p)).toBeGreaterThan(LQ * 0.3); expect(shore(p)).toBeLessThan(LQ * 0.62); }
    expect(BOAT_AT[1]).toBeGreaterThan(shore(BOAT_AT[0]) + 40);
    expect(new Set(cast.filter((m) => m.under).map((m) => m.fig)).size).toBeGreaterThanOrEqual(9); // (kinds that live in the lake)
  });

  it('never lets a swimmer out of the lake', () => {
    for (const m of cast.filter((x) => x.under)) day(m).forEach((pose, f) => {
      if (!pose) return;
      const [p, q] = back(pose.x, pose.y);
      expect(p > 0 && p < LP && q < LQ && q > shore(p) + 4, `${m.fig} at frame ${f}: ${p.toFixed(0)}, ${q.toFixed(0)}`).toBe(true);
    });
  });

  it('keeps every frame inside the sheet and the figure\'s own box', () => {
    const [w, h] = scene.size;
    for (const [name, f] of Object.entries(figures)) for (const clip of Object.values(f.clips)) for (const [x, y, cw, ch, dx, dy] of clip) {
      expect(x + cw <= w && y + ch <= h && dx + cw <= f.w && dy + ch <= f.h, name).toBe(true);
    }
  });
});

describe('the files', () => {
  it('are the ones the map was made with (npm run meadow writes all four)', () => {
    const sum = createHash('sha256');
    for (const name of ['cast', 'ground', 'light']) sum.update(readFileSync(new URL(`../public/content/meadow/${name}.png`, import.meta.url)));
    expect(sum.digest('hex').slice(0, 10)).toBe(scene.v);
  });

  it('open the sheet of numbers with the mark the page reads back before it trusts them', () => {
    const { data } = readPng(readFileSync(new URL('../public/content/meadow/light.png', import.meta.url)));
    expect([...data.slice(0, 3)]).toEqual([...MARK]);
    expect(MARK[0] & 7).toBe(0); // (nothing lies there: the shader draws nothing)
  });
});

describe('the light on it', () => {
  // (owner, 2026-12-30: "I want the meadow land and lake to also have this kind of lighting. Of course the light still comes from
  // the black hole"; of three strengths they took "B: Cinema")
  type Png = { w: number; h: number; data: Uint8Array };
  const read = (name: string): Png => readPng(readFileSync(new URL(`../public/content/meadow/${name}.png`, import.meta.url))) as Png;
  const ground = read('ground'), sheet = read('cast'), at = (p: Png, x: number, y: number): number[] => [...p.data.subarray((y * p.w + x) * 4, (y * p.w + x) * 4 + 4)];
  const bright = (p: number[]): number => 0.3 * p[0] + 0.59 * p[1] + 0.11 * p[2];
  it('comes from behind it and its right: strongest at the far right side, least by the films', () => {
    expect(reaches(LP, 0)).toBe(1); expect(reaches(0, 0)).toBeGreaterThan(0.9); expect(reaches(LP, LQ)).toBeLessThan(0.4); expect(reaches(0, LQ)).toBeLessThan(reaches(LP, LQ));
    for (const s of standing()) { expect(s.lit).toBeGreaterThan(0); expect(s.lit).toBeLessThanOrEqual(1); }
    // the grass, a strip along its far right side against one by the films
    const strip = (q: number): number => { let sum = 0, n = 0; for (let p = 40; p < 180; p += 3) { const c = at(ground, Math.round(OX + p - q), Math.round(OY + (p + q) / 2) - 14); if (c[3] === 255) { sum += bright(c); n++; } } return sum / n; };
    expect(strip(24)).toBeGreaterThan(1.3 * strip(300));
  });
  it('is painted into the two sheets when they are baked, in as many colours as a palette holds: it costs the page nothing', () => {
    for (const [name, most] of [['cast', 620], ['ground', 90]] as const) {
      const file = readFileSync(new URL(`../public/content/meadow/${name}.png`, import.meta.url));
      expect(file[25], name).toBe(3); expect(file.length, name).toBeLessThan(most * 1024); // (3: a palette)
    }
  });
  it('leaves the page\'s own look at its first picture true: green grass, a blue lake, the blue roof over it', () => {
    const grass = at(ground, OX, OY + 40), lake = at(ground, OX - 100, OY + 270); // (looksRight in view.ts)
    expect(grass[1]).toBeGreaterThan(grass[2] + 8); expect(lake[2]).toBeGreaterThan(lake[0] + 40);
    const house = standing().find((s) => s.fig === 'houseboiler')!, f = figures.houseboiler, x = 518 - (house.x - f.anchor[0]), y = 199 - (house.y - f.anchor[1]);
    for (const [sx, sy, , , dx, dy] of f.clips.idle) { const c = at(sheet, sx + x - dx, sy + y - dy); expect(c[3]).toBe(255); expect(c[2]).toBeGreaterThan(c[1] + 20); }
  });
});

describe('where the slab lies', () => {
  const carpet = { minX: -1900, maxX: 1928, minY: -800, maxY: 1100 };
  it('is one place for the furniture, the scene and the cast', () => {
    const R = radiusOf(carpet), at = slabPlace(carpet), box = slabBox(carpet);
    expect(at.w / at.h).toBeCloseTo(SLAB.w / SLAB.h, 9);
    expect(at.w / at.h).toBeCloseTo(LP / LQ, 2); // (the picture was drawn for this shape: W x H holds it)
    expect(W).toBeGreaterThan(LP + LQ);
    expect(H).toBeGreaterThan((LP + LQ) / 2);
    const far = toFloor(at.x, at.y);
    expect([box.u0, box.v0]).toEqual([far.u, far.v]);
    expect(box.u1 - box.u0).toBeCloseTo((SLAB.w * R) / 0.8, 6);
    expect(box.v1 - box.v0).toBeCloseTo((SLAB.h * R) / 0.8, 6);
  });
});
