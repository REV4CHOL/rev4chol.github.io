import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Texture as PixiTexture } from 'pixi.js';
import type { Project } from '../src/lib/content';
import type { ProjectTile as Pane } from '../src/works/tile';

// A REAL PANE ON STAND-IN VIDEOS: when its poster is drawn and when it is not (tests/poster-cover.test.ts has the rule).
// A pane must never stand black: wherever its film goes, its poster is back in the same call.

// (a film with two small copies: lib/small-loops.ts. A pane asks for one only on a floor that says how large it is drawn)
vi.mock('../src/lib/content', async (real) => ({
  ...(await real<typeof import('../src/lib/content')>()),
  smallLoops: () => [{ rows: 270, url: '/content/small/a-film-270.mp4' }, { rows: 400, url: '/content/small/a-film-400.mp4' }],
}));

type Fn = (...a: unknown[]) => void;
class FakeVideo {
  videoWidth = 640; videoHeight = 360; width = 0; height = 0; readyState = 4;
  HAVE_ENOUGH_DATA = 4; HAVE_FUTURE_DATA = 3; HAVE_CURRENT_DATA = 2;
  currentTime = 0; duration = 8; removeAttribute(): void { this.url = ''; }
  paused = true; ended = false; playbackRate = 1; muted = false; loop = false; playsInline = false; preload = '';
  private url = '';
  private on = new Map<string, Set<Fn>>();
  private waiting = new Map<number, Fn>();
  private n = 0;
  get src(): string { return this.url; }
  set src(v: string) { this.url = v; }
  addEventListener(t: string, f: Fn): void { if (!this.on.has(t)) this.on.set(t, new Set()); this.on.get(t)!.add(f); }
  removeEventListener(t: string, f: Fn): void { this.on.get(t)?.delete(f); }
  fire(t: string): void { for (const f of [...(this.on.get(t) ?? [])]) f({}); }
  requestVideoFrameCallback(f: Fn): number { this.waiting.set(++this.n, f); return this.n; }
  cancelVideoFrameCallback(h: number): void { this.waiting.delete(h); }
  play(): Promise<void> { this.paused = false; this.fire('play'); return Promise.resolve(); }
  pause(): void { this.paused = true; this.fire('pause'); }
  load(): void {}
  /** the loop's file is asked for, and its size is known */
  open(): void { this.fire('loadstart'); this.fire('loadedmetadata'); }
  present(): void { const due = [...this.waiting.values()]; this.waiting.clear(); for (const f of due) f(0, {}); }
}
class FakeCanvas { constructor(public width = 640, public height = 360) {} }

let ProjectTile: typeof Pane, videoTexture: (v: HTMLVideoElement) => PixiTexture;
let made: FakeVideo[] = [], now = 100000;
beforeAll(async () => {
  const ctx = { font: '', measureText: (s: string) => ({ width: s.length * 6, actualBoundingBoxAscent: 8, actualBoundingBoxDescent: 2 }) };
  vi.stubGlobal('OffscreenCanvas', class { getContext() { return ctx; } });
  vi.stubGlobal('CanvasRenderingContext2D', class {});
  vi.stubGlobal('HTMLVideoElement', FakeVideo);
  vi.stubGlobal('HTMLCanvasElement', FakeCanvas);
  vi.stubGlobal('requestAnimationFrame', () => 1);
  vi.stubGlobal('cancelAnimationFrame', () => {});
  vi.stubGlobal('window', Object.assign(globalThis, { matchMedia: () => ({ matches: true, addEventListener() {} }), innerWidth: 1920, innerHeight: 1080, outerWidth: 1920 }));
  vi.stubGlobal('location', { search: '' });
  vi.stubGlobal('document', {
    hidden: false, documentElement: { classList: { contains: () => true } }, fonts: { check: () => true },
    createElement: (tag: string) => { if (tag !== 'video') return { getContext: () => null, style: {} }; const v = new FakeVideo(); made.push(v); return v; },
  });
  ({ ProjectTile } = await import('../src/works/tile'));
  ({ videoTexture } = await import('../src/lib/video-texture'));
});
beforeEach(() => { made = []; vi.spyOn(performance, 'now').mockImplementation(() => now); });
afterEach(() => { vi.restoreAllMocks(); });

const FILM = { slug: 'a-film', title: 'A FILM', short: 'A FILM', year: 2026, role: 'Colorist', accent: '#c8ff00', tileSize: 'large', aspect: '16:9', film: { type: 'youtube', src: '' } } as unknown as Project;
const pane = (): Pane => new ProjectTile(FILM, { slug: 'a-film', u: 0, v: 0, w: 400, h: 225, col: 0, row: 0, mul: 1, tall: false } as never, { canvas: new FakeCanvas() as unknown as HTMLCanvasElement, degraded: false });
/** Let Pixi's VideoSource finish loading (tests/wall.test.ts). */
const settle = async (): Promise<void> => { for (let i = 0; i < 10; i++) await Promise.resolve(); };
const wallOf = async (): Promise<{ tex: PixiTexture; v: FakeVideo }> => { const v = new FakeVideo(); void v.play(); const tex = videoTexture(v as unknown as HTMLVideoElement); await settle(); return { tex, v }; };
/** a pane playing its own loop, its first frame on the screen */
const playing = async (t: Pane): Promise<FakeVideo> => { t.wake(); const v = made.at(-1)!; v.open(); await settle(); v.present(); v.present(); return v; };

describe("a pane's poster", () => {
  it('stands until its own loop has a frame, goes under it, and is back in the call that puts the pane to sleep', async () => {
    const t = pane();
    t.wake();
    const v = made.at(-1)!;
    v.open(); await settle();
    expect([t.videoSprite!.visible, t.posterSprite.visible]).toEqual([false, true]);
    v.present();
    expect(t.videoSprite!.visible).toBe(true);
    v.present();
    expect(t.posterSprite.visible).toBe(false);
    t.sleep();
    expect([t.videoSprite!.visible, t.posterSprite.visible]).toEqual([false, true]);
    t.wake(); // (awake again on the frame it stopped at: the poster goes with the next one)
    expect([t.videoSprite!.visible, t.posterSprite.visible]).toEqual([true, true]);
    v.present();
    expect(t.posterSprite.visible).toBe(false);
  });

  it('is back in the call that lets the loop go, and the call that gives the wall its tile back', async () => {
    const t = pane();
    await playing(t);
    expect(t.posterSprite.visible).toBe(false);
    t.releaseVideo();
    expect(t.posterSprite.visible).toBe(true);
    const { tex, v } = await wallOf();
    t.setWall(tex);
    expect(t.posterSprite.visible).toBe(true);
    v.present();
    expect(t.posterSprite.visible).toBe(false);
    t.setWall(null);
    expect(t.posterSprite.visible).toBe(true);
    v.present();
    expect(t.posterSprite.visible).toBe(true);
  });

  it('stands through a change of clip, until the new one has a frame', async () => {
    const t = pane(), v = await playing(t);
    v.src = '/hover.mp4';
    v.fire('loadstart');
    expect([t.videoSprite!.visible, t.posterSprite.visible]).toEqual([false, true]);
    v.present(); v.present();
    expect([t.videoSprite!.visible, t.posterSprite.visible]).toEqual([true, false]);
  });

  it("over a wall, the pane's own loop coming and going never leaves it without a picture", async () => {
    const t = pane(), { tex, v: wall } = await wallOf();
    t.setWall(tex); wall.present();
    const own = await playing(t);
    expect(t.posterSprite.visible).toBe(false);
    t.sleep(); // (back to the wall's tile: the poster lies under it until its next frame)
    expect(t.posterSprite.visible).toBe(true);
    wall.present();
    expect(t.posterSprite.visible).toBe(false);
    own.present();
    expect(t.posterSprite.visible).toBe(false);
  });

  it('is drawn again before the floor dims, and until a frame after the light is back', async () => {
    const t = pane(), v = await playing(t);
    t.cover(false);
    expect(t.posterSprite.visible).toBe(true);
    v.present(); v.present();
    expect(t.posterSprite.visible).toBe(true);
    t.cover(true);
    expect(t.posterSprite.visible).toBe(true);
    v.present();
    expect(t.posterSprite.visible).toBe(false);
  });

  it('given back, its canvas is emptied; given back twice, nothing of any other pane is touched', () => {
    const t = pane(), canvas = t.posterSprite.texture.source.resource as FakeCanvas, empty = pane();
    t.destroyPoster();
    expect([canvas.width, canvas.height]).toEqual([0, 0]);
    t.destroyPoster();
    expect(t.posterSprite.texture.destroyed).toBe(false);
    expect((empty.posterSprite.texture.source.resource as FakeCanvas).width).toBe(640);
  });

  it("is never one the card lets go of by itself (Pixi's collector): it must be there at once when a film wakes", () => {
    expect(pane().posterSprite.texture.source.autoGarbageCollect).toBe(false);
  });
});

// SMALL LOOPS (owner, 2027-01-01): a pane opens with the small copy that fills it, and steps up to its loop unseen.
describe("a pane's small copy", () => {
  const SMALL = '/content/small/a-film-270.mp4', LOOP = 'projects/a-film/';
  /** the pane drawn at so many of the screen's rows at rest */
  const at = (t: Pane, rows: number): void => { const k = rows / (225 * Math.hypot(0.8, 0.4)); t.dense = () => k; };
  const later = (ms: number): number => (now += ms);
  /** the newcomer loads, lands on the same moment and shows a frame */
  const arrive = async (old: FakeVideo, next: FakeVideo): Promise<void> => {
    next.fire('loadedmetadata');
    old.currentTime = next.currentTime;
    next.fire('seeked'); next.present(); await settle();
  };

  it('is what it opens with where it fills the pane; beside a wall, or larger than any copy, the loop itself', () => {
    const src = (rows: number): string => { const t = pane(); if (rows) at(t, rows); t.wake(); return made.at(-1)!.src; };
    expect(src(250)).toBe(SMALL);
    expect(src(390)).toBe('/content/small/a-film-400.mp4');
    expect(src(500)).toContain(LOOP);
    expect(src(0)).toContain(LOOP);
  });

  it('plays on until the loop plays the same moment, and never uncovers the poster', async () => {
    const t = pane(); at(t, 250);
    const small = await playing(t);
    expect(t.refine(later(1000), true)).toBe(false);
    at(t, 500);
    expect(t.refine(later(100), true), 'a moment first: the pointer may only be passing').toBe(false);
    expect(t.refine(later(250), true)).toBe(true);
    const loop = made.at(-1)!, sprite = t.videoSprite;
    expect([loop === small, loop.src.includes(LOOP), t.video === (small as never), sprite!.visible]).toEqual([false, true, true, true]);
    await arrive(small, loop);
    expect(t.video).toBe(loop);
    expect([t.videoSprite!.visible, t.videoSprite === sprite, sprite!.destroyed, small.paused]).toEqual([true, false, true, true]);
    expect(t.card.children.includes(t.videoSprite!)).toBe(true);
    at(t, 250);
    expect([t.refine(later(1000), true), made.length]).toEqual([false, 2]); // (never back down)
  });

  it('a pointer that leaves, a pane put to sleep and a floor that is busy fetch nothing', async () => {
    const t = pane(); at(t, 250); await playing(t); at(t, 500);
    t.refine(later(100), true); at(t, 250); t.refine(later(100), true); at(t, 500); t.refine(later(150), true);
    expect(made.length, 'the moment is counted afresh').toBe(1);
    expect([t.refine(later(300), false), made.length]).toEqual([false, 1]);
    expect([t.refine(later(10), true), made.length]).toEqual([true, 2]);
    const loop = made.at(-1)!;
    t.sleep();
    expect([loop.src, loop.paused]).toEqual(['', true]);
    loop.fire('loadedmetadata'); loop.fire('seeked'); loop.present();
    expect(t.video).toBe(made[0]);
  });

  it('a pane pointed at is measured as it stands, one put down again as it will lie', async () => {
    const t = pane(); at(t, 250); await playing(t);
    Object.assign(t.m, { a: 2, b: 0, c: 0, d: 2 }); // (upright, twice its card)
    for (let i = 0; i < 5; i++) expect(t.refine(later(300), true)).toBe(false);
    t.refine(later(300), true, true);
    expect([t.refine(later(300), true, true), made.length]).toEqual([true, 2]);
    expect([t.refine(later(300), true), made[1].src], 'put down before it came: called off').toEqual([false, '']);
  });

  it('a copy that does not come gives way to the loop; a loop that fails beside its copy leaves the copy playing', async () => {
    const t = pane(); at(t, 250); t.wake();
    const v = made.at(-1)!;
    expect(v.src).toBe(SMALL);
    v.fire('error');
    expect([v.src.includes(LOOP), t.mode]).toEqual([true, 'live']);
    const u = pane(); at(u, 250); const small = await playing(u); at(u, 500);
    u.refine(later(10), true); u.refine(later(300), true);
    made.at(-1)!.fire('error');
    const n = made.length;
    expect([u.video === (small as never), u.videoSprite!.visible]).toEqual([true, true]);
    u.refine(later(300), true); u.refine(later(300), true);
    expect(made.length, 'not asked again at once').toBe(n);
    u.refine(later(31000), true);
    expect(made.length).toBe(n + 1);
  });
});
