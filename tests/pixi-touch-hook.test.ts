import { readFileSync } from 'node:fs';
import { expect, it, vi } from 'vitest';
import type { Application } from 'pixi.js';
import { dropPixiTouchHook } from '../src/lib/pixi-touch-hook';

// (finding a11y-1, 2026-12-23: on a tablet a screen reader met a stray "select to enable accessibility" button on WORK)
it("asks Pixi to take its own button back, and minds no renderer without one", () => {
  const _destroyTouchHook = vi.fn();
  dropPixiTouchHook({ renderer: { accessibility: { _destroyTouchHook } } } as unknown as Application);
  expect(_destroyTouchHook).toHaveBeenCalledOnce();
  expect(() => dropPixiTouchHook({ renderer: {} } as unknown as Application)).not.toThrow();
});

it('the name still exists in the Pixi installed, and its teardown minds a button already gone', () => {
  const pixi = readFileSync('node_modules/pixi.js/lib/accessibility/AccessibilitySystem.js', 'utf8');
  expect(pixi).toMatch(/_destroyTouchHook\(\) \{\s*if \(!this\._hookDiv\) \{\s*return;/);
});

it('the floor\'s engine drops it as soon as Pixi has started', () => {
  expect(readFileSync('src/works/engine.ts', 'utf8')).toMatch(/dropPixiTouchHook\(app\);\s*host\.append\(app\.canvas\);/);
});
