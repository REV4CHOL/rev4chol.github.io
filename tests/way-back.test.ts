import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { wayBack } from '../src/project/way-back';
import { CHANNELS } from '../src/works/channels';

// The overnight audit, 2026-12-23 (audit-desk-02, audit-phone-02): ALL FILMS and BACK TO ALL FILMS on an AI film led to
// the first wall. They lead to the tab the visitor came from. EDITOR, the first tab (owner, 2026-12-23: "EDITOR first"),
// writes no `ch`, and an AI film can stand there too: a WORK address without a `ch` is EDITOR, whatever the film.
const HERE = 'https://site.test';

describe('the way back from a film', () => {
  it('leads to the tab the visitor came from, whatever the film, from each address WORK may stand at', () => {
    for (const path of ['/', '/index.html', '/works.html'])
      for (const tab of CHANNELS.map((c) => c.key))
        for (const category of ['human', 'machine'] as const)
          expect(wayBack(`${HERE}${path}?view=list&ch=${tab}&stats=1`, HERE, category), `${path} ${tab} ${category}`)
            .toBe(tab === 'editor' ? '/works.html' : `/works.html?ch=${tab}`);
  });

  it('leads back to the first tab from a WORK address that names no other, an AI film too', () => {
    for (const path of ['/', '/index.html', '/works.html'])
      for (const query of ['', '?view=list', '?ch=', '?ch=editor', '?ch=nothing', '?ch=toString', '?ch=filmmaker', '?ch=director'])
        for (const category of ['human', 'machine'] as const)
          expect(wayBack(`${HERE}${path}${query}`, HERE, category), `${path}${query} ${category}`).toBe('/works.html');
  });

  it('reads the older names of a tab as WORK does', () => {
    for (const category of ['human', 'machine'] as const) {
      expect(wayBack(`${HERE}/works.html?ch=ai`, HERE, category)).toBe('/works.html?ch=machine');
      expect(wayBack(`${HERE}/?ch=colorist`, HERE, category)).toBe('/works.html?ch=human');
    }
  });

  it('leads an AI film to AI, and any other to the first tab, when the visitor came from anywhere else', () => {
    for (const from of [
      '', 'not an address', `${HERE}/about.html?ch=editor`,
      `${HERE}/project.html?p=x&ch=editor`, 'https://elsewhere.test/works.html?ch=editor', 'https://elsewhere.test/?ch=machine', 'http://site.test/works.html?ch=editor',
    ]) {
      expect(wayBack(from, HERE, 'machine'), from).toBe('/works.html?ch=machine');
      expect(wayBack(from, HERE, 'human'), from).toBe('/works.html');
    }
  });

  it('both links of a film page take it', () => {
    const page = readFileSync('src/pages/project.ts', 'utf8');
    expect(page).toContain("const back = wayBack(document.referrer, location.origin, p.category);");
    expect(page).toContain("document.querySelector('.p-up')?.setAttribute('href', back);");
    expect(page).toContain('<a class="p-back" href="${back}" data-internal');
  });
});
