import { describe, expect, it } from 'vitest';
import { HALVED, halfOf, looksOf, PAIRS, REACH, spread } from '../src/works/overseer/focus-plan';

/** THE GOD'S FOCUS IN TWO LOOKS (src/works/overseer/focus-plan.ts): the same sum Pixi's blur comes to in six. */
describe('the focus', () => {
  /** Pixi's own way along a line of px: three looks of five, each half as wide as the last (BlurFilterPass, quality 3) */
  const pixis = (line: number[], strong: number): number[] => {
    const w = [0.153388, 0.221461, 0.250301, 0.221461, 0.153388];
    let far = strong / Math.sqrt(1 + 0.25 + 0.0625), now = line;
    for (let k = 0; k < 3; k++, far /= 2) {
      const from = now, look = (x: number): number => { const i = Math.floor(x), t = x - i; return (from[i] ?? 0) * (1 - t) + (from[i + 1] ?? 0) * t; };
      now = from.map((_, i) => w.reduce((s, v, n) => s + v * look(i + (n - 2) * far), 0));
    }
    return now;
  };
  const line = Array.from({ length: 160 }, (_, i) => (i > 60 && i < 100 ? (i * 37) % 255 : 0));
  /** ...and ours, as the card does it: between two px it mixes them */
  const ours = (strong: number): number[] => {
    const { own, pairs } = looksOf(strong)!, look = (x: number): number => { const i = Math.floor(x), t = x - i; return (line[i] ?? 0) * (1 - t) + (line[i + 1] ?? 0) * t; };
    return line.map((v, i) => v * own + pairs.reduce((s, [at, share]) => s + share * (look(i + at) + look(i - at)), 0));
  };
  it('is Pixi\'s blur to a hundredth of a level, however strong', () => {
    for (const strong of [0.06, 0.4, 0.61, 1, 1.76, 2.09, 2.4, 3.13, 3.9]) { const a = pixis(line, strong), b = ours(strong); a.forEach((v, i) => expect(Math.abs(v - b[i]), `${strong} at ${i}`).toBeLessThan(0.01)); }
  });
  it('on a picture half as fine it is that blur to three levels in 255, with a third of the looks a px', () => {
    const mix = (from: number[], x: number): number => { const i = Math.floor(x), t = x - i; return (from[i] ?? 0) * (1 - t) + (from[i + 1] ?? 0) * t; };
    expect(halfOf(HALVED - 0.01)).toBeNull(); expect(halfOf(9)).toBeNull();
    for (const strong of [HALVED, 3.13, 3.6, 4.27, 5]) {
      const { own, pairs } = halfOf(strong)!, small = Array.from({ length: 80 }, (_, i) => (line[2 * i] + line[2 * i + 1]) / 2);
      expect(own + 2 * pairs.reduce((s, [, share]) => s + share, 0)).toBeCloseTo(1, 9);
      expect(pairs.length).toBeLessThanOrEqual(4);
      const blurred = small.map((v, i) => v * own + pairs.reduce((s, [at, share]) => s + share * (mix(small, i + at) + mix(small, i - at)), 0));
      pixis(line, strong).forEach((v, i) => expect(Math.abs(v - mix(blurred, (i - 0.5) / 2)), `${strong} at ${i}`).toBeLessThan(3));
    }
  });
  it('gives a px all of its light back, the same to either side', () => {
    for (const strong of [0.05, 1.3, 2.9, 7]) { const all = spread(strong), sum = all.reduce((s, v) => s + v, 0); expect(sum).toBeCloseTo(1, 4); all.forEach((v, i) => expect(v).toBeCloseTo(all[all.length - 1 - i], 9)); }
  });
  it('takes what WORK opens with on every screen, in fewer looks than Pixi\'s thirty a px, and leaves a film\'s wide blur to Pixi', () => {
    // (a tablet at 1.5 px a px, a laptop, a Mac Studio's window at half its px, a phone's 0.04)
    for (const strong of [2 * 1.5 * (939 / 900), 2 * 1.5 * (1281 / 900), 2 * (790 / 900), 2 * (1300 / 900)]) { const q = looksOf(strong)!; expect(q, `${strong}`).not.toBeNull(); expect(2 * (1 + 2 * q.pairs.length)).toBeLessThan(35); }
    expect(looksOf(14)).toBeNull();
    for (let s = 0.04; s < 14; s += 0.07) { const q = looksOf(s); if (!q) continue; expect(q.pairs.length).toBeLessThanOrEqual(PAIRS); for (const [at] of q.pairs) expect(at).toBeLessThanOrEqual(REACH); }
  });
});
