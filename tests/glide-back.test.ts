import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { armGlideNav, navNeighbors, scrollEdge } from '../src/lib/swipe-nav';
import { NAV, stubPage, wheel, type GlidePage } from './glide-dom';

// BACK INTO A PAGE THE GLIDE LEFT (found by the 2026-12-08 round's check, not asked for). A wheel or a swipe slides the
// body 108vh away, latches the glide and loads the next page. The browser's back cache keeps the page exactly as it
// left, so Back showed a black page: the header and the HUD had ridden off with the body, the wheel and the finger
// were dead (the glide still thought it was leaving) and a touch left its NEXT PAGE card up. Only a reload mended it.
// ABOUT, CONTACT and STORY all arm this glide (HOME did too, until it left the menu on 2026-12-23: the bare case is
// ABOUT on a screen it fits now). Read headless in Chrome's engine on a PC; Safari's back cache was
// not run, so the owner's iPhone and iPad are the test there.

vi.mock('../src/lib/env', () => ({ finePointer: () => true, reducedMotion: () => false }));
vi.mock('../src/lib/music', () => ({ music: { leave: () => {} } }));
vi.mock('../src/lib/sound', () => ({ sound: { whoosh: () => {} } }));
vi.mock('../src/lib/transitions', () => ({ leaveTo: () => {} }));

beforeEach(() => { vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'] }); });
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

/** Arms the glide as the page's entry does (bare, a page that fits its screen; CONTACT with its scroll-end check), the page then at rest. */
function arm(page: GlidePage, path: string, scrolls: boolean): void {
  armGlideNav({
    ...navNeighbors(NAV, path),
    ...(scrolls ? { allow: (dir: 1 | -1) => scrollEdge(dir, page.scroller.scrollTop, 900, page.scroller.scrollHeight) } : {}),
  });
  vi.advanceTimersByTime(5000); // (a wheel within 450 ms of the page moving is not counted)
}

/** The owner's deliberate scroll on: three notches, 100 ms apart. */
function scrollOn(page: GlidePage, deltaY: number): void {
  for (let i = 0; i < 3; i++) {
    wheel(page, deltaY);
    vi.advanceTimersByTime(100);
  }
}

/** The page put back as it stood before the glide: in place, nothing latched, no card up. */
function expectInPlace(page: GlidePage): void {
  expect(page.glide().committed()).toBe(false);
  expect(page.body.style.transform).toBe('');
  expect(page.body.style.transition).toBe('');
  expect(page.body.style.willChange).toBe('');
  expect(page.panel().classList.contains('on')).toBe(false);
  expect(page.panel().classList.contains('commit')).toBe(false);
  expect(page.panel().style.opacity).toBe('0');
}

describe('Back into a page the glide left', () => {
  for (const [path, deltaY, to, away, scrolls] of [
    ['/about.html', 120, '/contact.html', 'translateY(-108vh)', false],
    ['/contact.html', -120, '/about.html', 'translateY(108vh)', true],
  ] as const) {
    it(`${path}: a wheel's glide to ${to}, then Back: the page stands in place and the wheel goes on again`, () => {
      const page = stubPage(path, { scrollTop: 0, scrollHeight: scrolls ? 1400 : 900 });
      arm(page, path, scrolls);
      scrollOn(page, deltaY);
      expect(page.glide().committed()).toBe(true);
      vi.advanceTimersByTime(300);
      expect(page.location.href).toBe(to);
      expect(page.body.style.transform).toBe(away);

      // Back: the browser shows this page again from its back cache, as it was when it left
      page.location.href = path;
      const from = page.body.writes.length;
      page.window('pageshow', { persisted: true });
      expectInPlace(page);
      // put back at once: no transition stood when the transform was cleared, so it never slides in from 108vh
      const putBack = page.body.writes.slice(from).find((w) => w.key === 'transform');
      expect(putBack?.transition).toBe('');

      vi.advanceTimersByTime(1000);
      scrollOn(page, deltaY);
      expect(page.glide().committed()).toBe(true);
      vi.advanceTimersByTime(300);
      expect(page.location.href).toBe(to);
    });
  }

  it("a swipe to CONTACT, then Back: the NEXT PAGE card is put away and a new finger glides again", () => {
    const page = stubPage('/about.html');
    arm(page, '/about.html', false);
    const one = { pointerType: 'touch', pointerId: 1, clientX: 200, target: {} };
    page.document('pointerdown', { ...one, clientY: 700, timeStamp: 0 });
    page.document('pointermove', { ...one, clientY: 650, timeStamp: 40 });
    page.document('pointermove', { ...one, clientY: 250, timeStamp: 200 });
    page.document('pointerup', { ...one, clientY: 250, timeStamp: 220 });
    expect(page.glide().committed()).toBe(true);
    expect(page.panel().classList.contains('on')).toBe(true);
    expect(page.panel().classList.contains('commit')).toBe(true);
    expect(page.body.style.willChange).toBe('transform');
    vi.advanceTimersByTime(300);
    expect(page.location.href).toBe('/contact.html');

    page.location.href = '/about.html';
    page.window('pageshow', { persisted: true });
    expectInPlace(page);

    const two = { ...one, pointerId: 2 };
    page.document('pointerdown', { ...two, clientY: 700, timeStamp: 9000 });
    page.document('pointermove', { ...two, clientY: 650, timeStamp: 9040 });
    expect(page.glide().engagedDir()).toBe(1);
  });

  it("a fresh load's pageshow changes nothing, even with a glide already on its way out", () => {
    const page = stubPage('/about.html');
    arm(page, '/about.html', false);
    scrollOn(page, 120);
    expect(page.glide().committed()).toBe(true);
    page.window('pageshow', { persisted: false });
    expect(page.glide().committed()).toBe(true);
    expect(page.body.style.transform).toBe('translateY(-108vh)');
    expect(page.panel().classList.contains('commit')).toBe(true);
    vi.advanceTimersByTime(300);
    expect(page.location.href).toBe('/contact.html');
  });
});
