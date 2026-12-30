/** THE FILM'S WORDS, all of them from site.json and about.json (the two banks' names are the page's own). On the screen
 *  each is said once: the name, the statement and the skills stand on the building itself, so here they are text for a
 *  screen reader and for the browser's search; the bio, the facts and the way on are written by the page. */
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

export const bioHtml = (bio: readonly string[]): string =>
  bioLines(bio).map((line, i) => `<p class="f-sub" data-at="${BIO_AT + i}">${escapeHtml(line)}</p>`).join('');

/** The facts, label over value; the last two stand side by side, as in the approved still. */
export const factsHtml = (facts: readonly AboutFact[]): string =>
  facts.map((f, i) => {
    const pair = facts.length > 2 && i >= facts.length - 2;
    return `<div${pair ? '' : ' class="f-wide"'}><dt>${escapeHtml(f.k.toUpperCase())}</dt><dd>${crossedHtml(f.v)}</dd></div>`;
  }).join('');

export interface FilmWords { name: string; statement: string; bio: string; creative: string; technical: string; facts: string }
export const filmWords = (name: string, about: AboutContent): FilmWords => ({
  name: name.toUpperCase(),
  statement: about.statement,
  bio: bioHtml(about.bio),
  creative: listHtml(about.skills.creative),
  technical: listHtml(about.skills.technical),
  facts: factsHtml(about.facts),
});
