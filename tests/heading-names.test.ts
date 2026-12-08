import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// THE HOMEPAGE'S AND ABOUT'S HEADINGS WERE READ WITH THEIR WORDS TWICE OR THRICE (the quality-of-life round's keyboard
// check, Chrome's accessibility tree, headless on a 1440 x 900 PC): the homepage's h1 read "[01] PURPLE PURPLE DREAMS
// DREAMS [02] &_ELECTRIC_SHEEPS ▮" and ABOUT's "REVACHOL REVACHOL REVACHOL". The ghost copies drawn by CSS
// (`content: attr(data-text)`) were part of the heading's name, and so were the [01] and [02] marks and the plate's
// caret. Everything stays drawn: the copies say they are nothing to a screen reader (alt text after a slash, with the
// plain declaration first for a browser that cannot read it), and the marks are aria-hidden.

const sheet = (f: string) => readFileSync(`src/styles/${f}.css`, 'utf8').replace(/\r\n/g, '\n');

/** Every rule of a sheet whose body draws a copy of an element's words, by its selector. */
function copyRules(css: string): { sel: string; body: string }[] {
  const bare = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const out: { sel: string; body: string }[] = [];
  for (const m of bare.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    if (m[2].includes('attr(data-text)')) out.push({ sel: m[1].trim().replace(/\s+/g, ' '), body: m[2] });
  }
  return out;
}

/** The text a screen reader reaches in a piece of markup: the words of every element not hidden by aria-hidden. */
function exposedText(html: string): string {
  const words: string[] = [];
  const hidden: boolean[] = [];
  for (const m of html.matchAll(/<(\/?)([a-z0-9]+)([^>]*)>|([^<]+)/g)) {
    if (m[4] !== undefined) { if (!hidden.includes(true)) words.push(m[4]); continue; }
    if (m[1]) { hidden.pop(); continue; }
    hidden.push(/\saria-hidden="true"/.test(m[3]));
  }
  return words.join(' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
}

const PAIR = "content: attr(data-text); content: attr(data-text) / '';";

describe('a heading is read once', () => {
  it("the homepage's ghost of each statement word is drawn and silent", () => {
    const rules = copyRules(sheet('components')).filter((r) => r.sel !== '.ch-ident-name::before, .ch-ident-name::after');
    expect(rules.map((r) => r.sel)).toEqual(['.is-revealed .st-clash::after']);
    expect(rules[0].body).toContain(PAIR);
  });

  it("ABOUT's two plate copies of the name are drawn and silent", () => {
    const rules = copyRules(sheet('about'));
    expect(rules.map((r) => r.sel)).toEqual(['.a-name::before, .a-name::after']);
    expect(rules[0].body).toContain(PAIR);
  });

  it("the homepage's h1 reads its three lines once each: the index marks and the caret stay drawn, unread", () => {
    const page = readFileSync('index.html', 'utf8');
    const h1 = page.slice(page.indexOf('<h1 class="home-statement"'), page.indexOf('</h1>') + 5);
    expect(h1).toContain('[01]');
    expect(h1).toContain('[02]');
    expect(h1).toContain('▮');
    expect(exposedText(h1)).toBe('PURPLE DREAMS &_ELECTRIC_SHEEPS');
  });

  it('(the reader of the markup above sees what it must)', () => {
    expect(exposedText('<h1><span aria-hidden="true">[01]</span><span>A<span aria-hidden="true">x</span></span> B</h1>')).toBe('A B');
  });

  it("the channel ident's copies on WORK need nothing: the whole ident is hidden from a screen reader", () => {
    expect(readFileSync('works.html', 'utf8')).toMatch(/<div id="ch-static" class="ch-static" aria-hidden="true">\s*<div class="ch-ident">/);
  });

  it('the archived ABOUT is never touched', () => {
    const old = copyRules(sheet('about-old'));
    expect(old).toHaveLength(1);
    expect(old[0].body).not.toContain(" / ''");
  });
});
