import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { DESKTOP_VIEW_W, openingFor, openingFrame, pcOpening, reopens, standsClear, TABLET_FLOOR, tabletOpening } from '../src/works/opening';
import { reelMode } from '../src/works/reel';
import { aspectRatio, isBlank, parseFloor, parseJson } from '../src/lib/content';
import { CHANNELS, channelProjects, type ChannelKey } from '../src/works/channels';
import { CARD_W, cardSize, ISO, rowAxisWorld, SEAM, SIZE_MUL_LARGE, STEP_W } from '../src/works/constants';
import { floorLayout, packRows, rowsOf } from '../src/works/layout';

const pane = (x: number, y: number, featured = true, halfW = 460) => ({ x, y, halfW, featured });

// THE FOUR FLOORS AS THEY SHIP (owner, 2026-12-23: "I should sort my work through categories"): COLORIST's twenty panes
// are 4790 units wide, and an iPad mini upright (744 px) cut its outer two while the opening could go no further out
// than 0.16. The panes stand here as world.ts stands them.
const stream = parseFloor(parseJson(readFileSync('public/content/projects.json', 'utf8'), 'projects.json'));
const floorOf = (key: (typeof CHANNELS)[number]['key']) => {
  const items = channelProjects(stream, key);
  const placed = floorLayout(items, key);
  const size = new Map(items.map((it) => {
    const pl = placed.find((p) => p.slug === it.slug)!;
    return [it.slug, isBlank(it) ? cardSize(16 / 9, false) : cardSize(aspectRatio(it.aspect), pl.tall === true)];
  }));
  const u = packRows(placed, (pl) => size.get(pl.slug)?.cw ?? CARD_W, SEAM, STEP_W);
  return placed.filter((pl) => !isBlank(items.find((it) => it.slug === pl.slug)!)).map((pl) => {
    const { cw, ch } = size.get(pl.slug)!, mul = pl.span === 2 ? SIZE_MUL_LARGE : 1;
    const { x, y } = rowAxisWorld(u.get(pl.slug)!, pl.row + (rowsOf(pl) - 1) / 2);
    const halfW = ((Math.abs(ISO.a) * cw + Math.abs(ISO.c) * ch) / 2) * mul;
    const halfH = ((Math.abs(ISO.b) * cw + Math.abs(ISO.d) * ch) / 2) * mul;
    return { slug: pl.slug, x, y, halfW, halfH, card: { w: cw * mul, h: ch * mul }, featured: false };
  });
};

describe("the phone's first frame (the floor used to open on the seam between two featured panes)", () => {
  it('centres the featured pane nearest the origin, whole, fitted to the width', () => {
    const f = openingFrame([pane(-420, -230), pane(420, -230), pane(-420, 230), pane(300, 200)], 375, 0.2)!;
    // nearest featured is (300, 200); its drawn width 2 · 460 = 920 fits 375 − 2 · 18 = 339
    expect(f.scale).toBeCloseTo(339 / 920, 5);
    expect(f.x).toBeCloseTo(-300 * f.scale, 5);
    expect(f.y).toBeCloseTo(-200 * f.scale, 5);
  });

  it('a tie goes to the first in json order; a floor with no featured pane frames any pane', () => {
    const f = openingFrame([pane(200, 0), pane(-200, 0)], 375, 0.2)!;
    expect(f.x).toBeCloseTo(-200 * f.scale, 5);
    const g = openingFrame([pane(50, 50, false, 230), pane(0, 0, false, 230)], 375, 0.2)!;
    expect(g.x).toBeCloseTo(0, 9);
    expect(g.y).toBeCloseTo(0, 9);
  });

  it('the scale never leaves the pinch range', () => {
    expect(openingFrame([pane(0, 0, true, 5000)], 375, 0.2)!.scale).toBe(0.2);
    expect(openingFrame([pane(0, 0, true, 100)], 375, 0.2)!.scale).toBe(1);
    expect(openingFrame([pane(0, 0, true, 100)], 375, 0.2, 2)!.scale).toBeCloseTo(339 / 200, 5);
  });

  it('an empty floor has no frame', () => {
    expect(openingFrame([], 375, 0.2)).toBeNull();
  });
});

describe('a tablet opens on what a desktop shows (owner, on an iPad: "it got zoomed WAY TOO CLOSE to the panes")', () => {
  const floor = [pane(-420, -230), pane(420, -230), pane(300, 200)];
  const min = (w: number) => Math.max(0.16, Math.min(0.5, w / 1920)); // world.ts minZoom

  // (owner, 2026-11-25: "for PC's work section when first booting up, I want the view to already be maxed zoomed out.
  // Right now its already zoom in a bit, and I dont like it". It stood at scale 1; the wheel's floor is 0.5.)
  it('a PC opens fully zoomed out: the cluster at the middle, at the scale the wheel can go no further out than', () => {
    for (const w of [1366, 1440, 1920, 2560, 3840]) {
      expect(openingFor(floor, { w, h: 900 }, true, min(w)), `${w} px wide`).toEqual({ x: 0, y: 0, scale: 0.5 });
    }
    // a narrow PC window too (it keeps the floor and its mouse): its own floor, whatever its width
    for (const w of [1280, 960, 800, 600, 320]) {
      expect(openingFor(floor, { w, h: 900 }, true, min(w)), `${w} px wide`).toEqual({ x: 0, y: 0, scale: min(w) });
    }
    expect(pcOpening(0.5)).toEqual({ x: 0, y: 0, scale: 0.5 });
  });

  it('never the phone frame for a mouse, however narrow its window', () => {
    expect(openingFor(floor, { w: 390, h: 844 }, true, min(390))).toEqual(pcOpening(min(390)));
  });

  it('world.ts asks the one rule for every screen, a mouse included', () => {
    const world = readFileSync('src/works/world.ts', 'utf8');
    expect(world).toMatch(/const rests = \[\.\.\.w\.tiles\.values\(\)\]\.map\(/);
    expect(world).toMatch(/const opening = \(\) => openingFor\(\s*rests,/);
    expect(world).toContain('const frame = opening();');
    expect(world).toMatch(/\{ w: app\.screen\.width, h: app\.screen\.height \},\s*finePointer\(\),\s*minZoom\(\),/);
    expect(world).not.toMatch(/if \(touchLayout\(\)\) \{\s*const frame/);
  });

  // (owner, 2026-12-17, asked whether the iPad should open the AI floor zoomed out far enough to show all eight panes
  // whole: "Zoom out on iPad". At w / 1920 an iPad showed only CH·02's middle panes whole.)
  it('a tablet opens on the whole chapter: every pane on the screen, never closer than the desktop\'s w / 1920', () => {
    for (const [w, h] of [[1366, 939], [1180, 735], [1024, 1281], [1280, 672], [800, 1152], [2732, 2048]]) {
      const f = openingFor(floor, { w, h }, false, min(w))!;
      expect(f).toEqual(tabletOpening(floor, { w, h }, min(w)));
      expect(f.scale).toBeLessThanOrEqual(Math.min(1, Math.max(min(w), w / DESKTOP_VIEW_W)) + 1e-12);
      expect(f.scale).toBeGreaterThanOrEqual(TABLET_FLOOR);
    }
  });

  // CH·02 as it stood on 2026-12-17 (eight panes, measured on the live site): its panes' box ran x -1625..1804,
  // y -831..809 at scale 1. Two panes give the same box.
  const ai = [
    { x: -1625 + 460, y: -831 + 300, halfW: 460, halfH: 300, featured: true },
    { x: 1804 - 230, y: 809 - 400, halfW: 230, halfH: 400, featured: false },
  ];
  const onScreen = (f: { x: number; y: number; scale: number }, w: number, h: number, margin = 18) => {
    const sx = (x: number) => w / 2 + f.x + x * f.scale, sy = (y: number) => h / 2 + f.y + y * f.scale;
    return sx(-1625) >= margin - 1e-6 && sx(1804) <= w - margin + 1e-6 && sy(-831) >= margin - 1e-6 && sy(809) <= h - margin + 1e-6;
  };

  it('the AI chapter stands whole on an iPad, an 11-inch iPad, both upright, and an Android tablet', () => {
    for (const [w, h] of [[1366, 939], [1024, 1281], [1180, 735], [820, 1106], [1280, 672], [800, 1152]]) {
      const f = openingFor(ai, { w, h }, false, min(w))!;
      expect(onScreen(f, w, h), `${w} x ${h}`).toBe(true);
    }
    // the iPad 13-inch on its side: the chapter's width fills the screen bar the margins (it stood at 1366 / 1920)
    expect(openingFor(ai, { w: 1366, h: 939 }, false, 0.5)!.scale).toBeCloseTo((1366 - 36) / 3429, 9);
  });

  it('each of the four floors stands whole on every tablet, from the narrowest that gets the floor (641 px) up', () => {
    // (the same floor in the browser, an iPad on its side: 0.27764)
    expect(openingFor(floorOf('human'), { w: 1366, h: 939 }, false, 0.5)!.scale).toBeCloseTo(0.27764, 3);
    for (const { key } of CHANNELS) {
      const panes = floorOf(key);
      expect(panes.length).toBeGreaterThan(0);
      for (const [w, h] of [[641, 960], [653, 1000], [744, 1053], [768, 954], [800, 1152], [820, 1106], [1024, 1281], [1366, 939]]) {
        const f = openingFor(panes, { w, h }, false, min(w))!;
        for (const p of panes) {
          const at = `${key} ${p.slug} at ${w} x ${h}`;
          const sx = w / 2 + f.x + p.x * f.scale, sy = h / 2 + f.y + p.y * f.scale;
          expect(sx - p.halfW * f.scale, `${at}, left`).toBeGreaterThanOrEqual(18 - 1e-6);
          expect(sx + p.halfW * f.scale, `${at}, right`).toBeLessThanOrEqual(w - 18 + 1e-6);
          expect(sy - p.halfH * f.scale, `${at}, top`).toBeGreaterThanOrEqual(18 - 1e-6);
          expect(sy + p.halfH * f.scale, `${at}, foot`).toBeLessThanOrEqual(h - 18 + 1e-6);
        }
      }
    }
  });

  it('a chapter that already fits at w / 1920 opens at that scale, centred on its panes', () => {
    const f = tabletOpening(floor, { w: 1366, h: 939 }, 0.5);
    expect(f.scale).toBeCloseTo(1366 / 1920, 9);
    // the box runs x -880..880, y -488.75..458.75
    expect(f.x).toBeCloseTo(0, 9);
    expect(f.y).toBeCloseTo(15 * f.scale, 9);
    expect(tabletOpening([], { w: 1366, h: 939 }, 0.5)).toEqual({ x: 0, y: 0, scale: 1366 / 1920 });
  });

  it('never further out than TABLET_FLOOR', () => {
    expect(tabletOpening([{ x: 0, y: 0, halfW: 50000, featured: true }], { w: 1366, h: 939 }, 0.5).scale).toBe(TABLET_FLOOR);
  });

  it('world.ts lets the pinch and the wheel reach the opening again (it may lie below the 0.5 floor)', () => {
    const world = readFileSync('src/works/world.ts', 'utf8');
    expect(world).toMatch(/const zoomFloor = \(\) => Math\.min\(minZoom\(\), openedAt\);/);
    expect(world).toMatch(/min: zoomFloor,/);
    expect(world).toMatch(/if \(frame\) \{\s*openedAt = frame\.scale;/);
    expect(world).toMatch(/halfH: t\.extentY\(\)/);
  });

  it("the phone's cut is the strip's own (reelMode): a phone-shaped screen on the floor still opens on one pane", () => {
    // (the strip is decided once, as the page loads: a tablet that narrows later, split view, builds its next chapter's
    // floor at the narrow size)
    for (const [w, h] of [[390, 844], [640, 900], [900, 500], [844, 390]]) {
      expect(reelMode({ coarse: true, width: w, height: h })).toBe(true);
      expect(openingFor(floor, { w, h }, false, min(w))).toEqual(openingFrame(floor, w, min(w)));
    }
    for (const [w, h] of [[641, 900], [900, 501]]) {
      expect(reelMode({ coarse: true, width: w, height: h })).toBe(false);
      expect(openingFor(floor, { w, h }, false, min(w))).toEqual(tabletOpening(floor, { w, h }, min(w)));
    }
  });

  it("the full-HD width is the one the pinch's floor already names", () => {
    expect(DESKTOP_VIEW_W).toBe(1920);
    const world = readFileSync('src/works/world.ts', 'utf8');
    expect(world).toContain('app.screen.width / 1920');
    expect(world).toContain('openingFor(');
  });
});

// (2026-12-23: with four categories COLORIST holds twenty films. At 0.5 on a full-HD screen they ran under the header,
// the legend, the list button and the tabs, and off the right and the bottom edge.)
describe('a PC opens on the whole category, clear of the page\'s chrome', () => {
  /** the chrome as measured on a 1920 x 945 window, on the plate of a window `k` times as wide */
  const chrome = (w: number, h: number, k = w / 1920) => [
    { x: 28, y: 28, w: 200, h: 32 }, { x: 1470, y: 40, w: 422, h: 20 }, { x: 1462, y: 76, w: 430, h: 16 }, // brand, links, switches
    { x: 529, y: 104, w: 862, h: 18 }, { x: 837, y: 133, w: 245, h: 36 }, // the legend, the list button
    { x: 547, y: 945 - 84, w: 826, h: 58 }, // the tabs
  ].map((b) => ({ x: b.x * k, y: b.y > 800 ? h - (945 - b.y) * k : b.y * k, w: b.w * k, h: b.h * k }));

  it('every category stands whole and clear on a full-HD, a laptop\'s and a 4K screen at 150 %', () => {
    expect(floorOf('human').length).toBeGreaterThanOrEqual(20);
    for (const [w, h] of [[1920, 945], [1920, 911], [1366, 768], [1366, 641], [2560, 1305]]) {
      for (const key of ['human', 'editor', 'filmmaker', 'machine'] as ChannelKey[]) {
        const panes = floorOf(key);
        const f = openingFor(panes, { w, h }, true, 0.5, chrome(w, h))!;
        const asBefore = f.scale === 0.5 && f.x === 0 && f.y === 0;
        expect(standsClear(panes, f, { w, h }, chrome(w, h), asBefore ? 0 : 18, asBefore ? -28 : 10), `${key} ${w} x ${h}`).toBe(true);
        expect(f.scale).toBeLessThanOrEqual(0.5);
        expect(f.scale).toBeGreaterThanOrEqual(TABLET_FLOOR);
      }
    }
  });

  it('a category that stood whole at 0.5 opens exactly as before: the AI floor on a full-HD screen', () => {
    for (const [w, h] of [[1920, 945], [1920, 911], [2560, 1305]]) {
      expect(openingFor(floorOf('machine'), { w, h }, true, 0.5, chrome(w, h)), `${w} x ${h}`).toEqual({ x: 0, y: 0, scale: 0.5 });
    }
  });

  it('COLORIST at 0.5 did not stand whole, and opens no smaller than it must', () => {
    const panes = floorOf('human'), screen = { w: 1920, h: 945 };
    expect(standsClear(panes, pcOpening(0.5), screen, [], 0, 0)).toBe(false);
    const f = openingFor(panes, screen, true, 0.5, chrome(1920, 945))!;
    expect(f.scale).toBeGreaterThan(0.3); // (fitted between two whole bands it would stand at 0.28)
  });

  it('a window too small to keep clear still shows the whole category, or all the zoom has', () => {
    const f = openingFor(floorOf('human'), { w: 700, h: 400 }, true, 700 / 1920, [{ x: 0, y: 0, w: 700, h: 400 }])!;
    expect(f).toEqual(tabletOpening(floorOf('human'), { w: 700, h: 400 }, 700 / 1920));
  });

  it('world.ts measures the chrome as it is drawn, for a mouse only (a tablet keeps its numbers)', () => {
    const world = readFileSync('src/works/world.ts', 'utf8');
    expect(world).toContain('finePointer() ? w.chrome() : [],');
    for (const sel of ['.fh-text', '.view-toggle', '#ch-switch', '.nav-links', '.brand', '.hud-tr']) expect(world).toContain(sel);
  });
});

// (finding audit-tablet-1, 2026-12-23: opened at 0.278 on its side, an Android tablet stood at 0.278 upright, where the
// whole chapter needs 0.171, and two pinches out changed nothing)
describe('a tablet turned over a floor that stands', () => {
  const [side, upright] = [{ w: 1280, h: 672 }, { w: 800, h: 1152 }];
  it('is a new screen when it turns, never when only its bars come and go', () => {
    expect(reopens(side, upright, false)).toBe(true);
    expect(reopens(upright, side, false)).toBe(true);
    expect(reopens(side, { w: 1280, h: 740 }, false)).toBe(false);
    expect(reopens(side, side, false)).toBe(false);
  });
  it('a PC window is a new screen at any new size, never at the same one (a tier change re-sizes too)', () => {
    expect(reopens(side, { w: 1280, h: 740 }, true)).toBe(true);
    expect(reopens(side, side, true)).toBe(false);
  });
  it('world.ts opens an unmoved wall again, and lets the zoom reach the new opening either way', () => {
    const world = readFileSync('src/works/world.ts', 'utf8');
    expect(world).toContain('w.measureTabs(); w.refit?.(); });');
    expect(world).toContain('if (asOpened && !w.hoveredSlug && !w.entering && !w.pan.dragging) {');
    expect(world).toContain('openedAt = Math.min(next.scale, s);');
    expect(world).toMatch(/resume\(\): void \{[\s\S]{0,120}?this\.refit\?\.\(\);/); // (THE LIST hides the tabs: fitted as it closes)
  });
});

describe("the visitor's hand on the wall stops the wall's own glide", () => {
  it('world.ts tells the pan controller how, and leaves an opening film its move', () => {
    expect(readFileSync('src/works/world.ts', 'utf8')).toMatch(
      /min: zoomFloor,\s*\},[\s\S]{0,300}?\(\) => \{ if \(!w\.entering\) gsap\.killTweensOf\(w\.pan\.pos\); \},\s*\);/);
  });
});

describe('Back from a film returns the wall as the visitor left it', () => {
  // The burst that opens a film moves the camera onto that film. A page the browser restores on Back kept the
  // burst's camera: with the wall opening fully zoomed out (owner, 2026-11-25) it came back shifted off its middle
  // (measured on a 1920 px PC: the camera 264 px right and 86 px down of where it stood).
  const world = readFileSync('src/works/world.ts', 'utf8');
  it('enter() notes where the camera stood before the burst moves it', () => {
    expect(world).toMatch(/const stood = \{ x: this\.pan\.pos\.x, y: this\.pan\.pos\.y \};/);
  });
  it('the restore (Back, or a navigation that stalled) puts the camera back there', () => {
    expect(world).toMatch(/this\.armRestore\(\(\) => this\.resetBurst\(tile, jitter, stood\)\);/);
    expect(world).toMatch(/armFailsafe\(\(\) => this\.resetBurst\(tile, jitter, stood\)\);/);
    expect(world).toMatch(/gsap\.killTweensOf\(this\.pan\.pos\);\s*this\.pan\.panTo\(stood\.x, stood\.y\);/);
  });
});
