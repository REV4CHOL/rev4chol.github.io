/** THE ADDRESS AND THE PAGE ON SHOW. ABOUT's film ends in CONTACT without a navigation (src/about/film/handover.ts), so
 *  one document stands behind two entries of the browser's history, and Back or Forward between them loads nothing: the
 *  address changes and only `popstate` is heard, also after a reload of either. Whenever the address names another page than
 *  the one on show, that page is loaded, in its own entry, as quickly as Back and Forward are anywhere on the site. ABOUT
 *  comes back at its film's last stop, where the visitor left it. */
import { pageOf } from '../lib/page-path';
import { leaveQuickNote } from './boot-plan';

/** The stop of its film (0 to 9) ABOUT opens at: read and cleared by its page. */
export const FILM_AT_KEY = 'rvl-film-at';
const LAST_STOP = '9';

let shown = '';

/** The page on show is `path` from now on (the hand-over, once its address is written). */
export function showPage(path: string): void { shown = pageOf(path); }

/** Armed once, as the page starts (shell/page.ts). */
export function guardAddress(): void {
  shown = pageOf(location.pathname);
  window.addEventListener('popstate', () => {
    if (pageOf(location.pathname) === shown) return; // (WORK's own views, a mark in the page)
    leaveQuickNote(() => sessionStorage, location.pathname); // (Back and Forward are quick on every page: boot-plan.ts)
    if (/^\/about(\.html)?$/.test(location.pathname)) {
      try { sessionStorage.setItem(FILM_AT_KEY, LAST_STOP); } catch { /* it opens at its start */ }
    }
    // (replaced, not reloaded: the entry gets a document of its own, so Forward from it is a load like any other)
    location.replace(location.pathname + location.search);
  });
}
