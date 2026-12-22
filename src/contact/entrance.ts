import { reducedMotion } from '../lib/env';

/** How long a piece keeps `is-in`: longer than the longest entry of contact.css (the last callout, 1.21 s). */
export const ENTRY_MS = 1500;
/** The same for the address's twin (0.42 s). */
export const TWIN_MS = 600;

/** A piece's one entry: it stops waiting, and with MOTION ON it carries `is-in` while its steps play. The class goes
 *  again when they are over: the steps ask for MOTION ON, so a class that stayed would play them anew at every
 *  MOTION OFF and ON. With MOTION OFF the piece just stands, for good. */
export function stepIn(el: Element, ms: number): void {
  el.classList.remove('is-wait');
  if (reducedMotion()) return;
  el.classList.add('is-in');
  window.setTimeout(() => el.classList.remove('is-in'), ms);
}
