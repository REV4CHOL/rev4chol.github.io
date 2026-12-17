/** FNV-1a — stable across sessions, so a slug always yields the same dossier. */
export function hashSlug(slug: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < slug.length; i++) {
    h ^= slug.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Formats a wall frame may arrive in — GIFs animate right in the wall. */
export const STILL_EXTS = ['jpg', 'jpeg', 'png', 'webp', 'gif'] as const;

/** Probe candidates for one numbered stills slot: stills/01.jpg … 01.gif */
export function stillSlotUrls(slug: string, slot: number): string[] {
  const n = String(slot).padStart(2, '0');
  return STILL_EXTS.map((e) => `/content/projects/${slug}/stills/${n}.${e}`);
}

/**
 * Footage-wall row plan: pair, pair, full-bleed, repeat — a 2-2-1 breathing
 * rhythm. A single leftover still is always promoted to a full-bleed row.
 */
export function wallRhythm(n: number): ('pair' | 'full')[] {
  const rows: ('pair' | 'full')[] = [];
  let left = n;
  let i = 0;
  while (left > 0) {
    if (i % 3 === 2 || left === 1) {
      rows.push('full');
      left -= 1;
    } else {
      rows.push('pair');
      left -= 2;
    }
    i++;
  }
  return rows;
}

/** A row of the wall: two stills side by side, one on the full width, or one alone at a pair's size in the middle of
 *  its row ('solo': a narrow still left over, which is never stretched to the full width). */
export type WallRow = 'pair' | 'full' | 'solo';

/** ONLY A WIDE STILL STANDS ALONE ON A FULL ROW (owner, 2026-12-17: "for aspect ratio other than 16:9, 21:9 (mostly
 *  the wide aspect ratios), do not force them to become whole, wide rows"): a still of 16:9 or wider. 16:9 less a
 *  little, so a 1.77 or 1.78 file counts (1280 x 721 is 1.775). */
export const WIDE_ROW = 1.75;

/** The wall's narrow stills, by their number in it (from 1): narrower than 16:9 by their own size, or by the film's
 *  shape where the size is not known. Such a still never takes the 2-2-1 rhythm's full row. */
export function narrowStills(sizes: readonly ([number, number] | null)[], filmRatio: number): number[] {
  return sizes.flatMap((s, i) => ((s && s[1] > 0 ? s[0] / s[1] : filmRatio) < WIDE_ROW ? [i + 1] : []));
}

/** The 2-2-1 rhythm over a run of stills (their numbers): the full turn goes to a wide still only; at a narrow one the
 *  rhythm pairs it up instead, and a narrow one left over stands alone ('solo'). With no narrow still it is wallRhythm. */
function runRows(run: readonly number[], narrow: ReadonlySet<number>): WallRow[] {
  if (!run.some((s) => narrow.has(s))) return wallRhythm(run.length);
  const rows: WallRow[] = [];
  let k = 0;
  for (let i = 0; k < run.length; i++) {
    const left = run.length - k;
    if (left === 1) {
      rows.push(narrow.has(run[k]) ? 'solo' : 'full');
      k += 1;
    } else if (i % 3 === 2 && !narrow.has(run[k])) {
      rows.push('full');
      k += 1;
    } else {
      rows.push('pair');
      k += 2;
    }
  }
  return rows;
}

/** A film's own big stills (owner, 2026-11-24, DEATHMAN: "Notice the main.jpg, they are meant to be place in big
 *  pictures for the stills"; the 2-2-1 rhythm gives 18 stills four full rows, and the film has five main pictures).
 *  `big` names the stills (their numbers in the wall, from 1) that take a full row each; the others pair up in order
 *  between them, and one left alone before a named still, or at the wall's end, takes a full row too. A film that
 *  names none keeps the 2-2-1 rhythm. `wide` names the stills wider than the film (wideStills): each takes a full row
 *  too, and a pair never holds one. `narrow` names the stills narrower than 16:9 (narrowStills): such a still never
 *  takes a rhythm's full row, and one left alone stands at a pair's size ('solo'); a named one keeps its full row. */
export function wallRows(
  n: number, big: readonly number[] = [], wide: readonly number[] = [], narrow: readonly number[] = [],
): WallRow[] {
  const inWall = (b: number) => Number.isInteger(b) && b >= 1 && b <= n;
  const broad = new Set(wide.filter(inWall));
  const named = new Set(big.filter(inWall));
  const thin = new Set(narrow.filter(inWall));
  // (a wide still takes a full row like a named one; without named stills the others keep the 2-2-1 rhythm, which
  //  starts again after each wide row: a run of stills between two wide ones is laid as a wall of its own)
  if (!named.size) {
    const rows: WallRow[] = [];
    let run: number[] = [];
    for (let i = 1; i <= n + 1; i++) {
      if (i <= n && !broad.has(i)) { run.push(i); continue; }
      rows.push(...runRows(run, thin));
      run = [];
      if (i <= n) rows.push('full');
    }
    return rows;
  }
  for (const b of broad) named.add(b);
  const rows: WallRow[] = [];
  let i = 1;
  while (i <= n) {
    if (named.has(i) || i === n || named.has(i + 1)) {
      rows.push(!named.has(i) && thin.has(i) ? 'solo' : 'full');
      i += 1;
    } else {
      rows.push('pair');
      i += 2;
    }
  }
  return rows;
}


/** A STILL WIDER THAN ITS FILM (owner, 2026-12-17, of a 4:3 film with three wide scope stills among its 4:3 ones: "Whole,
 *  own row"): one whose own shape is more than WIDE_STILL times the film's. It is never cropped to the film's shape: it
 *  takes a full row by itself (wallRows' `wide`), in its own shape (stillSlotRatio). The line stands well clear of the
 *  films of today: THE GARDEN's three scope stills (1600 x 670 in a 4:3 film, 1.79 times) pass it; the widest of every
 *  other still on file against its film is PHILIA's 1600 x 844 in a 16:9 film, 1.066 times. */
export const WIDE_STILL = 1.15;

/** The wall's wide stills, by their number in it (from 1), from each still's own size (null where it is not known: such
 *  a still is never wide, and behaves as before). */
export function wideStills(sizes: readonly ([number, number] | null)[], filmRatio: number): number[] {
  return sizes.flatMap((s, i) => (s && s[1] > 0 && s[0] / s[1] > filmRatio * WIDE_STILL ? [i + 1] : []));
}

/** A still's slot shape: the still's own (width over height) when it is wider than its film, so it stands whole; null
 *  for every other still, whose slot keeps the film's shape as before. */
export function stillSlotRatio(size: [number, number] | null, filmRatio: number): number | null {
  return wideStills([size], filmRatio).length ? size![0] / size![1] : null;
}
