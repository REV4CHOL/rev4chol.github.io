import gsap from 'gsap';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// A FLOOR PANE WOKEN BY THE KEYBOARD STAYED AWAKE. A Tab onto a film's hidden link (#sr-projects, pages/works.ts)
// glides the floor to its pane and wakes it (focusProject); nothing put it back to sleep when the focus left the list,
// so after a Tab past the last film its pane stood lifted, its loop playing and the floor dimmed, measured 6 s on. A
// quick Shift+Tab out of the list woke a pane 2 s later with the focus on a chapter tab. The page now tells the floor
// when the focus leaves (blurProject): the glide on its way wakes nothing, and the pane the keyboard woke sleeps again,
// as when the pointer leaves the floor; a pane the pointer has woken is the pointer's and stays awake.
// The real focusProject, blurProject, unhover, followPointer (the pointer's moves) and watchPress (each pane's presses)
// run here, with gsap's own glide, on a stand-in floor.

vi.mock('../src/lib/transitions', () => ({ leaveTo: vi.fn() }));
vi.mock('../src/lib/sound', () => ({ sound: { click: vi.fn(), hover: vi.fn() } }));
vi.mock('../src/shell/cursor', () => ({ setCursorHand: vi.fn(), setCursorLabel: vi.fn() }));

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
    t.hitArea = new Rectangle(x - 100, y - 60, 200, 120); // (nothing renders here, so Pixi's hit test sees no position)
    tilesLayer.addChild(t);
    return t;
  };
  const tiles = new Map([['a', pane(-400, 0)], ['b', pane(0, 0)], ['c', pane(400, 0)]]);
  const w = Object.create(WorksWorld.prototype) as WorksWorld;
  const pos = { x: 0, y: 0 };
  /** The floor's drag (PanController): its main button's pointerdown sets `dragging`, the release clears it. */
  const pan = { pos, dragging: false };
  Object.assign(w, {
    entering: false, exiting: false, paused: false, hoveredSlug: null, focusSlug: null, keySlug: null, keyPressed: false,
    tiles, worldC, tilesLayer, fxLayer, pan, app: { screen: { width: 1920, height: 1080 } },
    life: null, lit: { ground: 1, front: 1, god: 1 }, labelEl: null, playback: { update: vi.fn() },
  });
  for (const [slug, t] of tiles) w.watchPress(t, slug); // (each pane's presses, as create() has them noted)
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
  /** A press at (x, y) on the floor and its release, as the browser sends them to the canvas: a mouse's main button
   *  unless told otherwise. The main button's pointerdown starts the floor's drag (no other button's does: PanController)
   *  before a mouse's mousedown moves the focus; `meanwhile` runs while the button is down; the release ends the drag.
   *  The release comes at `to` (the press's own place unless told), or off the canvas (`'outside'`, Pixi's
   *  pointerupoutside), or never (`null`: the browser's menu took it). */
  const press = (
    x: number, y: number, meanwhile: () => void,
    { button = 0, pointerType = 'mouse', to = [x, y] }: { button?: number; pointerType?: string; to?: [number, number] | 'outside' | null } = {},
  ) => {
    const send = (type: string, at: [number, number]) => {
      const e = new FederatedPointerEvent(boundary);
      e.type = type;
      e.pointerType = pointerType;
      e.pointerId = 1;
      e.button = button;
      e.global.set(at[0], at[1]);
      e.screen.set(at[0], at[1]);
      boundary.mapEvent(e);
    };
    send('pointerdown', [x, y]);
    if (button === 0) pan.dragging = true;
    meanwhile();
    if (to === 'outside') send('pointerupoutside', [x, y]);
    else if (to) send('pointerup', to);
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

  // A MIDDLE CLICK ON THE PANE THE KEYBOARD WOKE OPENED NOTHING AND DROPPED THE PANE. Its mousedown takes the focus
  // mid-press as the main button's does, but only the main button starts the floor's drag (PanController), so the press
  // went unseen: the pane was put down mid-press and Pixi gave the tap to the floor, not the pane (no new tab). A press
  // of any button on that very pane now decides for itself; a press of another button anywhere else does not, or a
  // middle or right press on the dark (whose tap the floor leaves to the browser) would keep the pane awake for good.
  it('a middle or a right click on the pane the keyboard woke reaches the pane, which stays awake, the pointer\'s now', () => {
    for (const button of [1, 2]) {
      const { w, land, tiles, fxLayer, press } = floor();
      w.focusProject('b');
      land();
      const taps: number[] = [];
      tiles.get('b')!.on('pointertap', (e) => taps.push(e.button));
      press(0, 0, () => w.blurProject('b'), { button });
      expect(taps, `button ${button}`).toEqual([button]); // (the middle one: world.ts opens the film in a new tab)
      expect(w.hoveredSlug, `button ${button}`).toBe('b');
      expect(tiles.get('b')!.parent, `button ${button}`).toBe(fxLayer);
      w.focusProject('a');
      w.blurProject('a');
      expect(w.hoveredSlug, `button ${button}`).toBe('b');
    }
  });

  it('a middle or a right press on the dark, or on another pane, still puts the pane the keyboard woke down', () => {
    for (const button of [1, 2]) {
      for (const at of [[0, 300], [400, 0]] as const) {
        const { w, land, tiles, tilesLayer, press } = floor();
        w.focusProject('b');
        land();
        const downs: string[] = [];
        for (const [slug, t] of tiles) t.on('pointerdown', () => downs.push(slug));
        press(at[0], at[1], () => w.blurProject('b'), { button });
        expect(downs, `button ${button} at ${at}`).toEqual(at[0] === 400 ? ['c'] : []); // (the press reached the pane it names)
        expect(w.hoveredSlug, `button ${button} at ${at}`).toBeNull();
        expect(tiles.get('b')!.parent, `button ${button} at ${at}`).toBe(tilesLayer);
      }
    }
  });

  it('a press that is over keeps nothing awake: the focus leaving later puts the pane the keyboard woke down', () => {
    // released on the pane, on the dark, off the canvas; and a finger's, which takes the focus only after its release
    // (its compat mousedown), even one the browser cancels (Pixi passes on no pointercancel: no release reaches the pane)
    const ends: Array<{ to?: [number, number] | 'outside' | null; pointerType?: string }> = [
      { to: [0, 0] }, { to: [0, 300] }, { to: 'outside' }, { pointerType: 'touch' }, { pointerType: 'touch', to: null },
    ];
    for (const end of ends) {
      const { w, land, press } = floor();
      w.focusProject('b');
      land();
      press(0, 0, () => {}, { button: 1, ...end });
      w.blurProject('b');
      expect(w.hoveredSlug, JSON.stringify(end)).toBeNull();
    }
  });

  it('a press Pixi gives no release, or that the browser never releases, is no press on a later wake by the keyboard', () => {
    // the pane put down mid-press (the pointer moved to the dark), the release on the dark: Pixi sends the pane nothing
    const first = floor();
    first.w.focusProject('b');
    first.land();
    first.press(0, 0, () => first.w.followPointer(null), { button: 1, to: [0, 300] });
    first.w.focusProject('b');
    first.land();
    expect(first.w.hoveredSlug).toBe('b');
    first.w.blurProject('b');
    expect(first.w.hoveredSlug).toBeNull();
    // a right press on the pane whose release the browser's menu took; the pointer moves off, the keyboard comes back
    const second = floor();
    second.w.focusProject('b');
    second.land();
    second.press(0, 0, () => second.w.blurProject('b'), { button: 2, to: null });
    expect(second.w.hoveredSlug).toBe('b');
    second.w.followPointer(null);
    second.w.focusProject('b');
    second.land();
    expect(second.w.hoveredSlug).toBe('b');
    second.w.blurProject('b');
    expect(second.w.hoveredSlug).toBeNull();
  });

  // A PANE THE KEYBOARD WOKE THAT THE MOUSE HAD SINCE COME ONTO STILL COUNTED AS THE KEYBOARD'S: a Shift+Tab out of the
  // list put it to sleep under the resting cursor, and the next move woke it again. A move that finds the pane awake
  // under the pointer (paneToWake keeps it) makes it the pointer's.
  it("a move onto the pane the keyboard woke makes it the pointer's: the focus leaving keeps it awake under the mouse", () => {
    const { w, land, tiles, fxLayer } = floor();
    w.focusProject('b');
    land();
    w.followPointer('b'); // (paneToWake found the pane awake under the pointer)
    w.blurProject('b');
    expect(w.hoveredSlug).toBe('b');
    expect(tiles.get('b')!.parent).toBe(fxLayer);
    // and it sleeps as any pane the pointer woke: when the pointer leaves it
    w.followPointer(null);
    expect(w.hoveredSlug).toBeNull();
  });

  it('a move onto another pane wakes that one, as before, and the keyboard\'s pane sleeps', () => {
    const { w, land } = floor();
    w.focusProject('b');
    land();
    w.followPointer('c');
    expect(w.hoveredSlug).toBe('c');
    w.blurProject('b');
    expect(w.hoveredSlug).toBe('c');
  });

  it("a blur that names another film than the one focused leaves the newer focus's glide to wake its pane", () => {
    const { w, land } = floor();
    w.focusProject('b');
    w.blurProject('a');
    land();
    expect(w.hoveredSlug).toBe('b');
  });
});
