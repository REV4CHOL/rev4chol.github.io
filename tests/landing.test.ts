import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// WORK IS THE LANDING PAGE (owner, 2026-12-23: "I believe we should disable the HOMEPAGE, and let our viewers land
// straight on the WORK page instead. Now the WORK page has become our landing page."). The bare address serves
// index.html, which is the WORK page itself and not a redirect: works.html's body and script under a head of its own,
// so a pasted link to the site still reads REVACHOL. Two files can drift apart: EVERY EDIT TO works.html IS MADE IN
// index.html TOO, and this test says so when one is missed. The old homepage is kept whole at home.html, linked from
// nowhere; HOW-TO-EDIT.md says how to bring it back.
const read = (f: string) => readFileSync(f, 'utf8').replace(/\r\n/g, '\n');
const index = read('index.html');
const works = read('works.html');
const home = read('home.html');

/** A head's lines without those that name the page: its title, its words and its address. */
const shared = (html: string): string[] =>
  html.slice(0, html.indexOf('<body')).split('\n')
    .filter((l) => !/<title>|<meta name="description"|<meta (?:property|name)="(?:og:title|og:description|og:url|twitter:title|twitter:description)"|<link rel="canonical"/.test(l));

describe('the landing page is the WORK page', () => {
  it('index.html and works.html are the same page from <body to the end: an edit to one is made in both', () => {
    const body = (h: string) => h.slice(h.indexOf('<body'));
    expect(body(index)).toContain('<body class="page-work">');
    expect(body(index)).toContain('<script type="module" src="/src/pages/works.ts"></script>');
    expect(body(index)).toBe(body(works));
  });

  it('their heads differ only in the lines that name the page', () => {
    expect(shared(index)).toEqual(shared(works));
    expect(shared(index).length).toBeGreaterThan(15); // (the boot scripts, the card, the icons: something was compared)
  });

  it('it goes by the name and the address of the site itself, and sends nobody on', () => {
    expect(index).toContain('<title>REVACHOL</title>');
    expect(index).toContain('<link rel="canonical" href="https://rev4chol.github.io/" />');
    expect(index).not.toContain('http-equiv="refresh"');
    expect(index).not.toContain('noindex');
  });
});

describe('the old homepage is disabled, not deleted', () => {
  it('home.html is the homepage as it was, built with the site, and asks search engines to leave it out', () => {
    expect(home).toContain('<body class="page-home">');
    expect(home).toContain('<script type="module" src="/src/pages/index.ts"></script>');
    expect(home).toContain('<meta name="robots" content="noindex" />');
    expect(read('vite.config.ts')).toContain("home: p('home.html')");
  });

  it('the menu opens with WORK: HOMEPAGE has left it', () => {
    const nav = (JSON.parse(read('public/content/site.json')) as { nav: { label: string }[] }).nav;
    expect(nav.map((n) => n.label)).toEqual(['WORK', 'ABOUT', 'CONTACT', 'STORY']);
  });

  it('no page, no script and no content file leads to it', () => {
    const files = [
      ...readdirSync('.').filter((f) => f.endsWith('.html') && f !== 'home.html'),
      ...readdirSync('src', { recursive: true, encoding: 'utf8' }).filter((f) => /\.(ts|css)$/.test(f)).map((f) => `src/${f}`),
      'public/content/site.json', 'public/content/projects.json',
    ];
    expect(files.length).toBeGreaterThan(50);
    for (const f of files) expect(read(f), f).not.toContain('home.html');
  });
});
