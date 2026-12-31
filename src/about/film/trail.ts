/** THE ROW OF THE STOPS: the city on its rail in miniature (owner, 2026-12-31: "the button for the scenes need redesign, current
 *  one looks too generic and simple"). A building a stop, asleep until the visitor has been there, its windows gold from then
 *  on; the one the film is at stands up on its legs with the lime lamp lit. Every car wears its scene's number. At the head of the train the machine house goes
 *  back a stop, its word on its own plate. The art is trail-art.ts's, the sizes and the moves are film.css's. */
import { LAST } from './plan';
import { type State, trailSheet } from './trail-art';

const id = (name: string): HTMLElement => document.getElementById(name) as HTMLElement;

/** How stop `n` stands to a visitor who is at `at` and has been at `seen`. (A mark takes the camera straight to its scene: those
 *  it flies past have not been seen, and stay asleep.) */
export const stateOf = (n: number, at: number, seen: ReadonlySet<number>): State => (n === at ? 'here' : seen.has(n) ? 'been' : 'ahead');

/** The row of the stops, and a stop back from the second on. `at` tells it where the film is, or goes to. */
export function trail(go: (n: number) => void, back: () => void, word: string): { at(n: number): void } {
  const film = id('film'), row = document.createElement('nav'), sheet = trailSheet();
  row.className = 'f-trail';
  row.setAttribute('aria-label', 'The film');
  row.dataset.cursor = ''; // (the film's own tag is not theirs: src/shell/cursor.ts)
  if (sheet) film.style.setProperty('--city', `url("${sheet}")`);
  else row.classList.add('is-bare');
  const ties = document.createElement('i');
  ties.className = 'f-ties';
  ties.setAttribute('aria-hidden', 'true');
  row.append(ties);
  const button = (cls: string, label: string, does: () => void): HTMLButtonElement => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = cls;
    b.setAttribute('aria-label', label);
    // (a press of the mouse leaves no focus on it: Space and Enter go on with the film)
    b.addEventListener('click', (e) => { if (e.detail > 0) b.blur(); does(); });
    row.append(b);
    return b;
  };
  const marks = Array.from({ length: LAST + 1 }, (_, n) => {
    const b = button('f-mark', `Go to ${n + 1} of ${LAST + 1}`, () => go(n));
    b.style.setProperty('--n', String(n));
    if (!sheet) b.textContent = String(n + 1);
    return b;
  });
  const less = button('f-back', 'Back one stop', back);
  less.textContent = `◂ ${word}`;
  // (the plate is as long as the word, in whole dots: film.css, --f-house)
  film.style.setProperty('--f-letters', String([...less.textContent].length));
  // (before the signal: Tab comes to the row first, and to the signal, which takes the film to its last stop, after it)
  id('f-signal').before(row);
  const seen = new Set<number>();
  let was = -1;
  return {
    at(n) {
      if (n === was) return;
      marks[was]?.removeAttribute('aria-current');
      marks[(was = n)].setAttribute('aria-current', 'step');
      seen.add(n);
      marks.forEach((b, i) => { b.dataset.is = stateOf(i, n, seen); });
      // (a focus it holds is not left on something that is gone)
      if (n === 0 && document.activeElement === less) marks[0].focus();
      less.classList.toggle('is-there', n > 0);
    },
  };
}
