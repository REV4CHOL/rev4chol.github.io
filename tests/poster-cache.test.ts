import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Project } from '../src/lib/content';

// A POSTER IS DITHERED ONCE (the audit of 2026-12-23, perf-05). Every floor build dithered all of its chapter's posters
// again on the main thread, so going to another chapter and back did the same work twice. A computer keeps the finished
// posters; a touch screen does not (memory).

const dither = vi.hoisted(() => vi.fn());
vi.mock('../src/lib/dither', () => ({ ditherImageToCanvas: dither }));

interface FakeCanvas { width: number; height: number; drawn: unknown[]; getContext(): unknown }
const canvas = (width = 0, height = 0): FakeCanvas => {
  const c: FakeCanvas = {
    width, height, drawn: [],
    getContext: () => ({ fillStyle: '', fillRect: () => {}, drawImage: (from: unknown) => { c.drawn.push(from); } }),
  };
  return c;
};

const film = (over: Partial<Project> = {}) =>
  ({ slug: 'a-film', accent: '#c8ff00', tileSize: 'normal', aspect: '16:9', ...over }) as Project;

let fine = true;
let missing = false;

/** poster.ts afresh, with nothing kept */
async function fresh() {
  vi.resetModules();
  return (await import('../src/works/poster')).loadPosterCanvas;
}

beforeEach(() => {
  fine = true;
  missing = false;
  dither.mockReset().mockImplementation(() => canvas(640, 360));
  vi.stubGlobal('window', { matchMedia: () => ({ matches: fine }) });
  vi.stubGlobal('document', { createElement: () => canvas() });
  vi.stubGlobal('Image', class {
    naturalWidth = 1280;
    naturalHeight = 720;
    onload = () => {};
    onerror = () => {};
    set src(_: string) { queueMicrotask(() => (missing ? this.onerror() : this.onload())); }
  });
  vi.spyOn(console, 'warn').mockImplementation(() => {});
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("a floor's posters", () => {
  it('on a computer a film is dithered once, and each floor gets a canvas of its own with the whole picture', async () => {
    const load = await fresh();
    const one = await load(film());
    const two = await load(film());
    expect(dither).toHaveBeenCalledTimes(1);
    const kept = dither.mock.results[0].value;
    for (const r of [one, two]) {
      expect(r.degraded).toBe(false);
      expect(r.canvas).not.toBe(kept);
      expect([r.canvas.width, r.canvas.height]).toEqual([640, 360]);
      expect((r.canvas as unknown as FakeCanvas).drawn).toEqual([kept]);
    }
    expect(two.canvas).not.toBe(one.canvas);
  });

  it('another film, or the same one in another colour, is its own', async () => {
    const load = await fresh();
    await load(film());
    await load(film({ slug: 'b-film' }));
    await load(film({ accent: '#ff2e63' }));
    expect(dither).toHaveBeenCalledTimes(3);
  });

  it('a poster that did not come is never kept: the next build asks for it again', async () => {
    const load = await fresh();
    missing = true;
    expect((await load(film())).degraded).toBe(true);
    missing = false;
    expect((await load(film())).degraded).toBe(false);
    expect(dither).toHaveBeenCalledTimes(1);
  });

  it('a touch screen keeps none', async () => {
    fine = false;
    const load = await fresh();
    await load(film());
    await load(film());
    expect(dither).toHaveBeenCalledTimes(2);
  });
});
