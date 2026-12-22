/** WHICH PAGE AN ADDRESS SHOWS. WORK answers at three since it became the landing page (owner, 2026-12-23: "let our
 *  viewers land straight on the WORK page instead"): `/`, `/index.html` and `/works.html` are one page. The glide's
 *  chain (swipe-nav.ts) and the house's links (transitions.ts) read an address here. Pure. */

/** One name for the page at `path`: WORK's is `/works.html`, any other page's is its own address. */
export function pageOf(path: string): string {
  return path === '/' || path === '' || path === '/index.html' ? '/works.html' : path;
}

/** Does a link lead to the page already shown at `pathname`? One with a query or a mark asks for something of its own
 *  (a film, a chapter), so it never does. */
export function samePage(href: string, pathname: string): boolean {
  return !/[?#]/.test(href) && pageOf(href) === pageOf(pathname);
}
