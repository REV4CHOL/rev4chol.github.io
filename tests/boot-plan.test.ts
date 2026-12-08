import { describe, expect, it, vi } from 'vitest';
import { laterPage, type WayIn } from '../src/shell/boot-plan';

// Is this a later page of the visit (the loader passes in 250 ms, not 4 s)? The tab's note decides; only where the note
// cannot be read at all (site data blocked) does the way the page was reached decide. tests/boot-storage.test.ts runs
// the same through the loader itself.

const SITE = 'https://site.example';
const way = (w: Partial<WayIn>) => (): WayIn => ({ referrer: '', origin: SITE, type: 'navigate', ...w });
const blocked = (): never => { throw new DOMException('Access is denied for this document.', 'SecurityError'); };

describe('the tab\'s note decides wherever it can be read', () => {
  it('the note says later: a later page; the way in is not even read', () => {
    const w = vi.fn(way({ referrer: 'https://elsewhere.example/' }));
    expect(laterPage(() => '1', w)).toBe(true);
    expect(w).not.toHaveBeenCalled();
  });
  it('no note: the first page, whatever the way in (a new tab opened from a link of the site keeps the rule)', () => {
    const w = vi.fn(way({ referrer: `${SITE}/works.html`, type: 'reload' }));
    expect(laterPage(() => null, w)).toBe(false);
    expect(laterPage(() => 'junk', w)).toBe(false);
    expect(w).not.toHaveBeenCalled();
  });
});

describe('a note that cannot be read: the way in decides', () => {
  it('a page reached from another page of this site is a later page', () => {
    expect(laterPage(blocked, way({ referrer: `${SITE}/works.html` }))).toBe(true);
    expect(laterPage(blocked, way({ referrer: `${SITE}/` }))).toBe(true);
    expect(laterPage(blocked, way({ referrer: `${SITE}/project.html?p=katara#film`, type: '' }))).toBe(true);
  });
  it('a reload, a Back or a Forward is a later page', () => {
    expect(laterPage(blocked, way({ type: 'reload' }))).toBe(true);
    expect(laterPage(blocked, way({ type: 'back_forward', referrer: 'https://elsewhere.example/' }))).toBe(true);
  });
  it('a page opened from another site, typed in, or reached in a way the browser does not say is the first page', () => {
    expect(laterPage(blocked, way({ referrer: 'https://elsewhere.example/' }))).toBe(false);
    expect(laterPage(blocked, way({ referrer: '' }))).toBe(false);
    expect(laterPage(blocked, way({ referrer: '', type: '' }))).toBe(false);
    expect(laterPage(blocked, way({ referrer: '', type: 'prerender' }))).toBe(false);
  });
  it('the origin must be the site\'s whole: a look-alike host, another scheme or another port is elsewhere', () => {
    expect(laterPage(blocked, way({ referrer: 'https://site.example.elsewhere.example/' }))).toBe(false);
    expect(laterPage(blocked, way({ referrer: 'http://site.example/works.html' }))).toBe(false);
    expect(laterPage(blocked, way({ referrer: 'https://site.example:8443/works.html' }))).toBe(false);
  });
  it('a referrer that is not an address, or a way in that cannot be read, leaves the first page (as before)', () => {
    expect(laterPage(blocked, way({ referrer: 'not an address' }))).toBe(false);
    expect(laterPage(blocked, () => { throw new Error('no way to tell'); })).toBe(false);
  });
});
