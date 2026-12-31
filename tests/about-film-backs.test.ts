import { describe, expect, it } from 'vitest';
import { drawBacks } from '../src/about/film/backs';
import { FLAT } from '../src/about/film/life/pieces';
import { SIZE } from '../src/about/film/story';

// THE BUILDING'S TWO BACK WALLS: seen in the last scene, while the train runs round him for ever (owner, 2026-12-30: "the train just keep
// running on its own"). They stand outside the rooms, are painted hard-edged, and send little when a window goes on.
const head = { base: [0, 0, 0], fr: { ahead: [1, 0, 0], up: [0, 1, 0], out: [0, 0, 1] } };
const made = drawBacks(head), { pieces: p, texels } = made;
/** a corner in the house's own units */
const corner = (v: number): [number, number, number] => [p.P[v * 3 + 2] / SIZE + 130, 130 - p.P[v * 3] / SIZE, p.P[v * 3 + 1] / (SIZE * FLAT) - 40];
const state = (): string => [p.T, p.P].map((a) => a.slice(0, a === p.T ? p.quads * 8 : p.quads * 12).join()).join('|');

describe('the back walls', () => {
  it('have room for all their pieces, every one of them solid', () => {
    expect(p.quads).toBeGreaterThan(150);
    expect(p.quads).toBeLessThan(p.P.length / 12);
    expect(made.solid).toBe(p.quads);
  });
  it('stand outside the rooms, from the ground to the roof', () => {
    for (let v = 0; v < p.quads * 4; v++) {
      const [x, y, z] = corner(v);
      expect(Math.min(x, y)).toBeLessThan(0.01); expect(Math.min(x, y)).toBeGreaterThan(-20);
      expect(Math.max(x, y)).toBeLessThan(260.01); expect(z).toBeGreaterThan(-0.01); expect(z).toBeLessThan(518.01);
    }
  });
  it('are of the wall or shine, nothing else', () => {
    for (let v = 0; v < p.quads * 4; v++) expect([[0, 5008], [2, 5007]]).toContainEqual([p.B[v * 2], p.B[v * 2 + 1]]);
  });
  it('are painted hard-edged, and every piece shows something', () => {
    expect(texels.every((c) => c >>> 24 === 0 || c >>> 24 === 255)).toBe(true);
    let dark = 0;
    for (let q = 0; q < p.quads; q++) {
      const at = (i: number): number => p.T[q * 8 + i], [x0, x1] = [at(0), at(2)].sort((a, b) => a - b).map(Math.round), [y0, y1] = [at(1), at(5)].sort((a, b) => a - b).map(Math.round);
      let some = 0;
      for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) if (texels[y * 1024 + x]) some++;
      // (a dark window shows nothing of its own: the wall has its panes)
      if (!some) { dark++; expect([x1 - x0, y1 - y0, p.B[q * 8]], `piece ${q}`).toEqual([18, 28, 2]); }
      expect(x1).toBeLessThanOrEqual(1024); expect(y1).toBeLessThanOrEqual(1024);
    }
    expect(dark).toBeGreaterThan(5); expect(dark).toBeLessThan(40);
  });
});

describe('what lives on them', () => {
  it('is painted as it stands at the first moment: nothing changes then', () => { expect(made.tick(0)).toBe(0); });
  it('changes at most six times a second, and all of a change is in the quads it says', () => {
    let sent = 0, before = state();
    const old = p.T.slice(), was = p.P.slice();
    for (let f = 0; f <= 60 * 30; f++) {
      old.set(p.T); was.set(p.P);
      const n = made.tick(f / 60);
      expect(n).toBeLessThan(100); expect(p.quads).toBe(made.solid);
      if (!n) { if (f % 60 === 1) expect(state()).toBe(before); continue; }
      sent++; before = state();
      expect(p.T.subarray(n * 8).every((c, i) => c === old[n * 8 + i]) && p.P.subarray(n * 12).every((c, i) => c === was[n * 12 + i])).toBe(true);
    }
    expect(sent).toBeGreaterThan(60); expect(sent).toBeLessThanOrEqual(30 * 6);
  });
  it('is the same at a moment, however the clock came there', () => {
    const other = drawBacks(head);
    made.tick(12.3); made.tick(200.05); other.tick(200.05);
    expect(state()).toBe([other.pieces.T, other.pieces.P].map((a) => a.slice(0, a === other.pieces.T ? p.quads * 8 : p.quads * 12).join()).join('|'));
  });
});
