import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// THE GRAPHICS CARD TAKEN AWAY UNDER THE FLOOR (src/works/world.ts watchCard): a driver starts again, a laptop changes cards,
// too many pages want it. Pixi takes the card back when the browser offers it; the floor draws nothing meanwhile, waits
// three seconds, and otherwise tells the page. The real watchCard, pause and resume run here on a stand-in floor.

vi.mock('../src/lib/transitions', () => ({ leaveTo: vi.fn() }));
vi.mock('../src/lib/sound', () => ({ sound: { click: vi.fn(), hover: vi.fn() } }));
vi.mock('../src/shell/cursor', () => ({ setCursorHand: vi.fn(), setCursorLabel: vi.fn() }));

import { Container, Text } from 'pixi.js';
import { ProjectTile } from '../src/works/tile';
import { WorksWorld } from '../src/works/world';

const doc = { hidden: false };
beforeEach(() => {
  vi.useFakeTimers();
  doc.hidden = false;
  vi.stubGlobal('document', doc);
});
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

/** A floor as it stands on the engine, one pane playing its own loop. */
function floor(state: Record<string, unknown> = {}) {
  const heard = new Map<string, () => void>();
  const canvas = {
    addEventListener: (t: string, f: () => void) => { heard.set(t, f); },
    removeEventListener: (t: string, f: () => void) => { if (heard.get(t) === f) heard.delete(t); },
  };
  const app = { canvas, drawing: true, stop() { app.drawing = false; }, start() { app.drawing = true; } };
  const frames: (() => void)[] = [];
  const pane = Object.assign(Object.create(ProjectTile.prototype), {
    mode: 'live', frameSeen: true, videoSprite: { visible: true, texture: { source: {} } }, posterCover: { under: () => undefined },
    video: { readyState: 4, requestVideoFrameCallback: (f: () => void) => { frames.push(f); } },
  });
  const worldC = new Container(), words = new Text({ text: 'a pane\'s name' }), group = new Container();
  group.addChild(words);
  worldC.addChild(group);
  const afresh = vi.spyOn(words, 'unload').mockImplementation(() => undefined);
  const onLost = vi.fn();
  const w = Object.assign(Object.create(WorksWorld.prototype), {
    app, worldC, tiles: new Map([['a', pane]]), wall: null, hooks: { onLost }, offEngine: [], offPage: () => undefined,
    paused: false, away: false, blind: false, exiting: false, ...state,
  });
  w.watchCard();
  return { w, app, pane, afresh, onLost, heard, fire: (t: string) => heard.get(t)?.(), frame: () => frames.splice(0).forEach((f) => f()) };
}
const LOST = 'webglcontextlost', BACK = 'webglcontextrestored';

describe('a graphics card taken away', () => {
  it('and given back in time: nothing is drawn meanwhile, then the texts are set afresh and the poster stands until the film has a frame', () => {
    const f = floor();
    f.fire(LOST);
    expect(f.app.drawing).toBe(false);
    vi.advanceTimersByTime(2900);
    f.fire(BACK);
    expect(f.app.drawing).toBe(true);
    expect(f.afresh).toHaveBeenCalledTimes(1);
    expect(f.pane.videoSprite.visible).toBe(false);
    f.frame();
    expect(f.pane.videoSprite.visible).toBe(true);
    vi.advanceTimersByTime(60_000);
    expect(f.onLost).not.toHaveBeenCalled();
  });

  // (an older Safari or Firefox: the pane stood on its poster for the rest of the visit while its film played under it)
  it('a browser that cannot say when a frame is shown: the film is back once it holds one it can draw', () => {
    const f = floor(), ready: (() => void)[] = [];
    f.pane.video = { readyState: 4, addEventListener: (t: string, g: () => void) => { if (t === 'canplay') ready.push(g); } };
    f.fire(LOST);
    f.fire(BACK);
    expect(f.pane.videoSprite.visible).toBe(true);
    f.pane.video.readyState = 1;
    f.fire(LOST);
    f.fire(BACK);
    expect(f.pane.videoSprite.visible).toBe(false);
    ready.forEach((g) => g());
    expect(f.pane.videoSprite.visible).toBe(true);
  });

  it('and not given back: the page is told after three seconds, once', () => {
    const f = floor();
    f.fire(LOST);
    vi.advanceTimersByTime(2900);
    expect(f.onLost).not.toHaveBeenCalled();
    vi.advanceTimersByTime(200);
    expect(f.onLost).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(60_000);
    expect(f.onLost).toHaveBeenCalledTimes(1);
  });

  it('a floor half built, and a hidden page, wait: told when it stands, when it shows', () => {
    const f = floor({ offPage: null });
    f.fire(LOST);
    vi.advanceTimersByTime(3100);
    expect(f.onLost).not.toHaveBeenCalled();
    f.w.offPage = () => undefined;
    doc.hidden = true;
    vi.advanceTimersByTime(30_000);
    expect(f.onLost).not.toHaveBeenCalled();
    doc.hidden = false;
    vi.advanceTimersByTime(3100);
    expect(f.onLost).toHaveBeenCalledTimes(1);
  });

  it('THE LIST over it: a card given back does not start the floor, and leaving THE LIST does not start one without a card', () => {
    const f = floor({ paused: true });
    f.app.stop();
    f.fire(LOST);
    f.fire(BACK);
    expect(f.app.drawing).toBe(false);
    f.fire(LOST);
    Object.assign(f.w, { measureTabs: () => undefined, takeMode: () => undefined, modeNow: () => 'own' });
    f.w.resume();
    expect(f.app.drawing).toBe(false);
    f.fire(BACK);
    expect(f.app.drawing).toBe(true);
  });

  it('a floor that goes takes its ears off the canvas, and tells nobody', () => {
    const f = floor();
    f.fire(LOST);
    for (const off of f.w.offEngine) off();
    vi.advanceTimersByTime(10_000);
    expect(f.onLost).not.toHaveBeenCalled();
    expect(f.heard.size).toBe(0);
  });
});
