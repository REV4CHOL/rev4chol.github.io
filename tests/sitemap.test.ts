// robots.txt and sitemap.xml (2026-12-08, the overnight round of quality-of-life fixes): both answered 404 on the
// live site, so a search engine had no list of the film pages (one file, `project.html?p=<slug>`, serves all of
// them: no crawler finds them without a link it can read). The sitemap is written at build time from projects.json
// (`siteMap()` in vite.config.ts), so a new film is in it without anyone remembering to add it.
import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { MAPPED_PAGES, SITE_ORIGIN, robotsTxt, sitemapXml } from '../src/lib/sitemap';

const projects = JSON.parse(readFileSync('public/content/projects.json', 'utf8')) as { slug: string }[];

describe('the sitemap', () => {
  const xml = sitemapXml(projects.map((p) => p.slug));
  const locs = [...xml.matchAll(/<loc>([^<]*)<\/loc>/g)].map((m) => m[1]);

  it('is an XML urlset in the sitemaps.org namespace', () => {
    expect(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>\n')).toBe(true);
    expect(xml).toContain('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">');
    expect(xml.trimEnd().endsWith('</urlset>')).toBe(true);
  });

  it('lists the four pages of the header and every film page, each once, by its full address', () => {
    expect(locs).toEqual([
      ...MAPPED_PAGES.map((p) => `${SITE_ORIGIN}${p}`),
      ...projects.map((p) => `${SITE_ORIGIN}/project.html?p=${p.slug}`),
    ]);
    expect(new Set(locs).size).toBe(locs.length);
    expect(locs.length).toBe(4 + projects.length);
  });

  it('lists WORK once, by the site\'s own address (`/` and `/works.html` are the same page since 2026-12-23)', () => {
    expect(locs[0]).toBe(`${SITE_ORIGIN}/`);
    expect(xml).not.toContain('works.html');
    expect(xml).not.toContain('index.html');
  });

  it('leaves out the archived ABOUT, the old homepage and the 404 page', () => {
    expect(xml).not.toContain('about-old');
    expect(xml).not.toContain('home.html');
    expect(xml).not.toContain('404');
  });

  it('never writes a slug that is not a slug, and escapes what it writes', () => {
    const odd = sitemapXml(['ok-1', 'Bad Slug', '<x>', 'a&b']);
    expect(odd).toContain('?p=ok-1<');
    expect(odd).not.toContain('Bad Slug');
    expect(odd).not.toContain('<x>');
    expect(odd).not.toContain('a&b');
  });
});

describe('robots.txt', () => {
  it('lets every crawler in and names the sitemap by its full address', () => {
    const txt = robotsTxt();
    expect(txt).toBe(`User-agent: *\nAllow: /\n\nSitemap: ${SITE_ORIGIN}/sitemap.xml\n`);
  });
});

describe('the build writes both', () => {
  const cfg = readFileSync('vite.config.ts', 'utf8');
  it('through the siteMap plugin, from projects.json', () => {
    expect(cfg).toMatch(/plugins: \[[^\]]*siteMap\(\)/);
    expect(cfg).toContain("'sitemap.xml'");
    expect(cfg).toContain("'robots.txt'");
  });
  it('and no hand-made copy in public/ can go stale beside them', () => {
    expect(existsSync('public/sitemap.xml')).toBe(false);
    expect(existsSync('public/robots.txt')).toBe(false);
  });
});
