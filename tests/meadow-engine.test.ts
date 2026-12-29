// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// THE MEADOW IS DRAWN ONCE FOR THE ENGINE (src/works/meadow/view.ts, src/works/engine.ts): its scene, shaders, picture and
// quad go from floor to floor. Building it and looking at it again took 166 ms of every change of tab on a slow laptop.
// Pixi's scene is the real one; the card, the shaders' code and the sheets are stand-ins.

vi.stubGlobal('navigator', { userAgent: 'node' });
/** enough of a canvas for Pixi to take it as one (no DOM in the tests) */
class FakeCanvas { width = 1; height = 1; getContext() { return { fillRect: () => {}, fillStyle: '' }; } }
vi.stubGlobal('HTMLCanvasElement', FakeCanvas);
vi.stubGlobal('document', { createElement: () => new FakeCanvas(), documentElement: { classList: { contains: () => false } } });

const { Assets, Container, Graphics } = await import('pixi.js');
vi.mock('../src/works/meadow/light', async () => {
  const { Shader: S } = await import('pixi.js');
  const one = () => new S({ resources: { u: {} } } as never);
  return { groundShader: one, quadShader: one, setUniform: vi.fn() };
});
vi.mock('../src/works/designs', async () => {
  const { Texture: T, TextureSource: Source } = await import('pixi.js');
  return { MEADOW: ['a', 'b', 'c'], design: vi.fn(async () => new T({ source: new Source({ width: 2048, height: 2048 }) })) };
});
const { design } = await import('../src/works/designs');
const { dropEngine } = await import('../src/works/engine');
const { setUniform } = await import('../src/works/meadow/light');
const { mountMeadow } = await import('../src/works/meadow/view');
const { MARK } = await import('../src/works/meadow/plan');

/** What a card that draws the first picture right reads back, in the order it is asked (view.ts looksRight). */
const RIGHT = [[...MARK], [90, 160, 40, 255], [20, 60, 200, 255], [30, 60, 160, 255], [0, 0, 0, 0], [90, 160, 40, 255]];
let answers: number[][] = [], reads = 0;
const heard = new Map<string, Set<() => void>>();
const canvas = {
  addEventListener: (t: string, f: () => void) => { heard.set(t, (heard.get(t) ?? new Set()).add(f)); },
  removeEventListener: (t: string, f: () => void) => { heard.get(t)?.delete(f); },
};
const render = vi.fn();
const app = {
  canvas,
  renderer: { type: 1, context: { webGLVersion: 2 }, resolution: 1, render, extract: { pixels: () => ({ pixels: new Uint8Array(answers[reads++ % answers.length]) }) } },
} as unknown as Parameters<typeof mountMeadow>[0];

const carpet = { minX: -900, maxX: 900, minY: -500, maxY: 500 } as Parameters<typeof mountMeadow>[2];
const wide = { ...carpet, minX: -1800, maxX: 1800, minY: -1000, maxY: 1000 };
const view = { x: -1e5, y: -1e5, w: 2e5, h: 2e5 };
const floor = (on = carpet) => {
  const camera = new Container(), slab = new Graphics(), m = mountMeadow(app, camera, on, slab);
  camera.addChild(slab, m.layer);
  const go = () => { m.destroy(); camera.destroy({ children: true, context: true }); };
  return { m, slab, go };
};
const settled = () => new Promise((r) => setTimeout(r));

beforeEach(() => { answers = RIGHT.map((a) => [...a]); reads = 0; render.mockClear(); vi.mocked(design).mockClear(); vi.spyOn(Assets.cache, 'has').mockImplementation((k) => typeof k === 'string'); });
afterEach(() => { dropEngine(); expect(heard.get('webglcontextrestored')?.size ?? 0).toBe(0); vi.restoreAllMocks(); });

describe('the meadow goes from floor to floor', () => {
  it('is built and looked at for the first floor alone, and the next has it at once, at its own size', async () => {
    const a = floor();
    expect(a.slab.visible).toBe(false);
    await settled();
    expect(a.m.state().stands).toBe(true);
    expect([render.mock.calls.length, reads]).toEqual([1, 6]);
    const quad = a.m.layer.children[0], picture = a.m.picture, size = quad.scale.x;
    a.go();
    expect(a.m.state()).toEqual({ stands: false, frame: -1 });
    expect(quad.destroyed || picture!.destroyed).toBe(false);

    const b = floor(wide);
    expect(b.m.state().stands).toBe(true); // (no wait: it stands in the floor's first frame)
    expect(b.slab.visible).toBe(false);
    expect(b.m.layer.children.length === 1 && b.m.layer.children[0] === quad).toBe(true); // (a scene is never printed: it has no end)
    expect(quad.scale.x).toBeGreaterThan(size * 1.5);
    expect(quad.alpha).toBe(1);
    expect(b.m.picture === picture).toBe(true);
    expect([render.mock.calls.length, reads, vi.mocked(design).mock.calls.length]).toEqual([1, 6, 3]);
    b.go();
  });

  it('a floor that leaves before the files have come builds nothing; the next one does', async () => {
    const a = floor();
    a.go();
    const b = floor();
    await settled();
    expect(render).toHaveBeenCalledTimes(1);
    expect(b.m.state().stands).toBe(true);
    b.go();
  });

  it('a machine that draws it wrong keeps the slab, on every floor, and is not asked twice', async () => {
    answers[1] = [0, 0, 0, 0];
    const a = floor();
    await settled();
    expect([a.m.state().stands, a.slab.visible]).toEqual([false, true]);
    a.go();
    const b = floor();
    expect([b.m.state().stands, b.slab.visible]).toEqual([false, true]);
    await settled();
    expect(reads).toBe(6);
    b.go();
  });

  it('is drawn again after a lost card has come back, whichever floor stands by then', async () => {
    const a = floor();
    await settled();
    a.go();
    const b = floor();
    b.m.tick(0, view);
    expect(render).toHaveBeenCalledTimes(1); // (the same frame of the day)
    for (const f of heard.get('webglcontextrestored')!) f();
    b.m.tick(0, view);
    expect(render).toHaveBeenCalledTimes(2);
    expect(vi.mocked(setUniform).mock.calls.at(-1)?.[1]).toBe('uFrame');
    b.go();
  });

  it('coming while the card is lost, it waits for the card and is not taken for a wrong one', async () => {
    let gone = true;
    Object.assign(app.renderer, { gl: { isContextLost: () => gone } });
    answers = [[0, 0, 0, 0]];
    const a = floor();
    await settled();
    expect([render.mock.calls.length, a.slab.visible]).toEqual([0, false]);
    gone = false;
    answers = RIGHT;
    for (const f of heard.get('webglcontextrestored')!) f();
    heard.get('webglcontextrestored')!.clear(); // (heard once)
    await settled();
    expect([a.m.state().stands, a.slab.visible]).toEqual([true, false]);
    a.go();
  });

  it('goes with the engine, and the next engine has its own', async () => {
    const a = floor();
    await settled();
    const quad = a.m.layer.children[0], picture = a.m.picture!;
    a.go();
    dropEngine();
    expect(quad.destroyed && picture.destroyed).toBe(true);
    const b = floor();
    expect(b.m.state().stands).toBe(false);
    await settled();
    expect(b.m.state().stands).toBe(true);
    expect(b.m.picture === picture).toBe(false);
    b.go();
  });
});
