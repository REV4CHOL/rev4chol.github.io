import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { SiteContent } from '../src/lib/content';
import { mountShell, type PageKey } from '../src/shell/shell';

// THE HEADER SAID WHICH PAGE WAS OPEN ONLY TO THE EYE (the quality-of-life round's keyboard check, headless): the
// current page's link was lit and marked by its class alone, so a screen reader in the 'Main' navigation heard plain
// links. The lit link now says it is the current page. A film page lights WORK, which is not the page itself
// but the part of the site it belongs to, so WORK says it is current without claiming to be the page.

vi.mock('../src/lib/quality', () => ({ quality: { start: () => {} } }));
vi.mock('../src/lib/music', () => ({ music: { gesture: () => {} } }));
vi.mock('../src/lib/sound', () => ({ sound: { init: () => {}, hover: () => {} } }));
vi.mock('../src/lib/readout', () => ({ statsWanted: () => false }));
vi.mock('../src/lib/transitions', () => ({ initTransitions: () => {} }));
vi.mock('../src/shell/cursor', () => ({ initCursor: () => {} }));
vi.mock('../src/shell/grain', () => ({ mountAtmosphere: () => {} }));
vi.mock('../src/shell/hud', () => ({ mountHud: () => ({ setCoords: () => {}, setCount: () => {} }) }));

/** A stand-in element: what the shell sets on the header and its links. */
class El {
  attrs = new Map<string, string>();
  children: El[] = [];
  dataset: Record<string, string> = {};
  style = { setProperty: () => {} };
  href = '';
  textContent = '';
  innerHTML = '';
  className = '';
  private classes = new Set<string>();
  constructor(public tag: string) {}
  readonly classList = {
    add: (c: string) => { this.classes.add(c); },
    contains: (c: string) => this.classes.has(c),
    toggle: (c: string, on?: boolean) => { const want = on ?? !this.classes.has(c); if (want) this.classes.add(c); else this.classes.delete(c); return want; },
  };
  setAttribute(k: string, v: string): void { this.attrs.set(k, String(v)); }
  getAttribute(k: string): string | null { return this.attrs.get(k) ?? null; }
  append(...els: El[]): void { this.children.push(...els); }
  prepend(...els: El[]): void { this.children.unshift(...els); }
  all(): El[] { return this.children.flatMap((c) => [c, ...c.all()]); }
}

const NAV = [
  { label: 'WORK', href: '/works.html' },
  { label: 'ABOUT', href: '/about.html' },
  { label: 'CONTACT', href: '/contact.html' },
  { label: 'STORY', href: '/story.html' },
];
const site = { name: 'REVACHOL', nav: NAV } as unknown as SiteContent;

let body: El;
beforeEach(() => {
  body = new El('body');
  vi.stubGlobal('document', { createElement: (t: string) => new El(t), body, documentElement: new El('html'), addEventListener: () => {} });
  vi.stubGlobal('window', { addEventListener: () => {}, scrollY: 0 });
  vi.stubGlobal('location', { search: '' });
});
afterEach(() => { vi.unstubAllGlobals(); });

/** The header's menu links, as the shell mounted them for a page: each one's words and what it says of the page. */
function menuOn(page: PageKey): { label: string; current: string | null; lit: boolean }[] {
  mountShell(site, page);
  const nav = body.all().find((e) => e.tag === 'nav')!;
  expect(nav.getAttribute('aria-label')).toBe('Main');
  return nav.children.map((a) => ({ label: a.textContent, current: a.getAttribute('aria-current'), lit: a.classList.contains('is-active') }));
}

describe("the header's menu says which page is open, to a screen reader too", () => {
  for (const [page, label] of [['work', 'WORK'], ['about', 'ABOUT'], ['contact', 'CONTACT'], ['story', 'STORY']] as const) {
    it(`${label}: its own link is the current page, and no other link says so`, () => {
      const menu = menuOn(page);
      expect(menu.filter((m) => m.current !== null)).toEqual([{ label, current: 'page', lit: true }]);
    });
  }

  it('a film page: WORK is current as the part of the site it belongs to, not as the page itself', () => {
    const menu = menuOn('project');
    expect(menu.filter((m) => m.current !== null)).toEqual([{ label: 'WORK', current: 'true', lit: true }]);
  });

  // (the old homepage rests at an address of its own, in no menu, since 2026-12-23)
  for (const page of ['lost', 'home'] as const) {
    it(`${page === 'lost' ? 'the site\'s "not found" page' : 'the old homepage'}: nothing is lit and no link says it is current`, () => {
      const menu = menuOn(page);
      expect(menu).toHaveLength(4);
      expect(menu.every((m) => m.current === null && !m.lit)).toBe(true);
    });
  }

  it('the wordmark leads to the site itself, which is WORK', () => {
    mountShell(site, 'about');
    expect(body.all().find((e) => e.className === 'brand')!.href).toBe('/');
  });
});
