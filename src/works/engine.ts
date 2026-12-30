/** ONE ENGINE FOR THE PAGE. A change of tab used to end the graphics engine and start another: every shader built again, every
 *  sheet sent to the card again, and the browser kept waiting while the old one let go. The floors now take turns on one:
 *  the canvas, its card and its ticker stay, a floor puts itself on the `camera` and takes itself off again.
 *
 *  THE STAGE AND THE CAMERA ARE NEVER DESTROYED while the engine lives: Pixi keeps a drawing list for ever for every container
 *  it was asked to draw. Whoever makes such a container of their own keeps it as long as the engine, and says with
 *  `onEngineEnd` how it goes. NEVER MAKE THE CAMERA A RENDER GROUP (`isRenderGroup`), though panning would then move one matrix
 *  and not every child: the card would round the floor's places instead of the page, and the posters' dots and the hairlines
 *  came out otherwise on 1 pixel in 60 (2026-12-29). */
import { Application, Container, type Ticker } from 'pixi.js';
import { dprCap } from '../lib/env';
import { Pace } from '../lib/pace';
import { dropPixiTouchHook } from '../lib/pixi-touch-hook';
import { tickFps } from '../lib/quality';
import { dropSpare, minds } from './spare';

export interface Engine { app: Application; camera: Container }

let making: Promise<Engine> | null = null;
let engine: Engine | null = null;
let ends: (() => void)[] = [];

/** THE FLOOR'S CLOCK BY THE SCREEN'S (lib/pace.ts): whoever sets `maxFPS` (world.ts, rest.ts) says how many pictures a second it wants,
 *  0 for all a floor needs, which is 60; the ticker then ticks at every nth refresh, evenly. What is left out goes into the next tick's
 *  time. A drag, a wheel and a pinch move the floor as they come, and the next picture shows where it is by then. */
export function paced(ticker: Ticker): void {
  const pace = new Pace(), tick = ticker.update.bind(ticker);
  let cap = 0;
  Object.defineProperty(ticker, 'maxFPS', { configurable: true, get: () => cap, set: (fps: number) => { cap = fps; } });
  ticker.update = (now = performance.now()) => { if (pace.due(now, cap ? cap / tickFps(1) : 60)) tick(now); };
}

async function make(host: HTMLElement): Promise<Engine> {
  const app = new Application();
  await app.init({
    backgroundAlpha: 0,
    antialias: true,
    resolution: dprCap(),
    autoDensity: true,
    resizeTo: host,
  });
  dropPixiTouchHook(app);
  host.append(app.canvas);
  paced(app.ticker);
  minds(app.renderer.filter);
  return { app, camera: new Container() };
}

/** The page's engine, running, its stage empty and the camera beside it: whoever takes it puts the camera on the stage when
 *  there is something to see. Made at the first asking, and again after `dropEngine` or once its graphics card is gone. */
export async function takeEngine(host: HTMLElement): Promise<Engine> {
  if (engine && lost(engine.app)) dropEngine(); // (its card was taken away: nothing would be drawn on it)
  if (engine) {
    const { app } = engine, w = host.clientWidth, h = host.clientHeight, res = dprCap();
    // (the tier or the window may have changed while no floor was there to hear of it)
    if (app.renderer.resolution !== res || app.screen.width !== w || app.screen.height !== h) app.renderer.resize(w, h, res);
    app.start();
    return engine;
  }
  const mine = making ??= make(host);
  try {
    const made = await mine;
    if (making === mine) { making = null; engine = made; }
    return made;
  } catch (e) {
    if (making === mine) making = null; // (the next asking tries again)
    throw e;
  }
}

/** Something that must live as long as the engine: `end` is called once, just before the engine goes. */
export function onEngineEnd(end: () => void): void { ends.push(end); }

/** A container as Pixi makes it, whatever a floor did to it. */
function asNew(c: Container): void {
  c.removeAllListeners();
  if (c.filters?.length) c.filters = [];
  c.position.set(0, 0);
  c.scale.set(1, 1);
  c.pivot.set(0, 0);
  c.skew.set(0, 0);
  c.rotation = 0;
  c.alpha = 1;
  c.tint = 0xffffff;
  c.visible = true;
  c.sortableChildren = false;
  c.eventMode = 'passive';
  c.interactiveChildren = true;
  c.hitArea = null;
}

/** The floor has gone: the engine stands still, empty, as good as new. What the floor made is the floor's to destroy; anything
 *  it left on the stage or the camera goes here. */
export function clearEngine(): void {
  if (!engine) return;
  const { app, camera } = engine;
  app.stop();
  camera.removeFromParent();
  for (const c of [...app.stage.removeChildren(), ...camera.removeChildren()]) c.destroy({ children: true, context: true });
  asNew(app.stage);
  asNew(camera);
  forgetPointer(app);
  // (one empty picture, so that nothing of the old floor stands on the canvas until the next one is ready; a lost card has
  // none, and would only complain)
  if (!lost(app)) app.render();
  dropSpare();
}

/** Has the browser taken the card away? */
export function lost(app: Application): boolean {
  return (app.renderer as { gl?: WebGLRenderingContext }).gl?.isContextLost() ?? false;
}

/** Pixi remembers what the pointer was over and what it pressed (private fields: tests/engine.test.ts holds their shape). */
function forgetPointer(app: Application): void {
  const { events } = app.renderer;
  const b = events.rootBoundary as unknown as { mappingState: { trackingData: Record<number, unknown> }; eventPool: Map<unknown, unknown> };
  b.mappingState.trackingData = {};
  b.eventPool.clear();
  events.setCursor('default');
}

/** The engine goes, with its canvas and everything the card holds for it. */
export function dropEngine(): void {
  making?.then((late) => { if (engine !== late) end(late); }, () => { /* it never stood */ });
  making = null;
  const gone = engine;
  engine = null;
  for (const e of ends.splice(0)) e();
  if (gone) end(gone);
}

function end({ app, camera }: Engine): void {
  minds(null);
  if (!camera.destroyed) camera.destroy({ children: true, context: true });
  // (Pixi hands the card back as it goes; a card that is gone already would only complain)
  if (lost(app)) (app.renderer as unknown as { context: { extensions: { loseContext?: unknown } } }).context.extensions.loseContext = undefined;
  app.destroy(true, { children: true });
}
