/** How long a piece keeps `is-in`: longer than the longest entry of contact.css (the last pill, 0.84 s). */
export const ENTRY_MS = 1500;
/** The same for the address's twin (0.42 s). */
export const TWIN_MS = 600;

/** A piece's one entry: it stops waiting, and carries `is-in` while its steps play. The class goes again when they are
 *  over, so nothing can play them anew. */
export function stepIn(el: Element, ms: number): void {
  el.classList.remove('is-wait');
  el.classList.add('is-in');
  window.setTimeout(() => el.classList.remove('is-in'), ms);
}
