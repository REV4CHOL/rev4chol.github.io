import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { armGlideNav, glideTop, navNeighbors } from '../src/lib/swipe-nav';
import { NAV, stubPage, type GlidePage } from './glide-dom';

// THE HEADER STAYS WITH A GLIDING PAGE (the review's scan, 2026-12-23). The glide moves the body by a transform, and a
// transformed body is what its fixed children are placed in: at a scrolled page's foot the header and the switches
// jumped to the top of the whole document, off the screen, for as long as the finger held the page. They are now moved
// down by the scroll while it glides (components.css, `.is-gliding`). What a browser draws is checked on a build.

vi.mock('../src/lib/env', () => ({ finePointer: () => false, reducedMotion: () => false }));
vi.mock('../src/lib/music', () => ({ music: { leave: () => {} } }));
vi.mock('../src/lib/sound', () => ({ sound: { whoosh: () => {} } }));
vi.mock('../src/lib/transitions', () => ({ leaveTo: () => {} }));

beforeEach(() => { vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'] }); });
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

const finger = { pointerType: 'touch', pointerId: 1, clientX: 200, target: {} };
function hold(scrollTop: number, scrollHeight: number): GlidePage {
  const page = stubPage('/about.html', { scrollTop, scrollHeight });
  armGlideNav(navNeighbors(NAV, '/about.html'));
  page.document('pointerdown', { ...finger, clientY: 700, timeStamp: 0 });
  page.document('pointermove', { ...finger, clientY: 670, timeStamp: 100 });
  expect(page.glide().engagedDir()).toBe(1);
  return page;
}
const letGo = (page: GlidePage) => page.document('pointerup', { ...finger, clientY: 670, timeStamp: 900 });
const fling = (page: GlidePage) => page.document('pointerup', { ...finger, clientY: 300, timeStamp: 900 });
const gliding = (page: GlidePage) => page.body.classList.contains('is-gliding');
const topVar = (page: GlidePage) => page.body.style['--glide-top'];

describe('how far the header is moved', () => {
  it('is the scroll, held to the page (iOS reads past either end while it bounces)', () => {
    expect(glideTop(2100, 900, 3000)).toBe(2100);
    expect(glideTop(2160, 900, 3000)).toBe(2100);
    expect(glideTop(-40, 900, 3000)).toBe(0);
    expect(glideTop(0, 900, 900)).toBe(0);
    expect(glideTop(12, 900, 800)).toBe(0);
  });
});

describe('a glide held on a scrolled page', () => {
  it('marks the page from the start of the drag until it has settled, not before', () => {
    const page = hold(2100, 3000);
    expect(gliding(page)).toBe(true);
    expect(topVar(page)).toBe('2100px');
    letGo(page);
    vi.advanceTimersByTime(329);
    expect(gliding(page)).toBe(true); // (the body is still moved: the header would jump away)
    vi.advanceTimersByTime(1);
    expect(page.body.style.transform).toBe('');
    expect(gliding(page)).toBe(false);
    expect(topVar(page)).toBe('');
  });

  it('keeps it while the page slides away; Back takes it off', () => {
    const page = hold(2100, 3000);
    fling(page);
    vi.advanceTimersByTime(300);
    expect(page.glide().committed()).toBe(true);
    expect(gliding(page)).toBe(true);
    page.window('pagehide', {});
    page.window('pageshow', { persisted: true });
    expect(gliding(page)).toBe(false);
    expect(topVar(page)).toBe('');
  });

  it('the rescue of a page that never loads takes it off too', () => {
    const page = hold(2100, 3000);
    fling(page);
    vi.advanceTimersByTime(4000);
    expect(page.glide().committed()).toBe(false);
    expect(gliding(page)).toBe(false);
  });
});

it('a page at its top is not marked at all: nothing changes there', () => {
  const page = hold(0, 900);
  expect(gliding(page)).toBe(false);
  expect(topVar(page)).toBe('');
});
