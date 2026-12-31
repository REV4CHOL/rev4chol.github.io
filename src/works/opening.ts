import { turned } from '../project/turn';
import { reelMode } from './reel';

/** THE PHONE'S FIRST FRAME (owner's testers, 2026-09-27). The floor's camera opens on the world origin, and the
 *  featured cluster is centred on it — so a phone, too narrow for the cluster, opened on the SEAM between two
 *  featured panes: half of each, nothing that read as a card to tap. Now a touch screen opens on one whole pane:
 *  the featured pane nearest the origin (first in json order on a tie; any pane when nothing is featured), fitted
 *  to the width and centred. Desktop keeps the cluster. Since 2026-11-24 a tablet keeps it too (`openingFor`). */
export interface FramePane {
  x: number;
  y: number;
  /** the pane's drawn half-width at scale 1 (`extentX()`), shear included */
  halfW: number;
  /** the pane's drawn half-height at scale 1 (`extentY()`); a pane without one counts as 16:9 */
  halfH?: number;
  /** the pane's card at scale 1 (its size times `sizeMul`): with it a pane is measured as the slanted shape it is drawn
   *  in; without it as its box */
  card?: { w: number; h: number };
  featured: boolean;
}

/** A piece of the page's chrome standing over the floor, in screen px. */
export interface Box { x: number; y: number; w: number; h: number }

export interface OpeningFrame {
  /** the pan offset that centres the pane (−pane · scale) */
  x: number;
  y: number;
  scale: number;
}

export function openingFrame(
  panes: FramePane[],
  screenW: number,
  minScale: number,
  maxScale = 1,
  margin = 18,
): OpeningFrame | null {
  const pool = panes.some((p) => p.featured) ? panes.filter((p) => p.featured) : panes;
  let best: FramePane | null = null;
  let bestD = Infinity;
  for (const p of pool) {
    const d = Math.hypot(p.x, p.y);
    if (d < bestD) {
      best = p;
      bestD = d;
    }
  }
  if (!best) return null;
  const fit = (screenW - 2 * margin) / (2 * best.halfW);
  const scale = Math.min(maxScale, Math.max(minScale, fit));
  return { x: -best.x * scale, y: -best.y * scale, scale };
}

/** The width of world a full-HD desktop opens on (1920 screen px at scale 1): the same 1920 the pinch's floor names
 *  (world.ts `minZoom`: "full pinch-out on any device reveals what a ~1920px desktop sees"). */
export const DESKTOP_VIEW_W = 1920;

/** A TABLET OPENS ON WHAT A DESKTOP SHOWS (owner, on an iPad: "When go to work section, initially, it got zoomed WAY
 *  TOO CLOSE to the panes"). Every touch screen used to take the phone's frame above; on a tablet that is scale 1 (the
 *  fit is wider than the screen, so the cap holds it), centred on one pane: a featured pane 73% of an iPad's width, 98%
 *  of a portrait iPad's, wider than a portrait Android tablet. Now:
 *  - a fine pointer: fully zoomed out, in a wide window and a narrow one alike: the whole category, as large as it
 *    stands whole on the screen (`wholeOpening`);
 *  - a phone-shaped touch screen (the strip's own cut, `reelMode`): the phone's frame, one whole pane. The strip is
 *    decided once, as the page loads, so the floor reaches such a screen only when a tablet narrowed after loading
 *    (split view, multi-window) and builds its next chapter at that size;
 *  - any other touch screen, a tablet: the whole chapter too (since 2026-12-17; until then the desktop's cluster at the
 *    origin at `w / 1920`, which cut CH·02's outer panes on an iPad), and since 2026-12-29 by the PC's own rule, never
 *    nearer than `desktopOpening`.
 *  `chrome` is what the films keep clear of (world.ts `chrome`): all of the page's words on a tablet; on a PC only the
 *  header's corners (owner, 2026-12-29, shown both on both: "B: Fills the window" for the PC and Mac, "A: Whole wall on
 *  screen" for the tablet, where the wall is as wide as the screen already). */
export function openingFor(
  panes: FramePane[],
  screen: { w: number; h: number },
  fine: boolean,
  minScale: number,
  chrome: Box[] = [],
): OpeningFrame | null {
  if (fine) return wholeOpening(panes, screen, minScale, chrome);
  if (reelMode({ coarse: true, width: screen.w, height: screen.h })) return openingFrame(panes, screen.w, minScale);
  const desk = desktopOpening(screen.w, minScale);
  return panes.length ? wholeOpening(panes, screen, minScale, chrome, 14, desk.scale) : desk;
}

/** The floor's opening is worked out again for a screen of a new size: a touch screen's when the device was turned
 *  (its browser's bars come and go, and that is no new screen), a PC's window's at any new size. */
export function reopens(was: { w: number; h: number }, now: { w: number; h: number }, fine: boolean): boolean {
  return fine || was.w === 0 ? was.w !== now.w || was.h !== now.h : turned(was, now);
}

/** THE OWNER'S OWN WINDOW, a 4K screen at 150 %, and what stands over the floor there (the brand, the links, the switches, as measured): what the bear is
 *  measured by (owner, 2026-12-31: "taking my PC as benchmark"). The scale these films would open at in it. */
export const HOME = { w: 2560, h: 1300 };
const HOME_CHROME: Box[] = [{ x: 28, y: 18, w: 201, h: 51 }, { x: 2220, y: 35, w: 312, h: 30 }, { x: 2095, y: 76, w: 437, h: 16 }];
export const atHome = (panes: FramePane[]): number => wholeOpening(panes, HOME, 0.5, HOME_CHROME).scale;

/** The furthest out a tablet's opening may go. It stood at 0.16, the pinch's own lowest floor, until COLORIST grew to
 *  twenty panes (2026-12-23), 4790 units wide: an iPad mini upright cut the outer two. The narrowest screen that gets
 *  the floor by touch (641 px) needs 0.126; world.ts lets the pinch follow the opening out (`zoomFloor`). */
export const TABLET_FLOOR = 0.12;

/** A TABLET OPENS ON THE WHOLE CHAPTER (owner, 2026-12-17, asked whether the iPad should open the AI floor zoomed out
 *  far enough to show all eight panes whole: "Zoom out on iPad"). At the desktop's `w / 1920` an iPad showed only the
 *  middle panes of CH·02 whole, and the pinch could go no further out (0.5) than a scale that still cut its edges.
 *  Now: every pane's drawn box together, centred on the screen and fitted inside it with `margin` on each side, never
 *  closer than the desktop's opening (`desktopOpening`: a chapter that already fits there opens at that scale, centred
 *  on its panes) and never further out than `TABLET_FLOOR`. world.ts lets the pinch reach this scale again. */
export function tabletOpening(
  panes: FramePane[],
  screen: { w: number; h: number },
  minScale: number,
  margin = 18,
): OpeningFrame {
  const desk = desktopOpening(screen.w, minScale);
  if (!panes.length) return desk;
  let L = Infinity, R = -Infinity, T = Infinity, B = -Infinity;
  for (const p of panes) {
    const hh = p.halfH ?? p.halfW * 0.5625;
    L = Math.min(L, p.x - p.halfW);
    R = Math.max(R, p.x + p.halfW);
    T = Math.min(T, p.y - hh);
    B = Math.max(B, p.y + hh);
  }
  const fit = Math.min((screen.w - 2 * margin) / (R - L), (screen.h - 2 * margin) / (B - T));
  const scale = Math.max(TABLET_FLOOR, Math.min(desk.scale, fit));
  return { x: 0 - ((L + R) / 2) * scale, y: 0 - ((T + B) / 2) * scale, scale };
}

/** A PC OPENS FULLY ZOOMED OUT (owner, 2026-11-25: "for PC's work section when first booting up, I want the view to
 *  already be maxed zoomed out. Right now its already zoom in a bit, and I dont like it"). The cluster at the middle,
 *  at the zoom's own floor: the scale the wheel can go no further out than (world.ts `minZoom`, 0.5 on any window
 *  960 px or wider). It stood at scale 1. A mouse has this one opening in every window: a narrow PC window took the
 *  tablet's until the same night, and never takes the phone's one-pane frame. */
export function pcOpening(minScale: number): OpeningFrame {
  return { x: 0, y: 0, scale: minScale };
}

/** The air kept round the chrome by an opening that is fitted. */
const AIR = 10;

/** Every pane whole on the screen, `margin` px inside its edges, and `air` px clear of every piece of the chrome
 *  (a negative `air` lets a tip reach that far under it). A pane is the slanted shape it is drawn in (constants.ts ISO:
 *  its sides run along x/2 + y and x/2 − y), so the empty corners of its box count for nothing. */
export function standsClear(
  panes: FramePane[], f: OpeningFrame, screen: { w: number; h: number }, chrome: Box[], margin: number, air: number,
): boolean {
  for (const p of panes) {
    const x = screen.w / 2 + f.x + p.x * f.scale, y = screen.h / 2 + f.y + p.y * f.scale;
    const hw = p.halfW * f.scale, hh = (p.halfH ?? p.halfW * 0.5625) * f.scale;
    if (x - hw < margin - 1e-6 || x + hw > screen.w - margin + 1e-6 || y - hh < margin - 1e-6 || y + hh > screen.h - margin + 1e-6) return false;
    for (const b of chrome) {
      const bw = b.w / 2 + air, bh = b.h / 2 + air;
      const dx = x - (b.x + b.w / 2), dy = y - (b.y + b.h / 2);
      if (Math.abs(dx) >= hw + bw || Math.abs(dy) >= hh + bh) continue;
      if (p.card) {
        const r = bw / 2 + bh;
        if (Math.abs(dx / 2 + dy) >= p.card.w * 0.4 * f.scale + r || Math.abs(dx / 2 - dy) >= p.card.h * 0.4 * f.scale + r) continue;
      }
      return false;
    }
  }
  return true;
}

/** No opening comes nearer than this: a pane at its own card's size. */
const NEAREST = 1;
/** THE WHOLE CATEGORY, AS LARGE AS THE SCREEN HOLDS IT (2026-12-23: every pane whole and clear of the page's chrome;
 *  owner, 2026-12-29: "I want all panes' size bigger"). The wall goes wherever on the screen it can stand largest, as
 *  near the middle as that allows. Until 2026-12-29 it moved up and down alone, and a PC's stopped at the wheel's 0.5
 *  however large the screen. Never under `TABLET_FLOOR`: a screen too small for even that shows the category over
 *  its whole width, the chrome over it. */
export function wholeOpening(
  panes: FramePane[], screen: { w: number; h: number }, minScale: number, chrome: Box[], margin = 14, nearest = NEAREST,
): OpeningFrame {
  const pc = pcOpening(minScale);
  if (!panes.length) return pc;
  let L = Infinity, R = -Infinity, T = Infinity, B = -Infinity;
  for (const p of panes) {
    const hh = p.halfH ?? p.halfW * 0.5625;
    L = Math.min(L, p.x - p.halfW);
    R = Math.max(R, p.x + p.halfW);
    T = Math.min(T, p.y - hh);
    B = Math.max(B, p.y + hh);
  }
  /** the place nearest the middle where it stands clear at this scale, looked for every `step` px */
  const stand = (scale: number, step: number): OpeningFrame | null => {
    const sx = (screen.w - 2 * margin - (R - L) * scale) / 2, sy = (screen.h - 2 * margin - (B - T) * scale) / 2;
    if (sx < -1e-6 || sy < -1e-6) return null;
    const x = 0 - ((L + R) / 2) * scale, y = 0 - ((T + B) / 2) * scale, places: { dx: number; dy: number }[] = [];
    for (let i = -Math.floor(sx / step); i <= sx / step; i++) for (let k = -Math.floor((2 * sy) / step); k <= (2 * sy) / step; k++) places.push({ dx: i * step, dy: (k * step) / 2 });
    places.sort((a, b) => Math.hypot(a.dx, 2 * a.dy) - Math.hypot(b.dx, 2 * b.dy));
    for (const { dx, dy } of places) { const f = { x: x + dx, y: y + dy, scale }; if (standsClear(panes, f, screen, chrome, margin, AIR)) return f; }
    return null;
  };
  const fit = Math.min(nearest, (screen.w - 2 * margin) / (R - L), (screen.h - 2 * margin) / (B - T));
  for (let scale = fit; scale >= TABLET_FLOOR; scale *= 0.985) {
    if (!stand(scale, 16)) continue;
    return stand(scale, 8) ?? stand(scale, 16)!;
  }
  const small = tabletOpening(panes, screen, minScale, margin);
  return small.scale < minScale ? small : pc;
}

/** The desktop's cluster at the origin, scaled so a screen `screenW` wide shows the width of world a full-HD desktop
 *  showed at scale 1, never closer than scale 1 and never past the pinch's floor: a TABLET's opening (above). A PC,
 *  narrow window or wide, opens further out since 2026-11-25 (`pcOpening`). */
export function desktopOpening(screenW: number, minScale: number): OpeningFrame {
  return { x: 0, y: 0, scale: Math.min(1, Math.max(minScale, screenW / DESKTOP_VIEW_W)) };
}
