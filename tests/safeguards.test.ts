import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import config, { framesOf } from '../vite.config';

/** THE SITE'S SAFEGUARDS (owner, 2027-01-01: "Improve and safeguard my website against hacker attacks"): how it is
 *  published, what goes out, and which addresses a page may open inside itself. */
const flow = readFileSync('.github/workflows/deploy.yml', 'utf8').replace(/\r\n/g, '\n');

describe('how the site is published', () => {
  it('runs only GitHub\'s own actions, each pinned to a full commit with its release named beside it', () => {
    const uses = [...flow.matchAll(/uses:\s*(.+)/g)].map((m) => m[1].trim());
    expect(uses.length).toBeGreaterThanOrEqual(4);
    for (const u of uses) expect(u).toMatch(/^actions\/[\w-]+@[0-9a-f]{40} # v\d+\.\d+\.\d+$/);
    expect(readdirSync('.github/workflows')).toEqual(['deploy.yml']);
  });

  it('starts only from the owner\'s own push or press, reads by default, and publishes from a job that runs no package', () => {
    expect(flow).not.toMatch(/pull_request|workflow_run|issue_comment|repository_dispatch|secrets\./);
    expect(flow).toMatch(/^permissions:\n {2}contents: read$/m);
    const [build, deploy] = flow.split(/^ {2}deploy:$/m);
    expect(build).not.toMatch(/: write/);
    expect(build).toContain('persist-credentials: false');
    expect(deploy).toContain('pages: write');
    expect(deploy).not.toMatch(/run:|checkout/);
  });

  it('installs exactly the locked packages, from the registry, and lets none run a script of its own', () => {
    expect(flow).toContain('run: npm ci --ignore-scripts');
    expect(flow).not.toMatch(/npm (?:i|install)\b|npx /);
    const lock = JSON.parse(readFileSync('package-lock.json', 'utf8')) as { packages: Record<string, { resolved?: string; integrity?: string }> };
    for (const [name, pkg] of Object.entries(lock.packages)) {
      if (!name) continue;
      expect(pkg.resolved, name).toMatch(/^https:\/\/registry\.npmjs\.org\//);
      expect(pkg.integrity, name).toMatch(/^sha512-/);
    }
  });
});

describe('what goes out', () => {
  it('the pages of the site and no other: the archive is not among them', () => {
    const input = (config as { build: { rollupOptions: { input: Record<string, string> } } }).build.rollupOptions.input;
    expect(Object.values(input).map((f) => f.replace(/\\/g, '/').split('/').pop()).sort()).toEqual(
      ['404.html', 'about.html', 'contact.html', 'home.html', 'index.html', 'project.html', 'story.html', 'works.html']);
    expect(existsSync('about-old.html')).toBe(true); // (kept, never touched)
  });

  it('a film page may open its films\' players, every other page no frame', () => {
    const films = framesOf('/site/project.html');
    expect(films).toContain('https://www.youtube-nocookie.com');
    for (const f of films) expect(f).toMatch(/^https:\/\/(?:\*\.)?[\w-]+(?:\.[\w-]+)+$/);
    for (const page of ['index', 'works', 'home', 'about', 'story', 'contact', '404']) expect(framesOf(`/site/${page}.html`), page).toEqual([]);
  });
});
