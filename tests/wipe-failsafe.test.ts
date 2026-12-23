import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// THE WIPE'S RESCUE (lib/transitions.ts). A tap on an internal link wipes the screen and sends the page on; if the next
// page does not come, a 4 s timer uncovers this one. The review's scan, 2026-12-23: that timer returned for good when
// the page was hidden as it fired (the visitor on another app), so the wipe stayed and every link was dead until a
// reload. It now waits for the page to show and starts a full new 4 s: the departure runs from a tween, which stalls
// while a page is hidden, so ending it early would cancel a departure that has not started.

const h = vi.hoisted(() => ({ kills: 0 }));

// (the tweens never complete: the navigation that does not land)
vi.mock('gsap', () => ({ default: { set: () => {}, to: () => {}, fromTo: () => {}, killTweensOf: () => { h.kills++; } } }));
vi.mock('../src/lib/env', () => ({ reducedMotion: () => false }));
vi.mock('../src/lib/music', () => ({ music: { leave: () => {} } }));
vi.mock('../src/lib/sound', () => ({ sound: { click: () => {}, whoosh: () => {} } }));

let win: EventTarget;
let doc: EventTarget & { hidden: boolean };

beforeEach(() => {
  vi.useFakeTimers();
  h.kills = 0;
  win = Object.assign(new EventTarget(), { setTimeout: (f: () => void, ms: number) => setTimeout(f, ms) });
  doc = Object.assign(new EventTarget(), {
    hidden: false,
    body: { append: () => {} },
    createElement: () => ({ id: '', className: '', style: {}, append: () => {}, querySelectorAll: () => [] }),
  });
  vi.stubGlobal('window', win);
  vi.stubGlobal('document', doc);
  vi.stubGlobal('location', { href: '/contact.html', pathname: '/contact.html' });
  vi.stubGlobal('fetch', () => Promise.resolve());
  vi.resetModules();
});
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

const leave = async () => (await import('../src/lib/transitions')).leaveTo('/works.html');
const hide = () => { doc.hidden = true; doc.dispatchEvent(new Event('visibilitychange')); };
const show = () => { doc.hidden = false; doc.dispatchEvent(new Event('visibilitychange')); };
/** The rescue kills the wipe's two sets of tweens. */
const healed = () => h.kills > 0;

describe("the wipe's 4 s rescue", () => {
  it('uncovers a page that is showing after 4 s, as before', async () => {
    await leave();
    vi.advanceTimersByTime(3999);
    expect(healed()).toBe(false);
    vi.advanceTimersByTime(1);
    expect(h.kills).toBe(2);
  });

  it('hidden at 4 s: waits for the page to show, then a full new 4 s', async () => {
    await leave();
    hide();
    vi.advanceTimersByTime(60_000);
    expect(healed()).toBe(false);
    show();
    vi.advanceTimersByTime(3999);
    expect(healed()).toBe(false);
    vi.advanceTimersByTime(1);
    expect(h.kills).toBe(2);
    hide();
    show();
    vi.advanceTimersByTime(60_000);
    expect(h.kills).toBe(2); // (once healed, nothing is left pending)
  });

  it('hidden again when the new 4 s end: it waits again', async () => {
    await leave();
    hide();
    vi.advanceTimersByTime(4000);
    show();
    vi.advanceTimersByTime(1000);
    hide();
    vi.advanceTimersByTime(4000);
    expect(healed()).toBe(false);
    show();
    vi.advanceTimersByTime(4000);
    expect(h.kills).toBe(2);
  });

  it('can be taken again once healed', async () => {
    await leave();
    hide();
    vi.advanceTimersByTime(4000);
    show();
    vi.advanceTimersByTime(4000);
    await leave();
    vi.advanceTimersByTime(4000);
    expect(h.kills).toBe(4);
  });

  it('a page that leaves takes its pending timer with it', async () => {
    await leave();
    win.dispatchEvent(new Event('pagehide'));
    vi.advanceTimersByTime(60_000);
    expect(healed()).toBe(false);
  });

  it('and its pending wait for the page to show, or the timer that wait started', async () => {
    await leave();
    hide();
    vi.advanceTimersByTime(4000);
    win.dispatchEvent(new Event('pagehide'));
    show();
    vi.advanceTimersByTime(60_000);
    expect(healed()).toBe(false);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('pagehide after the wait has ended clears the new timer', async () => {
    await leave();
    hide();
    vi.advanceTimersByTime(4000);
    show();
    win.dispatchEvent(new Event('pagehide'));
    vi.advanceTimersByTime(60_000);
    expect(healed()).toBe(false);
  });
});
