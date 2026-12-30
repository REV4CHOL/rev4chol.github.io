// THE CONTENT FILES CHANGE ADDRESS WITH THEIR CONTENT (2026-12-09). GitHub Pages serves every file for ten minutes
// under its own name, and Chrome's normal reload revalidates the page but not the JSON the page fetches: after a
// publish, the new code ran on the old site.json, projects.json and about.json until a hard reload or the ten minutes
// (a new film, a credit or ABOUT's words missing after a reload). The build now writes each file's version, the first
// 8 hex of the sha256 of its bytes, into every page's head, and the page asks for `<file>?v=<version>`: a reload that
// brings the new page brings the content published with it. The version lives in the HTML, never in the JS, so a
// content-only publish renames no chunk.
import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';

/** A file's version: its text with LF line ends (a Windows checkout has CR LF, the deploy LF), sha256, 8 hex. */
const lf = (file: string) => readFileSync(`public/content/${file}`, 'utf8').replace(/\r\n/g, '\n');
const hex8 = (file: string) => createHash('sha256').update(lf(file)).digest('hex').slice(0, 8);

describe('the page asks for each content file at the version its head names', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.resetModules();
  });

  /** lib/content.ts in a page whose head carries this `rvl-data` meta (null: none; undefined: no document at all, as
   *  in node), every content file loaded once, and the address of each fetch */
  const asked = async (meta: string | null | undefined) => {
    vi.resetModules();
    const urls: string[] = [];
    if (meta !== undefined) {
      vi.stubGlobal('document', {
        querySelector: (sel: string) =>
          sel === 'meta[name="rvl-data"]' && meta !== null ? { getAttribute: (a: string) => (a === 'content' ? meta : null) } : null,
      });
    }
    vi.stubGlobal('fetch', async (url: string) => {
      urls.push(url);
      const file = url.replace(/^\/content\//, '').replace(/\?.*$/, '');
      return new Response(readFileSync(`public/content/${file}`), { headers: { 'content-type': 'application/json' } });
    });
    const c = await import('../src/lib/content');
    await Promise.all([c.loadSite(), c.loadProjects(), c.loadFloor(), c.loadAbout()]);
    return urls;
  };

  it('the media manifest too, at the version the head names; by its plain name without one, or with a bad one', async () => {
    const listing = async (meta: string | null) => {
      await asked(meta); // (a fresh lib/content.ts in a page with this head)
      const urls: string[] = [];
      vi.stubGlobal('fetch', async (url: string) => {
        urls.push(url);
        return new Response('{}', { headers: { 'content-type': 'application/json' } });
      });
      await (await import('../src/lib/content')).loadLoopManifest();
      return urls;
    };
    expect(await listing('site:0123abcd,media:4455aabb')).toEqual(['/content/media-manifest.json?v=4455aabb']);
    expect(await listing('site:0123abcd')).toEqual(['/content/media-manifest.json']);
    expect(await listing('media:nope')).toEqual(['/content/media-manifest.json']);
    expect(await listing(null)).toEqual(['/content/media-manifest.json']);
  });

  it('with the build\'s meta: site, projects and about each fetched once, at ?v=<version>', async () => {
    expect(await asked('site:0123abcd,projects:89abcdef,about:00ff00ff')).toEqual([
      '/content/site.json?v=0123abcd',
      '/content/projects.json?v=89abcdef',
      '/content/about/about.json?v=00ff00ff',
    ]);
  });

  it('no meta (the dev server, the archived ABOUT) or no document (the build, node): the plain names, as before', async () => {
    const plain = ['/content/site.json', '/content/projects.json', '/content/about/about.json'];
    expect(await asked(null)).toEqual(plain);
    expect(await asked(undefined)).toEqual(plain);
  });

  it('a version that is not 8 hex, or a file the meta does not name, keeps its plain name: nothing breaks a fetch', async () => {
    expect(await asked('site:zzzz,projects:89ABCDEF0,bogus:12345678,about:00ff00ff')).toEqual([
      '/content/site.json',
      '/content/projects.json',
      '/content/about/about.json?v=00ff00ff',
    ]);
    expect(await asked('')).toEqual(['/content/site.json', '/content/projects.json', '/content/about/about.json']);
  });
});

describe('the build writes each file\'s version into every page but the archived ABOUT', () => {
  it('the version is the first 8 hex of the sha256 of the file\'s text, and the pages read every key it writes', async () => {
    const { dataVersions } = await import('../vite.config');
    const { readDataVersions } = await import('../src/lib/content');
    const meta = dataVersions();
    expect(meta).toBe(`site:${hex8('site.json')},projects:${hex8('projects.json')},about:${hex8('about/about.json')}`);
    expect(readDataVersions(meta)).toEqual({ site: hex8('site.json'), projects: hex8('projects.json'), about: hex8('about/about.json') });
  }, 30_000); // (it reads the whole build's config, which takes its time on a busy machine)

  it('a Windows checkout (CR LF) and the deploy (LF) write the same versions; about.json, optional, may be absent', async () => {
    const { dataVersions } = await import('../vite.config');
    const dir = mkdtempSync(join(tmpdir(), 'rvl-data-'));
    try {
      writeFileSync(join(dir, 'site.json'), lf('site.json').replace(/\n/g, '\r\n'));
      writeFileSync(join(dir, 'projects.json'), lf('projects.json'));
      mkdirSync(join(dir, 'about'));
      expect(dataVersions(dir)).toBe(`site:${hex8('site.json')},projects:${hex8('projects.json')}`);
      // and any change to the words is a new version
      writeFileSync(join(dir, 'projects.json'), lf('projects.json').replace('"slug"', '"slug" '));
      expect(dataVersions(dir)).not.toContain(`projects:${hex8('projects.json')}`);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('the plugin puts the meta in the head of every built page, 404.html too, and leaves about-old.html as it is', async () => {
    const { contentVersion, dataVersions, mediaVersion } = await import('../vite.config');
    const plugin = contentVersion();
    expect(plugin.apply).toBe('build'); // (the dev server reads the files fresh: its pages carry no meta)
    const hook = plugin.transformIndexHtml as (html: string, ctx: { filename: string }) => unknown;
    const html = '<!doctype html>\n<html lang="en">\n<head>\n  <meta charset="utf-8" />\n  <title>x</title>\n</head>\n<body></body>\n</html>\n';
    const tags = [{ tag: 'meta', attrs: { name: 'rvl-data', content: `${dataVersions()},media:${mediaVersion()}` }, injectTo: 'head' }];
    for (const page of ['index.html', 'works.html', 'about.html', 'story.html', 'contact.html', 'project.html', 'home.html', '404.html']) {
      expect(hook(html, { filename: `/site/${page}` }), page).toEqual({ html, tags });
    }
    expect(hook(html, { filename: '/site/about-old.html' })).toBe(html);
    // a page that preloads the manifest preloads the address its script asks for, never a second copy
    expect(mediaVersion()).toMatch(/^[0-9a-f]{8}$/);
    const link = (v: string) => `<link rel="preload" href="/content/media-manifest.json${v}" as="fetch" />`;
    const out = hook(html.replace('<title>', `${link('')}\n<title>`), { filename: '/site/home.html' }) as { html: string };
    expect(out.html).toContain(link(`?v=${mediaVersion()}`));
    expect(out.html).not.toContain(link(''));
  });

  it('the config runs it, beside the build\'s content check', async () => {
    const config = (await import('../vite.config')).default as { plugins: { name: string }[] };
    const names = config.plugins.map((p) => p.name);
    expect(names).toContain('revachol-content-version');
    expect(names).toContain('revachol-sitemap');
  });
});
