import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
// @ts-expect-error (the baker's own reader: plain JavaScript)
import { readPng } from '../scripts/meadow/png.mjs';
import { CHANNELS } from '../src/works/channels';
import deep from '../src/works/overseer/deep.json';
import { DOT, seatOf, standAt } from '../src/works/overseer/plan';
import { bobOf, cloudAt, cloudsOf, DRAWN, FEET, feetAt, FOOT, KINDS, LAMPS, LAYS, onRing, PUFF, puffAt, puffsOf, RIDES, PX, ROWS, SIDES, SPOTLIGHT, THINS, type Haze } from '../src/works/overseer/ring-plan';
import { chapterFloor } from './chapter-floor';
import { opened } from './floor-view';

/** THE CLOUDS ROUND THE OVERSEER AND THE RAILWAY IN THEM (owner, 2026-12-30: "I want the ring of cloud denser with more volume and
 *  haze. Make it look really cinematic too. / Then in between and on top of the cloud's surface, lay train tracks encompassing
 *  around the cloud rings in a loop (go in front and behind god)"). */
const R = deep.ring, clouds = deep.clouds.pics as unknown as Record<string, number[]>; // (px of a cloud)
const draws = readFileSync('src/works/overseer/ring.ts', 'utf8'), deepTs = readFileSync('src/works/overseer/deep.ts', 'utf8');
/** a whole time round for a cloud, s */
const LAP = (2 * Math.PI * R.rx) / RIDES, times = Array.from({ length: 140 }, (_, i) => (i * LAP) / 140);

describe('the ring', () => {
  it('is one circle, tilted: its front before him and lower, its back behind him and higher, its ends as far off as he is', () => {
    const [right, front, left, back] = [0, 0.5, 1, 1.5].map((q) => onRing(q * Math.PI));
    expect(right.near).toBeCloseTo(0); expect(left.near).toBeCloseTo(0); expect(front.near).toBeGreaterThan(400); expect(back.near).toBeLessThan(-400);
    expect(front.y - back.y).toBeGreaterThan(190); expect(right.x - left.x).toBeGreaterThan(860);
    expect(onRing(1, 0, 10).y).toBeLessThan(onRing(1).y);
  });
  it('stands where the baker laid its track: both pictures lie along it', () => {
    const png = readPng(readFileSync('public/content/overseer/dots.png')) as { w: number; data: Uint8Array };
    const solid = (pic: 'trackfront' | 'trackback', x: number, y: number): boolean => { const [px, py, w, h] = deep.dots.pics[pic], [cx, cy] = R.corners[pic], i = Math.floor(x) - cx, j = Math.floor(y) - cy; return i >= 0 && j >= 0 && i < w && j < h && png.data[((py + j) * png.w + px + i) * 4 + 3] === 255; };
    let on = 0, n = 0;
    for (let d = 1; d < 360; d++) { const p = onRing((d * Math.PI) / 180), pic = d < 180 ? 'trackfront' : 'trackback'; n++; if (solid(pic, p.x, p.y)) on++; }
    expect(on / n).toBeGreaterThan(0.97);
    expect(LAMPS).toHaveLength(60);
    expect(R.size).toBe(0.4); // (owner, 2026-12-30: "scale down the size of the train and track. So it would not overpower the god's monumental size")
  });
});

describe('its clouds', () => {
  it('are of every kind, and the same every time', () => {
    const all = ROWS.flatMap((_, j) => cloudsOf(j));
    expect(new Set(all.map((c) => c.kind)).size).toBe(KINDS); expect(all.length).toBeGreaterThan(90);
    expect(cloudsOf(2)).toEqual(cloudsOf(2));
  });
  it('ride it for ever, whole on one side of him or the other; round the ends one is on both, never on neither', () => {
    for (const [j] of ROWS.entries()) for (const c of cloudsOf(j).slice(0, 8)) for (const t of times) {
      const q = cloudAt(c, j, t), later = cloudAt(c, j, t + 0.1);
      expect(q.before).toBeGreaterThanOrEqual(0); expect(q.before).toBeLessThanOrEqual(1);
      if (q.near > 125) expect(q.before).toBe(1); if (q.near < -125) expect(q.before).toBe(0);
      expect(Math.hypot(later.x - q.x, later.y - q.y)).toBeLessThan(1.2);
    }
  });
  it('leave the sky over the back rail to the black hole, and the rails before him to the train', () => {
    for (const [j] of ROWS.entries()) for (const c of cloudsOf(j)) for (const t of times) {
      const q = cloudAt(c, j, t), a = Math.atan2(q.near, 1), top = q.y - clouds[`cloud${c.kind}`][3] * PX * FOOT;
      if (q.before === 0 && q.near < -200) expect(top).toBeGreaterThan(-385); // (his head is at -400)
      if (q.before === 1 && a > 0 && q.near > 200) expect(q.y).toBeGreaterThan(-215);
    }
  });
  it('are lit most on the black hole\'s side, and take its colour there', () => {
    const lit = (right: boolean): number => { const all = cloudsOf(1).flatMap((c) => times.map((t) => cloudAt(c, 1, t))).filter((q) => (right ? q.x > 250 : q.x < -250)); return all.reduce((s, q) => s + q.lit, 0) / all.length; };
    expect(lit(true)).toBeGreaterThan(1.1 * lit(false));
    for (const c of cloudsOf(0)) for (const t of times) { const q = cloudAt(c, 0, t); expect(q.lit).toBeLessThanOrEqual(1.2); if (q.x < -500) expect(q.hole).toBeLessThan(0.2); if (q.near < -300 && q.x > 0 && q.x < 300) expect(q.hole).toBeGreaterThan(0.6); }
  });
  it('fit the four pictures they are painted in, haze and all, wherever they are', () => {
    const over: string[] = [];
    for (const [i, l] of LAYS.entries()) for (const p of l.paint) for (const t of times) {
      const [bx, by, bw, bh] = l.box, out = (x: number, y: number, w: number, h: number): void => { if (x < bx || y < by || x + w > bx + bw || y + h > by + bh) over.push(`${i}: ${x} ${y} ${w} ${h}`); };
      if (typeof p === 'number') { for (const c of cloudsOf(p)) { const q = cloudAt(c, p, t), [, , w, h] = clouds[`cloud${c.kind}`]; if (l.before ? q.before > 0 : q.before < 1) out((Math.round(q.x / PX) - (w >> 1)) * PX, (Math.round(q.y / PX) - Math.trunc(h * FOOT)) * PX, w * PX, h * PX); } }
      else for (const c of puffsOf(p)) { const q = puffAt(c, p, l.before, t); if (q.strong > 0) out(Math.round(q.x) - 32.5 * PUFF, Math.round(q.y) - 10.5 * PUFF, 65 * PUFF, 21 * PUFF); }
    }
    expect(over).toEqual([]);
    for (const [i, side] of SIDES.entries()) {
      const inside = (x: number, y: number, w: number, h: number): boolean => x >= side[0] && y >= side[1] && x + w <= side[0] + side[2] && y + h <= side[1] + side[3];
      for (const l of LAYS) if (l.before === (i === 1)) expect(inside(...(l.box as [number, number, number, number]))).toBe(true);
      for (const [n, [x, y]] of Object.entries(R.corners)) if (n.includes(i ? 'front' : 'back')) { const [, , w, h] = (deep.dots.pics as unknown as Record<string, number[]>)[n]; expect(inside(x, y - 2, w, h + 4), n).toBe(true); }
    }
    const px = (l: readonly number[]): number => l[2] * l[3] * 4, all = SIDES.reduce((s, b) => s + px(b), 0) + LAYS.reduce((s, l) => s + px(l.box) / PX ** 2, 0); // (what they cost the card: the two that are shown, the four of light, a ninth each)
    expect(all).toBeLessThan(6.5 * 1024 * 1024);
  });
  it('stand on no ruled line: where a window reaches under their flat feet these are in haze, and that thins out; a wide window opens as it was', () => {
    /** how far under his middle a window ends as it opens, dots */
    const low = (key: (typeof CHANNELS)[number]['key'], w: number, h: number, fine: boolean): number => { const f = chapterFloor(key), s = seatOf(f.carpet), v = opened(f, w, h, fine).his.view; return (v.y + v.h - standAt(s, v).y) / (DOT * s.k); };
    for (const { key } of CHANNELS) {
      for (const [w, h, fine] of [[1366, 768, true], [1440, 790, true], [1512, 860, true], [1600, 900, true], [1920, 950, true], [1920, 1080, true], [2560, 1300, true], [1366, 939, false], [1180, 735, false], [1280, 672, false]] as const) {
        const q = low(key, w, h, fine); expect(feetAt(q), `${key} ${w}`).toBe(0); expect(q, `${key} ${w}`).toBeLessThanOrEqual(THINS[0]);
      }
      for (const [w, h] of [[1024, 1281], [820, 1096], [800, 1152]] as const) expect(feetAt(low(key, w, h, false)), `${key} ${w}`).toBe(1);
    }
    let was = 0; // (it comes in small steps as a wall is dragged, never at once)
    for (let q = FEET.none - 10; q <= FEET.whole + 10; q++) { const now = feetAt(q); expect(now - was).toBeGreaterThanOrEqual(0); expect(now - was).toBeLessThanOrEqual(1 / FEET.steps); was = now; }
    expect(was).toBe(1);
    // the nearest row's feet, all along each, wherever it is before him
    const [, , , near] = LAYS, veil = near.paint.find((p): p is Haze => typeof p !== 'number' && p.foot === true)!, puffs = puffsOf(veil), nearest = near.paint.filter((p) => typeof p === 'number').at(-1) as number;
    expect(near.paint.indexOf(veil)).toBeGreaterThan(near.paint.indexOf(nearest));
    for (const t of times.filter((_, i) => i % 7 === 0)) {
      const veils = puffs.map((p) => puffAt(p, veil, true, t));
      for (const c of cloudsOf(nearest)) {
        const q = cloudAt(c, nearest, t); if (q.near < 250) continue;
        for (const x of [-50, 0, 50]) expect(veils.some((v) => v.strong > 0.9 && Math.abs(v.x - q.x - x) < 26 * PUFF && Math.abs(v.y - q.y) < 10.5 * PUFF), `${Math.round(q.x + x)} ${Math.round(q.y)} at ${t}`).toBe(true);
      }
    }
    // ...and all of it is gone before the picture is
    expect(THINS[1]).toBeLessThanOrEqual(near.box[1] + near.box[3] - 2 * PX); expect(draws).toContain('c.a * (1.0 - 0.8 * thins)');
    expect(draws).toMatch(/if \(stood !== feet\)[^\n]+l\.hazed\(feet\)[^\n]+sides\[1\]\.draw\(at\)/);
  });
  it('are pixels three times his: baked so, painted so, never between two (owner: "I need it to be more pixelated")', () => {
    expect(PX).toBe(3); expect(readFileSync('scripts/overseer/clouds.py', 'utf8')).toMatch(/^PX = 3\r?$/m);
    for (const l of LAYS) for (const v of l.box) expect(Math.abs(v % PX)).toBe(0); // (a layer begins and ends on a whole one)
    for (const [, , w, h] of Object.values(clouds)) { expect(w * PX).toBeLessThanOrEqual(192); expect(h * PX).toBeLessThanOrEqual(114); }
    expect(draws).toContain('pictureOf(w / PX, h / PX)'); expect(draws).toContain('ivec2 at = ivec2(floor(vPx / ${PX}.0));'); expect(draws).toContain('texelFetch(uPicture, at, 0)');
  });
  it('leave the films the spotlight: at night under them, and lighter from one of their px to the next, never in a step', () => {
    const tones = (n: string): number[] => [...draws.match(new RegExp(`${n} = \\[([^\\]]+)\\]`))![1].matchAll(/0x([0-9a-f]{6})/g)].map((m) => { const [r, g, b] = [0, 2, 4].map((i) => (parseInt(m[1].slice(i, i + 2), 16) / 255) ** 2.2); return 0.2126 * r + 0.7152 * g + 0.0722 * b; });
    const night = tones('NIGHT'), moon = tones('MOON');
    expect(night).toHaveLength(moon.length);
    night.forEach((v, i) => { expect(v).toBeLessThan(moon[i] * 0.6); if (i) expect(v).toBeGreaterThan(night[i - 1]); });
    expect(night.at(-1)!).toBeLessThan(0.12);
    // (the ring's left end lies under the films; the change takes nearly half of the ring, in steps finer than a cloud's own tones)
    expect(SPOTLIGHT.night).toBeGreaterThan(R.x - R.rx); expect(SPOTLIGHT.day - SPOTLIGHT.night).toBeGreaterThan(R.rx * 0.8);
    expect(draws).toMatch(/day = floor\(day \* 24\.0 \+ dot\) \/ 24\.0/);
  });
  it('have a sheet of light alone, and the page gives it moonlight: never grey smoke again, eight tones that only get lighter', () => {
    const tones = (n: string): number[][] => [...draws.match(new RegExp(`${n} = \\[([^\\]]+)\\]`))![1].matchAll(/0x([0-9a-f]{6})/g)].map((m) => [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16)));
    for (const n of ['MOON', 'HOLE']) {
      const all = tones(n), light = all.map(([r, g, b]) => 0.2126 * r + 0.7152 * g + 0.0722 * b);
      expect(all).toHaveLength(8); expect(light).toEqual([...light].sort((a, b) => a - b));
      for (const [r, , b] of all.slice(0, 5)) expect(b - r).toBeGreaterThan(50);
    }
  });
});

describe('what it costs', () => {
  it('paints one layer of cloud a frame at most, fewer at BALANCED, once at LITE, none while he holds still or is out of sight', () => {
    expect(DRAWN[0]).toBe(0); expect(DRAWN[1]).toBeLessThan(DRAWN[2]); expect(DRAWN[2]).toBeLessThanOrEqual(12);
    expect(draws).toMatch(/if \(at < 0\) all\(t\);\s+if \(still\) return;/); expect(draws).toContain('rate > 0 && waited'); expect(draws).toContain('changed[paint(t)] = true;');
    expect(draws).toContain('sides.forEach((q, i) => { if (changed[i]) { q.draw(t); at = t; } });'); // (a side nothing has changed in is not made again)
    expect(deepTs).toContain('ring!.tick(dt, STILL + round, calm || film, low);');
    expect(deepTs.indexOf('if (out) { pull(dt, view, scale, true); return; }')).toBeLessThan(deepTs.indexOf('ring!.tick('));
    expect(deepTs).toContain('ring.tick(0, STILL + round, reducedMotion());'); // (the first under the loading screen)
  });
  it('is one for the engine: it goes from floor to floor, back on the card after a loss, and ends with the engine', () => {
    expect(draws).toContain('return (made ??= build(app, soft, dots, clouds));');
    expect(draws).toMatch(/onEngineEnd\(\(\) => \{\s+made = null;/); expect(draws).toContain('for (const q of sides) q.end();'); expect(draws).toContain('for (const l of layers) l.end();'); expect(draws).toContain('riders?.end();');
    expect(draws).toContain("addEventListener('webglcontextrestored', again);"); expect(draws).toContain('staysUp(picture);');
    expect(deepTs).toContain('if (ring?.back.parent === back) for (const c of [ring.back, ring.front]) c.removeFromParent();');
  });
  it('lies behind him over the hole and before him over the dark, and its stones hang by whole dots', () => {
    expect(deepTs).toContain("if (l.pic === 'hole') back.addChild(ring!.back);"); expect(deepTs).toContain("if (l.pic === 'dark') front.addChild(ring!.front);");
    for (let i = 0; i < 16; i++) for (let t = 0; t < 9; t += 0.7) expect(Math.abs(bobOf(i, t))).toBeLessThanOrEqual(2);
  });
});
