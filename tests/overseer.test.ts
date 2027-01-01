import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
// @ts-expect-error (the baker's own reader: plain JavaScript)
import { readPng } from '../scripts/meadow/png.mjs';
import { CHANNELS } from '../src/works/channels';
import god from '../src/works/overseer/god.json';
import { floorToWorld } from '../src/works/constants';
import { DOT, driftBy, driftOf, FOLLOWS, grey, hiddenBy, lookAt, MID, PARTS, restsOf, RING, ringAt, seatOf, standAt, wavesOf } from '../src/works/overseer/plan';
import { slabPlace } from '../src/works/slab';
import { toFloor } from '../src/works/life-plan';
import { strayed } from '../src/works/stray';
import { chapterFloor } from './chapter-floor';
import { opened } from './floor-view';

const eyes = PARTS.flatMap((p) => p.eyes ?? []), lens = eyes.find((e) => e.lens && e.rx > 30)!;
const floors = CHANNELS.map((c) => ({ key: c.key, floor: chapterFloor(c.key) }));
const WINDOWS: [number, number, boolean][] = [[1366, 768, true], [1440, 790, true], [1600, 900, true], [1920, 1080, true], [2560, 1300, true], [1180, 820, false], [1024, 1366, false], [820, 1180, false]];
/** every chapter in every window: a mouse's, a tablet's */
const views = floors.flatMap(({ key, floor }) => WINDOWS.map(([w, h, fine]) => ({ name: `${key} ${w} x ${h}`, floor, w, h, fine })));
/** what a window shows with this point in its middle, at the scale it opens with */
const seen = (x: number, y: number, scale: number, w = 1440, h = 790): { x: number; y: number; w: number; h: number } => ({ x: x - w / 2 / scale, y: y - h / 2 / scale, w: w / scale, h: h / scale });

describe('the overseer\'s picture', () => {
  it('is the sheet its map was made with', () => {
    const file = readFileSync('public/content/overseer/god.png'), png = readPng(file) as { w: number; h: number };
    expect(createHash('sha256').update(file).digest('hex').slice(0, 10)).toBe(god.v);
    expect([png.w, png.h]).toEqual(god.size);
    expect(file.length).toBeLessThan(200 * 1024);
  });

  it('has light that fades out before it ends', () => {
    const png = readPng(readFileSync('public/content/overseer/god.png')) as { w: number; data: Uint8Array }, [x, y, w, h] = god.aura;
    const edge = (at: (i: number) => [number, number], n: number): number => { let lit = 0; for (let i = 0; i < n; i++) { const [a, b] = at(i); if (png.data[((y + b) * png.w + x + a) * 4 + 3]) lit++; } return lit / n; };
    // (cut to its own size, so a few dots touch the edge; a light cut off would touch it along a stretch)
    for (const side of [edge((i) => [0, i], h), edge((i) => [w - 1, i], h), edge((i) => [i, 0], w), edge((i) => [i, h - 1], w)]) expect(side).toBeLessThan(0.03);
  });

  it('has a hole where an eye looks out, its white under the whole of it, and an iris smaller than its eye', () => {
    const png = readPng(readFileSync('public/content/overseer/god.png')) as { w: number; data: Uint8Array };
    const alpha = (x: number, y: number): number => png.data[(y * png.w + x) * 4 + 3];
    expect(eyes.length).toBe(19);
    for (const p of PARTS) for (const e of p.eyes ?? []) {
      const [sx, sy, w, h, x, y] = e.white; let holes = 0;
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
        const over = alpha(p.pic[0] + x + i - p.pic[4], p.pic[1] + y + j - p.pic[5]), under = alpha(sx + i, sy + j);
        if (under) { expect(over, p.name).toBe(0); holes++; }
      }
      expect(holes, p.name).toBeGreaterThan(40);
      expect(e.iris[2], p.name).toBeLessThan(w);
    }
  });
});

describe('where he sits', () => {
  it.each(views)('$name: right of the house with air between them, and off the films as the page opens', ({ floor, w, h, fine }) => {
    const s = seatOf(floor.carpet), { scale, view: open } = opened(floor, w, h, fine), d = DOT * s.k, at = standAt(s, seen(s.from.x, s.from.y, scale, w, h));
    const head = PARTS.filter((p) => /head/.test(p.name)), left = Math.min(...head.map((p) => at.x + (p.pic[4] - MID.x) * d)), house = 240 * s.k; // (the house's half width with its mill, about)
    expect(left).toBeGreaterThan(s.house.x + house + 80 * s.k);
    expect((left - s.house.x) * scale).toBeLessThan(w * 0.6); // (with the house a little left of the middle, he is in the window)
    const from = standAt(s, open);
    expect(Math.min(...head.map((p) => from.x + (p.pic[4] - MID.x) * d))).toBeGreaterThan(floor.carpet.maxX);
  });

  it.each(views)('$name: as far right as the floor goes, his face is all in the window, and on a window wider than tall his shoulder too', ({ floor, w, h, fine }) => {
    const s = seatOf(floor.carpet), { scale } = opened(floor, w, h, fine), view = seen(s.far, s.from.y, scale, w, h), at = standAt(s, view), d = DOT * s.k;
    expect(s.far).toBeGreaterThan(floor.world.maxX);
    for (const p of PARTS.filter((q) => (w > h ? /head|machinearm/ : /head/).test(q.name))) {
      expect(at.x + (p.pic[4] - MID.x) * d, p.name).toBeGreaterThan(view.x);
      expect(at.x + (p.pic[4] + p.pic[2] - MID.x) * d, p.name).toBeLessThan(view.x + view.w);
    }
  });

  it('is far away: he moves half as far as the floor', () => {
    const s = seatOf(chapterFloor('human').carpet), a = standAt(s, seen(0, 0, 0.4)), b = standAt(s, seen(1000, -400, 0.4));
    expect(b.x - a.x).toBeCloseTo(1000 * (1 - FOLLOWS));
    expect(b.y - a.y).toBeCloseTo(-400 * (1 - FOLLOWS));
  });

  it.each(floors)('$key: a visitor may rest at the lake and with him, and is still brought back from nowhere', ({ floor }) => {
    const s = seatOf(floor.carpet), { scale } = opened(floor, 1440, 790), lost = (x: number, y: number): boolean => { const v = seen(x, y, scale); return strayed(v, restsOf(floor.carpet, s, v)); };
    expect(lost(s.house.x, s.house.y)).toBe(false);
    expect(lost(s.far, s.from.y)).toBe(false);
    expect(lost(floor.carpet.minX, floor.world.maxY)).toBe(true);
    expect(slabPlace(floor.carpet).x).toBeLessThan(s.house.x);
  });
});

// (spec 2026-12-29-work-performance-design, 6: nothing is drawn under something that hides it)
describe('he is left undrawn only where the films fill the window', () => {
  it.each(views)('$name: hidden when every corner of the window lies on the wall, never as it opens nor where an edge of it shows', ({ floor, w, h, fine }) => {
    const { u0, u1, v0, v1 } = floor.carpet.wall!, wall = [floorToWorld(u0, v0), floorToWorld(u1, v0), floorToWorld(u1, v1), floorToWorld(u0, v1)];
    const { scale, view } = opened(floor, w, h, fine), mid = floorToWorld((u0 + u1) / 2, (v0 + v1) / 2);
    expect(hiddenBy(wall, view, 3 / scale)).toBe(false);
    let hid = 0, seenHim = 0;
    // (the same asked in the floor's own measure: how far the window's worst corner lies inside the wall's box; u and v run 1.6 and 0.8 to a px along)
    const inside = (v: typeof view): number => Math.min(...[[v.x, v.y], [v.x + v.w, v.y], [v.x, v.y + v.h], [v.x + v.w, v.y + v.h]].map(([x, y]) => { const p = toFloor(x, y); return Math.min(p.u - u0, u1 - p.u, p.v - v0, v1 - p.v); }));
    const NEAREST = 2; // (input.ts MAX_SCALE: no one comes nearer)
    for (let k = 0; k <= 24; k++) for (let i = 0; i < 40; i++) {
      const z = scale * (NEAREST / scale) ** (k / 24), v = seen(mid.x + 9 * i * Math.cos(i), mid.y + 6 * i * Math.sin(i), z, w, h), by = 3 / z;
      if (hiddenBy(wall, v, by)) { hid++; expect(inside(v)).toBeGreaterThan(by); } else { seenHim++; expect(inside(v)).toBeLessThan(2 * by); }
    }
    expect(seenHim).toBeGreaterThan(20);
    // he is hidden somewhere on every screen whose window this wall can fill at all, from its middle and as near as one comes
    expect(hid > 0).toBe(inside(seen(mid.x, mid.y, NEAREST, w, h)) > 6 / NEAREST);
    // whichever way round its corners are told
    expect(hiddenBy([...wall].reverse(), seen(mid.x, mid.y, 2, 300, 200), 1)).toBe(true);
  });
  it('his time goes on all the while, and the plate must stand', () => {
    const view = readFileSync('src/works/overseer/view.ts', 'utf8'), at = (s: string): number => { const i = view.indexOf(s); expect(i, s).toBeGreaterThan(0); return i; };
    expect(view).toContain('out = plate.visible && sheets.some((b) => hiddenBy(b, s.view, WELL_IN / z));');
    for (const goesOn of ['clock += dt / 1000;', 'swell += (', 'deep.tick(dtMs,']) expect(at(goesOn), goesOn).toBeLessThan(at('if (out) { away += dt; return; }'));
  });
});

describe('his eyes', () => {
  it('turn to what they look at, in the plane of the face, and never out of the eye', () => {
    for (const e of eyes) {
      expect(lookAt(e, 0, 0)).toEqual({ x: 0, y: 0 });
      for (let i = 0; i < 16; i++) {
        const a = (i * Math.PI) / 8, p = lookAt(e, 900 * Math.cos(a), 900 * Math.sin(a));
        expect(Math.hypot(p.x, p.y)).toBeLessThan(e.rx * 0.5);
        expect(p.x * Math.cos(a) + p.y * Math.sin(a)).toBeGreaterThan(0);
      }
    }
  });

  it('turn less for what is near: he looks at it, not past it', () => {
    const near = lookAt(lens, 30, 0), far = lookAt(lens, 900, 0);
    expect(Math.hypot(near.x, near.y)).toBeLessThan(0.5 * Math.hypot(far.x, far.y));
  });
});

describe('his parts afloat', () => {
  it('drift a few dots, slowly, and the ring goes round and closes', () => {
    for (const p of PARTS) for (let t = 0; t < 90; t += 0.7) {
      expect(Math.abs(driftOf(p.name, t)), p.name).toBeLessThan(5);
      expect(Math.abs(driftOf(p.name, t + 1 / 60) - driftOf(p.name, t)), p.name).toBeLessThan(0.1);
    }
    for (let i = 0; i < RING.blocks; i++) {
      const a = ringAt(i, 0), b = ringAt(i, RING.turn);
      expect([b.x - a.x, b.y - a.y].every((v) => Math.abs(v) < 1e-6)).toBe(true);
      for (let t = 0; t < RING.turn; t += 3) { const r = ringAt(i, t); expect(god.ring.rolls[r.roll]).toBeDefined(); expect(r.bright).toBeGreaterThanOrEqual(0); expect(r.bright).toBeLessThanOrEqual(1); }
    }
  });
  it('goes by waves that are asked for by name once', () => {
    for (const p of PARTS) { const w = wavesOf(p.name); for (let t = 0; t < 60; t += 1.7) expect(driftBy(w, t), p.name).toBe(driftOf(p.name, t)); }
    const view = readFileSync('src/works/overseer/view.ts', 'utf8');
    expect(view).toContain('floats.push({ waves: wavesOf(p.name), box });'); expect(view).not.toContain('driftOf(');
  });
  it('a grey lets through as much light as asked', () => { expect(grey(1)).toBe(0xffffff); expect(grey(0)).toBe(0); expect(grey(0.62)).toBe(0x9e9e9e); });
});
