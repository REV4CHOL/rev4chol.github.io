import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// A CLICK THE HOUSE DOES NOT TAKE (found by the review of 2026-12-08: Ctrl+click on the header's WORK wiped the page
// and went to WORK in the same tab, and no new tab opened). Every internal link (`a[data-internal]`: the header, THE
// LIST's rows, the phone strip's panes, NEXT FILM, BACK TO ALL FILMS, the swipe cue) goes through one listener in
// lib/transitions.ts. The wipe takes only a plain press of the main button. Ctrl or Cmd (a new tab), Shift (a new
// window), Alt, any other button and a click an earlier listener already cancelled are left to the browser, or to
// that listener. The listener runs here for real against a stand-in page; gsap, the sound and the music are stubs.

const h = vi.hoisted(() => ({ clicks: 0, whooshes: 0, leaves: 0 }));

type Vars = { onComplete?: () => void };
vi.mock('gsap', () => ({
  // (a tween ends at once, so a wipe that started has already sent the page on by the time the press returns)
  default: {
    set: () => {},
    to: (_targets: unknown, vars: Vars) => vars.onComplete?.(),
    fromTo: (_targets: unknown, _from: unknown, vars: Vars) => vars.onComplete?.(),
    killTweensOf: () => {},
  },
}));
vi.mock('../src/lib/env', () => ({ reducedMotion: () => false }));
vi.mock('../src/lib/music', () => ({ music: { leave: () => { h.leaves++; } } }));
vi.mock('../src/lib/sound', () => ({ sound: { click: () => { h.clicks++; }, whoosh: () => { h.whooshes++; } } }));

type Listener = (e: unknown) => void;
let listeners: Record<string, Listener[]>;
let made = 0; // (elements the page made: the wipe's, when one starts)
const here = { href: '/contact.html', pathname: '/contact.html' };

beforeEach(() => {
  h.clicks = 0;
  h.whooshes = 0;
  h.leaves = 0;
  listeners = {};
  made = 0;
  here.href = '/contact.html';
  here.pathname = '/contact.html';
  vi.stubGlobal('document', {
    hidden: false,
    body: { append: () => {} },
    createElement: () => { made++; return { id: '', className: '', style: {}, append: () => {}, querySelectorAll: () => [] }; },
    addEventListener: (type: string, f: Listener) => { (listeners[type] ??= []).push(f); },
  });
  // (the 4 s failsafe is never run: a timer left behind would fire after the stand-ins are gone)
  vi.stubGlobal('window', { addEventListener: () => {}, setTimeout: () => 0 });
  vi.stubGlobal('location', here);
  vi.stubGlobal('fetch', () => Promise.resolve());
  vi.resetModules(); // (the module latches `leaving` once a wipe starts: every case gets a fresh one)
});
afterEach(() => { vi.unstubAllGlobals(); });

interface Press { button?: number; ctrlKey?: boolean; metaKey?: boolean; shiftKey?: boolean; altKey?: boolean; defaultPrevented?: boolean }

/** One click on an internal link (to WORK unless told), handed to the page's own listener as the browser would hand it over. */
async function press(init: Press = {}, href = '/works.html'): Promise<{ cancels: number; prevented: boolean }> {
  const { initTransitions } = await import('../src/lib/transitions');
  initTransitions();
  const link = { getAttribute: (name: string) => (name === 'href' ? href : null) };
  let cancels = 0;
  const e = {
    type: 'click',
    target: { closest: (sel: string) => (sel === 'a[data-internal]' ? link : null) },
    button: 0,
    ctrlKey: false,
    metaKey: false,
    shiftKey: false,
    altKey: false,
    defaultPrevented: false,
    ...init,
    preventDefault() { cancels++; this.defaultPrevented = true; },
  };
  expect(listeners.click?.length).toBe(1);
  for (const f of listeners.click ?? []) f(e);
  return { cancels, prevented: e.defaultPrevented };
}

describe('an internal link: the house wipe takes only a plain press', () => {
  it('a plain press of the main button, or a tap (the strip, THE LIST, NEXT FILM, the header): the click is the page\'s, the wipe runs and the page goes', async () => {
    const r = await press();
    expect(r.cancels).toBe(1);
    expect(h.clicks).toBe(1);
    expect(h.whooshes).toBe(1);
    expect(h.leaves).toBe(1);
    expect(made).toBeGreaterThan(0);
    expect(here.href).toBe('/works.html');
  });

  it.each<[string, Press]>([
    ['Ctrl (a new tab on Windows and Linux)', { ctrlKey: true }],
    ['Cmd (a new tab on a Mac)', { metaKey: true }],
    ['Shift (a new window)', { shiftKey: true }],
    ['Alt (the browser\'s own way: a download in some)', { altKey: true }],
    ['Ctrl and Shift together (a new tab in front)', { ctrlKey: true, shiftKey: true }],
    ['the middle button (a browser that hands it over as a click)', { button: 1 }],
    ['the right button', { button: 2 }],
  ])('%s: the click is left to the browser, no wipe, no sound, this page stays', async (_name, init) => {
    const r = await press(init);
    expect(r.cancels).toBe(0);
    expect(r.prevented).toBe(false);
    expect(h.clicks).toBe(0);
    expect(h.whooshes).toBe(0);
    expect(h.leaves).toBe(0);
    expect(made).toBe(0);
    expect(here.href).toBe('/contact.html');
  });

  // (the strip's own cancel after a drag also stops the click, so it never reaches the house: works/reel-view.ts)
  it('a click an earlier listener already cancelled is that listener\'s: no wipe, no sound, this page stays', async () => {
    const r = await press({ defaultPrevented: true });
    expect(r.cancels).toBe(0);
    expect(h.clicks).toBe(0);
    expect(h.whooshes).toBe(0);
    expect(made).toBe(0);
    expect(here.href).toBe('/contact.html');
  });

  // THE PAGE ALREADY SHOWN (owner, 2026-12-23: WORK is the landing page): the wordmark leads to `/` and the header's
  // WORK to `/works.html`, the same page. Pressed there they reloaded it through the loading screen.
  it.each([['/', '/works.html'], ['/index.html', '/works.html'], ['/works.html', '/'], ['/', '/'], ['/about.html', '/about.html']])(
    'on %s a press on a link to %s stays: the click is taken, no reload, no wipe, no sound', async (pathname, href) => {
      here.href = here.pathname = pathname;
      const r = await press({}, href);
      expect(r.cancels).toBe(1);
      expect(h.clicks).toBe(0);
      expect(h.whooshes).toBe(0);
      expect(h.leaves).toBe(0);
      expect(made).toBe(0);
      expect(here.href).toBe(pathname);
    });

  it('and Ctrl on it still opens the page in a new tab (left to the browser)', async () => {
    here.href = here.pathname = '/';
    expect((await press({ ctrlKey: true })).cancels).toBe(0);
  });

  it('on WORK a film link goes, and on a film page the next film does', async () => {
    here.href = here.pathname = '/';
    await press({}, '/project.html?p=katara');
    expect(here.href).toBe('/project.html?p=katara');
  });

  it('a click that is not on an internal link is never the house\'s', async () => {
    const { initTransitions } = await import('../src/lib/transitions');
    initTransitions();
    let cancels = 0;
    for (const f of listeners.click ?? []) f({ target: { closest: () => null }, button: 0, ctrlKey: false, metaKey: false, shiftKey: false, altKey: false, defaultPrevented: false, preventDefault: () => { cancels++; } });
    expect(cancels).toBe(0);
    expect(h.clicks).toBe(0);
    expect(here.href).toBe('/contact.html');
  });
});
