// @vitest-environment node
import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// ONE ENGINE FOR THE PAGE (src/works/engine.ts): the floors take turns on it. Pixi's containers are the real ones; the
// application, which needs a card, is a stand-in that counts.

vi.stubGlobal('navigator', { userAgent: 'node' });

const made: FakeApp[] = [];
let failNext = false;
class FakeApp {
  stage!: InstanceType<typeof Container>;
  canvas = { id: 'canvas' };
  ticker = { maxFPS: 0, update: () => {} };
  screen = { width: 0, height: 0 };
  calls: string[] = [];
  options: Record<string, unknown> = {};
  lost = false;
  boundary = { mappingState: { trackingData: { 1: { overTargets: ['an old pane'] } } as Record<number, unknown> }, eventPool: new Map([['a', ['an old event']]]) };
  renderer = {
    resolution: 1,
    gl: { isContextLost: () => this.lost },
    context: { extensions: { loseContext: {} as object | undefined } },
    filter: { _filterStack: [], _globalFilterBindGroup: { resources: {} } },
    accessibility: { _destroyTouchHook: () => { this.calls.push('hook'); } },
    events: { rootBoundary: this.boundary, setCursor: (c: string) => { this.calls.push(`cursor ${c}`); } },
    resize: (w: number, h: number, r: number) => { this.calls.push(`resize ${w} ${h} ${r}`); this.screen = { width: w, height: h }; this.renderer.resolution = r; },
  };
  async init(options: Record<string, unknown>) {
    if (failNext) { failNext = false; throw new Error('no card'); }
    this.options = options;
    this.stage = new Container();
    const host = options.resizeTo as { clientWidth: number; clientHeight: number };
    this.screen = { width: host.clientWidth, height: host.clientHeight };
    this.renderer.resolution = options.resolution as number;
    made.push(this);
  }
  start() { this.calls.push('start'); }
  stop() { this.calls.push('stop'); }
  render() { this.calls.push(`render ${this.stage.children.length}`); }
  destroy(...how: unknown[]) { this.calls.push(`destroy ${JSON.stringify(how)}`); this.stage.destroy(); }
}

let cap = 2;
vi.mock('../src/lib/env', () => ({ dprCap: () => cap }));
vi.mock('pixi.js', async (real) => ({ ...(await real<typeof import('pixi.js')>()), Application: FakeApp }));

const { Container, Graphics, EventBoundary, TexturePool } = await import('pixi.js');
const { clearEngine, dropEngine, onEngineEnd, takeEngine } = await import('../src/works/engine');

const appended: unknown[] = [];
const host = { clientWidth: 1200, clientHeight: 700, append: (c: unknown) => { appended.push(c); } } as unknown as HTMLElement & { clientWidth: number; clientHeight: number };
const fake = (app: unknown) => app as FakeApp;

beforeEach(() => { made.length = 0; appended.length = 0; cap = 2; Object.assign(host, { clientWidth: 1200, clientHeight: 700 }); });
afterEach(() => dropEngine());

describe('one engine for the page', () => {
  it('whose card was taken away is not handed out again: the next floor has a new one', async () => {
    const a = await takeEngine(host);
    fake(a.app).lost = true;
    const b = await takeEngine(host);
    expect(b.app).not.toBe(a.app);
    expect(fake(a.app).calls.filter((c) => c.startsWith('destroy'))).toHaveLength(1);
    expect(fake(a.app).renderer.context.extensions.loseContext).toBeUndefined(); // (Pixi does not hand back a card it has not got)
    expect(made).toHaveLength(2);
  });

  it('is made once, as the floor always asked for it, and handed out again', async () => {
    const a = await takeEngine(host);
    clearEngine();
    const b = await takeEngine(host);
    expect(b.app).toBe(a.app);
    expect(b.camera).toBe(a.camera);
    expect(made).toHaveLength(1);
    expect(made[0].options).toEqual({ backgroundAlpha: 0, antialias: true, resolution: 2, autoDensity: true, resizeTo: host });
    expect(made[0].calls[0]).toBe('hook');
    expect(appended).toEqual([made[0].canvas]);
    expect(made[0].calls.at(-1)).toBe('start');
  });

  it('is made once for two who ask at the same time', async () => {
    const [a, b] = await Promise.all([takeEngine(host), takeEngine(host)]);
    expect(a.app).toBe(b.app);
    expect(made).toHaveLength(1);
  });

  it('the camera is a plain container, and waits beside the stage', async () => {
    const { app, camera } = await takeEngine(host);
    expect(camera.isRenderGroup).toBe(false); // (the posters' dots and the hairlines are drawn otherwise on one)
    expect(camera.parent).toBeNull();
    expect(app.stage.children).toHaveLength(0);
  });

  it('takes the size and the resolution of the moment, and only when they have changed', async () => {
    const { app } = await takeEngine(host);
    clearEngine();
    await takeEngine(host);
    expect(fake(app).calls.filter((c) => c.startsWith('resize'))).toEqual([]);
    clearEngine();
    cap = 1;
    host.clientWidth = 900;
    await takeEngine(host);
    expect(fake(app).calls.filter((c) => c.startsWith('resize'))).toEqual(['resize 900 700 1']);
  });

  it('one that would not start is asked for afresh', async () => {
    failNext = true;
    await expect(takeEngine(host)).rejects.toThrow('no card');
    await expect(takeEngine(host)).resolves.toBeTruthy();
    expect(made).toHaveLength(1);
  });
});

describe('cleared for the next floor', () => {
  it('nothing of the old one is left on the stage, the camera or the canvas', async () => {
    const { app, camera } = await takeEngine(host);
    const left = new Graphics().rect(0, 0, 9, 9).fill(0xffffff), context = left.context, loose = new Container();
    camera.addChild(left);
    app.stage.addChild(camera, loose);
    const heard = vi.fn();
    for (const c of [app.stage, camera]) {
      c.on('pointertap', heard);
      c.position.set(40, 50); c.scale.set(0.4); c.pivot.set(3, 4); c.alpha = 0.5; c.rotation = 1; c.tint = 0x808080;
      c.eventMode = 'static'; c.hitArea = { contains: () => true }; c.sortableChildren = true; c.visible = false;
    }
    clearEngine();
    expect(left.destroyed && context.destroyed && loose.destroyed).toBe(true);
    expect(app.stage.destroyed || camera.destroyed).toBe(false);
    for (const c of [app.stage, camera]) {
      expect(c.children).toHaveLength(0);
      expect([c.x, c.y, c.scale.x, c.scale.y, c.pivot.x, c.pivot.y, c.rotation, c.alpha, c.tint, c.visible]).toEqual([0, 0, 1, 1, 0, 0, 0, 1, 0xffffff, true]);
      expect([c.eventMode, c.hitArea, c.sortableChildren]).toEqual(['passive', null, false]);
      c.emit('pointertap', {} as never);
    }
    expect(heard).not.toHaveBeenCalled();
    // (it stands still, draws the empty stage once, and the pointer has nothing under it)
    expect(fake(app).calls.slice(-3)).toEqual(['stop', 'cursor default', 'render 0']);
    expect(fake(app).boundary.mappingState.trackingData).toEqual({});
    expect(fake(app).boundary.eventPool.size).toBe(0);
  });

  it('gives the idle buffers back', async () => {
    await takeEngine(host);
    const idle = TexturePool.getOptimalTexture(300, 200, 1, false);
    TexturePool.returnTexture(idle);
    clearEngine();
    expect(idle.destroyed).toBe(true);
  });

  it('a lost card is not asked to draw', async () => {
    const { app } = await takeEngine(host);
    fake(app).lost = true;
    clearEngine();
    expect(fake(app).calls.some((c) => c.startsWith('render'))).toBe(false);
  });

  it('with no engine there is nothing to clear', () => { expect(() => clearEngine()).not.toThrow(); });
});

describe('dropped', () => {
  it('goes whole, what lives as long as it first, and the next asking makes another', async () => {
    const { app, camera } = await takeEngine(host), end = vi.fn(() => { expect(camera.destroyed).toBe(false); });
    onEngineEnd(end);
    clearEngine();
    expect(end).not.toHaveBeenCalled();
    dropEngine();
    expect(end).toHaveBeenCalledOnce();
    expect(camera.destroyed).toBe(true);
    expect(fake(app).calls.at(-1)).toBe('destroy [true,{"children":true}]');
    dropEngine();
    expect(end).toHaveBeenCalledOnce();
    const next = await takeEngine(host);
    expect(next.app).not.toBe(app);
    expect(next.camera).not.toBe(camera);
  });

  it('even while it is still being made', async () => {
    const asked = takeEngine(host);
    dropEngine();
    const { app } = await asked;
    await Promise.resolve();
    expect(fake(app).calls.at(-1)).toMatch(/^destroy/);
    expect((await takeEngine(host)).app).not.toBe(app);
  });
});

it("Pixi's own memory of the pointer has the shape the engine clears", () => {
  const b = new EventBoundary(new Container()) as unknown as { mappingState: { trackingData: object }; eventPool: unknown };
  expect(b.mappingState.trackingData).toEqual({});
  expect(b.eventPool).toBeInstanceOf(Map);
});

it('the floor takes its engine from here and never makes one', () => {
  const world = readFileSync('src/works/world.ts', 'utf8');
  expect(world).not.toMatch(/new Application\(/);
  expect(world).toMatch(/await takeEngine\(host\)/);
});

it('a floor half built is neither seen nor touched: it goes onto the stage, listens and plays after its last pause', () => {
  const world = readFileSync('src/works/world.ts', 'utf8');
  const build = world.slice(world.indexOf('private async build('), world.indexOf('THE PAGE SHOWS AGAIN'));
  const last = build.lastIndexOf('await ');
  expect(build.match(/await breath\(\)/g)).toHaveLength(5);
  for (const act of ['app.stage.addChild(w.worldC)', "app.stage.eventMode = 'static'", "app.canvas.addEventListener('pointerleave'", "app.renderer.on('resize', onSize)", 'if (!underList()) onSize()', 'quality.on(onTier)', 'app.ticker.add(tick)', 'w.takeMode(w.modeNow());\n    w.offQuality', 'w.watchPage()', 'offerFloorReadings(']) {
    expect(build.replace(/\r/g, '').indexOf(act), act).toBeGreaterThan(build.slice(0, last).replace(/\r/g, '').length);
  }
});
