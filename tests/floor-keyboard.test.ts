import gsap from 'gsap';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// A FLOOR PANE WOKEN BY THE KEYBOARD STAYED AWAKE. A Tab onto a film's hidden link (#sr-projects, pages/works.ts)
// glides the floor to its pane and wakes it (focusProject); nothing put it back to sleep when the focus left the list,
// so after a Tab past the last film its pane stood lifted, its loop playing and the floor dimmed, measured 6 s on. A
// quick Shift+Tab out of the list woke a pane 2 s later with the focus on a chapter tab. The page now tells the floor
// when the focus leaves (blurProject): the glide on its way wakes nothing, and the pane the keyboard woke sleeps again,
// as when the pointer leaves the floor; a pane the pointer has woken is the pointer's and stays awake.
// The real focusProject, blurProject and unhover run here, with gsap's own glide, on a stand-in floor.

vi.mock('../src/lib/transitions', () => ({ leaveTo: vi.fn() }));
vi.mock('../src/lib/sound', () => ({ sound: { click: vi.fn(), hover: vi.fn() } }));
vi.mock('../src/shell/cursor', () => ({ setCursorLabel: vi.fn() }));

// (the event mixin first: without it a Container in node has no isInteractive, and the boundary's hit test throws)
import 'pixi.js/events';
import { Container, EventBoundary, FederatedPointerEvent, Rectangle } from 'pixi.js';
import { WorksWorld } from '../src/works/world';

beforeEach(() => {
  vi.stubGlobal('document', {
    hidden: false,
    documentElement: { classList: { contains: () => false } }, // (full motion: the glide takes its half second)
    getElementById: () => null,
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

/** A floor of three panes, a, b and c, on Pixi's own scene graph: the carpet's layer, and the layer a woken pane is
 *  lifted into above it (fxLayer), under a stage and Pixi's real event boundary. Waking a pane keeps the real hover's
 *  bookkeeping and its lift (the pane awake before it is put down first); the rest of a wake is pictures. */
function floor() {
  const stage = new Container();
  stage.eventMode = 'static';
  stage.hitArea = new Rectangle(-960, -540, 1920, 1080);
  const worldC = new Container();
  const tilesLayer = new Container();
  const fxLayer = new Container();
  worldC.addChild(tilesLayer, fxLayer);
  stage.addChild(worldC);
  const pane = (x: number, y: number) => {
    const t = Object.assign(new Container(), { restorePreview: vi.fn(), exitHover: vi.fn() });
    t.position.set(x, y);
    t.eventMode = 'static';
    t.hitArea = new Rectangle(-100, -60, 200, 120);
    tilesLayer.addChild(t);
    return t;
  };
  const tiles = new Map([['a', pane(-400, 0)], ['b', pane(0, 0)], ['c', pane(400, 0)]]);
  const w = Object.create(WorksWorld.prototype) as WorksWorld;
  const pos = { x: 0, y: 0 };
  /** The floor's drag (PanController): its main button's pointerdown sets `dragging`, the release clears it. */
  const pan = { pos, dragging: false };
  Object.assign(w, {
    entering: false, exiting: false, paused: false, hoveredSlug: null, focusSlug: null, keySlug: null,
    tiles, worldC, tilesLayer, fxLayer, pan, app: { screen: { width: 1920, height: 1080 } },
    life: null, labelEl: null, playback: { update: vi.fn() },
  });
  const hover = vi.fn((slug: string) => {
    if (w.hoveredSlug === slug) return;
    w.unhover();
    w.hoveredSlug = slug;
    fxLayer.addChild(tiles.get(slug)!); // (lifted out of the carpet's layer, as the real hover lifts it)
  });
  Object.assign(w, { hover });
  const unhover = vi.spyOn(w, 'unhover');
  /** The glide on its way lands (gsap runs its onComplete). */
  const land = () => { for (const t of gsap.getTweensOf(pos)) t.progress(1); };
  const boundary = new EventBoundary(stage);
  /** A mouse's main button pressed and released at (x, y) on the floor, as the browser sends it to the canvas. The
   *  pointerdown starts the floor's drag before the press's mousedown moves the focus; `meanwhile` runs while the
   *  button is down; the release ends the drag. */
  const press = (x: number, y: number, meanwhile: () => void) => {
    const send = (type: string) => {
      const e = new FederatedPointerEvent(boundary);
      e.type = type;
      e.pointerType = 'mouse';
      e.pointerId = 1;
      e.button = 0;
      e.global.set(x, y);
      e.screen.set(x, y);
      boundary.mapEvent(e);
    };
    send('pointerdown');
    pan.dragging = true;
    meanwhile();
    send('pointerup');
    pan.dragging = false;
  };
  return { w, hover, unhover, land, tiles, tilesLayer, fxLayer, press };
}

describe("a keyboard's focus on the floor's hidden list", () => {
  it('wakes the pane its glide lands on, and a Tab to the next film swaps the panes, as before', () => {
    const { w, land } = floor();
    w.focusProject('a');
    land();
    expect(w.hoveredSlug).toBe('a');
    w.focusProject('b');
    land();
    expect(w.hoveredSlug).toBe('b');
  });

  it('a focus that leaves the list before the glide lands wakes nothing (a quick Shift+Tab out of it)', () => {
    const { w, hover, land } = floor();
    w.focusProject('b');
    w.blurProject('b');
    land();
    expect(hover).not.toHaveBeenCalled();
    expect(w.hoveredSlug).toBeNull();
  });

  it('the pane the keyboard woke sleeps again when the focus leaves the list (a Tab past the last film)', () => {
    const { w, unhover, land, tiles, tilesLayer, fxLayer } = floor();
    w.focusProject('b');
    land();
    expect(w.hoveredSlug).toBe('b');
    expect(tiles.get('b')!.parent).toBe(fxLayer);
    w.blurProject('b');
    expect(unhover).toHaveBeenCalled();
    expect(w.hoveredSlug).toBeNull();
    expect(tiles.get('b')!.parent).toBe(tilesLayer); // (put back down into the carpet)
    // and a Shift+Tab back onto it wakes it again
    w.focusProject('b');
    land();
    expect(w.hoveredSlug).toBe('b');
  });

  it("a Tab to the next film and straight out of the list puts the first film's pane down, and the second never wakes", () => {
    const { w, hover, land } = floor();
    w.focusProject('a');
    land();
    w.focusProject('b');
    w.blurProject('b');
    expect(w.hoveredSlug).toBeNull();
    land();
    expect(w.hoveredSlug).toBeNull();
    expect(hover).not.toHaveBeenCalledWith('b');
  });

  it('a pane the pointer woke is the pointer\'s: the focus leaving never puts it down', () => {
    // the pointer wakes c while the keyboard's glide is on its way to b
    const first = floor();
    first.w.focusProject('b');
    first.w.hover('c');
    first.w.blurProject('b');
    first.land();
    expect(first.w.hoveredSlug).toBe('c');
    // the keyboard woke b, then the pointer woke c
    const second = floor();
    second.w.focusProject('b');
    second.land();
    second.w.hover('c');
    second.w.blurProject('b');
    expect(second.w.hoveredSlug).toBe('c');
    // the pointer had woken b already when the keyboard came to it
    const third = floor();
    third.w.hover('b');
    third.w.focusProject('b');
    third.land();
    third.w.blurProject('b');
    expect(third.w.hoveredSlug).toBe('b');
    // the keyboard woke a; the pointer went to c and came back to a: a is the pointer's now
    const fourth = floor();
    fourth.w.focusProject('a');
    fourth.land();
    fourth.w.hover('c');
    fourth.w.hover('a');
    fourth.w.blurProject('a');
    expect(fourth.w.hoveredSlug).toBe('a');
  });

  // A CLICK ON THE PANE THE KEYBOARD WOKE STILL OPENS IT. The glide brings the focused film under a mouse resting
  // mid-screen, and a still mouse sends no move. The click's own mousedown takes the focus off the hidden link (the
  // canvas takes none), between Pixi's pointerdown and its pointerup. Putting the pane down then moved it out of the
  // layer Pixi had seen it pressed in, and Pixi gave the tap to the floor's container: the pane dropped and the film
  // did not open. A press under way decides for itself, as the pointer's always has.
  it('a click on the pane the keyboard woke reaches the pane, though the click takes the focus mid-press', () => {
    const { w, land, tiles, fxLayer, press } = floor();
    w.focusProject('b');
    land();
    const tapped = vi.fn();
    tiles.get('b')!.on('pointertap', tapped);
    press(0, 0, () => w.blurProject('b'));
    expect(tapped).toHaveBeenCalledTimes(1);
    // still awake under the pointer, and the pointer's now: a later leave of the focus is no business of its
    expect(w.hoveredSlug).toBe('b');
    expect(tiles.get('b')!.parent).toBe(fxLayer);
    w.focusProject('a');
    w.blurProject('a');
    expect(w.hoveredSlug).toBe('b');
  });

  it("a blur that names another film than the one focused leaves the newer focus's glide to wake its pane", () => {
    const { w, land } = floor();
    w.focusProject('b');
    w.blurProject('a');
    land();
    expect(w.hoveredSlug).toBe('b');
  });
});
