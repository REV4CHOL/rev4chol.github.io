// The heads' notes for browsers and search engines, and two words a screen reader was missing (2026-12-08, the
// overnight round of quality-of-life fixes; the owner: "PROBE FOR QUALITY OF LIFE IMPROVEMENTS, AND BUG FIXES"):
// - a canonical address on every page with an address of its own (= its og:url), and on a film page by script (one file serves every
//   film); a missing film's SIGNAL LOST page says noindex (the server answers 200 for any `?p=`);
// - theme-color #060606 (the page's own black, inlined in every head) on every page but one: a phone's browser bar
//   takes the page's colour instead of its own light grey. The archived ABOUT is never touched;
// - STORY had no heading at all (a canvas and two button rows): a hidden one, as WORK's;
// - CONTACT's COPIED changed the button's words only, which a screen reader does not say: a status line says it.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const read = (f: string) => readFileSync(f, 'utf8').replace(/\r\n/g, '\n');
// (home.html, the old homepage, is in both lists since 2026-12-23: disabled, but an address that still answers)
const EIGHT = ['index.html', 'works.html', 'project.html', 'about.html', 'story.html', 'contact.html', 'home.html', '404.html'];
const SIX = ['index.html', 'works.html', 'about.html', 'story.html', 'contact.html', 'home.html'];
const tag = (html: string, re: RegExp) => (re.exec(html) ?? [])[1];

describe('the heads', () => {
  it('each page with an address of its own names it as canonical, the same as its og:url', () => {
    for (const f of SIX) {
      const h = read(f);
      const canon = tag(h, /<link rel="canonical" href="([^"]+)" \/>/);
      expect(canon, f).toBe(tag(h, /<meta property="og:url" content="([^"]+)" \/>/));
      expect(h.split('<link rel="canonical"').length, f).toBe(2);
    }
  });

  it('the film page and the 404 carry no fixed canonical (a film names its own by script; a lost page has none)', () => {
    expect(read('project.html')).not.toContain('rel="canonical"');
    expect(read('404.html')).not.toContain('rel="canonical"');
  });

  it("eight pages tell the browser the page's own black, after the title (the shared lines before it stay shared)", () => {
    for (const f of EIGHT) {
      const h = read(f);
      expect(h, f).toContain('<meta name="theme-color" content="#060606" />');
      expect(h.indexOf('theme-color'), f).toBeGreaterThan(h.indexOf('<title>'));
      expect(h, f).toContain('html{background:#060606;');
    }
    expect(read('about-old.html')).not.toContain('theme-color');
  });

  it('a film page names its own address, and SIGNAL LOST asks not to be kept', () => {
    const page = read('src/pages/project.ts');
    expect(page).toContain("headNote('link', { rel: 'canonical', href: filmAddress(p.slug) });");
    expect(page).toMatch(/function renderNotFound\(\): void \{\n {2}document\.title = 'SIGNAL LOST — REVACHOL';\n {2}headNote\('meta', \{ name: 'robots', content: 'noindex' \}\);/);
  });
});

describe('words a screen reader was missing', () => {
  it('STORY has a heading, hidden as WORK\'s is', () => {
    expect(read('story.html')).toContain('<h1 class="sr-only">Story: the city</h1>');
    expect(read('works.html')).toContain('<h1 class="sr-only">');
  });

  it("CONTACT says COPIED aloud through a status line, and a blocked copy selects the address and says so", () => {
    expect(read('contact.html')).toContain('<p class="visually-hidden" id="c-copy-said" role="status" aria-live="polite"></p>');
    const c = read('src/pages/contact.ts');
    expect(c).toContain("answer('COPIED ▸', 'Email address copied');");
    expect(c).toContain('range.selectNodeContents(freq);');
    expect(c).toContain('else copyByHand();');
    expect(c).not.toContain('console.warn');
  });
});
