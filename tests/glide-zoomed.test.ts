import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { armGlideNav, navNeighbors } from '../src/lib/swipe-nav';
import { NAV, stubPage, wheel, type GlidePage } from './glide-dom';

// A ZOOMED PAGE IS NOT DRAGGED AWAY (2026-12-23, beside the owner's "Cant zoom out. Stuck"). On ABOUT and CONTACT one
// finger past the page's end glides to the next page and cancels the touch's moves. While the page is zoomed that
// finger is moving the zoomed view: the glide stole it, and could leave the page.

const calm = vi.hoisted(() => ({ on: false }));
const left = vi.hoisted(() => ({ to: [] as string[] }));
vi.mock('../src/lib/env', () => ({ finePointer: () => false, reducedMotion: () => calm.on }));
vi.mock('../src/lib/music', () => ({ music: { leave: () => {} } }));
vi.mock('../src/lib/sound', () => ({ sound: { whoosh: () => {} } }));
vi.mock('../src/lib/transitions', () => ({ leaveTo: (href: string) => { left.to.push(href); } }));

beforeEach(() => { vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'] }); calm.on = false; left.to = []; });
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

function armed(): GlidePage & { zoom(scale: number): void } {
  const page = stubPage('/about.html');
  const view = { scale: 1 };
  (window as unknown as { visualViewport: typeof view }).visualViewport = view;
  armGlideNav(navNeighbors(NAV, '/about.html'));
  vi.advanceTimersByTime(5000);
  return { ...page, zoom: (s) => { view.scale = s; } };
}
const at = (y: number, t: number) => ({ pointerType: 'touch', pointerId: 7, clientX: 200, clientY: y, timeStamp: t, target: {} });
/** One finger up the page by 400 px in 200 ms; says whether the glide cancelled the touch's moves. */
function swipe(page: GlidePage, midway?: () => void): boolean {
  let cancelled = false;
  page.document('pointerdown', at(700, 0));
  page.document('pointermove', at(600, 50));
  midway?.();
  page.document('pointermove', at(500, 100));
  page.document('touchmove', { preventDefault: () => { cancelled = true; } });
  page.document('pointermove', at(300, 200));
  page.document('pointerup', at(300, 205));
  vi.advanceTimersByTime(600);
  return cancelled;
}

describe('the glide while the page is zoomed', () => {
  it("at the page's own size a swipe goes on to the next page, as before", () => {
    const page = armed();
    expect(swipe(page)).toBe(true);
    expect(page.location.href).toBe('/contact.html');
  });

  it('zoomed, the finger moves the view: nothing glides, no move is cancelled, the page stays', () => {
    const page = armed();
    page.zoom(2.5);
    expect(swipe(page)).toBe(false);
    expect(page.glide().engagedDir()).toBe(0);
    expect(page.glide().committed()).toBe(false);
    expect(page.location.href).toBe('/about.html');
  });

  it('a page zoomed under a glide already begun puts the page back and never leaves', () => {
    const page = armed();
    expect(swipe(page, () => page.zoom(2))).toBe(false);
    expect(page.glide().committed()).toBe(false);
    expect(page.location.href).toBe('/about.html');
    expect(page.body.style.transform).toBe('');
  });

  it('MOTION OFF: a swipe on a zoomed page does not leave either', () => {
    calm.on = true;
    const page = armed();
    page.zoom(2);
    swipeCalm(page);
    expect(left.to).toEqual([]);
    page.zoom(1);
    swipeCalm(page);
    expect(left.to).toEqual(['/contact.html']);
  });

  it('a wheel moves the zoomed view too, and turns no page', () => {
    const page = armed();
    page.zoom(2);
    for (let i = 0; i < 4; i++) { wheel(page, 120); vi.advanceTimersByTime(100); }
    expect(page.glide().committed()).toBe(false);
  });

  it("the cue's words do not change with the zoom", () => {
    const page = armed();
    const before = page.cue().dataset.state;
    page.zoom(2);
    page.window('resize', {});
    expect(page.cue().dataset.state).toBe(before);
    expect(before).toBe('next');
  });
});

/** (with MOTION OFF the finished swipe is judged at its lift alone) */
function swipeCalm(page: GlidePage): void {
  page.document('pointerdown', at(700, 0));
  page.document('pointerup', at(300, 205));
}
