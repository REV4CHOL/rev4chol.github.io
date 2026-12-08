// The build refuses projects.json as the pages do (2026-12-08, the overnight round; raised by the content fix's
// reviewer). Since the content fix, one film link no player can be made from, or `filmPrivate` beside a link, stops
// WORK (THE LIST, the phone strip) and every film page with CONTENT ERROR. The deploy runs only `npm ci` and
// `npm run build`, so the build itself must read the file with the site's own reader: a refused file then fails the
// build and the live site stays as it was.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ContentError, parseFloor, parseJson } from '../src/lib/content';

const cfg = readFileSync('vite.config.ts', 'utf8');
const siteMapFn = cfg.slice(cfg.indexOf('function siteMap()'), cfg.indexOf('function narrowWindowCss()'));
const text = readFileSync('public/content/projects.json', 'utf8');

describe('the build reads projects.json with the pages\' own reader', () => {
  it('siteMap parses the file with parseFloor(parseJson(...)) before it writes anything', () => {
    expect(siteMapFn).toMatch(/parseFloor\(parseJson\([^;]*'projects\.json'\)\)/);
    expect(siteMapFn.indexOf('parseFloor(')).toBeGreaterThan(-1);
    expect(siteMapFn.indexOf('parseFloor(')).toBeLessThan(siteMapFn.indexOf('emitFile('));
  });

  it('the projects.json in the repo passes that reader', () => {
    expect(() => parseFloor(parseJson(text, 'projects.json'))).not.toThrow();
  });

  it('a film both linked and private is refused by it, so such a file would fail the build', () => {
    const arr = JSON.parse(text) as Record<string, unknown>[];
    const film = arr.find((e) => e && typeof e === 'object' && e.film);
    expect(film).toBeTruthy();
    (film as Record<string, unknown>).filmPrivate = true;
    expect(() => parseFloor(parseJson(JSON.stringify(arr), 'projects.json'))).toThrow(ContentError);
  });
});
