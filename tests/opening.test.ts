import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { DESKTOP_VIEW_W, desktopOpening, openingFor, openingFrame, pcOpening, reopens, standsClear, TABLET_FLOOR, tabletOpening, wholeOpening } from '../src/works/opening';
import { reelMode } from '../src/works/reel';
import { parseFloor, parseJson } from '../src/lib/content';
import { CHANNELS, channelProjects, type ChannelKey } from '../src/works/channels';
import { floorStream } from '../src/works/open-floor';
import { floorToWorld, ISO } from '../src/works/constants';
import { floorLayout } from '../src/works/layout';
import { chromeOf } from './floor-view';

const pane = (x: number, y: number, featured = true, halfW = 460) => ({ x, y, halfW, featured });

// THE FLOORS AS THEY SHIP, their panes as world.ts stands them.
const stream = parseFloor(parseJson(readFileSync('public/content/projects.json', 'utf8'), 'projects.json'));
const floorOf = (key: ChannelKey) => floorLayout(floorStream(channelProjects(stream, key))).map((b) => ({
  slug: b.slug, ...floorToWorld(b.u, b.v), halfW: (ISO.a * (b.w + b.h)) / 2, halfH: (ISO.b * (b.w + b.h)) / 2, card: { w: b.w, h: b.h }, featured: false,
}));
const TABLETS = [[641, 960], [653, 1000], [744, 1053], [768, 954], [800, 1152], [820, 1106], [1024, 1281], [1180, 735], [1280, 672], [1366, 939]] as const;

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

  // (owner, 2026-11-25: "for PC's work section when first booting up, I want the view to already be maxed zoomed out";
  // 2026-12-29: "I want all panes' size bigger". The wheel still goes no further out than the opening, and the opening is
  // the whole wall as large as the window holds it: until then no nearer than 0.5, however large the window.)
  it('a PC opens on the whole wall, as large as its window holds it, a narrow window too', () => {
    for (const w of [390, 600, 960, 1366, 1920, 2560]) {
      const f = openingFor(floor, { w, h: 900 }, true, min(w))!;
      expect(f, `${w} px wide`).toEqual(wholeOpening(floor, { w, h: 900 }, min(w), []));
      expect(standsClear(floor, f, { w, h: 900 }, [], 14, 0), `${w} px wide, whole`).toBe(true);
      expect(standsClear(floor, { x: f.x * 1.04, y: f.y * 1.04, scale: f.scale * 1.04 }, { w, h: 900 }, [], 14, 0), `${w} px wide, and no larger`).toBe(f.scale === 1);
    }
    expect(openingFor([], { w: 1920, h: 900 }, true, 0.5)).toEqual(pcOpening(0.5));
  });

  it('never the phone frame for a mouse, however narrow its window', () => {
    expect(openingFor(floor, { w: 390, h: 844 }, true, min(390))).not.toEqual(openingFrame(floor, 390, min(390)));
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
  // whole: "Zoom out on iPad"; 2026-12-29, shown a wall that ran past the screen beside one that stands whole on it: "A:
  // Whole wall on screen". At w / 1920 an iPad showed only the AI floor's middle panes whole.)
  it('a tablet opens on the whole chapter, clear of every word of the page, never closer than the desktop\'s w / 1920', () => {
    for (const { key } of CHANNELS) for (const [w, h] of TABLETS) {
      const panes = floorOf(key), words = chromeOf(w, h, false), f = openingFor(panes, { w, h }, false, min(w), words)!, at = `${key} at ${w} x ${h}`;
      expect(standsClear(panes, f, { w, h }, w > 700 ? words : [], 14, 0), at).toBe(true); // (under 700 px the words leave no room to stand clear of: whole on the screen)
      expect(f.scale, at).toBeLessThanOrEqual(desktopOpening(w, min(w)).scale + 1e-12);
      expect(f.scale, at).toBeGreaterThanOrEqual(TABLET_FLOOR);
    }
  });

  it('a chapter that already fits at w / 1920 opens at that scale, centred on its panes', () => {
    const f = openingFor(floor, { w: 1366, h: 939 }, false, 0.5)!;
    expect(f.scale).toBeCloseTo(1366 / 1920, 9);
    // the box runs x -880..880, y -488.75..458.75
    expect(f.x).toBeCloseTo(0, 9);
    expect(f.y).toBeCloseTo(15 * f.scale, 9);
  });

  it('never further out than TABLET_FLOOR', () => {
    expect(tabletOpening([{ x: 0, y: 0, halfW: 50000, featured: true }], { w: 1366, h: 939 }, 0.5).scale).toBe(TABLET_FLOOR);
  });

  it('world.ts lets the pinch and the wheel reach the opening again (it may lie below the 0.5 floor)', () => {
    const world = readFileSync('src/works/world.ts', 'utf8');
    expect(world).toContain('const zoomFloor = () => (finePointer() && openedAt < Infinity ? openedAt : Math.min(minZoom(), openedAt));'); // (a PC: no further out than the opening)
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
      expect(openingFor(floor, { w, h }, false, min(w))).not.toEqual(openingFrame(floor, w, min(w)));
    }
  });

  it("the full-HD width is the one the pinch's floor already names", () => {
    expect(DESKTOP_VIEW_W).toBe(1920);
    const world = readFileSync('src/works/world.ts', 'utf8');
    expect(world).toContain('app.screen.width / 1920');
    expect(world).toContain('openingFor(');
  });
});

// (owner, 2026-12-29: "I want all panes' size bigger", and of the two openings shown for a computer: "B: Fills the
// window". The wall stands whole on the screen and clear of the header's corners; the legend, the list button and the
// tabs lie over it on a soft shade.)
describe('a PC opens on the whole category, filling the window', () => {
  const SIZES = [[1366, 641], [1366, 768], [1440, 790], [1600, 900], [1920, 911], [1920, 950], [2560, 1305], [3440, 1300]] as const;
  it('every category stands whole on the screen, clear of the header\'s corners', () => {
    expect(floorOf('human').length).toBeGreaterThanOrEqual(15);
    for (const [w, h] of SIZES) for (const key of ['human', 'editor', 'filmmaker', 'machine'] as ChannelKey[]) {
      const panes = floorOf(key), f = openingFor(panes, { w, h }, true, 0.5, chromeOf(w, h, true))!;
      expect(standsClear(panes, f, { w, h }, chromeOf(w, h, true), 14, 10), `${key} ${w} x ${h}`).toBe(true);
    }
  });
  it('and fills it: a wall a tenth larger fits nowhere on the screen', () => {
    for (const [w, h] of SIZES) for (const { key } of CHANNELS) {
      const panes = floorOf(key), s = openingFor(panes, { w, h }, true, 0.5, chromeOf(w, h, true))!.scale * 1.1;
      let fits = false;
      for (let x = -w / 2; x <= w / 2 && !fits; x += 12) for (let y = -h / 2; y <= h / 2 && !fits; y += 12) fits = standsClear(panes, { x, y, scale: s }, { w, h }, chromeOf(w, h, true), 14, 10);
      expect(fits, `${key} ${w} x ${h}`).toBe(false);
    }
  });
  it('a larger window opens nearer: the wheel\'s old 0.5 no longer holds it', () => {
    for (const { key } of CHANNELS) {
      const at = (w: number, h: number): number => openingFor(floorOf(key), { w, h }, true, 0.5, chromeOf(w, h, true))!.scale;
      expect(at(2560, 1305), key).toBeGreaterThan(at(1920, 950));
      expect(at(2560, 1305), key).toBeGreaterThan(0.5);
    }
  });
  it('never nearer than a pane at its own card\'s size, however few the films', () => {
    expect(openingFor([pane(0, 0)], { w: 3840, h: 2000 }, true, 0.5)!.scale).toBe(1);
  });
  it('a window too small to keep clear still shows the whole category, or all the zoom has', () => {
    const f = openingFor(floorOf('human'), { w: 700, h: 400 }, true, 700 / 1920, [{ x: 0, y: 0, w: 700, h: 400 }])!;
    expect(f).toEqual(tabletOpening(floorOf('human'), { w: 700, h: 400 }, 700 / 1920, 14));
  });
  it('world.ts measures the chrome as it is drawn: the header\'s corners for a mouse, every word for a finger', () => {
    const world = readFileSync('src/works/world.ts', 'utf8');
    expect(world).toContain('w.chrome(!finePointer()),');
    expect(world).toContain("all ? '.brand, .nav-links, .hud-tr, .floor-hint .fh-text, .view-toggle, #ch-switch' : '.brand, .nav-links, .hud-tr'");
  });
  it('a soft shade lies under the words that stand over the films', () => {
    const css = readFileSync('src/styles/components.css', 'utf8');
    for (const sel of ['.floor-hint .fh-text::before', '.ch-switch::before']) expect(css).toContain(sel);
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
    expect(world).toMatch(/const onSize = [^;]*; w\.measureTabs\(\); w\.refit\?\.\(\); \};/);
    // (heard from the moment the floor stands, and once then: the window may have changed while it was being built)
    expect(world).toMatch(/app\.renderer\.on\('resize', onSize\);[\s\S]{0,260}?if \(!underList\(\)\) onSize\(\);/);
    expect(world).toContain('if (asOpened && !w.hoveredSlug && !w.entering && !w.pan.dragging) {');
    expect(world).toContain('openedAt = Math.min(next.scale, s);');
    expect(world).toMatch(/resume\(\): void \{[\s\S]{0,240}?this\.refit\?\.\(\);/); // (THE LIST hides the tabs: fitted as it closes)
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
    expect(world).toMatch(/this\.armRestore\(\(\) => this\.resetBurst\(tile, stood\)\);/);
    expect(world).toMatch(/armFailsafe\(\(\) => this\.resetBurst\(tile, stood\)\);/);
    expect(world).toMatch(/gsap\.killTweensOf\(this\.pan\.pos\);\s*this\.pan\.panTo\(stood\.x, stood\.y\);/);
  });
});
