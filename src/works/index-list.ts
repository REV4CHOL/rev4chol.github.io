import type { Project } from '../lib/content';
import { aspectRatio } from '../lib/content';
import { directedLine, houseLine, rolesShown } from '../lib/roles';
import { splitTitle } from '../lib/title';
import { CHANNELS, channelProjects, countLine, type ChannelKey } from './channels';
import { REEL_WORDS } from './reel';

/** THE LIST (owner's testers, 2026-09-30: "they dont know how to navigate the website … they feel lost, as they have
 *  never seen a website like this before"). The floor is the site's own idea, and a first-time visitor had no plain
 *  way around it: no way to see every film at once, none to find one by its name, and five of the seventeen stood
 *  behind a tab that read as a caption. The WORK page now has a second view, one press from the floor: every film of
 *  every category as a page of links. This module is its words and its order; the page (pages/works.ts) builds it. */
export type WorkView = 'floor' | 'list';

/** The address decides first (`?view=list`, `?view=floor`), then what this visit chose, then the floor. */
export function viewFromSearch(search: string, remembered: string | null): WorkView {
  const q = new URLSearchParams(search).get('view');
  if (q === 'list' || q === 'floor') return q;
  return remembered === 'list' ? 'list' : 'floor';
}

/** The page's query for a view, keeping whatever else it carries (the chapter). */
export function searchForView(search: string, view: WorkView): string {
  const q = new URLSearchParams(search);
  if (view === 'list') q.set('view', 'list');
  else q.delete('view');
  const s = q.toString();
  return s ? `?${s}` : '';
}

/** A category tab's small line: how many stand in it, on every tab (channels.ts countLine). (Until 2026-12-23 the tab not
 *  shown said how many MORE stood behind it; a film stands in every category it belongs to now, so none are "more"; until
 *  2026-12-30 a code stood before it, CH·01 to CH·03.) */
export function chapterTabLabel(count: number, key?: ChannelKey): string {
  return countLine(count, key);
}

/** The control that changes the view says what it gives (owner, 2026-12-29: "LIST ALL 23 FILMS" is "LIST"); the way back says where it leads — on a phone, the reel
 *  (works/reel.ts). */
export function toggleText(view: WorkView, reel = false): string {
  if (view === 'list') return reel ? REEL_WORDS.back : '◂ BACK TO THE FILM WALL';
  return 'LIST ▸';
}
/** ...and how a screen reader names it, the count with it. */
export function toggleName(view: WorkView, total: number, reel = false): string {
  return view === 'list' ? toggleText(view, reel).replace('◂ ', '') : `LIST of all ${total} ${total === 1 ? 'film' : 'films'}`;
}

/** A row's thumbnail: the film's own shape inside a 128 × 72 box, never cropped (owner 2026-09-28: vertical footage is
 *  shown vertical everywhere). */
export const THUMB = { w: 128, h: 72 } as const;

export function thumbSize(ratio: number): { w: number; h: number } {
  return ratio >= THUMB.w / THUMB.h
    ? { w: THUMB.w, h: Math.round(THUMB.w / ratio) }
    : { w: Math.round(THUMB.h * ratio), h: THUMB.h };
}

/** `2026 · COLORIST / EDITOR` (the roles A to Z, without Director: lib/roles.ts); a film kept off the public web says so at the end. No running time (owner, 2026-11-24: "Remove
 *  runtime from all sections on the website"). */
export function rowMeta(p: Pick<Project, 'year' | 'role' | 'filmPrivate'>): string {
  return [p.year, rolesShown(p), p.filmPrivate ? 'PRIVATE FILM' : ''].filter(Boolean).join(' · ').toUpperCase();
}

export interface ListRow {
  slug: string;
  href: string;
  title: string;
  meta: string;
  /** `DIRECTED BY REVACHOL`, standing above the meta; '' when nobody is on record (lib/roles.ts) */
  directed: string;
  /** `PRODUCTION HOUSE XPOKIT`, standing under the directed line; '' when none is on record (lib/roles.ts) */
  house: string;
  accent: string;
  thumb: { w: number; h: number };
}

export interface ListGroup { key: ChannelKey; heading: string; rows: ListRow[] }

/** THE LIST'S ORDER (owner, 2026-11-25, from a phone, of THE LIST standing in the file's order: "all platform: The film
 *  list must follow the alphabetic order"). Inside each chapter the rows stand A to Z by the name the row shows large:
 *  capitals and small letters are one alphabet (the rows are drawn in capitals), an accent does not move a letter, a
 *  number inside a name counts as a number, and THE is a word like any other ("The Betrothal" stands under T, where
 *  a reader of the row looks for it). A two-language name stands by its first line; its second only breaks a tie. */
const AZ = new Intl.Collator('en', { sensitivity: 'base', numeric: true });

export function titleOrder(a: string, b: string): number {
  const x = splitTitle(a), y = splitTitle(b);
  return AZ.compare(x.main, y.main) || AZ.compare(x.alt ?? '', y.alt ?? '');
}

/** Every film, category by category in the tabs' order, each A to Z by name (titleOrder), on every screen; a film stands
 *  under each category it belongs to (owner, 2026-12-23: "I should sort my work through categories").
 *  The list handed in is left as it was: the floor places its panes by the file's order, and the phone's strip reads
 *  the same list. */
export function listGroups(projects: Project[]): ListGroup[] {
  return CHANNELS.map((ch) => {
    const list = [...channelProjects(projects, ch.key)].sort((a, b) => titleOrder(a.title, b.title));
    return {
      key: ch.key,
      heading: `${ch.name} ▪ ${countLine(list.length, ch.key)}`,
      rows: list.map((p) => ({
        slug: p.slug,
        href: `/project.html?p=${encodeURIComponent(p.slug)}`,
        title: p.title,
        meta: rowMeta(p),
        directed: directedLine(p),
        house: houseLine(p),
        accent: p.accent,
        thumb: thumbSize(aspectRatio(p.aspect)),
      })),
    };
  }).filter((g) => g.rows.length > 0);
}
