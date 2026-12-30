import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
// @ts-expect-error (the baker's own reader: plain JavaScript)
import { readPng } from '../scripts/meadow/png.mjs';
import deep from '../src/works/overseer/deep.json';
import disc from '../src/works/overseer/disc.json';
import { PAINTS, ROWS, STARTS, TURN, unpack } from '../src/works/overseer/disc-plan';

/** THE DISC OF THE BLACK HOLE TURNS (owner, 2026-12-30: "The bright streaks of the black hole slowly travel round it. A little
 *  more work for the graphics card, so weaker devices would keep it still."), and stays pixel art. */
const file = readFileSync(`public/content/overseer/${disc.file}`), raw = new Uint8Array(gunzipSync(file)), [W, H] = disc.size;
const whole = (rows?: number): Uint8Array => { const parts = unpack(raw, rows); let r = parts.next(); while (!r.done) r = parts.next(); return r.value; };
const texels = whole(), draws = readFileSync('src/works/overseer/disc.ts', 'utf8'), hole = readFileSync('src/works/overseer/deep.ts', 'utf8');
const sheet = readPng(readFileSync(`public/content/overseer/${deep.dots.file}`)) as { w: number; data: Uint8Array };
const [X, Y] = deep.dots.pics.hole, cut = new Uint8Array(W * H * 4);
for (let y = 0; y < H; y++) cut.set(sheet.data.subarray(((Y + y) * sheet.w + X) * 4, ((Y + y) * sheet.w + X + W) * 4), y * W * 4);

const lives = (at: number): boolean => texels[at * 4 + 2] > 3, place = (at: number): number => (texels[at * 4] * 4 + (texels[at * 4 + 2] & 3)) / 1024;
const all = Array.from({ length: W * H }, (_, i) => i).filter(lives), DOTS = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const soft = (v: number): number => v * v * (3 - 2 * v), clamp = (v: number, lo = 0, hi = 1): number => Math.min(hi, Math.max(lo, v));
const cell = (out: number, round: number): number => texels[((H + round) * W + out) * 4];
function streaks(out: number, round: number): number {
  const o = clamp(out, 0, 0.999);
  let t = 0;
  for (const [n, [rows, cols, share]] of disc.noise.entries()) {
    const a = o * rows, b = round * cols, i = STARTS[n] + Math.floor(a), j = Math.floor(b), fa = soft(a % 1), fb = soft(b % 1);
    t += (share * ((cell(i, j) * (1 - fb) + cell(i, j + 1) * fb) * (1 - fa) + (cell(i + 1, j) * (1 - fb) + cell(i + 1, j + 1) * fb) * fa)) / 255;
  }
  return clamp(t - 0.22) ** 1.35;
}
/** the tone of a living dot, as the shader of overseer/disc.ts finds it */
function toneAt(at: number, turned: number): number {
  const x = at % W, y = Math.floor(at / W), over = at - W, under = at + W, far = lives(over) && lives(under) ? place(under) - place(over) : 0, slope = Math.abs(far) < disc.apart ? far / 8 : 0;
  const round = ((((texels[at * 4 + 1] * 2 + (texels[at * 4 + 3] & 1)) / 512 - turned) % 1) + 1) % 1, base = ((texels[at * 4 + 3] >> 1) / 127) ** 2 * disc.most[1], gain = ((texels[at * 4 + 2] >> 2) / 63) ** 2 * disc.most[0];
  const light = base + (gain * (streaks(place(at) - slope, round) + streaks(place(at) + slope, round))) / 2;
  const v = 1.02 * (1 - Math.exp(-1.25 * light)) * soft(clamp(Math.min(Math.min(x, W - 1 - x) / (W * 0.16), Math.min(y, H - 1 - y) / (H * 0.16))));
  let t = 0;
  for (let i = 1; i < disc.at.length; i++) t += clamp((v - disc.at[i - 1]) / (disc.at[i] - disc.at[i - 1]));
  return Math.floor(t + 0.5 + 0.56 * clamp(t - 1) * (DOTS[(y & 3) * 4 + (x & 3)] / 16 - 0.5));
}
const tonesAt = (turned: number, dots = all): number[] => dots.map((at) => toneAt(at, turned));
const unlike = (a: number[], b: number[]): number => a.filter((t, i) => t !== b[i]).length;

describe('what it turns by', () => {
  it('is the file its map was made with, for the hole as it is in the sheet now, and light to fetch', () => {
    expect(createHash('sha256').update(file).digest('hex').slice(0, 10)).toBe(disc.v);
    expect(deep.dots.pics.hole.slice(2)).toEqual(disc.size);
    expect(createHash('sha256').update(cut).digest('hex').slice(0, 10), 'the hole is another one: npm run overseer:disc').toBe(disc.hole);
    expect(file.length).toBeLessThan(200 * 1024); expect(raw.length).toBe(disc.bytes); expect(all.length).toBe(disc.lives);
  });
  it('comes out the same however it is unpacked, a few rows at a time; another file is refused', () => {
    expect(texels.length).toBe(W * ROWS * 4);
    expect(createHash('sha256').update(whole(7)).digest('hex')).toBe(createHash('sha256').update(texels).digest('hex'));
    expect(() => unpack(raw.subarray(1)).next()).toThrow();
    let parts = 0; for (const p = unpack(raw); !p.next().done;) parts++; expect(parts).toBeGreaterThan(5);
  });
  it('makes tones as the still one was made', () => {
    const deepPy = readFileSync('scripts/overseer/deep.py', 'utf8'), holePy = readFileSync('scripts/overseer/hole.py', 'utf8');
    const numbers = (s: string): number[] => (s.match(/\d*\.?\d+/g) ?? []).map(Number);
    expect(numbers(/^AT = \((.*)\)/m.exec(deepPy)![1])).toEqual(disc.at);
    expect(numbers(/^BAYER = np\.array\(\[(.*)\]\)/m.exec(deepPy)![1])).toEqual(DOTS);
    for (const [k, [rows, cols, share]] of disc.noise.entries()) expect(holePy).toContain(`${String(share).slice(1)} * swirl(out, wound, ${11 + k}, ${rows}, ${cols})`);
    expect(draws).toContain(DOTS.map((d) => `${d}.0`).join(', '));
  });
});

describe('how it turns', () => {
  it('begins as the still one, dot for dot: no one sees the one give way to the other', () => {
    const first = tonesAt(0);
    expect(all.filter((at, i) => parseInt(disc.tones[first[i]], 16) !== cut[at * 4] * 65536 + cut[at * 4 + 1] * 256 + cut[at * 4 + 2]).length).toBe(0);
  });
  it('turns what is solid alone: nothing ever shows through it, and its thin glow and its edges stand', () => {
    // (owner 2026-12-29: "the comet cannot be seen through the black hole")
    for (const at of all) if (cut[at * 4 + 3] !== 255 || at < W || at >= W * (H - 1)) throw new Error(`the dot ${at % W}, ${Math.floor(at / W)} turns`);
    expect(draws).toContain('if (q.b < 4) { finalColor = texelFetch(uSheet,'); // (the sheet's own dot, how solid it is with it)
    expect(draws).toMatch(/finalColor = vec4\(TONES\[.*\] \/ 255\.0, 1\.0\);/);
  });
  it('is slow and quiet, has no seam and no flicker, and is another picture a third of the way round', () => {
    const some = all.filter((_, i) => i % 5 === 0), step = 1 / TURN / PAINTS, at = (k: number): number[] => tonesAt(k * step, some);
    expect(TURN).toBeGreaterThanOrEqual(120);
    for (const k of [40, 700]) {
      const run = Array.from({ length: 12 }, (_, i) => at(k + i));
      for (let i = 1; i < run.length; i++) expect(unlike(run[i], run[i - 1]) / some.length).toBeLessThan(0.012);
      let back = 0; for (let i = 2; i < run.length; i++) back += run[i].filter((t, n) => t === run[i - 2][n] && t !== run[i - 1][n]).length;
      expect(back).toBeLessThan(5); // (no dot blinks)
    }
    expect(unlike(tonesAt(1, some), tonesAt(0, some))).toBe(0);
    expect(unlike(tonesAt(1 - step, some), tonesAt(0, some)) / some.length).toBeLessThan(0.012);
    expect(unlike(tonesAt(1 / 3, some), tonesAt(0, some)) / some.length).toBeGreaterThan(0.3);
  });
});

describe('its place on the page', () => {
  const designs = readFileSync('src/works/designs.ts', 'utf8');
  it('is for the strong machines alone, and holds still for a film, for MOTION OFF and out of the window', () => {
    expect(draws).toContain('const goes = quality.tier() === 2 && !calm && !halt && seen;');
    expect(draws).toContain('if (goes && !asked) void ask();'); expect(draws.match(/ask\(\)/g)).toHaveLength(2); // (made, and asked for there alone)
    expect(draws).toContain('if (!asked && quality.tier() === 2 && !reducedMotion()) warm();'); // (nothing of it is made for the others)
    expect(draws).toContain('if (calm) { turned = 0; stands = false; }');
    expect(draws).toContain('if (goes && stands) { turned = (turned + dtMs / 1000 / TURN) % 1;'); // (a time of its own: it starts where the still one stands)
    expect(hole).toContain('turning!.disc.tick(dt, turning!.hole, view, calm, film || there < 1);');
    expect(hole.indexOf('if (out) {')).toBeLessThan(hole.indexOf('turning!.disc.tick(')); // (nothing is painted where he is not seen)
  });
  it('is waited for by nothing: not on the list the floor opens on, and without it the still one stays', () => {
    expect(designs.slice(designs.indexOf('export const OPENING'), designs.indexOf('export const design ='))).not.toMatch(/disc/i);
    expect(designs.slice(designs.indexOf('export function readyDesigns'))).not.toMatch(/disc/i);
    expect(draws).toContain('hole.texture = stands && drawn ? drawn.picture : still;');
  });
  it('is drawn in his dots, a px each, and shown so', () => {
    expect(draws).toContain("RenderTexture.create({ width: W, height: H, resolution: 1, antialias: false, scaleMode: 'nearest' })");
    expect(draws).toContain('staysUp(picture);'); expect(draws).toContain("addEventListener('webglcontextrestored', again)");
  });
});
