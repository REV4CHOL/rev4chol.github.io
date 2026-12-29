import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// A FLOOR TORN DOWN WHILE A FILM WAS OPENING. A press on a pane starts the burst and arms two closures on that floor:
// one for a Back the browser restores from its back cache, one for a navigation that stalls (4 s). A chapter tab
// pressed inside the burst's half second flips the chapter: the floor is destroyed (Pixi lets go of its ticker, its
// stage and its renderer) and a new one mounted, while the page still leaves for the film. On Back, the dead floor's
// restore ran and threw (measured headless: "Cannot read properties of null (reading 'remove')"); a stalled navigation
// threw the same at 4 s. destroy() disarms both. (Since the floors share one engine, works/engine.ts, it would no longer
// throw: it would move the next floor's camera.) The real enter() and destroy() run here on a stand-in floor.

vi.mock('../src/lib/transitions', () => ({ leaveTo: vi.fn() }));
vi.mock('../src/lib/sound', () => ({ sound: { click: vi.fn(), hover: vi.fn() } }));
vi.mock('../src/shell/cursor', () => ({ setCursorHand: vi.fn(), setCursorLabel: vi.fn() }));
vi.mock('pixi-filters', async () => {
  const { Shader } = await import('pixi.js');
  // (as much of a filter as its end needs: Pixi's own shader, never compiled)
  class F extends Shader { seed = 0; offset = 0; constructor() { super({ resources: {} } as never); } }
  return { GlitchFilter: class extends F {}, RGBSplitFilter: class extends F {} };
});

import type { Shader } from 'pixi.js';
import { WorksWorld } from '../src/works/world';

type Listener = (e: unknown) => void;

/** The page's window, as far as the floor uses it: its listeners, and timers that follow vitest's clock. */
function fakeWindow() {
  const listeners = new Map<string, Set<Listener>>();
  return {
    addEventListener(type: string, fn: Listener) {
      if (!listeners.has(type)) listeners.set(type, new Set());
      listeners.get(type)!.add(fn);
    },
    removeEventListener(type: string, fn: Listener) { listeners.get(type)?.delete(fn); },
    setTimeout: (fn: () => void, ms: number) => setTimeout(fn, ms),
    clearTimeout: (t: ReturnType<typeof setTimeout>) => clearTimeout(t),
    count: (type: string) => listeners.get(type)?.size ?? 0,
    /** The browser's event, to every listener the window holds (a copy: a one-shot removes itself as it runs). */
    fire(type: string, e: object) { for (const fn of [...(listeners.get(type) ?? [])]) fn(e); },
  };
}

let win: ReturnType<typeof fakeWindow>;
let calm = false;

beforeEach(() => {
  // (every timer on vitest's clock, and every one dropped after the test: none may fire once the stand-ins are gone)
  vi.useFakeTimers();
  calm = false;
  win = fakeWindow();
  vi.stubGlobal('window', win);
  vi.stubGlobal('document', {
    hidden: false,
    documentElement: { classList: { contains: (c: string) => calm && c === 'rvl-calm' } },
    getElementById: () => null,
  });
});

afterEach(() => {
  vi.clearAllTimers();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

/** A floor with one pane, 'a', awake under the pointer: what enter() and destroy() reach of a real one. */
function liveFloor() {
  const tile = {
    x: 400, y: 200, cw: 320, ch: 180, sizeMul: 1, zIndex: 0, placed: { col: 0, row: 0 },
    pivot: { x: 0, y: 0, set(x: number, y: number) { this.x = x; this.y = y; } }, hitArea: null, // (as Pixi's own)
    m: { a: 1, b: 0, c: 0, d: 1 },
    applyMatrix: vi.fn(), killTweens: vi.fn(), releaseVideo: vi.fn(), destroyPoster: vi.fn(), setWall: vi.fn(),
    restorePreview: vi.fn(), exitHover: vi.fn(), cover: vi.fn(),
  };
  const app = {
    ticker: { add: vi.fn(), remove: vi.fn() },
    stage: { position: { x: 0, y: 0 } },
    screen: { width: 1920, height: 1080 },
  };
  const worldC = { x: 0, y: 0, scale: { x: 1 }, filters: [] as Shader[] };
  const pan = { pos: { x: 12, y: 34 }, panTo: vi.fn(), dispose: vi.fn() };
  const w = Object.create(WorksWorld.prototype) as WorksWorld;
  Object.assign(w, {
    entering: false, exiting: false, paused: false, hoveredSlug: 'a',
    tiles: new Map([['a', tile]]), app, pan, playback: { update: vi.fn() },
    worldC, fxLayer: { addChild: vi.fn() },
    tilesLayer: { addChild: vi.fn(), alpha: 1, filters: [] }, fieldsC: {}, debrisC: {},
    bursts: [], blanks: [], gaps: [], life: null, wall: null, misreg: null, labelEl: null,
    offQuality: null, offPage: null, offEnter: [], offEngine: [],
  });
  const unhover = vi.spyOn(w, 'unhover');
  return { w, app, pan, unhover, tile, worldC };
}

const back = () => win.fire('pageshow', { persisted: true });

describe('a floor a chapter flip destroyed while its film was opening is never restored', () => {
  for (const motion of ['full', 'calm'] as const) {
    it(`on a Back from the back cache (motion ${motion})`, () => {
      calm = motion === 'calm';
      const { w, pan, unhover } = liveFloor();
      w.enter('a');
      w.destroy();
      expect(back).not.toThrow();
      expect(pan.panTo).not.toHaveBeenCalled();
      expect(unhover).not.toHaveBeenCalled();
    });

    it(`nothing of the dead floor is left listening for a Back (motion ${motion})`, () => {
      calm = motion === 'calm';
      const { w } = liveFloor();
      w.enter('a');
      expect([win.count('pageshow'), win.count('pagehide')]).toEqual([1, 1]);
      w.destroy();
      expect([win.count('pageshow'), win.count('pagehide')]).toEqual([0, 0]);
    });

    it(`when the navigation stalls past the 4 s failsafe (motion ${motion})`, () => {
      calm = motion === 'calm';
      const { w, pan, unhover } = liveFloor();
      w.enter('a');
      w.destroy();
      expect(() => vi.advanceTimersByTime(4100)).not.toThrow();
      expect(pan.panTo).not.toHaveBeenCalled();
      expect(unhover).not.toHaveBeenCalled();
    });
  }
});

it('a floor that goes mid-burst takes the burst off the engine, which the next floor will stand on', () => {
  const { w, app, worldC } = liveFloor();
  w.enter('a');
  const [jitter] = app.ticker.add.mock.calls[0], filters = [...worldC.filters], ended = vi.fn();
  expect(filters).toHaveLength(2);
  for (const f of filters) f.on('destroy', ended);
  w.destroy();
  expect(app.ticker.remove).toHaveBeenCalledWith(jitter);
  expect(worldC.filters).toEqual([]);
  expect(ended).toHaveBeenCalledTimes(2);
});

it("a film pressed and then a tab: the burst's own filters are ended though others stand in their place", () => {
  const { w, worldC } = liveFloor(), ended = vi.fn();
  w.enter('a');
  for (const f of worldC.filters) f.on('destroy', ended);
  worldC.filters = [];
  w.destroy();
  expect(ended).toHaveBeenCalledTimes(2);
});

it('what the floor put on the engine (its ticker, its size, its canvas) comes off with it, once', () => {
  const { w } = liveFloor(), off = vi.fn();
  Object.assign(w, { offEngine: [off, off] });
  w.destroy();
  w.destroy();
  expect(off).toHaveBeenCalledTimes(2);
});

describe('a live floor still comes back as the visitor left it (as before)', () => {
  it('on a Back: the burst undone, the camera where it stood, the pane put down', () => {
    const { w, app, pan, unhover, tile, worldC } = liveFloor();
    w.enter('a');
    // (the films fade in the burst: their posters are drawn under them again until the floor is back at full light)
    expect(tile.cover.mock.calls).toEqual([[false]]);
    back();
    expect(tile.cover).toHaveBeenLastCalledWith(true);
    expect(app.ticker.remove).toHaveBeenCalledTimes(1);
    expect(worldC.filters).toEqual([]);
    expect(win.count('pagehide')).toBe(0);
    expect(pan.panTo).toHaveBeenCalledWith(12, 34);
    expect(unhover).toHaveBeenCalledTimes(1);
    expect(w.hoveredSlug).toBeNull();
  });

  it('with MOTION OFF on a Back, and by the failsafe when the navigation stalls', () => {
    calm = true;
    const first = liveFloor();
    first.w.enter('a');
    back();
    expect(first.unhover).toHaveBeenCalledTimes(1);
    expect(first.w.hoveredSlug).toBeNull();
    vi.clearAllTimers(); // (the first floor's own failsafe is not this case's)
    const second = liveFloor();
    second.w.enter('a');
    vi.advanceTimersByTime(4100);
    expect(second.unhover).toHaveBeenCalledTimes(1);
    expect(second.w.hoveredSlug).toBeNull();
  });

  // (the failsafe left the Back's restore armed: the visitor went on, moved the wall, opened another page, and Back put
  // the wall where it had stood at the press that never went anywhere)
  it('once the failsafe has put the floor back, a later Back moves nothing', () => {
    const { w, pan } = liveFloor();
    w.enter('a');
    vi.advanceTimersByTime(4100);
    expect(pan.panTo).toHaveBeenCalledTimes(1);
    expect(win.count('pageshow')).toBe(0);
    back();
    expect(pan.panTo).toHaveBeenCalledTimes(1);
  });
});
