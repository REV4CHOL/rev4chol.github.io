import type { Application } from 'pixi.js';

/** Pixi puts a button of its own in the page on a phone and a tablet: 1 px, off the screen, "select to enable
 *  accessibility for this content". A screen reader and a keyboard reach it, and pressing it turns on a layer that holds
 *  nothing here (no pane is marked for it: the page has its own list of links). Pixi takes it back itself when asked
 *  (AccessibilitySystem._destroyTouchHook, private: asked only where it exists), never removed by hand, or the app's
 *  teardown would look for it. Call it once `app.init` has resolved. */
export function dropPixiTouchHook(app: Application): void {
  (app.renderer as unknown as { accessibility?: { _destroyTouchHook?: () => void } }).accessibility?._destroyTouchHook?.();
}
