/** THE HAND under the building's signal: a symbol alone, no word (owner, 2026-12-30). It taps, and square rings spread from
 *  its fingertip. Drawn once, a dot to a px, as a strip of twelve frames that film.css steps through. */

/** o: lime, #: its dark edge */
export const HAND = [
  '.....##.......', '....#oo#......', '....#oo#......', '....#oo#......', '....#oo###....', '....#oo#oo##..', '.##.#oo#oo#o#.', '#oo##oo#oo#oo#',
  '#ooo#oooooooo#', '.#oo#oooooooo#', '..#oooooooooo#', '..#ooooooooo#.', '...#oooooooo#.', '...#ooooooo#..', '....#oooooo#..', '....########..',
];
/** One frame's size in dots, the hand's corner in it, and the fingertip. */
export const HAND_W = 40, HAND_H = 34, HAND_FRAMES = 12;
const AT = [12, 15] as const, TIP = [18, 16] as const;

/** How far down the hand stands in each frame: up, the press, and up again. */
export const TAP = [-1, -1, 0, 1, 1, 0, -1, -1, -1, -1, -1, -1];
/** The rings of a frame, [half its side, how strong]: two, the second a little after the first. */
export function ringsAt(frame: number): [number, number][] {
  return [3, 5].map((from) => frame - from).filter((n) => n >= 0 && n < 6).map((n) => [4 + 2 * n, 0.95 - 0.16 * n]);
}
/** A ring's dots round (0, 0): a square with its corners cut, open where the hand is. */
export function ringDots(r: number): [number, number][] {
  const c = Math.round(r * 0.45), out: [number, number][] = [];
  for (let i = -(r - c); i <= r - c; i++) out.push([i, -r]);
  for (let i = 1; i < c; i++) out.push([r - c + i, i - r], [c - r - i, i - r]);
  for (let y = c - r; y < Math.min(4, r - c + 1); y++) out.push([-r, y], [r, y]);
  return out;
}

/** The strip as a picture's address ('' where a canvas gives none: the link has its words). */
export function handStrip(lime = '#C8FF00', dark = '#060A06'): string {
  const c = document.createElement('canvas');
  c.width = HAND_W * HAND_FRAMES; c.height = HAND_H;
  const g = c.getContext('2d');
  if (!g) return '';
  for (let f = 0; f < HAND_FRAMES; f++) {
    const X = f * HAND_W;
    g.fillStyle = lime;
    for (const [r, a] of ringsAt(f)) { g.globalAlpha = a; for (const [x, y] of ringDots(r)) g.fillRect(X + TIP[0] + x, TIP[1] + y, 1, 1); }
    g.globalAlpha = 1;
    HAND.forEach((row, y) => [...row].forEach((v, x) => {
      if (v === '.') return;
      g.fillStyle = v === '#' ? dark : lime;
      g.fillRect(X + AT[0] + x, AT[1] + y + TAP[f], 1, 1);
    }));
  }
  return c.toDataURL('image/png');
}
