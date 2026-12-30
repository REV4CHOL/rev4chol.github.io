import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
// @ts-expect-error (the baker's own reader: plain JavaScript)
import { readPng } from '../scripts/meadow/png.mjs';
import deep from '../src/works/overseer/deep.json';
import { bobOf, cloudAt, cloudsOf, DRAWN, FOOT, KINDS, LAMPS, LAYS, onRing, PUFF, puffAt, puffsOf, RIDES, ROWS, SIDES, STILL, strikeAt, STRIKES, striking } from '../src/works/overseer/ring-plan';

/** THE STORM ROUND THE OVERSEER AND THE RAILWAY IN IT (owner, 2026-12-30: "I want the ring of cloud denser with more volume and
 *  haze. Make it look really cinematic too. / Then in between and on top of the cloud's surface, lay train tracks encompassing
 *  around the cloud rings in a loop (go in front and behind god)"). */
const R = deep.ring, clouds = deep.clouds.pics as unknown as Record<string, number[]>;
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
    expect(LAMPS).toHaveLength(24);
  });
});

describe('its clouds', () => {
  it('are of every kind, and the same every time', () => {
    const all = ROWS.flatMap((_, j) => cloudsOf(j));
    expect(new Set(all.map((c) => c.kind)).size).toBe(KINDS); expect(all.length).toBeGreaterThan(120);
    expect(cloudsOf(2)).toEqual(cloudsOf(2));
  });
  it('ride it for ever, whole on one side of him or the other; round the ends one is on both, never on neither', () => {
    for (const [j] of ROWS.entries()) for (const c of cloudsOf(j).slice(0, 8)) for (const t of times) {
      const q = cloudAt(c, j, t), later = cloudAt(c, j, t + 0.1);
      expect(q.before).toBeGreaterThanOrEqual(0); expect(q.before).toBeLessThanOrEqual(1);
      if (q.near > 90) expect(q.before).toBe(1); if (q.near < -110) expect(q.before).toBe(0);
      expect(Math.hypot(later.x - q.x, later.y - q.y)).toBeLessThan(1.2);
    }
  });
  it('leave the sky over the back rail to the black hole, and the rails before him to the train', () => {
    for (const [j] of ROWS.entries()) for (const c of cloudsOf(j)) for (const t of times) {
      const q = cloudAt(c, j, t), a = Math.atan2(q.near, 1), top = q.y - clouds[`cloud${c.kind}`][3] * FOOT;
      if (q.before === 0 && q.near < -200) expect(top).toBeGreaterThan(-385); // (his head is at -400)
      if (q.before === 1 && a > 0 && q.near > 200) expect(q.y).toBeGreaterThan(-215);
    }
  });
  it('are dark on the far left and lit by the hole', () => {
    const lit = (right: boolean): number => { const all = cloudsOf(1).flatMap((c) => times.map((t) => cloudAt(c, 1, t, true))).filter((q) => (right ? q.x > 250 : q.x < -250)); return all.reduce((s, q) => s + q.lit, 0) / all.length; };
    expect(lit(true)).toBeGreaterThan(1.3 * lit(false));
  });
  it('fit the four pictures they are painted in, haze and all, wherever they are', () => {
    const over: string[] = [];
    for (const [i, l] of LAYS.entries()) for (const p of l.paint) for (const t of times) {
      const [bx, by, bw, bh] = l.box, out = (x: number, y: number, w: number, h: number): void => { if (x < bx || y < by || x + w > bx + bw || y + h > by + bh) over.push(`${i}: ${x} ${y} ${w} ${h}`); };
      if (typeof p === 'number') { for (const c of cloudsOf(p)) { const q = cloudAt(c, p, t), [, , w, h] = clouds[`cloud${c.kind}`]; if (l.before ? q.before > 0 : q.before < 1) out(Math.round(q.x) - (w >> 1), Math.round(q.y) - Math.trunc(h * FOOT), w, h); } }
      else for (const c of puffsOf(p)) { const q = puffAt(c, p, l.before, t); if (q.strong > 0) out(Math.round(q.x) - 32.5 * PUFF, Math.round(q.y) - 10.5 * PUFF, 65 * PUFF, 21 * PUFF); }
    }
    expect(over).toEqual([]);
    for (const [i, side] of SIDES.entries()) {
      const inside = (x: number, y: number, w: number, h: number): boolean => x >= side[0] && y >= side[1] && x + w <= side[0] + side[2] && y + h <= side[1] + side[3];
      for (const l of LAYS) if (l.before === (i === 1)) expect(inside(...(l.box as [number, number, number, number]))).toBe(true);
      for (const [n, [x, y]] of Object.entries(R.corners)) if (n.includes(i ? 'front' : 'back')) { const [, , w, h] = (deep.dots.pics as unknown as Record<string, number[]>)[n]; expect(inside(x, y - 2, w, h + 4), n).toBe(true); }
    }
    const px = (l: readonly number[]): number => l[2] * l[3] * 4, all = [...SIDES, ...LAYS.map((l) => l.box)].reduce((s, b) => s + px(b), 0); // (what they cost the card: the two that are shown, the four of light)
    expect(all).toBeLessThan(12 * 1024 * 1024);
  });
  it('have a sheet of light alone: no colour in the map but the page\'s own tones', () => {
    const tones = [...draws.match(/const TONES = \[([^\]]+)\]/)![1].matchAll(/0x([0-9a-f]{6})/g)].map((m) => [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16)));
    expect(tones).toHaveLength(13);
    // (owner, 2026-12-30: "turn the clouds to dark grey black": no colour in them, and nothing near white)
    for (const [r, g, b] of tones) { expect(Math.max(r, g, b) - Math.min(r, g, b)).toBeLessThanOrEqual(14); expect(b).toBeLessThan(170); }
    expect(draws).toContain('texelFetch(uPicture, at, 0)'); // (a px a dot, never between two)
  });
});

describe('its lightning', () => {
  it('is far, soft and rare: two beats, then a quarter of a minute of nothing, never one that flickers', () => {
    const lit = Array.from({ length: 6000 }, (_, i) => Math.max(...Array.from({ length: 40 }, (_, k) => strikeAt(STILL + i / 100, (k * Math.PI) / 20))));
    const beats = lit.map((v, i) => (i > 0 && v > lit[i - 1] + 0.2 ? i / 100 : -1)).filter((v) => v >= 0);
    expect(beats.length).toBeGreaterThan(4); expect(beats[0]).toBeGreaterThanOrEqual(STRIKES.first);
    for (let i = 0; i < beats.length; i++) expect(beats.filter((v) => v >= beats[i] && v < beats[i] + 1).length).toBeLessThanOrEqual(2); // (three a second is the limit for eyes that must not see flicker)
    expect(lit.filter((v) => v > 0.02).length / lit.length).toBeLessThan(0.12);
    for (let t = 0; t < 60; t += 0.05) if (!striking(STILL + t)) for (let a = 0; a < 6; a++) expect(strikeAt(STILL + t, a)).toBe(0);
  });
  it('is not there where nothing moves', () => {
    const c = cloudsOf(1)[4], t = STILL + STRIKES.first + 0.02;
    expect(cloudAt(c, 1, t, true).lit).toBeLessThanOrEqual(cloudAt(c, 1, t).lit);
    expect(draws).toContain('if (at < 0 || (calm && !was && striking(at))) all(t, calm);');
  });
});

describe('what it costs', () => {
  it('paints one layer of cloud a frame at most, fewer at BALANCED, once at LITE, none while he holds still or is out of sight', () => {
    expect(DRAWN[0]).toBe(0); expect(DRAWN[1]).toBeLessThan(DRAWN[2]); expect(DRAWN[2]).toBeLessThanOrEqual(12);
    expect(draws).toMatch(/was = calm;\s+if \(still\) return;/); expect(draws).toContain('rate > 0 && waited'); expect(draws).toContain('changed[paint(t, false)] = true;');
    expect(draws).toContain('sides.forEach((q, i) => { if (changed[i]) { q.draw(t); at = t; } });'); // (a side nothing has changed in is not made again)
    expect(deepTs).toContain('ring!.tick(dt, STILL + round, calm || film);');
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
    for (let i = 0; i < 13; i++) for (let t = 0; t < 9; t += 0.7) expect(Math.abs(bobOf(i, t))).toBeLessThanOrEqual(2);
  });
});
