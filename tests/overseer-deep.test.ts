import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
// @ts-expect-error (the baker's own reader: plain JavaScript)
import { readPng } from '../scripts/meadow/png.mjs';
import { CHANNELS } from '../src/works/channels';
import deep from '../src/works/overseer/deep.json';
import { awayFrom, cometAt, COUNT, HIS_LIGHT, LAYERS, lensesOf, placeOf, shipAt, starAt, starsOf, swayAt } from '../src/works/overseer/deep-plan';
import { fineOf } from '../src/works/overseer/fine';
import { DOT, FOLLOWS, MID, PARTS, seatOf, standAt } from '../src/works/overseer/plan';
import { chapterFloor } from './chapter-floor';
import { opened } from './floor-view';

/** THE DEEP round the overseer (owner, 2026-12-29: "more cinematic effects, like depth of fields"; the look they took: all in
 *  one, round him only, with the focus pull, the comet, and the focus coming to him). */
const floors = CHANNELS.map((c) => ({ key: c.key, floor: chapterFloor(c.key) }));
const WINDOWS: [number, number, boolean][] = [[1366, 768, true], [1600, 900, true], [1920, 1080, true], [2560, 1300, true], [1180, 820, false], [820, 1180, false]];
const views = floors.flatMap(({ key, floor }) => WINDOWS.map(([w, h, fine]) => ({ name: `${key} ${w} x ${h}`, floor, w, h, fine })));
const seen = (x: number, y: number, scale: number, w = 1600, h = 900): { x: number; y: number; w: number; h: number } => ({ x: x - w / 2 / scale, y: y - h / 2 / scale, w: w / scale, h: h / scale });
const mid = (f: (typeof floors)[number]['floor']): number => (f.carpet.minX + f.carpet.maxX) / 2;
const layer = (pic: string) => LAYERS.find((l) => l.pic === pic)!;

describe('its pictures', () => {
  it('are the two sheets their map was made with, and light to fetch', () => {
    let all = 0;
    for (const m of [deep.soft, deep.dots]) { const file = readFileSync(`public/content/overseer/${m.file}`); all += file.length; expect(createHash('sha256').update(file).digest('hex').slice(0, 10)).toBe(m.v); }
    expect(all).toBeLessThan(200 * 1024);
  });
  it('hold every picture the plan names, each whole inside its sheet', () => {
    for (const l of [...LAYERS, ...lensesOf(1)]) expect(Object.keys(l.dots ? deep.dots.pics : deep.soft.pics), l.pic).toContain(l.pic);
    for (const m of [deep.soft, deep.dots]) for (const [n, [x, y, w, h]] of Object.entries(m.pics)) { expect(x + w, n).toBeLessThanOrEqual(m.size[0]); expect(y + h, n).toBeLessThanOrEqual(m.size[1]); }
  });
  it('have clouds that end in nothing at the sides and at the foot', () => {
    const png = readPng(readFileSync('public/content/overseer/dots.png')) as { w: number; data: Uint8Array };
    for (const n of ['bank', 'lap'] as const) {
      const [x, y, w, h] = deep.dots.pics[n], a = (i: number, j: number): number => png.data[((y + j) * png.w + x + i) * 4 + 3];
      const most = (at: (i: number) => number, long: number): number => Math.max(...Array.from({ length: long }, (_, i) => at(i)));
      expect(Math.max(most((i) => a(0, i), h), most((i) => a(w - 1, i), h), most((i) => a(i, h - 1), w)), n).toBeLessThan(40);
    }
  });
});

describe('how deep it is', () => {
  it('has its layers in the order of their distance, he between them', () => {
    const f = LAYERS.map((l) => l.follows);
    expect([...f].sort((a, b) => a - b)).toEqual(f);
    for (const l of LAYERS) expect(l.follows > FOLLOWS, l.pic).toBe(l.front === true);
    for (const q of [...starsOf(200), ...lensesOf(40)]) expect(q.follows).toBeLessThan(layer('hole').follows);
    expect(Math.max(...starsOf(400).map((q) => q.follows))).toBeLessThan(layer('haze').follows);
  });

  it.each(views)('$name: what stands as far as he does stays with him wherever the visitor looks', ({ floor, w, h, fine }) => {
    const s = seatOf(floor.carpet), { scale } = opened(floor, w, h, fine);
    for (const [x, y] of [[0, 0], [s.from.x, s.from.y], [s.far, s.from.y + 300]]) for (const z of [scale, scale * 2]) {
      const v = seen(x, y, z, w, h), he = standAt(s, v), at = placeOf(s, v, z, scale, [0, 0], FOLLOWS);
      expect(at.x).toBeCloseTo(he.x, 4); expect(at.y).toBeCloseTo(he.y, 4); expect(at.by).toBe(1);
    }
  });

  it('a far thing moves less than he does, a near one more, and the farthest hardly grow', () => {
    const s = seatOf(floors[1].floor.carpet), go = (follows: number): number => { const at = (x: number): number => (placeOf(s, seen(x, 0, 0.4), 0.4, 0.4, [0, 0], follows).x - x) * 0.4; return at(0) - at(1000); };
    expect(go(0.24)).toBeCloseTo(96); expect(go(0.5)).toBeCloseTo(200); expect(go(0.76)).toBeCloseTo(304);
    expect(placeOf(s, seen(0, 0, 0.8), 0.8, 0.4, [0, 0], 0.24, 0.35).by).toBeCloseTo(2 ** -0.65);
  });

  it.each(views)('$name: the black hole stands behind his head where the floor ends, its shadow out past him, and no near block is over his face', ({ floor, w, h, fine }) => {
    const s = seatOf(floor.carpet), { scale } = opened(floor, w, h, fine), v = seen(s.far, s.from.y, scale, w, h), he = standAt(s, v), d = DOT * s.k;
    const head = PARTS.filter((p) => /head/.test(p.name)), x0 = Math.min(...head.map((p) => p.pic[4] - MID.x)), x1 = Math.max(...head.map((p) => p.pic[4] + p.pic[2] - MID.x)), y0 = Math.min(...head.map((p) => p.pic[5] - MID.y)), y1 = Math.max(...head.map((p) => p.pic[5] + p.pic[3] - MID.y));
    const of = (pic: string): { x: number; y: number } => { const l = layer(pic), p = placeOf(s, v, scale, scale, l.at, l.follows); return { x: (p.x - he.x) / d, y: (p.y - he.y) / d }; };
    const hole = of('hole'), r = 40 * ((3 * Math.sqrt(3)) / 2) * layer('hole').size; // (40 px a radius: scripts/overseer/hole.py)
    expect(hole.x - r).toBeGreaterThan(x0); expect(hole.x - r).toBeLessThan(x1); expect(hole.y).toBeGreaterThan(y0); expect(hole.y).toBeLessThan(y1);
    expect(hole.x + r).toBeGreaterThan(x1 + 60);
    for (const n of ['blockA', 'blockB', 'blockC']) { const p = of(n), half = 50 * layer(n).size; expect(p.x + half < x0 || p.x - half > x1 || p.y - half > y1 || p.y + half < y0, n).toBe(true); }
  });
});

describe('the black hole', () => {
  it('hides what is behind it: it is no light laid over the stars and the comet, and it lies over both', () => {
    // (owner 2026-12-29: "the comet cannot be seen through the black hole")
    expect(layer('hole').add).toBeUndefined(); expect(layer('hole').alpha).toBeUndefined(); expect(layer('hole').breath).toBeUndefined();
    expect(LAYERS.filter((l) => l.add).every((l) => LAYERS.indexOf(l) < LAYERS.indexOf(layer('hole')))).toBe(true); // (no light of the deep over its dark)
    expect(readFileSync('src/works/overseer/view.ts', 'utf8')).toContain('space.addChild(deep.sky, plane);');
    const draws = readFileSync('src/works/overseer/deep.ts', 'utf8'); expect(draws).toContain('sky.addChild(comet);'); expect(draws).toContain('(l.front ? front : back).addChild(s);');
  });
});

describe('the focus', () => {
  it.each(views)('$name: on the films as WORK opens, on him once the house is there', ({ floor, w, h, fine }) => {
    const s = seatOf(floor.carpet), { scale, view } = opened(floor, w, h, fine), m = mid(floor);
    expect(awayFrom(s, view, m)).toBeGreaterThan(0.98);
    expect(awayFrom(s, seen(s.from.x, s.from.y, scale, w, h), m)).toBe(0);
    expect(awayFrom(s, seen(s.far, s.from.y, scale, w, h), m)).toBe(0);
    expect(awayFrom(s, seen((m + s.from.x) / 2, 0, scale, w, h), m)).toBeCloseTo(0.5);
  });
});

describe('what moves in it', () => {
  it('stars stay in the window, on whole px, and come in again on the other side', () => {
    for (const q of starsOf(60)) for (const x of [-5000, 0, 317, 9000]) {
      const p = starAt(q, seen(x, x / 3, 0.4), 0.4, 0.4);
      expect(Number.isInteger(p.x) && Number.isInteger(p.y)).toBe(true);
      expect(p.x).toBeGreaterThanOrEqual(-24); expect(p.x).toBeLessThanOrEqual(1624); expect(p.y).toBeGreaterThanOrEqual(-24); expect(p.y).toBeLessThanOrEqual(924);
    }
    expect(COUNT.stars[0]).toBeLessThan(COUNT.stars[1]); expect(COUNT.stars[1]).toBeLessThan(COUNT.stars[2]);
  });
  it('a comet comes about once a minute, crosses the window in under ten seconds, and is never all at once there or gone', () => {
    let seconds = 0, came = 0, was = false;
    for (let t = 0; t < 1200; t += 0.05) { const c = cometAt(t); if (c) { seconds += 0.05; if (!was) { came++; expect(c.light).toBeLessThan(0.1); expect(c.y).toBeLessThan(0); } } was = c !== null; }
    expect(cometAt(10)).toBe(null);
    expect(came).toBeGreaterThan(15); expect(came).toBeLessThan(22);
    expect(seconds / came).toBeLessThan(10);
    expect(cometAt(16 + 8.99)!.light).toBeLessThan(0.05); expect(cometAt(16 + 8.99)!.x).toBeLessThan(-281 * 1.7 / 900); // (its tail out of the window too)
  });
  it('clouds and ships go by whole dots at their own slow pace', () => {
    for (let i = 0; i < 3; i++) { const p = shipAt(i, 12.34); expect(Number.isInteger(p.x) && Number.isInteger(p.y)).toBe(true); }
    for (const l of LAYERS.filter((q) => q.sway)) for (let t = 0; t < 60; t += 1) { const a = swayAt(l, t), b = swayAt(l, t + 1); expect(Math.hypot(b[0] - a[0], b[1] - a[1]), l.pic).toBeLessThan(2.4); }
  });
});

describe('its place on the floor', () => {
  const world = readFileSync('src/works/world.ts', 'utf8'), view = readFileSync('src/works/overseer/view.ts', 'utf8'), draws = readFileSync('src/works/overseer/deep.ts', 'utf8');
  it('is round him and with him: under his shade, the lake, the cast and the films, gone when he goes', () => {
    expect(view).toContain('plane.addChild(deep.back, layer, deep.front);');
    expect(view).toContain('space.addChild(deep.sky, plane);'); // (the stars out of the blur: it would leave nothing of them)
    expect(world).toContain('w.worldC.addChildAt(w.overseer.space, 2);\r\n    w.worldC.addChildAt(w.overseer.shade, 3);'.replace('\r\n', world.includes('\r\n') ? '\r\n' : '\n'));
    expect(view).toContain('deep.tick(dtMs, s.view, worldC.scale.x || 1, light * rise.v, s.film);');
    expect(view).toContain('deep.destroy();');
  });
  it('does not shake him as a film wakes: one hem, whatever the blur, and px he always falls on whole', () => {
    // (owner 2026-12-29: "whenever I highlight a pane, the god start shaking": Pixi's hem grows with the blur, and on a coarser
    // picture each px of it moved him 3 px to and fro)
    expect(draws).toMatch(/focus\.strength = blur;\s+focus\.padding = HEM;/);
    for (const [w, dpr, fine] of [[1366, 1, 1], [1600, 1, 1], [1920, 1.25, 1.25], [2560, 1, 1], [1440, 2, 1], [3440, 1, 0.5], [2560, 1.5, 0.75], [3840, 2, 0.5]]) { expect(fineOf(w, dpr), `${w} at ${dpr}`).toBe(fine); expect(64 * fine % 1).toBe(0); }
    // he and what is round him hold still while it is awake; the sky goes on
    expect(view).toContain('if (!calm && !s.film) clock += dt / 1000;');
    expect(draws).toContain('if (!calm) { clock += dt / 1000; if (!film) round += dt / 1000; }');
  });
  it('blurs live at FULL alone, never on a machine that struggles; without its sheets he keeps all his light', () => {
    expect(draws).toMatch(/const full = quality\.tier\(\) === 2;/);
    expect(draws).toContain('get his() { return 1 - (1 - HIS_LIGHT) * there; }');
    expect(HIS_LIGHT).toBeGreaterThan(0.2);
  });
});
