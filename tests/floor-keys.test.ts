import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { FLOOR_STEP, floorKey } from '../src/works/floor-keys';

// THE FLOOR'S KEYS (works/floor-keys.ts): the floor cancelled every arrow whatever modifier was held, so Alt+Left and
// Alt+Right (Back and Forward on Windows and Linux) and Cmd+Left on a Mac panned the floor and never left WORK.
const key = (k: string, mods: Partial<{ altKey: boolean; ctrlKey: boolean; metaKey: boolean; shiftKey: boolean }> = {}) =>
  ({ key: k, altKey: false, ctrlKey: false, metaKey: false, shiftKey: false, ...mods });

describe("the floor's keys", () => {
  it('a bare arrow pans the floor a step, as before', () => {
    expect(FLOOR_STEP).toBe(140);
    expect(floorKey(key('ArrowLeft'))).toEqual({ dx: 140, dy: 0 });
    expect(floorKey(key('ArrowRight'))).toEqual({ dx: -140, dy: 0 });
    expect(floorKey(key('ArrowUp'))).toEqual({ dx: 0, dy: 140 });
    expect(floorKey(key('ArrowDown'))).toEqual({ dx: 0, dy: -140 });
  });

  it("an arrow held with Alt, Ctrl or Cmd is the browser's: the floor leaves it alone", () => {
    for (const arrow of ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown']) {
      expect(floorKey(key(arrow, { altKey: true }))).toBeNull(); // Alt+Left / Alt+Right: Back and Forward
      expect(floorKey(key(arrow, { metaKey: true }))).toBeNull(); // Cmd+Left / Cmd+Right in Chrome on a Mac
      expect(floorKey(key(arrow, { ctrlKey: true }))).toBeNull();
      expect(floorKey(key(arrow, { ctrlKey: true, altKey: true }))).toBeNull(); // (AltGr reads as Ctrl+Alt)
    }
  });

  it('Shift with an arrow still pans, and other keys are not the floor\'s', () => {
    expect(floorKey(key('ArrowLeft', { shiftKey: true }))).toEqual({ dx: 140, dy: 0 });
    expect(floorKey(key('a'))).toBeNull();
    expect(floorKey(key(' '))).toBeNull();
    expect(floorKey(key('Tab'))).toBeNull();
  });

  it('Enter opens the pointed pane with any modifier, as before (Ctrl or Cmd+Enter too)', () => {
    expect(floorKey(key('Enter'))).toBe('enter');
    expect(floorKey(key('Enter', { ctrlKey: true }))).toBe('enter');
    expect(floorKey(key('Enter', { metaKey: true }))).toBe('enter');
    expect(floorKey(key('Enter', { altKey: true }))).toBe('enter');
    expect(floorKey(key('Enter', { shiftKey: true }))).toBe('enter');
  });

  it('the page reads its keys from here, with no arrow of its own (pin)', () => {
    const page = readFileSync('src/pages/works.ts', 'utf8');
    expect(page).toContain('const k = floorKey(e);');
    expect(page).not.toContain("e.key === 'ArrowLeft'");
  });
});
