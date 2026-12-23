import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { BOOT_MAX_MS, HOLD_MS, WAIT_MS, bootStands, keepPlace, placeIn, restoreStep, shouldRestore, targetY, withPlace } from '../src/lib/keep-place';

// The review's walkthroughs, 2026-11-25: a film page scrolled to 2600 and reloaded came back at 961 (the synopsis and the
// top of the player), and ABOUT scrolled to 1600 came back at 1180 and stayed there. These pages build themselves from
// JSON after the load, so the browser puts the scroll back while the page is still short and clamps it. The page now
// keeps the visitor's place in its own history entry and puts it back itself once the page is tall enough.

describe("the visitor's place, kept in the history entry", () => {
  it('is written in plate px beside whatever the entry already holds, and read back', () => {
    const s = withPlace({ other: 1 }, 2600, 1);
    expect(s).toEqual({ other: 1, rvlPlace: { y: 2600 } });
    expect(placeIn(s)).toEqual({ y: 2600 });
  });

  it('under the poster lock the place is the plate place (the scroll divided by the zoom)', () => {
    expect(placeIn(withPlace(null, 1176, 0.98))).toEqual({ y: 1200 });
  });

  it('an entry with nothing usable holds no place', () => {
    for (const s of [null, undefined, 'x', 3, {}, { rvlPlace: null }, { rvlPlace: { y: 'a' } }, { rvlPlace: { y: -4 } }, { rvlPlace: { y: NaN } }]) {
      expect(placeIn(s)).toBeNull();
    }
  });

  it('the top of the page is no place to put back', () => {
    expect(placeIn(withPlace(null, 0, 1))).toBeNull();
  });
});

describe('when the place is put back', () => {
  const at = { y: 2600 };
  it('after a reload, and after Back or Forward to the page', () => {
    expect(shouldRestore('reload', '', at)).toBe(true);
    expect(shouldRestore('back_forward', '', at)).toBe(true);
  });

  it('never on a fresh visit (a link, the address typed), even to the same film', () => {
    expect(shouldRestore('navigate', '', at)).toBe(false);
    expect(shouldRestore('prerender', '', at)).toBe(false);
    expect(shouldRestore(undefined, '', at)).toBe(false);
  });

  it('never for an address with a #hash: the hash decides where the page stands', () => {
    expect(shouldRestore('reload', '#p-player', at)).toBe(false);
  });

  it('never without a place', () => {
    expect(shouldRestore('reload', '', null)).toBe(false);
  });

  it('the plate place is scrolled to at the zoom the page has now', () => {
    expect(targetY({ y: 1200 }, 1)).toBe(1200);
    expect(targetY({ y: 1200 }, 0.9486)).toBe(1138);
  });
});

describe('putting it back, step by step', () => {
  const base = { target: 2600, y: 961, reachedAt: null as number | null, now: 1000, deadline: 9000 };

  it('waits while the page is too short to stand there', () => {
    expect(restoreStep({ ...base, max: 1500 })).toEqual({ to: null, reachedAt: null, done: false });
  });

  it('goes there as soon as the page is tall enough', () => {
    expect(restoreStep({ ...base, max: 10658 })).toEqual({ to: 2600, reachedAt: 1000, done: false });
  });

  it('holds the place a moment once there: anything late that moves the page is put right', () => {
    expect(restoreStep({ ...base, max: 10658, y: 2600, reachedAt: 1000, now: 1200 })).toEqual({ to: null, reachedAt: 1000, done: false });
    expect(restoreStep({ ...base, max: 10658, y: 2400, reachedAt: 1000, now: 1300 })).toEqual({ to: 2600, reachedAt: 1000, done: false });
    expect(restoreStep({ ...base, max: 10658, y: 2600, reachedAt: 1000, now: 1000 + HOLD_MS })).toEqual({ to: null, reachedAt: 1000, done: true });
  });

  it('a page a pixel short still counts as tall enough (the browser rounds)', () => {
    expect(restoreStep({ ...base, max: 2599.5 }).to).toBe(2600);
  });

  it('gives up at its deadline, wherever the page stands', () => {
    expect(restoreStep({ ...base, max: 1500, now: 9001 })).toEqual({ to: null, reachedAt: null, done: true });
  });
});

// THE LOADING SCREEN AND THE WAIT (the review's scan, 2026-12-23): a reload plays the full screen (up to 10 s) and the
// page is built only when it closes, so a wait counted from the arming ended while the page was still short.
describe('while the loading screen stands, the wait has not begun', () => {
  const up = { inert: true, failed: false, elapsed: 9000 };

  it('stands while the page is inert, as boot.ts leaves it under its screen', () => {
    expect(bootStands(up)).toBe(true);
    expect(bootStands({ ...up, inert: false })).toBe(false);
  });

  it('not on a failed load: the page stays inert there for good', () => {
    expect(bootStands({ ...up, failed: true })).toBe(false);
  });

  it('nor past its ceiling, whatever the page says', () => {
    expect(bootStands({ ...up, elapsed: BOOT_MAX_MS - 1 })).toBe(true);
    expect(bootStands({ ...up, elapsed: BOOT_MAX_MS })).toBe(false);
  });
});

/* The page's half, on a stand-in page: 80 ms ticks, a screen that stands, then a page that grows tall. */
describe('the putting back across a long boot', () => {
  let listeners: Map<string, Set<() => void>>;
  let body: { inert: boolean; style: { getPropertyValue: () => string } };
  let boot: { classList: { contains: (c: string) => boolean } } | null;
  let height: number;
  let scrolled: number[];
  const fire = (type: string) => { for (const f of [...(listeners.get(type) ?? [])]) f(); };

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'performance'] });
    listeners = new Map();
    body = { inert: false, style: { getPropertyValue: () => '' } };
    boot = { classList: { contains: () => false } };
    height = 800;
    scrolled = [];
    const win = {
      innerHeight: 800,
      scrollY: 0,
      scrollTo: (o: { top: number }) => { scrolled.push(o.top); win.scrollY = o.top; },
      addEventListener: (t: string, f: () => void) => { (listeners.get(t) ?? listeners.set(t, new Set()).get(t)!).add(f); },
      removeEventListener: (t: string, f: () => void) => { listeners.get(t)?.delete(f); },
      setTimeout,
      setInterval,
    };
    vi.stubGlobal('window', win);
    vi.stubGlobal('document', { body, getElementById: () => boot, get scrollingElement() { return { scrollHeight: height }; } });
    vi.stubGlobal('location', { hash: '' });
    vi.stubGlobal('history', { state: withPlace(null, 2600, 1), replaceState: () => {}, scrollRestoration: 'auto' });
    vi.spyOn(performance, 'getEntriesByType').mockReturnValue([{ type: 'reload' } as unknown as PerformanceEntry]);
  });
  afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

  /** Arm it, then put the loading screen up, as a page's entry does (keepPlace() stands before startPage). */
  const load = () => { keepPlace(); body.inert = true; };

  it('a screen that stands 10 s does not use up the wait', () => {
    load();
    vi.advanceTimersByTime(10_000);
    body.inert = false;
    vi.advanceTimersByTime(WAIT_MS - 500);
    height = 9000;
    vi.advanceTimersByTime(200);
    expect(scrolled).toEqual([2600]);
  });

  it('a press on the loading screen keeps the place; a press once it has closed still wins', () => {
    load();
    fire('pointerdown');
    fire('touchstart');
    body.inert = false;
    height = 9000;
    vi.advanceTimersByTime(100);
    expect(scrolled).toEqual([2600]);
    expect(listeners.get('pointerdown')!.size).toBe(1);
    fire('pointerdown');
    expect(listeners.get('pointerdown')!.size).toBe(0);
  });

  it('a failed load ends the wait as before: inert for good, but the box says error', () => {
    load();
    boot = { classList: { contains: (c) => c === 'error' } };
    vi.advanceTimersByTime(WAIT_MS + 200);
    height = 9000;
    vi.advanceTimersByTime(200);
    expect(scrolled).toEqual([]);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('a screen that never closes is not waited on for good', () => {
    load();
    vi.advanceTimersByTime(BOOT_MAX_MS + WAIT_MS + 200);
    expect(vi.getTimerCount()).toBe(0);
  });
});

describe('armed where a page builds late and scrolls', () => {
  it('the film page and ABOUT arm it before their boot', () => {
    for (const f of ['src/pages/project.ts', 'src/pages/about.ts']) {
      const src = readFileSync(f, 'utf8');
      expect(src).toContain("import { keepPlace } from '../lib/keep-place'");
      expect(src.indexOf('keepPlace()')).toBeGreaterThan(-1);
      expect(src.indexOf('keepPlace()')).toBeLessThan(src.indexOf('startPage('));
    }
  });
});
