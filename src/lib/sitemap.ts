/** The site's address book for search engines, written at build time (`siteMap()` in vite.config.ts).
 *
 *  Both files answered 404 on the live site until 2026-12-08. The film pages are one file (`project.html?p=<slug>`)
 *  filled in by script, so a crawler that reads no script found no way to them but the links WORK draws: the sitemap
 *  names each film's page by its full address. It is made from projects.json at every build, so a new film is in it
 *  without anyone remembering to add it. The archived ABOUT, the old homepage and the 404 page are left out (none is
 *  a page to land on); nothing is barred to a crawler. Pure: the build hands in the slugs. */

export const SITE_ORIGIN = 'https://rev4chol.github.io';

/** The four pages of the header: WORK first, by the site's own address (it is the landing page since 2026-12-23, and
 *  `/works.html` is the same page: one content, listed once). */
export const MAPPED_PAGES = ['/', '/about.html', '/story.html', '/contact.html'] as const;

const SLUG = /^[a-z0-9-]+$/;

/** A film page's full address: the sitemap's line and the page's canonical link (pages/project.ts). */
export const filmAddress = (slug: string, origin: string = SITE_ORIGIN): string => `${origin}/project.html?p=${slug}`;

const esc = (s: string): string =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');

/** sitemaps.org's urlset: the header's pages, then every film page in the order given. A value that is not a slug is
 *  skipped (content.ts refuses one anyway; the build must never write a broken address). */
export function sitemapXml(slugs: readonly string[], origin: string = SITE_ORIGIN): string {
  const urls = [
    ...MAPPED_PAGES.map((p) => `${origin}${p}`),
    ...slugs.filter((s) => SLUG.test(s)).map((s) => filmAddress(s, origin)),
  ];
  const body = urls.map((u) => `  <url><loc>${esc(u)}</loc></url>`).join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</urlset>\n`;
}

/** Every crawler welcome; the sitemap by its full address (the form robots.txt requires). */
export function robotsTxt(origin: string = SITE_ORIGIN): string {
  return `User-agent: *\nAllow: /\n\nSitemap: ${origin}/sitemap.xml\n`;
}
