import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { FillGradient, Matrix, Texture } from 'pixi.js';
import { describe, expect, it, vi } from 'vitest';
import cast from '../src/lib/cast.json';
import { buildFields, under } from '../src/works/fields';
import { castLight } from '../src/works/life-cast';
import { CITYLIGHT, comes, floorLight, onCity } from '../src/works/overseer/light';
import { seatOf } from '../src/works/overseer/plan';
// @ts-expect-error a baker's own script: no types
import { lightCast } from '../scripts/figures/light.mjs';
// @ts-expect-error a baker's own script: no types
import { readPng } from '../scripts/meadow/png.mjs';

/** THE BLACK HOLE'S LIGHT ON THE TRAIN, THE CRITTERS AND THE FLOOR'S MARKS (owner, 2026-12-30: "the train should also have our cinema
 *  lighting effect too, as well as the critters ..."; "These elements should also get the cinematic lighting treatment"; the train
 *  "B: Cinema", the critters and the marks "C: Deep", and of the bear: "Keep current lighting on the bear"). */
const carpet = { minX: -2100, maxX: 2100, minY: -1100, maxY: 1100 }, seat = seatOf(carpet);
const at = (x: number, y: number): number => floorLight(seat, x, y);

describe('how much of it comes to the floor', () => {
  it('all of it by the meadow, less and less toward the far left, never none', () => {
    expect(at(seat.from.x + 700 * seat.k, seat.from.y - 500 * seat.k)).toBe(1);
    const way = [2000, 1000, 0, -1000, -2000, -3000, -4000].map((x) => at(x, 0));
    way.forEach((v, i) => { if (i) expect(v).toBeLessThanOrEqual(way[i - 1]); expect(v).toBeGreaterThan(0.1); });
    expect(way[0]).toBeGreaterThan(2 * way[6]);
  });
  it('the critters are never so dark that they are lost, nor brighter than their pictures', () => {
    for (const x of [-5000, -2000, 0, 2000]) { const v = castLight(at(x, 0)); expect(v).toBeGreaterThanOrEqual(0.45); expect(v).toBeLessThanOrEqual(1); }
  });
});

describe('the critters\' sheet', () => {
  const master = readFileSync('scripts/figures/cast.png'), shown = readFileSync('public/content/figures/cast.png');
  const a = readPng(master), b = readPng(shown), pixels = a.w * a.h;
  it('is the photographed one, lit: no picture moved, no outline changed (a press, a hitbox and a hand read the outline)', () => {
    expect([b.w, b.h]).toEqual([a.w, a.h]);
    let moved = 0;
    for (let i = 0; i < pixels; i++) if (a.data[i * 4 + 3] !== b.data[i * 4 + 3]) moved++;
    expect(moved).toBe(0);
  });
  it('is what the map names, and what the light makes of the photographed one today', () => {
    expect(createHash('sha256').update(shown).digest('hex').slice(0, 10)).toBe(cast.v);
    expect(Buffer.compare(Buffer.from(readPng(lightCast(master, cast.figures)).data), Buffer.from(b.data))).toBe(0); // (npm run figures:light)
  }, 60_000);
  it('burns on the side of the hole and not on the other', () => {
    const f = cast.figures.micfish, c = f.clips.idle[0], px = (d: Uint8Array, x: number, y: number): number => { const i = ((c.y + y) * a.w + c.x + x) * 4; return d[i + 3] ? 0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2] : -1; };
    const gain = (from: 'left' | 'right'): number => {
      let sum = 0, n = 0;
      for (let y = 0; y < f.h; y++) for (let k = 0; k < f.w; k++) { const x = from === 'left' ? k : f.w - 1 - k, was = px(a.data, x, y); if (was > 26) { sum += px(b.data, x, y) - was; n++; break; } if (was > 200) break; }
      return sum / n;
    };
    expect(gain('right')).toBeGreaterThan(40);
    expect(gain('left')).toBeLessThan(gain('right') - 40);
  });
  it('the meadow and the teddy cut their own from the photographed one: they are lit by themselves, or not at all', () => {
    expect(readFileSync('scripts/make-meadow.mjs', 'utf8')).toContain("take(join(repo, 'scripts', 'figures', 'cast.png')");
    expect(readFileSync('scripts/teddy/acts.py', 'utf8')).toContain("'../figures/cast.png'");
  });
});

describe('the marks', () => {
  it('a colour goes into the night and keeps what it is', () => {
    const rgb = (l: number): number[] => under(0xc8ff00, l).match(/\d+/g)!.map(Number);
    const all = [0, 0.25, 0.5, 0.75, 1].map(rgb);
    all.forEach((c, i) => { expect(c[1]).toBeGreaterThan(c[0]); expect(c[2]).toBe(0); if (i) expect(c[1]).toBeGreaterThan(all[i - 1][1]); });
    expect(all[4]).toEqual([250, 255, 0]);
  });
  it('its long colours run straight down one axis (Pixi mirrors a gradient that runs down one and up the other), and go with the floor', () => {
    const made: FillGradient[] = [], gone = vi.spyOn(FillGradient.prototype, 'destroy').mockImplementation(() => {});
    vi.spyOn(FillGradient.prototype, 'buildLinearGradient').mockImplementation(function (this: FillGradient) { made.push(this); this.texture = Texture.EMPTY; this.transform = new Matrix(); }); // (no canvas here)
    const floor = buildFields(carpet, seat);
    expect(made).toHaveLength(5);
    for (const p of made) { expect(p.start.x).toBe(p.end.x); expect(p.end.y).toBeGreaterThan(p.start.y); }
    floor.destroy({ children: true });
    expect(gone.mock.contexts).toEqual(made);
    vi.restoreAllMocks();
  });
});

describe('the train', () => {
  it('stands out from him: in front of him it keeps most of the light he takes from the clouds there', () => {
    const [x, y, near] = [-150, 160, 260], bare = CITYLIGHT.key * comes(x, y, near);
    expect(onCity(x, y, near)).toBeGreaterThan(bare * 1.3);
    expect(onCity(x, y, near)).toBeLessThanOrEqual(CITYLIGHT.key);
  });
  it('and where the hole shines on it by itself it gets no more', () => {
    const [x, y, near] = [420, -120, -40];
    expect(comes(x, y, near)).toBeGreaterThan(0.95);
    expect(onCity(x, y, near)).toBeCloseTo(CITYLIGHT.key * comes(x, y, near), 6);
  });
});
