/** THE END OF A PAGE THAT IS LEFT WITHOUT A NAVIGATION. Every page but one is left by loading the next, and the browser
 *  lets go of all it armed. ABOUT's film goes on to CONTACT in the same document (src/about/film/handover.ts), so what a
 *  page arms on the window or the document takes `signal: pageSignal()`, or says with `onPageEnd` how it is undone:
 *  `endPage` lets go of it all and the next page starts afresh. Where nobody calls `endPage`, nothing is different. */
let life = new AbortController();

/** The signal of the page on show: a listener added with it leaves with the page. */
export const pageSignal = (): AbortSignal => life.signal;

/** Runs `undo` once, when the page on show is let go. */
export function onPageEnd(undo: () => void): void {
  life.signal.addEventListener('abort', undo, { once: true });
}

export function endPage(): void {
  const was = life;
  life = new AbortController(); // (first: what is armed while the old page is let go belongs to the next)
  was.abort();
}
