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

/** A film's own big stills (owner, 2026-11-24, DEATHMAN: "Notice the main.jpg, they are meant to be place in big
 *  pictures for the stills"; the 2-2-1 rhythm gives 18 stills four full rows, and the film has five main pictures).
 *  `big` names the stills (their numbers in the wall, from 1) that take a full row each; the others pair up in order
 *  between them, and one left alone before a named still, or at the wall's end, takes a full row too. A film that
 *  names none keeps the 2-2-1 rhythm. `wide` names the stills wider than the film (wideStills): each takes a full row
 *  too, and a pair never holds one. */
export function wallRows(n: number, big: readonly number[] = [], wide: readonly number[] = []): ('pair' | 'full')[] {
  const inWall = (b: number) => Number.isInteger(b) && b >= 1 && b <= n;
  const broad = new Set(wide.filter(inWall));
  const named = new Set(big.filter(inWall));
  // (a wide still takes a full row like a named one; without named stills the others keep the 2-2-1 rhythm, which
  //  starts again after each wide row: a run of stills between two wide ones is laid as a wall of its own)
  if (!named.size) {
    const rows: ('pair' | 'full')[] = [];
    let run = 0;
    for (let i = 1; i <= n + 1; i++) {
      if (i <= n && !broad.has(i)) { run++; continue; }
      rows.push(...wallRhythm(run));
      run = 0;
      if (i <= n) rows.push('full');
    }
    return rows;
  }
  for (const b of broad) named.add(b);
  const rows: ('pair' | 'full')[] = [];
  let i = 1;
  while (i <= n) {
    if (named.has(i) || i === n || named.has(i + 1)) {
      rows.push('full');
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
