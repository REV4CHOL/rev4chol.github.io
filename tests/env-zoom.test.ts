import { afterEach, describe, expect, it, vi } from 'vitest';
import { dprCap, finePointer, isMobile, liveVideoCap } from '../src/lib/env';
import { armPosterLock, POSTER_W } from '../src/lib/poster-lock';
import { ownLoopCap, quality, resolutionFor, videoCapFor } from '../src/lib/quality';
import { NARROW_CLASS, narrowFloor } from '../src/lib/window-fit';

// BROWSER ZOOM NEVER MAKES A WIDE PC WINDOW A PHONE. `isMobile()` gives a page the phone's and the tablet's budget:
// WORK's own loops (world.ts), the canvases' resolution on HOME and WORK (dprCap), STORY's phone city (city3d.ts). It
// read the page's own width (`max-width: 820px`), which browser zoom shrinks, so a maximised 1366 laptop at 175 % took
// that budget while the poster lock still showed it the desktop's page (lib/poster-lock.ts: browser zoom changes
// nothing in a wide window; a zoomed-in desktop is not a phone). Now a fine pointer's window is judged as the lock
// judges it, by the window and never by the page's width or the pixel ratio (lib/window-fit.ts). A narrow window
// (owner, 2026-11-25, of how it zooms: "Zoom like any website"), a tablet and a phone answer exactly as before.

const PAGE_QUERY = '(max-width: 820px), (pointer: coarse)';
type Pointer = 'fine' | 'coarse';

/** A media query as Chrome answers it, for the features these pages ask about: a comma is "or", `and` is "and". Any
 *  other feature throws, so a changed query is never answered by accident. */
function answer(query: string, page: number, pointer: Pointer): boolean {
  return query.split(',').some((part) => part.trim().split(/\s+and\s+/).every((raw) => {
    const f = raw.trim();
    const width = /^\((max|min)-width:\s*(\d+(?:\.\d+)?)px\)$/.exec(f);
    if (width) return width[1] === 'max' ? page <= Number(width[2]) : page >= Number(width[2]);
    const point = /^\(pointer:\s*(fine|coarse|none)\)$/.exec(f);
    if (point) return point[1] === pointer;
    throw new Error(`the stand-in cannot answer ${f}`);
  }));
}

/** A stand-in Chrome window on a screen `screen` px wide. The window is `outer` px wide (`outerWidth`, in the screen's
 *  own pixels); the page inside it is `page` px at 100 % (the window's own width unless docked tools take a part of
 *  it). Browser zoom divides the page's width and multiplies the pixel ratio; the window and the screen stay where
 *  they are, as in Chrome and Edge. Nothing is written on <html> unless the lock is armed. */
function chrome(o: { outer: number; screen: number; zoom?: number; dpr?: number; page?: number; pointer?: Pointer; search?: string }) {
  const s = { outer: o.outer, page: o.page ?? o.outer, zoom: o.zoom ?? 1 };
  const pointer = o.pointer ?? 'fine';
  const view = () => s.page / s.zoom;
  const classes = new Set<string>();
  const win = {
    get outerWidth() { return s.outer; },
    get innerWidth() { return view(); },
    get devicePixelRatio() { return (o.dpr ?? 1) * s.zoom; },
    screen: { width: o.screen },
    matchMedia: (q: string) => ({ matches: answer(q, view(), pointer) }),
    addEventListener: () => {},
    dispatchEvent: () => true,
  };
  vi.stubGlobal('window', win);
  vi.stubGlobal('location', { search: o.search ?? '' });
  vi.stubGlobal('document', {
    documentElement: {
      get clientWidth() { return Math.floor(view()); },
      classList: { contains: (c: string) => classes.has(c), add: (c: string) => { classes.add(c); }, remove: (c: string) => { classes.delete(c); } },
    },
    body: { style: { setProperty: () => {}, removeProperty: () => {}, getPropertyValue: () => '' } },
    querySelectorAll: () => [],
    addEventListener: () => {},
    hidden: false,
  });
  return {
    classes,
    /** the page's own answer: what `isMobile()` said for every window before 2026-12-08 */
    page: () => answer(PAGE_QUERY, view(), pointer),
    /** the window is resized by the visitor at the same zoom; the page follows the window */
    resize: (outer: number) => { s.outer = outer; s.page = outer; },
  };
}
afterEach(() => { vi.unstubAllGlobals(); });

const ZOOMS = [0.5, 0.67, 0.75, 0.8, 0.9, 1, 1.1, 1.25, 1.5, 1.75, 2, 2.5, 3, 4, 5];
const SCREENS = [1280, 1366, 1440, 1536, 1920, 2560, 3840];
const floorOf = (screen: number) => narrowFloor(screen, POSTER_W);
const pct = (z: number) => `${Math.round(z * 100)} %`;

describe('what changes: a wide PC window keeps the desktop budget at every browser zoom', () => {
  it('a maximised 1366 laptop at 175 % and at 200 %: its page is under 820 px, and it is no phone', () => {
    for (const zoom of [1.75, 2]) {
      const w = chrome({ outer: 1366, screen: 1366, zoom });
      expect(w.page(), `${pct(zoom)}: the page's own width`).toBe(true);
      expect(isMobile(), pct(zoom)).toBe(false);
    }
  });

  it("what the callers take from it at 1366 x 175 %: a desktop's loops and the zoomed page's own pixel ratio", () => {
    chrome({ outer: 1366, screen: 1366, zoom: 1.75 });
    expect(quality.tier()).toBe(2); // (FULL: the governor before its start, as in every test in node)
    // the floor's own loops (playback.ts's default policy): a desktop's whole chapter, not a tablet's handful
    expect(liveVideoCap()).toBe(videoCapFor(2, false));
    expect(liveVideoCap()).toBeGreaterThan(videoCapFor(2, true));
    // HOME's and WORK's canvas: the same device pixels as at 100 % (781 CSS px x 1.75 = the screen's 1366)
    expect(dprCap()).toBe(1.75);
    // world.ts asks the floor's cap this way; BALANCED follows the same answer
    expect(ownLoopCap('own', 1, isMobile())).toBe(videoCapFor(1, false));
    expect(resolutionFor(1, window.devicePixelRatio, isMobile())).toBe(1.5);
  });

  it('1280 at 175 %, 1440 and 1536 at 200 %, 1920 at 250 %: no phone', () => {
    for (const [screen, zoom] of [[1280, 1.75], [1440, 2], [1536, 2], [1920, 2.5]]) {
      const w = chrome({ outer: screen, screen, zoom });
      expect(w.page(), `${screen} at ${pct(zoom)}: the page's own width`).toBe(true);
      expect(isMobile(), `${screen} at ${pct(zoom)}`).toBe(false);
    }
  });

  it('every wide window from 1280 to 3840, maximised or at the floor, at every zoom from 50 % to 500 %', () => {
    const wrong: string[] = [];
    let underPage = 0;
    for (const screen of SCREENS) {
      for (const outer of [Math.ceil(floorOf(screen)), Math.round((floorOf(screen) + screen) / 2), screen]) {
        for (const zoom of ZOOMS) {
          const w = chrome({ outer, screen, zoom });
          if (w.page()) underPage++;
          if (isMobile()) wrong.push(`${outer} on ${screen} at ${pct(zoom)}`);
        }
      }
    }
    expect(underPage, 'the grid reaches the zooms where the page itself is under 820 px').toBeGreaterThan(30);
    expect(wrong).toEqual([]);
  });

  it('docked developer tools narrow the page, not the window: the lock keeps the poster, and the desktop budget stays', () => {
    const w = chrome({ outer: 1920, screen: 1920, page: 700 });
    expect(w.page()).toBe(true);
    expect(isMobile()).toBe(false);
  });

  it('`?win=poster` pins the poster, and with it the desktop budget', () => {
    chrome({ outer: 800, screen: 1920, search: '?win=poster' });
    expect(isMobile()).toBe(false);
  });
});

describe('what does not change: a narrow window, a tablet and a phone answer exactly as before', () => {
  it("a narrow PC window takes the page's own answer at every zoom: it zooms like any website", () => {
    // on a 1920 screen the floor is 1440
    chrome({ outer: 800, screen: 1920 });
    expect(isMobile(), '800 at 100 %').toBe(true);
    chrome({ outer: 1000, screen: 1920 });
    expect(isMobile(), '1000 at 100 %').toBe(false);
    chrome({ outer: 1000, screen: 1920, zoom: 1.5 });
    expect(isMobile(), '1000 at 150 %').toBe(true);
    const wrong: string[] = [];
    for (const screen of SCREENS) {
      for (let outer = 400; outer < floorOf(screen); outer += 40) {
        for (const zoom of ZOOMS) {
          const w = chrome({ outer, screen, zoom });
          if (isMobile() !== w.page()) wrong.push(`${outer} on ${screen} at ${pct(zoom)}`);
        }
      }
    }
    expect(wrong).toEqual([]);
  });

  it('a touch screen is a phone or a tablet, whatever its window reports and whatever the address pins', () => {
    for (const [width, dpr] of [[390, 3], [375, 2], [800, 2], [1024, 2], [1180, 2], [1280, 1.5], [1366, 2]]) {
      for (const outer of [width, 0]) {
        for (const search of ['', '?win=poster', '?win=narrow']) {
          chrome({ outer, screen: width, page: width, dpr, pointer: 'coarse', search });
          expect(isMobile(), `${width} (window ${outer}) ${search}`).toBe(true);
        }
      }
    }
  });

  it("`?win=narrow` keeps the page's own answer, as a narrow window does", () => {
    chrome({ outer: 1366, screen: 1366, zoom: 1.75, search: '?win=narrow' });
    expect(isMobile()).toBe(true);
    chrome({ outer: 1920, screen: 1920, search: '?win=narrow' });
    expect(isMobile()).toBe(false);
  });

  it("a window that reports no width cannot be judged: the page's own answer stands", () => {
    chrome({ outer: 0, screen: 1920, page: 700 });
    expect(isMobile()).toBe(true);
    chrome({ outer: 0, screen: 1920, page: 1000 });
    expect(isMobile()).toBe(false);
  });
});

describe("one stateless rule, and it is the lock's own", () => {
  it("a window the lock keeps on the poster is never a phone; a window it lets go keeps the page's own answer", () => {
    const wrong: string[] = [];
    let wideUnderPage = 0;
    for (const screen of SCREENS) {
      for (let outer = 400; outer <= screen; outer += 40) {
        for (const share of [1, 0.6]) { // the page is the window's, or docked tools take 40 % of it
          for (const zoom of ZOOMS) {
            const w = chrome({ outer, screen, zoom, page: Math.round(outer * share) });
            armPosterLock({ narrow: true });
            const narrow = w.classes.has(NARROW_CLASS);
            if (!narrow && w.page()) wideUnderPage++;
            const want = narrow ? w.page() : false;
            if (isMobile() !== want) wrong.push(`${outer} (page ${Math.round(outer * share)}) on ${screen} at ${pct(zoom)}`);
          }
        }
      }
    }
    expect(wideUnderPage, 'the grid reaches wide windows whose page is under 820 px').toBeGreaterThan(100);
    expect(wrong).toEqual([]);
  });

  it('read afresh at every call, with nothing written anywhere: the window decides, not a class and not the lock', () => {
    const w = chrome({ outer: 1920, screen: 1920, zoom: 2.5 });
    expect(isMobile(), 'wide at 250 %').toBe(false);
    w.resize(800); // snapped to a narrow window at the same zoom: its page is 320 px, and the lock has not refitted
    expect(isMobile(), 'narrow at 250 %').toBe(true);
    w.resize(1920);
    expect(isMobile(), 'wide again').toBe(false);
    expect(w.classes.size, 'nothing on <html>').toBe(0);
  });
});

describe('a media query is asked for once', () => {
  it("the browser's own is kept and still answers for the page as it is now; another matchMedia is heard at once", () => {
    let made = 0, coarse = false;
    class Query { get matches(): boolean { return coarse; } }
    vi.stubGlobal('MediaQueryList', Query);
    vi.stubGlobal('window', { matchMedia: () => { made++; return new Query(); } });
    expect([finePointer(), finePointer(), finePointer()]).toEqual([false, false, false]);
    expect(made).toBe(1);
    coarse = true;
    expect(finePointer()).toBe(true);
    expect(made).toBe(1);
    vi.stubGlobal('window', { matchMedia: () => ({ matches: false }) });
    expect(finePointer()).toBe(false);
  });
  it("a stand-in's answer, which may be that moment's alone, is never kept", () => {
    let fine = true;
    vi.stubGlobal('window', { matchMedia: () => ({ matches: fine }) });
    expect(finePointer()).toBe(true);
    fine = false;
    expect(finePointer()).toBe(false);
  });
});
