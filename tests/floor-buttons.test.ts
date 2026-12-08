import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
// (the event mixin first: without it a Container in node has no isInteractive, and the boundary's hit test throws)
import 'pixi.js/events';
import { Container, EventBoundary, FederatedPointerEvent, Rectangle } from 'pixi.js';

// A FLOOR PANE PRESSED WITH ANOTHER MOUSE BUTTON. Pixi sends `pointertap` for every mouse button, after its
// `rightclick` or `click`: a right click opened the film in the same tab under the browser's menu, and a middle click
// (a visitor expects a new tab) did the same. The floor's taps now read the button; the floor's drag too
// (tests/input.test.ts). The handlers run here as world.ts ships them, cut from its source, under Pixi's own boundary.

const world = readFileSync('src/works/world.ts', 'utf8');

/** The handler world.ts gives `head`, cut from the source up to its closing brace, as a function of the names it uses
 *  from its surroundings. */
function handlerOf(head: string, names: string[]): (...outer: unknown[]) => (e: FederatedPointerEvent) => void {
  const at = world.indexOf(head);
  if (at < 0) throw new Error(`world.ts has no ${head}`);
  const start = at + head.length;
  let depth = 0;
  let end = world.indexOf('{', start);
  for (; end < world.length; end++) {
    if (world[end] === '{') depth++;
    else if (world[end] === '}' && --depth === 0) break;
  }
  return new Function(...names, `return (${world.slice(start, end + 1)});`) as never;
}

/** A floor of one pane: a stage and a 100 x 100 pane on it, under Pixi's real event boundary. */
function floor() {
  const stage = new Container();
  stage.eventMode = 'static';
  stage.hitArea = new Rectangle(0, 0, 400, 400);
  const tile = new Container();
  tile.eventMode = 'static';
  tile.hitArea = new Rectangle(0, 0, 100, 100);
  stage.addChild(tile);
  const boundary = new EventBoundary(stage);
  /** One press and its release at (x, y), as the browser sends them to the canvas. */
  const press = (button: number, x = 50, y = 50, pointerType = 'mouse') => {
    for (const type of ['pointerdown', 'pointerup']) {
      const e = new FederatedPointerEvent(boundary);
      e.type = type;
      e.pointerType = pointerType;
      e.pointerId = 1;
      e.button = button;
      e.global.set(x, y);
      e.screen.set(x, y);
      boundary.mapEvent(e);
    }
  };
  return { stage, tile, press };
}

describe("Pixi sends a tap for every mouse button (the fact the floor's guards stand on)", () => {
  it('a press and release of the left, the middle and the right button each end in pointertap', () => {
    for (const [button, first] of [[0, 'click'], [1, 'click'], [2, 'rightclick']] as const) {
      const { tile, press } = floor();
      const seen: string[] = [];
      for (const type of ['click', 'rightclick', 'pointertap']) tile.on(type, () => seen.push(type));
      press(button);
      expect(seen, `button ${button}`).toEqual([first, 'pointertap']);
    }
  });
});

describe("a pane's tap reads the button", () => {
  const tap = handlerOf("tile.on('pointertap', ", ['w', 'slug', 'finePointer', 'window']);
  function pane(fine: boolean, opts: { hovered?: string | null; dragged?: number } = {}) {
    const f = floor();
    const w = { pan: { lastGestureDist: opts.dragged ?? 0 }, hoveredSlug: opts.hovered ?? null, enter: vi.fn(), hover: vi.fn() };
    const win = { open: vi.fn() };
    f.tile.on('pointertap', tap(w, 'xieu long', () => fine, win));
    return { ...f, w, win };
  }

  it('the left button opens the film, as before', () => {
    const { w, win, press } = pane(true);
    press(0);
    expect(w.enter).toHaveBeenCalledWith('xieu long');
    expect(win.open).not.toHaveBeenCalled();
  });

  it('a right click is the browser\'s: the pane neither opens nor wakes', () => {
    for (const fine of [true, false]) {
      const { w, win, press } = pane(fine);
      press(2);
      expect(w.enter, `fine ${fine}`).not.toHaveBeenCalled();
      expect(w.hover, `fine ${fine}`).not.toHaveBeenCalled();
      expect(win.open, `fine ${fine}`).not.toHaveBeenCalled();
    }
  });

  it("a middle click with a mouse opens the film's page in a new tab and does nothing else: no burst, this page stays", () => {
    const { w, win, press } = pane(true);
    press(1);
    expect(win.open).toHaveBeenCalledTimes(1);
    expect(win.open).toHaveBeenCalledWith('/project.html?p=xieu%20long', '_blank', 'noopener');
    expect(w.enter).not.toHaveBeenCalled();
    expect(w.hover).not.toHaveBeenCalled();
  });

  it('a middle click opens no tab where the pointer is not fine, and never starts the film here', () => {
    const { w, win, press } = pane(false);
    press(1);
    expect(win.open).not.toHaveBeenCalled();
    expect(w.enter).not.toHaveBeenCalled();
    expect(w.hover).not.toHaveBeenCalled();
  });

  it("a touch screen's taps are as before: the first wakes the pane, the second opens it; a drag is no tap", () => {
    const first = pane(false);
    first.press(0, 50, 50, 'touch');
    expect(first.w.hover).toHaveBeenCalledWith('xieu long');
    expect(first.w.enter).not.toHaveBeenCalled();
    const second = pane(false, { hovered: 'xieu long' });
    second.press(0, 50, 50, 'touch');
    expect(second.w.enter).toHaveBeenCalledWith('xieu long');
    const dragged = pane(true, { dragged: 40 });
    dragged.press(0);
    expect(dragged.w.enter).not.toHaveBeenCalled();
  });
});

describe("the floor's own tap reads the button", () => {
  const tap = handlerOf("app.stage.on('pointertap', ", ['app', 'w']);
  function dark() {
    const f = floor();
    const w = { pan: { lastGestureDist: 0 }, worldC: { x: 0, y: 0, scale: { x: 1 } }, life: { poke: vi.fn() }, unhover: vi.fn() };
    f.stage.on('pointertap', tap({ stage: f.stage }, w));
    return { ...f, w };
  }

  it("a right or a middle click on the dark floor neither makes a figure perform nor puts the awake pane down", () => {
    for (const button of [1, 2]) {
      const { w, press } = dark();
      press(button, 300, 300);
      expect(w.life.poke, `button ${button}`).not.toHaveBeenCalled();
      expect(w.unhover, `button ${button}`).not.toHaveBeenCalled();
    }
  });

  it('the left button on the dark floor still does both', () => {
    const { w, press } = dark();
    press(0, 300, 300);
    expect(w.life.poke).toHaveBeenCalledWith(300, 300);
    expect(w.unhover).toHaveBeenCalledTimes(1);
  });
});
