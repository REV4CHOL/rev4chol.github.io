import { readFileSync } from 'node:fs';
import { Container } from 'pixi.js';
import gsap from 'gsap';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { hoverFit, hoverFitIn, onRestingPane, previewBox, previewLift, previewNudge } from '../src/works/constants';

vi.mock('../src/lib/transitions', () => ({ leaveTo: vi.fn() }));
vi.mock('../src/lib/sound', () => ({ sound: { click: vi.fn(), hover: vi.fn() } }));
vi.mock('../src/shell/cursor', () => ({ setCursorHand: vi.fn(), setCursorLabel: vi.fn() }));
import { WorksWorld } from '../src/works/world';

// (2026-12-23: a PC opens on the whole category, so COLORIST's twenty films stand at 0.32 on a full-HD screen and at 0.16
// on a small laptop. The preview scaled with the wall: 149 px wide on that laptop, where it was 472 px at 0.5.)
const width = (zoom: number, coarse = false, w = 1366, h = 641) => {
  const box = previewBox(w, h, coarse);
  return 400 * 2 * 1.18 * zoom * hoverFitIn(400, 225, 2, zoom, box.w, box.h, previewLift(zoom, coarse));
};

describe("a mouse's preview is readable however far out the wall opened", () => {
  it('never under 378 px wide for a 16:9 film', () => {
    for (const zoom of [0.143, 0.158, 0.196, 0.322]) expect(width(zoom), `${zoom}`).toBeCloseTo(377.6, 6);
  });
  it('exactly as before from 0.4 up, and on a touch screen at every zoom', () => {
    for (const zoom of [0.4, 0.5, 1]) expect(previewLift(zoom, false)).toBe(1);
    for (const zoom of [0.12, 0.158, 0.5, 1]) expect(previewLift(zoom, true)).toBe(1);
    expect(width(0.5)).toBeCloseTo(472, 6);
  });
  it("a tall film's stays under 84% of the screen's height", () => {
    const lift = hoverFit(458, 2, 0.12, 400, previewLift(0.12, false));
    expect(458 * 2 * 1.18 * 0.12 * lift).toBeCloseTo(400 * 0.84, 6);
  });
});

describe('a lifted preview stands on the screen', () => {
  const room = { x: 50, y: 160, w: 1260, h: 390 }, box = { x: 50, y: 50, w: 1260, h: 540 };
  it('moves in from an edge and from under the header, and stays put where it fits', () => {
    expect(previewNudge(700, 350, 378, 212, room, box)).toEqual({ x: 0, y: 0 });
    expect(previewNudge(100, 180, 378, 212, room, box)).toEqual({ x: 139, y: 86 });
    expect(previewNudge(1300, 560, 378, 212, room, box)).toEqual({ x: -179, y: -116 });
  });
  it("one too tall for the clear room takes the whole screen's; one too tall for that, its middle", () => {
    expect(previewNudge(700, 200, 243, 432, room, box).y).toBe(50 + 216 - 200);
    expect(previewNudge(700, 200, 243, 600, room, box).y).toBe(50 + 270 - 200);
  });
});

describe('the enlarged preview never keeps the mouse from the panes it lies over', () => {
  afterEach(() => { vi.unstubAllGlobals(); });
  const awake = (lift: number, wokenByKey: boolean) => {
    vi.stubGlobal('document', { documentElement: { classList: { contains: () => false } } });
    const tile = Object.assign(new Container(), { cw: 400, ch: 225, sizeMul: 2 });
    const w = Object.assign(Object.create(WorksWorld.prototype), { lift, wokenByKey, nudge: { x: 60, y: -20 } });
    w.standOff(tile, 0.2);
    return { tile, w };
  };
  it('the resting pane: its middle and corners in, its box\'s empty corners and the next pane out', () => {
    expect(onRestingPane(0, 0, 800, 450)).toBe(true);
    expect(onRestingPane(498, 70, 800, 450)).toBe(true); // (its right-hand tip stands at 500, 70)
    expect(onRestingPane(490, -240, 800, 450)).toBe(false);
    expect(onRestingPane(0.8 * 816, 0.4 * 816, 800, 450)).toBe(false);
  });
  it('lifted past the plain lift it answers on its resting pane, wherever its card has moved', () => {
    const { tile, w } = awake(2.5, false);
    const on = (dx: number, dy: number) => tile.hitArea!.contains(dx + tile.pivot.x, dy + tile.pivot.y);
    for (const at of [0, 0.5, 1]) {
      for (const t of gsap.getTweensOf(tile.pivot)) t.progress(at);
      expect(on(0, 0)).toBe(true);
      expect(on(653, 326)).toBe(false); // (the next film's middle, under the card)
    }
    expect([tile.pivot.x, tile.pivot.y]).toEqual([-300, 100]); // (60 px right and 20 px up, at 0.2)
    w.standOff(tile, null);
    expect(tile.hitArea).not.toBeNull(); // (still shrinking: it must not take the pointer back)
    for (const t of gsap.getTweensOf(tile.pivot)) t.progress(1);
    expect([tile.pivot.x, tile.pivot.y, tile.hitArea]).toEqual([0, 0, null]);
  });
  it('a plain lift, and a pane the keyboard woke, keep the whole card for the mouse', () => {
    expect(awake(1, false).tile.hitArea).toBeNull();
    expect(awake(2.5, true).tile.hitArea).toBeNull();
  });
  it('world.ts lifts, moves and captions the preview by these rules, at the hover and at each zoom', () => {
    const world = readFileSync('src/works/world.ts', 'utf8');
    expect(world).toContain('const most = previewLift(zs, !finePointer());');
    expect(world.match(/this\.nudge = this\.nudgeAt\(tile, zs, cx, cy\);/g)).toHaveLength(2);
    expect(world).toContain('this.placeCaption(tile, cx + this.nudge.x, cy + this.nudge.y);');
    expect(world).toContain('this.hover(mySlug, true);');
  });
});
