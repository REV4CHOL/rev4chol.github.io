import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// THE FLOOR AFTER BACK. Chrome pauses every media element as it puts the page in the back cache and plays none of them
// again on the restore. The wall played again on a persisted pageshow (works/wall.ts resume), the panes' own loops did
// not: measured on a build, 11 of 14 own loops stood paused 11 s after Back from a film, each still counted as playing,
// until it was panned out of the view and back. The page owns play and pause, so the floor now plays again every pane
// the play plan has awake whose loop the browser paused, at the restore and when the tab shows again. It touches no
// sprite: a loop shows only once its source has presented a frame. The real watchPage and the real pane's replay run
// here, on a stand-in floor whose window and document keep the listeners.

vi.mock('../src/lib/transitions', () => ({ leaveTo: vi.fn() }));
vi.mock('../src/lib/sound', () => ({ sound: { click: vi.fn(), hover: vi.fn() } }));
vi.mock('../src/shell/cursor', () => ({ setCursorHand: vi.fn(), setCursorLabel: vi.fn() }));

import { Assets, TexturePool } from 'pixi.js';
import { GOD } from '../src/works/designs';
import { WorksWorld } from '../src/works/world';
import { ProjectTile } from '../src/works/tile';

type Handler = (e: { persisted?: boolean }) => void;
let winH: Record<string, Handler[]>;
let docH: Record<string, Handler[]>;
const doc = { hidden: false };

beforeEach(() => {
  winH = {};
  docH = {};
  const on = (m: Record<string, Handler[]>) => (t: string, f: Handler) => { (m[t] ??= []).push(f); };
  vi.stubGlobal('window', { addEventListener: on(winH), removeEventListener: () => undefined });
  vi.stubGlobal('document', Object.assign(doc, {
    addEventListener: on(docH),
    removeEventListener: () => undefined,
    documentElement: { classList: { contains: () => false } },
  }));
});
afterEach(() => {
  vi.unstubAllGlobals();
  doc.hidden = false;
});

const fire = (m: Record<string, Handler[]>, type: string, e: { persisted?: boolean } = {}) => { for (const f of m[type] ?? []) f(e); };

/** A pane as the browser leaves it: awake (`live`) or asleep, its loop paused or playing, its sprite as the frame gate
 *  left it; play() counts its calls and resolves, or refuses as a browser may. */
function pane(mode: 'live' | 'sleep', paused: boolean, opts: { refuse?: boolean; sprite?: boolean; video?: boolean } = {}) {
  const t = Object.create(ProjectTile.prototype) as ProjectTile;
  const video = {
    paused,
    ended: false,
    play: vi.fn(() => (opts.refuse ? Promise.reject(new Error('NotAllowedError')) : Promise.resolve())),
  };
  const videoSprite = { visible: opts.sprite ?? false };
  Object.assign(t, { mode, video: opts.video === false ? undefined : video, videoSprite });
  return { t, video, videoSprite };
}

/** ...and one with its pictures: a poster and a film, each a source that counts how often it was given back. */
function pictured(readyState = 4) {
  const p = pane('live', true, { sprite: true }), source = () => ({ unload: vi.fn() });
  const poster = source(), film = source(), frames: (() => void)[] = [];
  Object.assign(p.video, { readyState, requestVideoFrameCallback: (f: () => void) => { frames.push(f); } });
  Object.assign(p.videoSprite, { texture: { source: film } });
  Object.assign(p.t, { posterSprite: { texture: { source: poster } }, posterCover: { under: () => undefined }, frameSeen: true });
  return { ...p, poster, film, frame: () => frames.splice(0).forEach((f) => f()) };
}

/** A floor of these panes, standing (or under THE LIST, or leaving at a chapter flip, or mid-burst into a film), its
 *  page watched as create() watches it. */
function floor(panes: ReturnType<typeof pane>[], state: { paused?: boolean; exiting?: boolean; entering?: boolean } = {}) {
  const w = Object.create(WorksWorld.prototype) as WorksWorld;
  Object.assign(w, {
    tiles: new Map(panes.map((p, i) => [String(i), p.t])),
    wall: null,
    paused: state.paused ?? false,
    exiting: state.exiting ?? false,
    entering: state.entering ?? false,
  });
  (w as unknown as { watchPage(): void }).watchPage();
  return w;
}
const drawing = (w: WorksWorld) => {
  const app = { stop: vi.fn(), start: vi.fn() };
  Object.assign(w, { app });
  return app;
};

describe('the floor shown again from the back cache plays its own loops again', () => {
  it('a persisted pageshow plays every awake pane whose loop the browser paused, and nothing else', () => {
    const a = pane('live', true), b = pane('live', false), c = pane('sleep', true);
    floor([a, b, c]);
    fire(winH, 'pageshow', { persisted: true });
    expect(a.video.play).toHaveBeenCalledTimes(1);
    expect(b.video.play, 'a loop still playing is left as it is').not.toHaveBeenCalled();
    expect(c.video.play, "a sleeping pane is the play plan's to wake").not.toHaveBeenCalled();
  });

  it('with the burst into the film still on the floor: the restore that undoes it comes after, and the loops play', () => {
    const a = pane('live', true);
    floor([a], { entering: true });
    fire(winH, 'pageshow', { persisted: true });
    expect(a.video.play).toHaveBeenCalledTimes(1);
  });

  it('the tab shown again plays them too; a tab going hidden plays nothing', () => {
    const a = pane('live', true);
    floor([a]);
    doc.hidden = true;
    fire(docH, 'visibilitychange');
    expect(a.video.play).not.toHaveBeenCalled();
    doc.hidden = false;
    fire(docH, 'visibilitychange');
    expect(a.video.play).toHaveBeenCalledTimes(1);
  });

  it('nothing plays under THE LIST, on a floor leaving at a chapter flip, or on a fresh load', () => {
    const listed = pane('live', true), leaving = pane('live', true), fresh = pane('live', true);
    floor([listed], { paused: true });
    floor([leaving], { exiting: true });
    fire(winH, 'pageshow', { persisted: true });
    fire(docH, 'visibilitychange');
    expect(listed.video.play).not.toHaveBeenCalled();
    expect(leaving.video.play).not.toHaveBeenCalled();
    winH = {};
    floor([fresh]);
    fire(winH, 'pageshow', { persisted: false });
    expect(fresh.video.play).not.toHaveBeenCalled();
  });

  it('a page restored while hidden plays nothing, and a loop that ended is left as it is', () => {
    const a = pane('live', true), done = pane('live', true);
    done.video.ended = true;
    floor([a, done]);
    doc.hidden = true;
    fire(winH, 'pageshow', { persisted: true });
    expect(a.video.play, 'a hidden page decodes nothing').not.toHaveBeenCalled();
    doc.hidden = false;
    fire(winH, 'pageshow', { persisted: true });
    expect(a.video.play).toHaveBeenCalledTimes(1);
    expect(done.video.play, 'an ended loop was not paused by the browser').not.toHaveBeenCalled();
  });

  it('touches no sprite (the frame gate decides when a loop shows), and a refused play leaves the poster quietly', async () => {
    const gated = pane('live', true, { sprite: false }), refused = pane('live', true, { refuse: true, sprite: true });
    const none = pane('live', true, { video: false });
    const unhandled = vi.fn();
    process.on('unhandledRejection', unhandled);
    try {
      floor([gated, refused, none]);
      fire(winH, 'pageshow', { persisted: true });
      await new Promise((r) => setTimeout(r, 0));
    } finally {
      process.off('unhandledRejection', unhandled);
    }
    expect(gated.video.play).toHaveBeenCalledTimes(1);
    expect(gated.videoSprite.visible).toBe(false);
    expect(refused.video.play).toHaveBeenCalledTimes(1);
    expect(refused.videoSprite.visible).toBe(true);
    expect(unhandled).not.toHaveBeenCalled();
  });
});

// THE CARD'S SHARE OF A PAGE THAT WAITS IN THE BACK CACHE: a WORK page left for a film kept its whole floor on the card for as
// long as the browser kept the page.
describe('a floor on its way into the back cache gives the card its pictures back', () => {
  it('the posters, the films and the idle buffers go, nothing is drawn meanwhile, and Back draws at once', () => {
    const a = pictured(), b = pictured(), idle = TexturePool.getOptimalTexture(300, 200, 1, false), app = drawing(floor([a, b]));
    TexturePool.returnTexture(idle);
    fire(winH, 'pagehide', { persisted: true });
    expect(app.stop).toHaveBeenCalledTimes(1);
    for (const s of [a.poster, a.film, b.poster, b.film]) expect(s.unload).toHaveBeenCalledTimes(1);
    expect(idle.destroyed).toBe(true);
    expect(app.start).not.toHaveBeenCalled();
    fire(winH, 'pageshow', { persisted: true });
    expect(app.start).toHaveBeenCalledTimes(1);
    expect([a.videoSprite.visible, b.videoSprite.visible]).toEqual([true, true]); // (each still has the frame it stood on)
    expect(a.video.play).toHaveBeenCalledTimes(1);
  });

  it('the sheets go too, those alone that have come', () => {
    const come = { unload: vi.fn() };
    vi.spyOn(Assets.cache, 'has').mockImplementation((k) => k === GOD);
    vi.spyOn(Assets, 'get').mockImplementation(((k: string) => ({ source: k === GOD ? come : null })) as never);
    drawing(floor([]));
    fire(winH, 'pagehide', { persisted: true });
    expect(come.unload).toHaveBeenCalledTimes(1);
    vi.restoreAllMocks();
  });

  it('a film the browser took the frames from stays behind its poster until it has one', () => {
    const a = pictured(1);
    drawing(floor([a]));
    fire(winH, 'pagehide', { persisted: true });
    fire(winH, 'pageshow', { persisted: true });
    expect(a.videoSprite.visible).toBe(false);
    a.frame();
    expect(a.videoSprite.visible).toBe(true);
  });

  it('a page left for good gives nothing back, and THE LIST keeps its floor still after a Back', () => {
    const a = pictured(), app = drawing(floor([a]));
    fire(winH, 'pagehide', { persisted: false });
    fire(winH, 'pageshow', { persisted: true });
    expect(app.stop).not.toHaveBeenCalled();
    expect(app.start).not.toHaveBeenCalled();
    expect(a.poster.unload).not.toHaveBeenCalled();
    winH = {};
    const listed = drawing(floor([pictured()], { paused: true }));
    fire(winH, 'pagehide', { persisted: true });
    fire(winH, 'pageshow', { persisted: true });
    expect(listed.start).not.toHaveBeenCalled();
  });
});
