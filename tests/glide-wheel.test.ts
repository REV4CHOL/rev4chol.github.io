import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { armGlideNav, navNeighbors, scrollEdge } from '../src/lib/swipe-nav';
import { NAV, stubPage, wheel, type GlidePage } from './glide-dom';

// A ZOOM NEVER TURNS THE PAGE (found by the 2026-12-08 round's check, not asked for). The wheel's glide is the owner's
// design ("scroll down to each section, on to the next"): a few notches past a page's end slide on to the next page.
// It counted a wheel with Ctrl held as well, which is the browser's own zoom, and a trackpad's pinch, which Chrome,
// Edge and Firefox hand to the page as Ctrl-held wheels: three Ctrl notches on the homepage went to WORK, and zooming
// in at the top of ABOUT or CONTACT went back a page. In a narrow PC window the owner chose "Zoom like any website".
// A plain wheel goes on exactly as before.

vi.mock('../src/lib/env', () => ({ finePointer: () => true, reducedMotion: () => false }));
vi.mock('../src/lib/music', () => ({ music: { leave: () => {} } }));
vi.mock('../src/lib/sound', () => ({ sound: { whoosh: () => {} } }));
vi.mock('../src/lib/transitions', () => ({ leaveTo: () => {} }));

beforeEach(() => { vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'] }); });
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

/** A page with the glide armed as its entry arms it (ABOUT with its scroll-end check), at rest and at its top. */
function armed(path: string, scrolls = false): GlidePage {
  const page = stubPage(path, { scrollTop: 0, scrollHeight: scrolls ? 2600 : 900 });
  armGlideNav({
    ...navNeighbors(NAV, path),
    ...(scrolls ? { allow: (dir: 1 | -1) => scrollEdge(dir, page.scroller.scrollTop, 900, page.scroller.scrollHeight) } : {}),
  });
  vi.advanceTimersByTime(5000); // (a wheel within 450 ms of the page moving is not counted)
  return page;
}

/** Wheels `gap` ms apart, then time for a leave to land (the slide navigates at 250 ms). */
function wheels(page: GlidePage, steps: number[], ctrlKey: boolean, gap = 100): void {
  for (const d of steps) {
    wheel(page, d, ctrlKey);
    vi.advanceTimersByTime(gap);
  }
  vi.advanceTimersByTime(300);
}

function expectStays(page: GlidePage, path: string): void {
  expect(page.glide().committed()).toBe(false);
  expect(page.location.href).toBe(path);
}

describe('a wheel with Ctrl held is a zoom, never a page turn', () => {
  it('a page that fits its screen: three Ctrl notches stay (they went on to the next page on the third)', () => {
    const page = armed('/about.html');
    wheels(page, [120, 120, 120], true);
    expectStays(page, '/about.html');
  });

  it("a page that fits its screen: zooming out notch by notch stays (Windows' notch at 100 %, 90 %, 80 % and 75 % zoom)", () => {
    const page = armed('/about.html');
    wheels(page, [100, 111.1, 125, 133.3], true);
    expectStays(page, '/about.html');
  });

  it('a page that fits its screen: a trackpad pinch out stays, three pinches running (Chrome: steps adding up to -100 ln(scale))', () => {
    const page = armed('/about.html');
    const pinch = Array.from({ length: 20 }, () => (-100 * Math.log(0.25)) / 20); // one pinch to a quarter: 139 in all
    for (let i = 0; i < 3; i++) wheels(page, pinch, true, 16);
    expectStays(page, '/about.html');
  });

  it('ABOUT at its top: zooming in stays (it went back to WORK)', () => {
    const page = armed('/about.html', true);
    wheels(page, [-100, -90.9, -80, -66.7, -57.1], true);
    expectStays(page, '/about.html');
  });

  it('a zoom between notches ends the scroll counted before it: the plain notch after it starts a fresh count', () => {
    // (all four 100 ms apart, inside one gesture's 700 ms: two plain notches, a Ctrl notch, a plain notch. Were the
    // zoom only passed over, the last notch would finish the count begun before it and leave the page)
    const page = armed('/about.html');
    for (const ctrl of [false, false, true, false]) {
      wheel(page, 120, ctrl);
      vi.advanceTimersByTime(100);
    }
    vi.advanceTimersByTime(300);
    expectStays(page, '/about.html');
  });
});

describe("the owner's wheel is as it was", () => {
  it('a page that fits its screen: three plain notches go on to the next page', () => {
    const page = armed('/about.html');
    wheels(page, [120, 120, 120], false);
    expect(page.glide().committed()).toBe(true);
    expect(page.location.href).toBe('/contact.html');
  });

  it('ABOUT at its top: three plain notches up go back to WORK', () => {
    const page = armed('/about.html', true);
    wheels(page, [-120, -120, -120], false);
    expect(page.glide().committed()).toBe(true);
    expect(page.location.href).toBe('/works.html');
  });
});
