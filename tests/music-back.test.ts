import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Deck, Music, readSaved, Store, VOLUME } from '../src/lib/music';

// The review's walkthroughs, 2026-12-08: with the music switched on, home, then WORK, then the browser's Back. Home came
// back from the back cache (no page head runs again, the browser had paused the track as it put the page away) and stood
// silent while its switch said MUSIC ON; a press played from where home had been left, 8 s behind. The rules stand: off
// by default, only 'on' plays, one track across pages, a film starting holds it until the next page.

const mem = (): Store => { const m = new Map<string, string>(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => { m.set(k, v); } }; };
const on = () => { const s = mem(); s.setItem('rvl-music-v2', 'on'); return s; };
/** A stand-in <audio>: records its listeners, plays or refuses on command. */
const deck = (refuse = false) => {
  const ls = new Map<string, (() => void)[]>();
  const d: Deck & { fire(type: string): void; plays: number } = {
    src: '', loop: false, preload: '', volume: 0, currentTime: 0, duration: 300, paused: true, plays: 0,
    play() { this.plays += 1; if (refuse) return Promise.reject(new Error('NotAllowedError')); this.paused = false; return Promise.resolve(); },
    pause() { this.paused = true; d.fire('pause'); },
    addEventListener(type, cb) { ls.set(type, [...(ls.get(type) ?? []), cb]); },
    fire(type) { for (const cb of ls.get(type) ?? []) cb(); },
  };
  return d;
};
const flush = async () => { for (let i = 0; i < 4; i++) await Promise.resolve(); };
const timers = { set: (fn: () => void, ms: number) => setInterval(fn, ms), clear: (h: ReturnType<typeof setInterval>) => clearInterval(h) };
/** Another page saved the track's place: at 15.05 s, the clock then 9350. */
const elsewhere = (session: Store, t = 15.05, at = 9350, held = false) => session.setItem('rvl-music-pos', JSON.stringify({ t, at, held }));

describe('a page restored from the back cache (Back or Forward)', () => {
  beforeEach(() => { vi.useFakeTimers(); });
  afterEach(() => { vi.useRealTimers(); });

  it('music on: the track is put where it would be now and plays again, fading in; the queued pause saves the new place', async () => {
    let now = 0;
    const d = deck(), session = mem(), m = new Music(d, on(), session, () => now, timers);
    m.init(); d.fire('loadedmetadata'); await flush(); vi.advanceTimersByTime(600);
    d.currentTime = 7.2; now = 3000; d.fire('timeupdate');
    d.paused = true; // (put away: the browser pauses the track and the page hears nothing until it is shown again)
    elsewhere(session); now = 12350; // (WORK played on to 15.05 s; Back, 3 s later)
    m.restored();
    expect(d.currentTime).toBeCloseTo(18.05, 5);
    expect(d.volume).toBe(0); // (from silence, as at every start)
    await flush();
    expect(m.playing()).toBe(true); expect(d.plays).toBe(2);
    d.fire('pause'); d.fire('timeupdate'); // (what the browser queued as it put the page away arrives after the show)
    expect(readSaved(session)!.t).toBeCloseTo(18.05, 5);
    vi.advanceTimersByTime(400);
    expect(d.volume).toBeCloseTo(VOLUME, 5);
  });

  it('switched off on another page meanwhile: it stays silent, reads off, and saves no place', async () => {
    let now = 0;
    const d = deck(), local = on(), session = mem(), m = new Music(d, local, session, () => now, timers);
    m.init(); d.fire('loadedmetadata'); await flush();
    d.paused = true; local.setItem('rvl-music-v2', 'off'); elsewhere(session); now = 12350;
    m.restored(); await flush();
    expect(m.enabled).toBe(false); expect(m.playing()).toBe(false); expect(d.plays).toBe(1);
    d.fire('pause'); d.fire('timeupdate');
    expect(readSaved(session)).toEqual({ t: 15.05, at: 9350, held: false });
  });

  it('switched on on another page, the page itself loaded off: it plays from the place that page left, not from the top', async () => {
    let now = 0;
    const d = deck(), local = mem(), session = mem(), m = new Music(d, local, session, () => now, timers);
    d.duration = NaN; // (loaded off: the track was never fetched, it has no length yet)
    m.init(); await flush();
    expect(d.preload).toBe('none'); expect(d.plays).toBe(0);
    local.setItem('rvl-music-v2', 'on'); elsewhere(session, 40, 10000); now = 12000;
    m.restored(); await flush();
    expect(m.enabled).toBe(true); expect(d.preload).toBe('auto'); expect(d.plays).toBe(1);
    d.duration = 300; d.fire('loadedmetadata');
    expect(d.currentTime).toBeCloseTo(42, 5);
  });

  it("a page whose film holds the music stays silent; leaving it carries the place the other page left, held", async () => {
    let now = 0;
    const d = deck(), session = mem(), m = new Music(d, on(), session, () => now, timers);
    m.init(); d.fire('loadedmetadata'); await flush(); vi.advanceTimersByTime(600);
    d.currentTime = 30; now = 5000; m.hold(); vi.advanceTimersByTime(500);
    expect(readSaved(session)).toEqual({ t: 30, at: 5000, held: true });
    elsewhere(session, 50, 25000); now = 28000; // (the next page played on from 30 s to 50 s; then Back)
    m.restored(); await flush();
    expect(m.held).toBe(true); expect(m.playing()).toBe(false); expect(d.plays).toBe(1);
    m.save(); // (leaving it)
    expect(readSaved(session)).toEqual({ t: 53, at: 28000, held: true });
  });

  it('a page loaded off whose film started, then the music switched on elsewhere: leaving it never sends the track to the top', async () => {
    let now = 0;
    const d = deck(), local = mem(), session = mem(), m = new Music(d, local, session, () => now, timers);
    d.duration = NaN;
    m.init(); m.hold(); vi.advanceTimersByTime(500);
    local.setItem('rvl-music-v2', 'on'); elsewhere(session, 40, 10000); now = 12000;
    m.restored(); await flush();
    expect(m.enabled).toBe(true); expect(m.playing()).toBe(false);
    m.save(); // (leaving it: a track with no length has no place of its own to carry)
    expect(readSaved(session)).toEqual({ t: 40, at: 10000, held: false });
  });

  it('refused (no activation): the next gesture asks again, once', async () => {
    let now = 0;
    const d = deck(true), session = mem(), m = new Music(d, on(), session, () => now, timers);
    m.init(); await flush();
    expect(d.plays).toBe(1);
    elsewhere(session); now = 12350;
    m.restored(); await flush();
    expect(d.plays).toBe(2);
    m.gesture(); await flush();
    expect(d.plays).toBe(3); // (one retry: the one left waiting from the load was replaced, not added to)
  });

  it('the page sends a restore to the music, and only a restore', () => {
    const page = readFileSync('src/shell/page.ts', 'utf8');
    expect(page).toContain("window.addEventListener('pageshow', (e) => { if (e.persisted) music.restored(); });");
    expect(page.indexOf("'pageshow'")).toBeLessThan(page.indexOf('runBoot(tasks)')); // (before the shell mounts: the HUD's own listener reads the choice after it)
  });
});
