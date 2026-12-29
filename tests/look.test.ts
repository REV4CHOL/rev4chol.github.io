import { readFileSync } from 'node:fs';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { CanvasTextMetrics, Text, TextStyle } from 'pixi.js';
import { micro } from '../src/works/look';

// ONE STYLE PER LOOK (the round of 2026-12-29). Pixi keeps the last thousand measured lines, each under the style object it
// was measured with, and every pane made four styles of its own: a tab change added about 29 lines of the same few words.
// Text that looks alike shares one style now, so a line is measured once for the visit.

let faceIn = true, measured = 0;
beforeAll(() => {
  // enough of a canvas for Pixi to measure on (no DOM in the tests)
  const ctx = { font: '', measureText: (s: string) => { measured++; return { width: s.length * 6, actualBoundingBoxAscent: 8, actualBoundingBoxDescent: 2 }; } };
  vi.stubGlobal('OffscreenCanvas', class { getContext() { return ctx; } });
  vi.stubGlobal('CanvasRenderingContext2D', class {});
});
beforeEach(() => { faceIn = true; vi.stubGlobal('document', { fonts: { check: () => faceIn } }); });
afterEach(() => { vi.restoreAllMocks(); });

describe("the panes' lettering", () => {
  it('the same size, ink and spacing are one style; another of any of them is another', () => {
    const a = micro(10, '#c8ff00', 2);
    expect(micro(10, '#c8ff00', 2)).toBe(a);
    for (const b of [micro(8, '#c8ff00', 2), micro(10, '#ff2e63', 2), micro(10, '#c8ff00', 1.5)]) expect(b).not.toBe(a);
    expect([a.fontFamily, a.fontSize, a.fill, a.letterSpacing]).toEqual(['Martian Mono', 10, '#c8ff00', 2]);
  });

  it('nine floors measure a line once, and add nothing to what Pixi keeps', () => {
    const line = (): Text => new Text({ text: '2026 HALIDE', style: micro(10, '#b79cff', 2) });
    void line().width;
    const kept = CanvasTextMetrics as unknown as { _measurementCache: { size: number } }, size = kept._measurementCache.size, was = measured;
    for (let i = 0; i < 9; i++) { const t = line(); expect(t.width).toBeGreaterThan(0); t.destroy({ children: true }); }
    expect(kept._measurementCache.size).toBe(size);
    expect(measured).toBe(was);
  });

  it('a floor torn down leaves the look whole, however its texts are destroyed, and the look holds none of them', () => {
    const look = micro(7, 0x060606, 2);
    for (const how of [{ children: true }, true, { style: true }]) {
      const t = new Text({ text: 'FEATURED', style: look });
      expect(look.listenerCount('update')).toBe(0); // (a listener would hold the pane, and through it the floor)
      t.destroy(how);
    }
    expect(look.fill).toBe(0x060606);
    expect(new Text({ text: 'FEATURED', style: micro(7, 0x060606, 2) }).width).toBeGreaterThan(0);
  });

  it('before the typeface has come nothing is shared: a line measured in the stand-in face is measured again', () => {
    faceIn = false;
    const early = micro(9, '#ffffff', 1), next = micro(9, '#ffffff', 1);
    expect(next).not.toBe(early);
    faceIn = true;
    const look = micro(9, '#ffffff', 1);
    expect([early, next]).not.toContain(look);
    expect(micro(9, '#ffffff', 1)).toBe(look);
    vi.stubGlobal('document', {}); // (a browser that cannot say)
    expect(micro(9, '#ffffff', 1)).not.toBe(look);
  });

  it('is what Pixi takes a given style for: used as it stands, never copied', () => {
    const look = micro(8, 0xedede6, 2);
    expect(look).toBeInstanceOf(TextStyle);
    expect(new Text({ text: 'PLACEHOLDER', style: look }).style).toBe(look);
  });

  it('dresses every text on a pane (pin)', () => {
    const tile = readFileSync('src/works/tile.ts', 'utf8');
    expect(tile.match(/new Text\(\{/g)).toHaveLength(4);
    expect(tile.match(/style: micro\(/g)).toHaveLength(4);
    expect(tile).not.toContain('fontFamily');
  });
});
