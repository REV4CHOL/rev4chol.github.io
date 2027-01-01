/** SMALL LOOPS (owner, 2027-01-01: WORK's video made lighter "without a visible drop in quality"; "Yes, small first"). At the
 *  opening a whole category lies in the window, and a pane there is a few hundred of the screen's rows tall: it plays a small
 *  copy of its film's loop, and takes the loop itself only when it is drawn larger than the copy can show (pointed at, or
 *  zoomed in on). Pure and without imports: the script that makes the copies (scripts/make-small-loops.mjs), the media
 *  manifest (lib/wall-scan.ts), the floor's panes (works/tile.ts) and the tests read the same rules. */

/** The copies' heights in rows; a vertical film's are twice as tall, as its pane is. */
export const SMALL_ROWS = [270, 400] as const;
/** A copy may be drawn this much larger than it is: less than an eye finds on a moving picture. */
export const SMALL_SLACK = 1.1;
/** No copy is made that is not clearly smaller than the loop it comes from. */
export const SMALL_WORTH = 1.2;

/** One copy as the page knows it: its picture's height, and its address. */
export interface SmallCopy { rows: number; url: string }
/** One copy as the map and the manifest list it: its height in rows, and the first 8 hex of its file's SHA-256. */
export type SmallEntry = [rows: number, version: string];
/** What a film's copies were made from: the loop's name, its length in bytes and its SHA-256 (as a wall's tile keeps it). */
export interface SmallFilm { loop: { file: string; bytes: number; sha256: string }; copies: SmallEntry[] }
/** `public/content/small/small.json`, written by the script beside the copies. */
export type SmallMap = Record<string, SmallFilm>;

export const smallName = (slug: string, rows: number): string => `${slug}-${rows}.mp4`;

/** The heights worth making for a loop of this size. */
export function smallRowsFor(width: number, height: number): number[] {
  return SMALL_ROWS.map((r) => (height > width ? 2 * r : r)).filter((r) => r * SMALL_WORTH <= height);
}

/** Is a picture of `rows` too small for a pane drawn at `want` of the screen's rows? */
export const outgrown = (rows: number, want: number): boolean => want > rows * SMALL_SLACK;

/** The lightest copy that fills a pane drawn at `want` rows, or null: only the loop itself does. */
export function copyFor(copies: readonly SmallCopy[], want: number): SmallCopy | null {
  let best: SmallCopy | null = null;
  for (const c of copies) if (!outgrown(c.rows, want) && (!best || c.rows < best.rows)) best = c;
  return best;
}

/** The manifest's list, read as strangers' data: anything that is not a copy is left out. */
export function readSmall(data: unknown): Record<string, SmallEntry[]> {
  const out: Record<string, SmallEntry[]> = {};
  if (!data || typeof data !== 'object' || Array.isArray(data)) return out;
  for (const [slug, list] of Object.entries(data)) {
    if (!Array.isArray(list)) continue;
    const good = list.filter((c): c is SmallEntry =>
      Array.isArray(c) && typeof c[0] === 'number' && c[0] > 0 && typeof c[1] === 'string' && /^[0-9a-f]{8}$/.test(c[1]));
    if (good.length) out[slug] = good;
  }
  return out;
}
