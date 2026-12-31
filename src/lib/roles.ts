/** THE ROLES AS THE SITE SHOWS THEM, AND WHO DIRECTED (owner, 2026-11-25: "In many panes and films' page, EDITOR are
 *  going before COLORIST. But this violate the alphabetic order. So it should be COLORIST, then EDITOR. And in the
 *  future, other roles will have the same treatment. As for DIRECTOR, I dont want it to be in ROLE anymore. So all
 *  projects that have ROLE as Director, its's directed by me. So I want this sentence: Directed by REVACHOL, placed
 *  above ROLE."; then: "there are some other films that are directed by other directors. Please give them the same
 *  treatment as ours too").
 *
 *  The content file keeps a film's role line as it was written, Director and all, in any order. Every place that shows
 *  a film reads it through this file, never the line itself (tests/roles.test.ts holds that): the roles stand A to Z
 *  without Director, and the direction is a line of its own, DIRECTED BY and a name: REVACHOL when the role line names
 *  Director, the film's `director` when someone else directed. A film with neither shows no such line: a director is
 *  never guessed. */
export const OWNER = 'Revachol';
export const DIRECTED_BY = 'DIRECTED BY';

/** capitals and small letters are one alphabet, an accent does not move a letter, a number counts as a number */
const order = new Intl.Collator('en', { sensitivity: 'base', numeric: true });
const parts = (line: string): string[] => line.split('/').map((r) => r.trim().replace(/\s+/g, ' ')).filter(Boolean);
const isDirector = (role: string): boolean => /^director$/i.test(role);

/** A film's roles as every page shows them: A to Z, joined by " / ", without Director. '' when none is left. */
export function rolesShown(p: { role: string }): string {
  return parts(p.role).filter((r) => !isDirector(r)).sort(order.compare).join(' / ');
}

/** Who directed the film, as written: REVACHOL when its role line names Director, the film's own director when
 *  someone else did, both (" / " between them) when both are on record, '' when nobody is. */
export function directorOf(p: { role: string; director: string }): string {
  return [parts(p.role).some(isDirector) ? OWNER : '', p.director.trim()].filter(Boolean).join(' / ');
}

/** The line a pane shows above a film's roles: `DIRECTED BY REVACHOL`, in capitals; '' when nobody is on record. */
export function directedLine(p: { role: string; director: string }): string {
  const who = directorOf(p);
  return who ? `${DIRECTED_BY} ${who.toUpperCase()}` : '';
}

/** THE CATEGORIES OF WORK (owner, 2026-12-23: "I should sort my work through categories (Colorist, editor, etc.).
 *  Please no 1st AD and Sound Designer tho, cuz those are not my mains."). A film stands in every category it belongs
 *  to, and its role line says which: COLORIST for `Colorist`, EDITOR for `Editor`, FILMMAKER for `Director`. AI
 *  is the film's `category`, and AN AI FILM NEVER STANDS ON COLORIST, whatever its role line says (owner, 2026-12-29:
 *  "all the AI Films must not be in Colorist, despite I wrote Colorist in the description. This is my directive"). It
 *  keeps its place on EDITOR, and its credit still reads Colorist wherever its roles are shown. FILMMAKER is archived since the morning after (no tab; works/channels.ts), and
 *  is still answered for here so it can be relit. The keys `human` (COLORIST) and `machine` (AI) are the two chapters'
 *  old ones, so every shared link, history entry and wall file keeps working. */
export type ChannelKey = 'human' | 'editor' | 'filmmaker' | 'machine' | 'coder';

const ROLE_OF: readonly (readonly [ChannelKey, RegExp])[] = [
  ['human', /^colorist$/i], ['editor', /^editor$/i], ['filmmaker', /^director$/i],
];

/** The categories a film stands in (archived ones too). A role counts only as a whole one ("AI Lead", "1st AD", "Art
 *  Director" and "Sound Designer" are no category). An entry without a role line (a held place on the floor) stands in
 *  its own `category`. */
export function channelsOf(p: { role?: string; category: 'human' | 'machine' }): ChannelKey[] {
  const roles = parts(p.role ?? '');
  if (!roles.length) return [p.category];
  const out = ROLE_OF.filter(([, is]) => roles.some((r) => is.test(r))).map(([key]) => key);
  return p.category === 'machine' ? [...out.filter((key) => key !== 'human'), 'machine'] : out;
}

/** THE WALL VIDEOS A FILM HAS A TILE IN (public/content/walls/): `human` is the one COLORIST, EDITOR and FILMMAKER
 *  all play, so it holds the films of the three (an AI film cut by the owner stands on EDITOR), and `machine` the AI ones. It takes a row of projects.json as it is written, so the script that
 *  builds the walls (scripts/make-walls.mjs, run by Node: this file imports nothing) and the manifest that lists them
 *  (lib/wall-scan.ts) hold to this one rule. */
export type WallKey = 'human' | 'machine';
export function wallsOf(row: { role?: unknown; category?: unknown }): WallKey[] {
  const at = channelsOf({ role: typeof row.role === 'string' ? row.role : '', category: row.category === 'machine' ? 'machine' : 'human' });
  return [...(at.some((key) => key !== 'machine') ? ['human' as const] : []), ...(at.includes('machine') ? ['machine' as const] : [])];
}

/** THE PRODUCTION HOUSE, UNDER WHO DIRECTED, IN THE SAME GOLD (owner, 2026-12-17, of the film page's sheet: "I also want
 *  a new row: PRODUCTION HOUSE, under Directed by. it will also be painted in the same yellow"; asked where, by
 *  questionnaire: "Everywhere DIRECTED BY is"). Every place that draws the directed line draws this one directly under
 *  it (or in its place, when a film has a house and no director on record), through this rule only
 *  (tests/film-roles.test.ts holds it). Two names are written `A / B` and parted by the cross where they are drawn. */
export const PRODUCTION_HOUSE = 'PRODUCTION HOUSE';

/** The house that made the film, as written; '' when none is on record (a house is never guessed). */
export function houseOf(p: { productionHouse?: string }): string {
  return (p.productionHouse ?? '').trim();
}

/** The line a pane shows under the directed line: `PRODUCTION HOUSE XPOKIT`, in capitals; '' when none is on record. */
export function houseLine(p: { productionHouse?: string }): string {
  const house = houseOf(p);
  return house ? `${PRODUCTION_HOUSE} ${house.toUpperCase()}` : '';
}
