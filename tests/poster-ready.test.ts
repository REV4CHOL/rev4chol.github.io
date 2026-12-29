import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Project } from '../src/lib/content';

// THE OTHER TABS' POSTERS (the round of 2026-12-29): a tab change on a slowed laptop spent 440 ms dithering its chapter's
// posters in one piece. Each is now dithered in a turn of its own, and a computer makes the other tabs' ready while the
// page rests: one at a time, never under a hand, never on a hidden page.

const dither = vi.hoisted(() => vi.fn());
vi.mock('../src/lib/dither', () => ({ ditherImageToCanvas: dither }));

type Fn = (e: unknown) => void;
/** Something that listens, and can be told of an event. */
const target = () => {
  const on = new Map<string, Set<Fn>>();
  return {
    addEventListener: (t: string, f: Fn) => { if (!on.has(t)) on.set(t, new Set()); on.get(t)!.add(f); },
    removeEventListener: (t: string, f: Fn) => { on.get(t)?.delete(f); },
    fire: (t: string, e: object = {}) => { for (const f of [...(on.get(t) ?? [])]) f({ type: t, ...e }); },
    listening: () => [...on.values()].reduce((n, s) => n + s.size, 0),
  };
};
const canvas = () => ({ width: 640, height: 360, getContext: () => ({ drawImage: () => {} }) });
const film = (slug: string) => ({ slug, accent: '#c8ff00', tileSize: 'normal', aspect: '16:9' }) as Project;

let fine = true, missing: string[] = [], asked: string[] = [];
let win = target(), doc = target();
let page: typeof import('../src/works/poster');

beforeEach(async () => {
  vi.useFakeTimers();
  fine = true; missing = []; asked = [];
  win = target(); doc = target();
  dither.mockReset().mockImplementation(canvas);
  vi.stubGlobal('window', { ...win, matchMedia: () => ({ matches: fine }), requestIdleCallback: (f: () => void) => setTimeout(f, 20) });
  vi.stubGlobal('document', { ...doc, hidden: false, createElement: canvas });
  vi.stubGlobal('requestAnimationFrame', (f: () => void) => setTimeout(f, 16));
  vi.stubGlobal('Image', class {
    naturalWidth = 1280; naturalHeight = 720;
    onload = () => {}; onerror = () => {};
    set src(url: string) { asked.push(url); queueMicrotask(() => (missing.some((m) => url.includes(m)) ? this.onerror() : this.onload())); }
  });
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  vi.resetModules();
  page = await import('../src/works/poster');
});
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

const hide = (on: boolean) => { (document as unknown as { hidden: boolean }).hidden = on; doc.fire('visibilitychange'); };
const pass = (ms: number) => vi.advanceTimersByTimeAsync(ms);

describe('posters are dithered in turns', () => {
  it("a chapter's posters never share one long frame: one that fills its turn leaves the next to the next frame", async () => {
    const at: number[] = [];
    dither.mockImplementation(() => { at.push(performance.now()); vi.setSystemTime(Date.now()); const t = performance.now(); while (performance.now() - t < 11) vi.advanceTimersByTime(1); return canvas(); });
    const all = Promise.all(['a', 'b', 'c'].map((s) => page.loadPosterCanvas(film(s))));
    await pass(400);
    expect((await all).map((r) => r.degraded)).toEqual([false, false, false]);
    expect(at).toHaveLength(3);
    for (let i = 1; i < at.length; i++) expect(at[i] - at[i - 1]).toBeGreaterThan(11);
  });
});

describe("the other tabs' posters, made ready while the page rests", () => {
  it('one at a time, in their order, and the floor that then asks waits for no dithering', async () => {
    page.readyPosters([film('a'), film('b'), film('c')]);
    expect(dither).not.toHaveBeenCalled();
    await pass(60);
    expect(dither).toHaveBeenCalledTimes(1);
    await pass(1000);
    expect(dither).toHaveBeenCalledTimes(3);
    expect(asked.map((u) => u.match(/projects\/(\w+)/)![1])).toEqual(['a', 'b', 'c']);
    const got = page.loadPosterCanvas(film('b'));
    await pass(40);
    expect((await got).degraded).toBe(false);
    expect(dither).toHaveBeenCalledTimes(3);
  });

  it('never under a hand: not while a button is down, nor until the page has been left alone', async () => {
    page.readyPosters([film('a')]);
    win.fire('pointerdown', { buttons: 1 });
    await pass(5000);
    expect(dither).not.toHaveBeenCalled(); // (a long, still press)
    win.fire('pointerup', { buttons: 0 });
    await pass(300);
    expect(dither).not.toHaveBeenCalled();
    for (let i = 0; i < 8; i++) { win.fire('wheel', { buttons: 0 }); await pass(300); }
    expect(dither).not.toHaveBeenCalled();
    await pass(2000);
    expect(dither).toHaveBeenCalledTimes(1);
  });

  it('never on a hidden page, and nothing ticks there; the page shown again goes on', async () => {
    hide(true);
    page.readyPosters([film('a')]);
    await pass(60000);
    expect(dither).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
    hide(false);
    await pass(2000);
    expect(dither).toHaveBeenCalledTimes(1);
  });

  it('a floor that asks for the one being made gets that one: no film is dithered twice', async () => {
    page.readyPosters([film('a')]);
    await pass(21); // (its picture is here, its turn has not come)
    expect(asked).toHaveLength(1);
    const got = page.loadPosterCanvas(film('a'));
    await pass(200);
    expect((await got).degraded).toBe(false);
    expect([asked.length, dither.mock.calls.length]).toEqual([1, 1]);
  });

  it('a poster that does not come is passed over, unremembered and unsaid: its own floor will ask, and say so', async () => {
    missing = ['a/'];
    page.readyPosters([film('a'), film('b')]);
    await pass(2000);
    expect(dither).toHaveBeenCalledTimes(1);
    expect(console.warn).not.toHaveBeenCalled();
    missing = [];
    const got = page.loadPosterCanvas(film('a'));
    await pass(100);
    expect((await got).degraded).toBe(false);
  });

  it('a touch screen makes none; when all are made nothing listens any more', async () => {
    fine = false;
    page.readyPosters([film('a')]);
    await pass(3000);
    expect(asked).toEqual([]);
    fine = true;
    page.readyPosters([film('a')]);
    expect(win.listening()).toBeGreaterThan(0);
    page.readyPosters([film('b')]); // (more, while the first are under way)
    await pass(3000);
    expect(dither).toHaveBeenCalledTimes(2);
    expect(win.listening()).toBe(0);
    expect(vi.getTimerCount()).toBe(0);
  });
});

describe('WORK asks for them', () => {
  it("once its first floor stands, for the films that floor does not hold, and not of a visitor who saves data", () => {
    const page = readFileSync('src/pages/works.ts', 'utf8').replace(/\r\n/g, '\n');
    const mount = page.slice(page.indexOf('const mount = async'), page.indexOf('const sw = '));
    expect(mount.indexOf('readyPosters(projects.filter((p) => !list.includes(p)))')).toBeGreaterThan(mount.indexOf('WorksWorld.create('));
    expect(mount).toContain('if (!dataSaverNow()) readyPosters(');
  });
});
