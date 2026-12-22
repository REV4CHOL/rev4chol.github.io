/** SPACE ON A BUTTON IN FREE FLIGHT (the review of 2026-12-09). In FREE the page takes the flight's keys for the
 *  windshield and keeps the page from scrolling under them, and Space is one of them (it rises, beside E). A keyboard
 *  visitor who Tabbed to AUTO, an hour or a HUD switch and pressed Space got no press: the camera rose instead. But a
 *  mouse visitor's click on FREE leaves the focus on FREE, and their Space must still rise, as it always has; the
 *  browser's :focus-visible cannot tell the two apart (one press of W after the click turns it on). So the page
 *  remembers who last moved the focus: a Tab is the keyboard, any press is a pointer. Pure but for the listeners. */

/** Whether this key belongs to the button it lands on rather than to the flight: only Space, only in FREE (AUTO never
 *  took it), only on a button, and only where the keyboard put the focus. */
export function spacePresses(key: string, mode: 'auto' | 'free', onButton: boolean, keyFocus: boolean): boolean {
  return key === ' ' && mode === 'free' && onButton && keyFocus;
}

/** Who last moved the focus: true after a Tab (Shift+Tab too), false after any press. It listens in the capture phase,
 *  so it has its answer before the page's own handlers ask. */
export function keyFocusWatch(target: EventTarget): () => boolean {
  let keyboard = false;
  target.addEventListener('pointerdown', () => { keyboard = false; }, true);
  target.addEventListener('keydown', (e) => { if ((e as KeyboardEvent).key === 'Tab') keyboard = true; }, true);
  return () => keyboard;
}

/** A KEY HELD WITH ALT, CTRL OR CMD IS THE BROWSER'S, not the flight's (as on WORK's floor, works/floor-keys.ts):
 *  Alt+Left is Back, and a key the page cancels never reaches the browser's shortcut. Shift stays: it is the boost. */
export function browserKey(e: { altKey: boolean; ctrlKey: boolean; metaKey: boolean }): boolean {
  return e.altKey || e.ctrlKey || e.metaKey;
}
