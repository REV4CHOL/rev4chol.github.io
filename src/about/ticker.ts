// ABOUT's roles ticker: the pure part (the page's entry fills the two rows, about.css moves them).

/** One set of the roles as a line whose every role, the last too, ends in the slash the red cross is drawn over
 *  (lib/cross.ts): set after set, the band never shows two roles without a cross between them. */
export function tickerLine(roles: readonly string[]): string {
  return roles.map((r) => `${r} / `).join('');
}

/** How many sets a row carries so that it never shows its end: a lap moves the row by one set, so the others must
 *  cover the widest the band can be. `cover` and `setW` in the same px. A width that cannot be read gives four. */
export function tickerSets(cover: number, setW: number): number {
  if (!(cover > 0) || !(setW > 0)) return 4;
  return Math.min(12, 1 + Math.ceil(cover / setW));
}
