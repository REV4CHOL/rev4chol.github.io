import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// The overnight audit, 2026-12-23 (css-04): the film page's two blueprint ornaments under browser zoom.
const css = readFileSync('src/styles/project.css', 'utf8');

describe('browser zoom moves neither the ring nor the arc', () => {
  it('no raw vmin or vmax stands in the sheet: each is divided by the plate, as every svh is', () => {
    const bare = css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/calc\(-?\d+vm(in|ax) \/ var\(--plate, 1\)\)/g, '');
    expect(bare).not.toMatch(/\dvm(in|ax)/);
  });
});
