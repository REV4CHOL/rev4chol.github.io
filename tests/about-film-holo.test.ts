import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { cover, FACE, FIT_SECS, fitAt, fitOf, fitStarts, isKnown, lightOf, powerOf, PRINT, printOf, PRINT_AT, REST, riser, sheetOf, SMALL } from '../src/about/film/holo';
import { SHEETF, TILE, tile } from '../src/about/film/holo-shaders';
import { footRests } from '../src/about/film/plan';

// THE PHOTO AS LIGHT (owner, 2026-12-30: "I want my hologram to be a bit more having some glitchy effects, and with lighting that feel like it was actually
// project up in that atmosphere and lighting and environment, basically engulf in our cinema lighting"; their pick, 2026-12-31: "B: Projection"). What must
// stay true of it whatever it looks like: the face is the photo's own, nothing in it blinks fast, and there is always a photo.
const read = (f: string) => readFileSync(f, 'utf8').replace(/\r\n/g, '\n');
const page = read('src/about/film/page.ts'), holo = read('src/about/film/holo.ts');

describe('the face is known in one photo', () => {
  const [nx, ny] = PRINT_AT, rows = Array.from({ length: ny }, (_, y) => PRINT.slice(y * nx, y * nx + nx));
  it('knows that photo: as it is, a little lighter or darker, saved anew', () => {
    expect(PRINT).toHaveLength(nx * ny);
    expect(isKnown(PRINT)).toBe(true);
    for (const k of [0.8, 1.25]) expect(isKnown(PRINT.map((v) => v * k)), String(k)).toBe(true);
    expect(isKnown(PRINT.map((v, i) => Math.max(0, v + (i % 2 ? 2 : -2))))).toBe(true);
  });
  it('knows no other: mirrored, cut another way, one tone, light, black', () => {
    expect(isKnown(rows.flatMap((r) => [...r].reverse())), 'mirrored').toBe(false);
    expect(isKnown([...rows.slice(1), rows[ny - 1]].flat()), 'a row lower').toBe(false);
    expect(isKnown(rows.flatMap((r) => [r[0], ...r.slice(0, -1)])), 'a square to the side').toBe(false);
    expect(isKnown(PRINT.map((v) => 255 - v)), 'a light one').toBe(false);
    for (const v of [0, 38, 255]) expect(isKnown(PRINT.map(() => v)), `all ${v}`).toBe(false);
  });
  it('reads the print off the picture itself', () => {
    const [w, h] = SMALL, px = new Uint8ClampedArray(w * h * 4);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) px.fill(PRINT[Math.floor((y / h) * ny) * nx + Math.floor((x / w) * nx)], (y * w + x) * 4, (y * w + x) * 4 + 3);
    printOf(px).forEach((v, i) => expect(v).toBeCloseTo(PRINT[i], 5));
    expect(isKnown(printOf(px))).toBe(true);
  });
  it('a photo of any shape fills the frame of 4 : 5 from its middle', () => {
    expect(cover(1440, 1800)).toEqual([0, 0, 1440, 1800]);
    expect(cover(1600, 900)).toEqual([440, 0, 720, 900]);
    expect(cover(800, 2000)).toEqual([0, 500, 800, 1000]);
  });
});

describe('the glitches', () => {
  it('come 5 to 8 s apart, never in step, none longer than half a second, never the same one twice running', () => {
    const gaps = Array.from({ length: 60 }, (_, n) => fitStarts(n + 1) - fitStarts(n));
    expect(Math.min(...gaps)).toBeGreaterThanOrEqual(5);
    expect(Math.max(...gaps)).toBeLessThanOrEqual(8);
    expect(new Set(gaps.map((g) => g.toFixed(1))).size).toBeGreaterThan(8);
    expect(FIT_SECS).toBeLessThanOrEqual(0.6);
    const looks = Array.from({ length: 12 }, (_, n) => JSON.stringify({ ...fitOf(fitStarts(n) + 0.12), seed: 0 }));
    for (let n = 1; n < looks.length; n++) expect(looks[n]).not.toBe(looks[n - 1]);
  });
  it('there is nothing of it between them', () => {
    for (let n = 0; n < 40; n++) for (const x of [FIT_SECS + 0.001, 2, 4]) expect(fitOf(fitStarts(n) + x)).toEqual(REST);
    for (const kind of [0, 1, 2]) expect([fitAt(kind, -0.01, 1), fitAt(kind, FIT_SECS, 1)]).toEqual([REST, REST]);
  });
  it('nothing in it goes on and off more than three times in any second', () => {
    const parts = ['slices', 'split', 'blocks', 'drop', 'flash', 'loose'] as const, at: Record<string, number[]> = {}, was: Record<string, number> = {};
    for (let i = 0; i < 90 * 120; i++) {
      const t = i / 120, f = fitOf(t), now: Record<string, number> = { light: powerOf(t, f) > 1.1 ? 1 : 0 };
      for (const p of parts) now[p] = f[p] > 0.05 ? 1 : 0;
      for (const [p, v] of Object.entries(now)) { if (v && !was[p]) (at[p] ??= []).push(t); was[p] = v; }
    }
    for (const [p, times] of Object.entries(at)) for (let i = 3; i < times.length; i++) expect(times[i] - times[i - 3], p).toBeGreaterThan(1);
    // (the squares and rows that chance picks are picked anew four times in a glitch)
    for (const kind of [0, 1, 2]) expect(new Set(Array.from({ length: 200 }, (_, i) => fitAt(kind, (i / 200) * FIT_SECS, 5).seed)).size).toBeLessThanOrEqual(4);
  });
  it('its light is steady but for them: within a tenth', () => {
    for (let t = 0; t < 70; t += 0.05) { const p = powerOf(t); expect(p).toBeGreaterThan(0.88); expect(p).toBeLessThanOrEqual(1); }
  });
  it('none crosses the face: all of the head lies where nothing slips, falls out or comes late', () => {
    // (away(uv) of the shader: 0 as far as this many times the face's half size)
    const [, still] = /float away\(vec2 uv\) \{[^}]*smoothstep\(([\d.]+),/.exec(SHEETF)!, head = [592, 946].flatMap((x) => [512, 870].map((y) => [x / 1440, y / 1800])); // (the head in the file, px)
    for (const [x, y] of head) expect(Math.max(Math.abs(x - FACE[0]) / FACE[2], Math.abs(y - FACE[1]) / FACE[3]), `${x} ${y}`).toBeLessThan(Number(still));
    // (and its flash and its dip leave the face as it is: the board's light is the same one, without a glitch)
    expect(SHEETF).toContain('his * mix(1.0, uOwn, 0.5)');
    expect(holo).toContain("gl.uniform1f(u('uOwn'), glow.board.power);");
    for (const line of ['go *= free;', 'float split = 0.016 * uG.y * free;', 'step(0.99, away((cell + 0.5) / grid))']) expect(SHEETF).toContain(line);
  });
});

describe('the person is never cut out of the room', () => {
  // (owner, 2026-12-31: "Why does I feel like its a mask around me? FIX!")
  it('no part of it knows where the person ends: no outline, no second picture, one sheet', () => {
    expect(SHEETF.match(/uniform sampler2D [^;]*;/g)?.join(' ')).toMatch(/uPhoto; .*uTile;|uTile; .*uPhoto;/);
    expect(SHEETF).not.toMatch(/uWho|who\(/);
    expect(holo).not.toMatch(/OUTLINE|quadraticCurveTo/);
    expect(SHEETF).toContain('vec2 uv = uv0;'); // (the person and the room behind lie in one plane: nothing slides against the other)
  });
  it('as much of the world shows through the room as through the coat', () => { expect(SHEETF).toContain('A = there * mix(mix(0.94, 0.985, max(uBack, hush)), 1.0, own);'); });
  it('the face\'s own colours go over into the scene\'s over more than a head\'s width, not along a line', () => {
    const [, from, to] = /float mine\(vec2 uv\) \{ return 1\.0 - smoothstep\(([\d.]+), ([\d.]+),/.exec(SHEETF)!;
    expect((Number(to) - Number(from)) * FACE[2]).toBeGreaterThan(0.2);
  });
});

describe('turned on and off', () => {
  const play = (r: ReturnType<typeof riser>, on: (t: number) => number, from: number, secs: number) => Array.from({ length: Math.round(secs * 60) }, (_, i) => r.step(on(from + i / 60), from + i / 60));
  it('first the light, then the sheet in it, all of it within a second, without a leap', () => {
    const up = play(riser(), (t) => Math.min(1, t * 2), 0, 2);
    expect(up[0]).toBe(0);
    expect(up.at(-1)).toBe(1);
    expect(up.findIndex((v) => v === 1) / 60).toBeLessThan(1.3);
    for (let i = 1; i < up.length; i++) { expect(up[i]).toBeGreaterThanOrEqual(up[i - 1]); expect(up[i] - up[i - 1]).toBeLessThan(0.03); }
    for (const v of up) if (sheetOf(v) > 0) expect(lightOf(v)).toBeGreaterThan(0.8);
  });
  it('off sooner than on, and gone when the story has let go of it', () => {
    const r = riser(); play(r, () => 1, 0, 2);
    const down = play(r, (t) => Math.max(0, 1 - (t - 2) * 2), 2, 1);
    expect(down.findIndex((v) => v === 0) / 60).toBeLessThan(0.55);
    for (let i = 1; i < down.length; i++) expect(down[i]).toBeLessThanOrEqual(down[i - 1]);
  });
  it('a clock that has leapt finds it as it will stand', () => {
    const r = riser(); r.step(0, 5);
    expect(r.step(1, 30)).toBe(1);
    expect(r.step(0, 60)).toBe(0);
    expect(riser().step(1, 12)).toBe(0); // (opened there: it is turned on as the page is seen)
  });
  it('its foot comes to rest over its lowest place, and never under it', () => {
    for (let y = 700; y <= 1000; y += 5) { const f = footRests(y, 883, 40); expect(f).toBeLessThanOrEqual(Math.min(y, 883)); expect(Math.min(y, 883) - f).toBeLessThanOrEqual(10); expect(footRests(y + 5, 883, 40)).toBeGreaterThanOrEqual(f); }
    expect([footRests(600, 883, 40), footRests(1000, 883, 40)]).toEqual([600, 883]);
  });
});

describe('there is always a photo, and nothing is left behind', () => {
  it('the plain photo and the plain beams stand wherever the light cannot be drawn', () => {
    expect(page).toContain('plain = gone || !stage.glow ? 1 : 0');
    expect(page).toContain('face.put(fx, foot, w, plain * m.face.on, resting(way));');
    expect(holo).toContain('if (!gl) return null;');
    expect(holo).toContain("canvas.addEventListener('webglcontextlost', over);");
  });
  it('it goes with the page, with the film\'s graphics, with a film that did not open, and at the press', () => {
    expect(/onPageEnd\(\(\) => \{[^\n]*\bunlight\(\);/.test(page)).toBe(true);
    expect(page.split('unlight();').length - 1).toBeGreaterThanOrEqual(4);
    expect(page).toContain('setTimeout(unlight, 400);');
    expect(holo).toContain("gl.getExtension('WEBGL_lose_context')?.loseContext()");
  });
  it('only the film asks for it: the page as it was, on a phone and a tablet, never does', () => {
    for (const f of ['src/pages/about.ts', 'src/about/film/wanted.ts']) expect(read(f), f).not.toMatch(/film\/(lights|holo)|from '\.\/(lights|holo)/);
  });
  it('the tile of chance is even, and always the same', () => {
    const t = tile(), mean = t.reduce((s, v) => s + v, 0) / t.length;
    expect(t).toHaveLength(TILE * TILE);
    expect(mean).toBeGreaterThan(122); expect(mean).toBeLessThan(133);
    expect(tile()).toEqual(t);
  });
});
