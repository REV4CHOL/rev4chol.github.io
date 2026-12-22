import { describe, expect, it } from 'vitest';
import { browserKey, keyFocusWatch, spacePresses } from '../src/about/flight-keys';

// SPACE ON A BUTTON IN FREE FLIGHT (the review of 2026-12-09: in FREE the page took every Space for the flight, so a
// keyboard visitor who Tabbed to AUTO, an hour or a HUD switch and pressed Space got no press; the camera rose). Space
// presses a button only where the KEYBOARD put the focus on it: a mouse that clicked FREE leaves the focus on FREE,
// and that visitor's Space must still rise, as it always has.

/** A key or a press, as the window hears it. */
const press = (t: EventTarget, type: string, key = '') => t.dispatchEvent(Object.assign(new Event(type), { key }));

describe('Space in free flight', () => {
  it('belongs to a button the keyboard focused', () => {
    expect(spacePresses(' ', 'free', true, true)).toBe(true);
  });

  it('still rises on a button the mouse focused (clicking FREE leaves the focus there)', () => {
    expect(spacePresses(' ', 'free', true, false)).toBe(false);
  });

  it('still rises anywhere off a button, and the flight keeps every other key', () => {
    expect(spacePresses(' ', 'free', false, true)).toBe(false);
    expect(spacePresses(' ', 'free', false, false)).toBe(false);
    for (const key of ['w', 'a', 's', 'd', 'e', 'q', 'arrowup', 'shift', 'enter']) expect(spacePresses(key, 'free', true, true), key).toBe(false);
  });

  it('changes nothing in AUTO, where the page never took Space', () => {
    expect(spacePresses(' ', 'auto', true, true)).toBe(false);
  });
});

describe('who moved the focus', () => {
  it('is the keyboard after a Tab, either way round', () => {
    const win = new EventTarget();
    const keyFocus = keyFocusWatch(win);
    expect(keyFocus()).toBe(false); // (nothing has moved it yet)
    press(win, 'keydown', 'Tab');
    expect(keyFocus()).toBe(true);
    press(win, 'pointerdown');
    press(win, 'keydown', 'Tab'); // (Shift+Tab is the same key)
    expect(keyFocus()).toBe(true);
  });

  it('is a pointer after any press, and a flight key does not change it', () => {
    const win = new EventTarget();
    const keyFocus = keyFocusWatch(win);
    press(win, 'keydown', 'Tab');
    press(win, 'pointerdown');
    expect(keyFocus()).toBe(false);
    for (const key of ['w', ' ', 'e', 'Shift']) press(win, 'keydown', key);
    expect(keyFocus()).toBe(false);
  });
});

// A KEY THE BROWSER OWNS (the audit of 2026-12-23: in FREE the page cancelled Alt+Left, so Back did not go back).
describe('a key held with Alt, Ctrl or Cmd', () => {
  const none = { altKey: false, ctrlKey: false, metaKey: false };
  it("is the browser's, whichever of the three", () => {
    for (const k of ['altKey', 'ctrlKey', 'metaKey']) expect(browserKey({ ...none, [k]: true }), k).toBe(true);
  });
  it('is the flight\'s when bare, Shift (the boost) included', () => {
    expect(browserKey(none)).toBe(false);
    expect(browserKey({ ...none, shiftKey: true } as never)).toBe(false);
  });
});
