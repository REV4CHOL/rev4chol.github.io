import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
// @ts-expect-error (the baker's own reader: plain JavaScript)
import { readPng } from '../scripts/meadow/png.mjs';
import { CHANNELS } from '../src/works/channels';
import { WORLD_PAD } from '../src/works/constants';
import deep from '../src/works/overseer/deep.json';
import { awayFrom, COMET, cometAt, cometIn, COUNT, HIS_LIGHT, LAYERS, lensesOf, placeOf, shipAt, starAt, starsOf, swayAt } from '../src/works/overseer/deep-plan';
import { fineOf } from '../src/works/overseer/fine';
import { comes, FAR, SUN, towards } from '../src/works/overseer/light';
import { DOT, FOLLOWS, MID, PARTS, seatOf, standAt } from '../src/works/overseer/plan';
import { onRing } from '../src/works/overseer/ring-plan';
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
  it('are the three sheets their map was made with, and light to fetch', () => {
    let all = 0;
    for (const m of [deep.soft, deep.dots, deep.clouds]) { const file = readFileSync(`public/content/overseer/${m.file}`); all += file.length; expect(createHash('sha256').update(file).digest('hex').slice(0, 10)).toBe(m.v); }
    expect(all).toBeLessThan(200 * 1024);
  });
  it('hold every picture the plan names, each whole inside its sheet', () => {
    for (const l of [...LAYERS, ...lensesOf(1)]) expect(Object.keys(l.dots ? deep.dots.pics : deep.soft.pics), l.pic).toContain(l.pic);
    for (const m of [deep.soft, deep.dots, deep.clouds]) for (const [n, [x, y, w, h]] of Object.entries(m.pics)) { expect(x + w, n).toBeLessThanOrEqual(m.size[0]); expect(y + h, n).toBeLessThanOrEqual(m.size[1]); }
  });
});

describe('how deep it is', () => {
  it('has its layers in the order of their distance, he between them', () => {
    const f = LAYERS.map((l) => l.follows);
    expect([...f].sort((a, b) => a - b)).toEqual(f);
    for (const l of LAYERS) if (l.pic !== 'shafts') expect(l.follows > FOLLOWS, l.pic).toBe(l.front === true);
    expect(layer('shafts').follows).toBe(FOLLOWS); expect(layer('shafts').front).toBe(true); // (the hole's light in the air round him: it goes with him)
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
    const hole = of('hole'), r = 54 * ((3 * Math.sqrt(3)) / 2) * layer('hole').size; // (54 dots a radius: scripts/overseer/hole.py)
    expect(hole.x - r).toBeGreaterThan(x0); expect(hole.x - r).toBeLessThan(x1); expect(hole.y).toBeGreaterThan(y0); expect(hole.y).toBeLessThan(y1);
    expect(hole.x + r).toBeGreaterThan(x1 + 60);
    for (const n of ['blockA', 'blockB']) { const p = of(n), half = 50 * layer(n).size; expect(p.x + half < x0 || p.x - half > x1 || p.y - half > y1 || p.y + half < y0, n).toBe(true); }
  });
});

describe('the near blocks', () => {
  it('never stand over his raised hand, from anywhere the visitor can look (owner, 2026-12-30: "Remove this block obstructing the arm")', () => {
    const hand = PARTS.filter((p) => /palm|hand|finger|thumb/.test(p.name)).map((p) => [p.pic[4] - MID.x, p.pic[5] - MID.y, p.pic[4] + p.pic[2] - MID.x, p.pic[5] + p.pic[3] - MID.y]).filter((b) => b[2] < -150);
    expect(hand.length).toBeGreaterThan(3);
    for (const { floor, w, h, fine } of views) {
      const s = seatOf(floor.carpet), { scale } = opened(floor, w, h, fine), d = DOT * s.k, c = floor.carpet, halo = Math.max(WORLD_PAD, (c.maxX - c.minX) * 0.3, (c.maxY - c.minY) * 0.45), top = c.minY - halo, foot = c.maxY + halo;
      for (const l of LAYERS.filter((q) => q.pic.startsWith('block'))) for (let i = 0; i <= 10; i++) for (let j = 0; j <= 8; j++) {
        const v = seen((s.far * i) / 10, top + ((foot - top) * j) / 8, scale, w, h), he = standAt(s, v), p = placeOf(s, v, scale, scale, l.at, l.follows), x = (p.x - he.x) / d, y = (p.y - he.y) / d, half = 40 * l.size; // (its shape, without its soft edge)
        for (const b of hand) expect(x + half < b[0] || x - half > b[2] || y + half < b[1] || y - half > b[3], `${l.pic} ${i} ${j}`).toBe(true);
      }
    }
  });
});

describe('the black hole', () => {
  it('is pixel art: his own dots, one for one, a handful of flat tones, solid or not there but for its thin glow', () => {
    // (owner 2026-12-29: "I want the black hole to be pixelated")
    expect(layer('hole').dots).toBe(true); expect(layer('hole').size).toBe(1); expect(layer('hole').grows ?? 1).toBe(1);
    expect(readFileSync('src/works/overseer/deep.ts', 'utf8')).toContain("dots.source.scaleMode = 'nearest';");
    const png = readPng(readFileSync('public/content/overseer/dots.png')) as { w: number; data: Uint8Array }, [x, y, w, h] = deep.dots.pics.hole, tones = new Set<string>(), veils = new Set<number>();
    let solid = 0, glow = 0;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const o = ((y + j) * png.w + x + i) * 4, a = png.data[o + 3]; if (a === 255) { solid++; tones.add(png.data.subarray(o, o + 3).join()); } else if (a) { glow++; veils.add(a); } }
    expect(tones.size).toBeLessThanOrEqual(10); expect(tones.size).toBeGreaterThan(6); expect(veils.size).toBeLessThanOrEqual(5); expect(solid).toBeGreaterThan(200_000); expect(glow).toBeLessThan(solid);
    // (its shadow whole, black and flat)
    for (let q = 0; q < 360; q += 3) for (const r of [20, 60, 100]) { const i = Math.round(w / 2 + r * Math.cos(q)), j = Math.round(h / 2 + r * Math.sin(q)); expect(png.data[((y + j) * png.w + x + i) * 4 + 3]).toBe(255); }
  });
  it('hides what is behind it: it is no light laid over the stars and the comet, and it lies over both', () => {
    // (owner 2026-12-29: "the comet cannot be seen through the black hole")
    expect(layer('hole').add).toBeUndefined(); expect(layer('hole').alpha).toBeUndefined(); expect(layer('hole').breath).toBeUndefined();
    for (const l of LAYERS) if (l.add && LAYERS.indexOf(l) > LAYERS.indexOf(layer('hole'))) expect(l.pic).toBe('shafts'); // (no light of the deep over its dark, but its own beams, which are cut out over it: 'the light of it all')
    expect(readFileSync('src/works/overseer/view.ts', 'utf8')).toContain('space.addChild(deep.sky, plane);');
    const draws = readFileSync('src/works/overseer/deep.ts', 'utf8'); expect(draws).toContain('sky.addChild(comet);'); expect(draws).toContain('(l.front ? front : back).addChild(s);');
  });
});

describe('the light of it all', () => {
  // (owner, 2026-12-30: "The central light came from our black hole, illuminate everything around it")
  it('is one light: the page lights the city and the clouds from where the baker lit him and the track from', () => {
    const py = readFileSync('scripts/overseer/holelight.py', 'utf8'), [, sx, sy] = /^SUN = \((\d+), (\d+)\)/m.exec(py)!.map(Number);
    const line = /^([A-Z, ]+DARK) = ([\d., ]+)$/m.exec(py)!, names = line[1].split(', '), of = (n: string): number => Number(line[2].split(', ')[names.indexOf(n)]);
    expect([SUN.x, -SUN.y, SUN.near, FAR]).toEqual([sx, sy + of('UP'), of('Z'), of('FAR')]);
  });
  it('is strong on the city by the hole and weak on the far side of him', () => {
    const at = (a: number): number => { const p = onRing(a, 0, 30); return comes(p.x, p.y, p.near); };
    const by = at(-0.5), before = at(Math.PI / 2 + 0.35), left = at(Math.PI);
    expect(by).toBeGreaterThan(1.7 * left); expect(by).toBeGreaterThan(2 * before);
    for (let a = 0; a < 6.28; a += 0.05) expect(Math.abs(at(a + 0.01) - at(a))).toBeLessThan(0.03); // (and it comes and goes slowly)
    for (const [x, y, near] of [[0, 0, 0], [-700, -200, 0], [100, -300, 400]]) expect(Math.hypot(...towards(x, y, near))).toBeCloseTo(1);
  });
  it('never lies over the hole\'s own dark, however far the two slide apart as the visitor looks round', () => {
    const png = readPng(readFileSync('public/content/overseer/dots.png')) as { w: number; data: Uint8Array }, [hx, hy, hw, hh] = deep.dots.pics.hole, [bx, by, bw, bh] = deep.dots.pics.shafts, H = layer('hole'), B = layer('shafts');
    // (how far that is, dots: across the whole floor, as WORK opens to the black hole)
    const slide = Math.max(...floors.map(({ floor }) => { const s = seatOf(floor.carpet); return ((B.follows - H.follows) * Math.abs(s.far - mid(floor))) / (DOT * s.k); }));
    expect(slide).toBeGreaterThan(5); expect(slide).toBeLessThan(90);
    let dark = 0, most = 0;
    for (let j = 0; j < hh; j += 2) for (let i = 0; i < hw; i += 2) {
      const o = ((hy + j) * png.w + hx + i) * 4; if (png.data[o + 3] !== 255 || Math.max(png.data[o], png.data[o + 1], png.data[o + 2]) > 32) continue;
      dark++;
      for (const dx of [-90, -45, 0, 45, 90]) for (const dy of [-30, 0, 30]) {
        const x = Math.floor((i - hw / 2 + H.at[0] + dx - B.at[0]) / B.size + bw / 2), y = Math.floor((j - hh / 2 + H.at[1] + dy - B.at[1]) / B.size + bh / 2);
        if (x >= 0 && y >= 0 && x < bw && y < bh) most = Math.max(most, png.data[((by + y) * png.w + bx + x) * 4 + 3]);
      }
    }
    expect(dark).toBeGreaterThan(5000); expect(most).toBe(0);
  });
  it('hangs in the air as beams that swell and thin once in nine seconds, and stand still with MOTION OFF', () => {
    expect(layer('shafts').breath).toBeGreaterThan(0.3); expect(layer('shafts').tier).toBe(1); // (left out at LITE)
    expect(readFileSync('src/works/overseer/deep.ts', 'utf8')).toContain('* (calm ? 0.5 : 0.5 + 0.5 * Math.sin((2 * Math.PI * round) / 9))'); // (still, they stand at their middle)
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
    // (made as a quality first shows them: the few are the first of the many, so that none moves when the rest come)
    for (const n of COUNT.stars) expect(starsOf(n)).toEqual(starsOf(COUNT.stars[2]).slice(0, n));
    expect(readFileSync('src/works/overseer/deep.ts', 'utf8')).toContain('sky.addChildAt(s, stars.length);'); // (under the comet)
    expect(readFileSync('src/works/overseer/deep.ts', 'utf8')).toContain('if (stars.length < shown) starsFor(shown);'); // (worked out once, not at every frame of a drag)
    expect(readFileSync('src/works/overseer/deep.ts', 'utf8')).toContain('moved = looked(view.x, view.y, view.w, view.h, scale, at, tier, calm)'); // (motion switched off stills them at once)
  });
  it('a comet comes about once a minute, on one line through the sky, and is never all at once there or gone', () => {
    let came = 0, was = cometAt(0), first: { x: number; y: number } | null = null;
    for (let t = 0; t < 1200; t += 0.05) {
      const c = cometAt(t);
      if (c && !was) { came++; first = c; expect(c.light).toBeLessThan(0.1); }
      if (!c && was) expect(was.light).toBeLessThan(0.1);
      if (c && first && c.x < first.x - 1) expect((c.y - first.y) / (first.x - c.x)).toBeCloseTo(Math.tan(Math.PI - c.lies), 3); // (it flies the way it lies)
      was = c;
    }
    expect(came).toBeGreaterThan(15); expect(came).toBeLessThan(22);
  });
  // (owner 2026-12-29: "the comet should not move with the camera, but rather stay fixed to its movement and trajectory in the background")
  it.each(views)('$name: the comet keeps to its way behind him wherever the visitor looks and however near', ({ floor, w, h, fine }) => {
    const s = seatOf(floor.carpet), { scale } = opened(floor, w, h, fine), hole = layer('hole'), { minX, minY, maxY } = floor.carpet;
    for (const t of [12, 18, 24, 30]) {
      const place = (x: number, y: number, z: number): number[] => { const v = seen(x, y, z, w, h), c = cometIn(s, v, z, scale, t)!, o = placeOf(s, v, z, scale, hole.at, hole.follows, hole.grows); return [c.x - o.x, c.y - o.y, c.by]; };
      const [dx, dy, by] = place(s.far, s.from.y, scale);
      for (const [x, y] of [[s.from.x, s.from.y], [0, 0], [minX, minY], [s.far, maxY]]) for (const z of [scale, scale * 1.7, scale * 3]) { const p = place(x, y, z); expect(p[0]).toBeCloseTo(dx, 4); expect(p[1]).toBeCloseTo(dy, 4); expect(p[2]).toBe(by); }
    }
    // (and on the screen it goes by as the camera goes: it does not hang in the window)
    const on = (x: number): number => { const v = seen(x, s.from.y, scale, w, h); return (cometIn(s, v, scale, scale, 20)!.x - v.x) * scale; };
    expect(on(s.far - 1000) - on(s.far)).toBeCloseTo(1000 * hole.follows * scale, 4);
  });
  it.each(views)('$name: it comes in and goes out past the edge of the window, tail and all, and crosses the open sky by him', ({ floor, w, h, fine }) => {
    const s = seatOf(floor.carpet), { scale } = opened(floor, w, h, fine), { minX, minY, maxY } = floor.carpet, d = DOT * s.k, tail = 281 * COMET.size;
    const inside = (v: ReturnType<typeof seen>, c: { x: number; y: number }, past = 0): boolean => c.x > v.x - past && c.x < v.x + v.w + past && c.y > v.y - past && c.y < v.y + v.h + past;
    for (const [x, y] of [[s.far, s.from.y], [s.far, minY], [s.far, maxY], [s.from.x, s.from.y], [0, 0], [minX, minY], [minX, maxY]]) for (const nth of [0, 1, 2, 3, 4]) {
      const v = seen(x, y, scale, w, h), from = COMET.first + nth * COMET.every;
      expect(inside(v, cometIn(s, v, scale, scale, from + 0.01)!)).toBe(false);
      expect(inside(v, cometIn(s, v, scale, scale, from + COMET.takes - 0.01)!, tail * d * 0.98)).toBe(false);
    }
    // before him: how long its head stands in the window, out to the left of the black hole's rim
    const v = seen(s.far, s.from.y, scale, w, h), hole = layer('hole'), o = placeOf(s, v, scale, scale, hole.at, hole.follows);
    for (const nth of [0, 1, 2, 3, 4]) { let there = 0; for (let t = 0; t < COMET.takes; t += 0.05) { const c = cometIn(s, v, scale, scale, COMET.first + nth * COMET.every + t); if (c && c.light === 1 && inside(v, c) && c.x < o.x - 330 * d) there += 0.05; } expect(there).toBeGreaterThan(1.8); }
  });
  it('clouds and ships go by whole dots at their own slow pace', () => {
    for (let i = 0; i < 3; i++) { const p = shipAt(i, 12.34); expect(Number.isInteger(p.x) && Number.isInteger(p.y)).toBe(true); }
    for (const l of LAYERS.filter((q) => q.sway)) for (let t = 0; t < 60; t += 1) { const a = swayAt(l, t), b = swayAt(l, t + 1); expect(Math.hypot(b[0] - a[0], b[1] - a[1]), l.pic).toBeLessThan(2.4); }
  });
});

describe('its place on the floor', () => {
  const world = readFileSync('src/works/world.ts', 'utf8'), view = readFileSync('src/works/overseer/view.ts', 'utf8'), draws = readFileSync('src/works/overseer/deep.ts', 'utf8');
  it('has the comet placed by the sky alone, never by the window', () => {
    const at = draws.slice(draws.indexOf('cometIn(seat'), draws.lastIndexOf('pull(dt, view'));
    expect(at).toContain('comet!.position.set(c.x, c.y);'); expect(at).not.toMatch(/view\.[xywh]|\bH\b|\bW\b/);
  });
  it('is round him and with him: under his shade, the lake, the cast and the films, gone when he goes', () => {
    expect(view).toContain('plane.addChild(deep.back, layer, deep.front);');
    expect(view).toContain('space.addChild(deep.sky, plane);'); // (the stars out of the blur: it would leave nothing of them)
    expect(world).toContain('w.worldC.addChildAt(w.overseer.space, 2);\r\n    w.worldC.addChildAt(w.overseer.shade, 3);'.replace('\r\n', world.includes('\r\n') ? '\r\n' : '\n'));
    expect(view).toContain('deep.tick(dtMs, s.view, z, light * rise.v, s.film, out);');
    expect(view).toContain('deep.destroy();');
  });
  it('does not shake him as a film wakes: one hem, whatever the blur, and px he always falls on whole', () => {
    // (owner 2026-12-29: "whenever I highlight a pane, the god start shaking": Pixi's hem grows with the blur, and on a coarser
    // picture each px of it moved him 3 px to and fro)
    // (since 2026-12-31 a slight blur has a hem of its own, 16 px; it too is whole px of every picture it is drawn on)
    const focus = readFileSync('src/works/overseer/focus.ts', 'utf8');
    expect(focus).toContain('const HEM = { near: REACH, far: 64 } as const;');
    expect(focus).toMatch(/wide\.strength = strength;\s+wide\.padding = HEM\.far;/);
    expect(focus).toContain('slight.padding = Number.isInteger(HEM.near * resolution) ? HEM.near : HEM.far;');
    for (const [w, dpr, fine] of [[1366, 1, 1], [1600, 1, 1], [1920, 1.25, 1.25], [2560, 1, 1], [1440, 2, 1], [3440, 1, 0.5], [2560, 1.5, 0.75], [3840, 2, 0.5]]) { expect(fineOf(w, dpr), `${w} at ${dpr}`).toBe(fine); expect(64 * fine % 1).toBe(0); }
    // he and what is round him hold still while it is awake; the sky goes on
    expect(view).toContain('if (!calm && !s.film) clock += dt / 1000;');
    expect(draws).toContain('if (!calm) { clock += dt / 1000; if (!film) round += dt / 1000; }');
  });
  it('gives back what the blur left behind once it has settled, and one blur does for every floor of a visit', () => {
    // (2026-12-29: on a wide screen it went from the screen's own fineness to half of it, and three buffers of 4096 x 2048 stayed)
    expect(draws).toMatch(/if \(fine !== fineness\) \{ if \(fineness\) idle = SETTLED; fineness = fine; \} else if \(idle > 0 && \(idle -= dt\) <= 0\) dropSpare\(\);/);
    const focus = readFileSync('src/works/overseer/focus.ts', 'utf8');
    expect(focus).toMatch(/\nlet wide: BlurFilter \| null = null, slight: TwoLooks \| null = null;/);
    expect(draws + focus).not.toMatch(/(focus|wide|slight)\??\.destroy\(\)/);
  });
  it('blurs live at FULL alone, never on a machine that struggles; without its sheets he keeps all his light', () => {
    expect(draws).toMatch(/const full = quality\.tier\(\) === 2;/);
    expect(draws).toContain('get his() { return 1 - (1 - HIS_LIGHT) * there; }');
    expect(HIS_LIGHT).toBeGreaterThan(0.1); expect(HIS_LIGHT).toBeLessThan(0.3); // (owner, 2026-12-30: "The central light came from our black hole, illuminate everything around it": his own is what is left of it)
  });
});

it('his sheets stay on the card while he is out of sight: he comes back with the first picture that shows an edge of the wall', () => {
  // (Pixi takes away what has not been drawn for a minute, and all of him then went back up in one frame, in the middle of a drag)
  expect(readFileSync('src/works/overseer/view.ts', 'utf8')).toContain('staysUp(sheet);');
  expect(readFileSync('src/works/overseer/deep.ts', 'utf8')).toContain('staysUp(soft, dots, clouds);');
  expect(readFileSync('src/works/designs.ts', 'utf8')).toContain('t.source.autoGarbageCollect = false;');
});
