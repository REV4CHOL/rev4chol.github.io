import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { armGlideNav, navNeighbors } from '../src/lib/swipe-nav';
import { NAV, stubPage, wheel, type GlidePage } from './glide-dom';

// THE GLIDE'S RESCUE (the review's scan, 2026-12-23). A swipe slides the page 108vh away and asks for the next one. If
// that load stalls or is stopped, this page is still the one open: it stood black, its header gone with it and every
// swipe dead, until a reload. The tap's wipe has always undone itself after 4 s (lib/transitions.ts); the glide now
// does the same, and like the wipe a page hidden at that moment starts a full new 4 s when it shows.

vi.mock('../src/lib/env', () => ({ finePointer: () => true, reducedMotion: () => false }));
vi.mock('../src/lib/music', () => ({ music: { leave: () => {} } }));
vi.mock('../src/lib/sound', () => ({ sound: { whoosh: () => {} } }));
vi.mock('../src/lib/transitions', () => ({ leaveTo: () => {} }));

beforeEach(() => { vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'] }); });
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

function armed(): GlidePage {
  const page = stubPage('/about.html');
  armGlideNav(navNeighbors(NAV, '/about.html'));
  vi.advanceTimersByTime(5000); // (a wheel within 450 ms of the page moving is not counted)
  return page;
}
/** Three notches at once: the third commits, so the 4 s run from here. */
const leave = (page: GlidePage) => { for (let i = 0; i < 3; i++) wheel(page, 120); };
const away = (page: GlidePage) => page.glide().committed() && page.body.style.transform === 'translateY(-108vh)';
const inPlace = (page: GlidePage) =>
  !page.glide().committed() && page.body.style.transform === '' && page.body.style.transition === '' &&
  page.body.style.willChange === '' && page.panel().style.opacity === '0' &&
  !page.panel().classList.contains('on') && !page.panel().classList.contains('commit');

describe('a glide to a page that never loads', () => {
  it('puts the page back after 4 s, at once and not sliding, and the glide goes on again', () => {
    const page = armed();
    leave(page);
    vi.advanceTimersByTime(3999);
    expect(page.location.href).toBe('/contact.html'); // (asked for; it did not come)
    expect(away(page)).toBe(true);
    const from = page.body.writes.length;
    vi.advanceTimersByTime(1);
    expect(inPlace(page)).toBe(true);
    expect(page.body.writes.slice(from).find((w) => w.key === 'transform')?.transition).toBe('');
    vi.advanceTimersByTime(1000);
    leave(page);
    expect(away(page)).toBe(true);
    vi.advanceTimersByTime(4000);
    expect(inPlace(page)).toBe(true);
  });

  it('hidden at 4 s: waits for the page to show, then a full new 4 s', () => {
    const page = armed();
    leave(page);
    page.hide(true);
    vi.advanceTimersByTime(60_000);
    expect(away(page)).toBe(true);
    page.hide(false);
    vi.advanceTimersByTime(3999);
    expect(away(page)).toBe(true);
    vi.advanceTimersByTime(1);
    expect(inPlace(page)).toBe(true);
  });

  it('hidden and shown again before the 4 s are out: one rescue, at its own time', () => {
    const page = armed();
    leave(page);
    vi.advanceTimersByTime(1000);
    page.hide(true);
    page.hide(false);
    vi.advanceTimersByTime(3000);
    expect(inPlace(page)).toBe(true);
    expect(vi.getTimerCount()).toBe(0);
  });
});

describe('a glide whose page does load', () => {
  it('takes the pending rescue with it, so it never fires in a page kept for Back', () => {
    const page = armed();
    leave(page);
    vi.advanceTimersByTime(300);
    page.window('pagehide', {});
    expect(vi.getTimerCount()).toBe(0);
    vi.advanceTimersByTime(60_000);
    expect(away(page)).toBe(true);
  });

  it('and its wait for a hidden page to show', () => {
    const page = armed();
    leave(page);
    page.hide(true);
    vi.advanceTimersByTime(4000);
    page.window('pagehide', {});
    page.hide(false);
    expect(vi.getTimerCount()).toBe(0);
    expect(away(page)).toBe(true);
  });

  it("Back, then a new glide: the first glide's timer does not cut the second short", () => {
    const page = armed();
    leave(page);
    vi.advanceTimersByTime(3000);
    page.window('pageshow', { persisted: true }); // (no pagehide heard: the reset alone must clear it)
    expect(inPlace(page)).toBe(true);
    leave(page);
    vi.advanceTimersByTime(3999);
    expect(away(page)).toBe(true);
    vi.advanceTimersByTime(1);
    expect(inPlace(page)).toBe(true);
  });
});
