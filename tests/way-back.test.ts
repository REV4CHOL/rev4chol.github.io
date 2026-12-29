import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { wayBack } from '../src/project/way-back';
import { parseJson, parseProjects } from '../src/lib/content';
import { channelsOf } from '../src/lib/roles';
import { channelNamed, CHANNELS } from '../src/works/channels';

// The overnight audit, 2026-12-23 (audit-desk-02, audit-phone-02): ALL FILMS and BACK TO ALL FILMS on an AI film led to
// the first wall. They lead to the tab the visitor came from. COLORIST, the tab WORK opens on (owner, 2026-12-29),
// writes no `ch`: a WORK address without a `ch` is COLORIST, whatever the film.
const HERE = 'https://site.test';

/** films as the page passes them: a role line and a category */
const CUT = { role: 'Editor / Colorist', category: 'human' as const };
const GRADED = { role: 'Colorist', category: 'human' as const }; // (stands on COLORIST only, never on EDITOR)
const ONLY_CUT = { role: 'Editor / Sound Designer', category: 'human' as const }; // (stands on EDITOR only)
const MADE = { role: 'AI Lead / Editor', category: 'machine' as const };
const DIRECTED = { role: 'Director', category: 'human' as const }; // (only the archived tab's: no shown tab holds it)

describe('the way back from a film', () => {
  it('leads to the tab the visitor came from, whatever the film, from each address WORK may stand at', () => {
    for (const path of ['/', '/index.html', '/works.html'])
      for (const tab of CHANNELS.map((c) => c.key))
        for (const film of [CUT, GRADED, MADE])
          expect(wayBack(`${HERE}${path}?view=list&ch=${tab}&stats=1`, HERE, film), `${path} ${tab} ${film.role}`)
            .toBe(tab === 'human' ? '/works.html' : `/works.html?ch=${tab}`);
  });

  it('leads back to the tab WORK opens on from a WORK address that names no other, an AI film too', () => {
    for (const path of ['/', '/index.html', '/works.html'])
      for (const query of ['', '?view=list', '?ch=', '?ch=human', '?ch=nothing', '?ch=toString', '?ch=filmmaker', '?ch=director'])
        for (const film of [CUT, GRADED, MADE])
          expect(wayBack(`${HERE}${path}${query}`, HERE, film), `${path}${query} ${film.role}`).toBe('/works.html');
  });

  it('reads the older names of a tab as WORK does', () => {
    for (const film of [CUT, GRADED, MADE]) {
      expect(wayBack(`${HERE}/works.html?ch=ai`, HERE, film)).toBe('/works.html?ch=machine');
      expect(wayBack(`${HERE}/?ch=colorist`, HERE, film)).toBe('/works.html');
    }
  });

  it('from anywhere else: AI leads to AI, any other film to the tab WORK opens on, or else to the first shown tab that holds it', () => {
    for (const from of [
      '', 'not an address', `${HERE}/about.html?ch=editor`,
      `${HERE}/project.html?p=x&ch=editor`, 'https://elsewhere.test/works.html?ch=editor', 'https://elsewhere.test/?ch=machine', 'http://site.test/works.html?ch=editor',
    ]) {
      expect(wayBack(from, HERE, MADE), from).toBe('/works.html?ch=machine'); // (though an Editor film too)
      expect(wayBack(from, HERE, CUT), from).toBe('/works.html'); // (EDITOR stands first in the tabs' order, but the site opens on COLORIST)
      expect(wayBack(from, HERE, ONLY_CUT), from).toBe('/works.html?ch=editor');
      expect(wayBack(from, HERE, GRADED), from).toBe('/works.html');
      expect(wayBack(from, HERE, DIRECTED), from).toBe('/works.html');
    }
  });

  it('every film on the site is led to a tab that holds it', () => {
    const films = parseProjects(parseJson(readFileSync('public/content/projects.json', 'utf8'), 'projects.json'));
    for (const film of films) {
      const tab = channelNamed(new URL(wayBack('', HERE, film), HERE).searchParams.get('ch') ?? '');
      expect(channelsOf(film), film.slug).toContain(tab);
    }
  });

  it('both links of a film page take it', () => {
    const page = readFileSync('src/pages/project.ts', 'utf8');
    expect(page).toContain("const back = wayBack(document.referrer, location.origin, p);");
    expect(page).toContain("document.querySelector('.p-up')?.setAttribute('href', back);");
    expect(page).toContain('<a class="p-back" href="${back}" data-internal');
  });
});
