/** THE FILM'S WORDS, all of them from site.json and about.json (owner, 2026-12-30: "ensure this entire animation has editable
 *  text in our files"). On the screen each is said once: the name, the statement, the two banks and the skills are painted on
 *  the building itself (painted.ts), so here they are text for a screen reader and for the browser's search; the bio, the
 *  facts, the cue, the cursor's and the way back's words and the way on are written by the page. */
import type { AboutContent, AboutFact } from '../../lib/content';
import { crossedHtml } from '../../lib/cross';
import { escapeHtml } from '../../lib/escape';
import { bioLines } from './plan';

/** The stop of the first line of the bio (place 2: the grading room); the others follow it. */
export const BIO_AT = 2;

/** One alphabet for capitals and small letters, as the page's rack has it. */
const A_TO_Z = new Intl.Collator('en', { sensitivity: 'base', numeric: true });
export const aToZ = (items: readonly string[]): string[] => [...items].sort(A_TO_Z.compare);

export const listHtml = (items: readonly string[]): string => aToZ(items).map((s) => `<li>${escapeHtml(s)}</li>`).join('');

/** The subtitles, one to a stop: as about.json cuts them (`film.lines`, an empty one is a stop without words), else the bio cut here. */
export const bioHtml = (bio: readonly string[], cut?: readonly string[]): string =>
  (cut ?? bioLines(bio)).map((line, i) => (line ? `<p class="f-sub" data-at="${BIO_AT + i}">${escapeHtml(line)}</p>` : '')).join('');

/** The facts, label over value; the last two stand side by side, as in the approved still. */
export const factsHtml = (facts: readonly AboutFact[]): string =>
  facts.map((f, i) => {
    const pair = facts.length > 2 && i >= facts.length - 2;
    return `<div${pair ? '' : ' class="f-wide"'}><dt>${escapeHtml(f.k.toUpperCase())}</dt><dd>${crossedHtml(f.v)}</dd></div>`;
  }).join('');

export interface FilmWords {
  name: string; statement: string; bio: string; creative: string; technical: string; facts: string;
  /** plain text, not HTML: the names of the two banks, the way on word by word, what the cue asks for */
  banks: { creative: string; technical: string }; signal: string[]; cue: string; next: string; back: string;
}
export const filmWords = (name: string, about: AboutContent): FilmWords => ({
  name: name.toUpperCase(),
  statement: about.statement,
  bio: bioHtml(about.bio, about.film.lines),
  creative: listHtml(about.skills.creative),
  technical: listHtml(about.skills.technical),
  facts: factsHtml(about.facts),
  banks: { creative: about.film.banks.creative.toUpperCase(), technical: about.film.banks.technical.toUpperCase() },
  signal: about.film.signal.map((w) => w.toUpperCase()),
  cue: about.film.cue.toUpperCase(),
  next: about.film.next.toUpperCase(),
  back: about.film.back.toUpperCase(),
});
