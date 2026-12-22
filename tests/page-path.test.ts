import { describe, expect, it } from 'vitest';
import { pageOf, samePage } from '../src/lib/page-path';

// WORK answers at three addresses since it became the landing page (owner, 2026-12-23): `/`, `/index.html` and
// `/works.html`. The glide's chain and the header's links read them as one page.

describe('pageOf: one name for a page, whichever address it was opened by', () => {
  it('the bare address and index.html are WORK', () => {
    for (const p of ['/', '', '/index.html', '/works.html']) expect(pageOf(p), `"${p}"`).toBe('/works.html');
  });
  it('every other page is itself', () => {
    for (const p of ['/about.html', '/project.html', '/home.html', '/nope']) expect(pageOf(p)).toBe(p);
  });
});

describe('samePage: does this link lead to the page already shown?', () => {
  it("WORK's three addresses lead to each other", () => {
    const three = ['/', '/index.html', '/works.html'];
    for (const href of three) for (const at of three) expect(samePage(href, at), `${href} at ${at}`).toBe(true);
  });
  it('a page and its own link', () => {
    expect(samePage('/about.html', '/about.html')).toBe(true);
    expect(samePage('/about.html', '/')).toBe(false);
    expect(samePage('/', '/project.html')).toBe(false);
    expect(samePage('/', '/an/unknown/address')).toBe(false); // (the not-found page's way on)
  });
  it('a link with a query or a mark asks for something of its own: never the same page', () => {
    expect(samePage('/works.html?ch=machine', '/')).toBe(false);
    expect(samePage('/project.html?p=katara', '/project.html')).toBe(false); // (the next film)
    expect(samePage('/works.html#x', '/works.html')).toBe(false);
  });
});
