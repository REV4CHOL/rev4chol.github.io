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
 *  - a fine pointer: fully zoomed out (`pcOpening`, below), in a wide window and a narrow one alike, and further out
 *    where the category does not stand whole and clear of `chrome` there (`wholeOpening`, since 2026-12-23);
 *  - a phone-shaped touch screen (the strip's own cut, `reelMode`): the phone's frame, one whole pane. The strip is
 *    decided once, as the page loads, so the floor reaches such a screen only when a tablet narrowed after loading
 *    (split view, multi-window) and builds its next chapter at that size;
 *  - any other touch screen, a tablet: the whole chapter, every pane whole (`tabletOpening`, since 2026-12-17; until
 *    then the desktop's cluster at the origin at `w / 1920`, which cut CH·02's outer panes on an iPad). */
export function openingFor(
  panes: FramePane[],
  screen: { w: number; h: number },
  fine: boolean,
  minScale: number,
  chrome: Box[] = [],
): OpeningFrame | null {
  if (fine) return wholeOpening(panes, screen, minScale, chrome);
  if (reelMode({ coarse: true, width: screen.w, height: screen.h })) return openingFrame(panes, screen.w, minScale);
  return tabletOpening(panes, screen, minScale);
}

/** The floor's opening is worked out again for a screen of a new size: a touch screen's when the device was turned
 *  (its browser's bars come and go, and that is no new screen), a PC's window's at any new size. */
export function reopens(was: { w: number; h: number }, now: { w: number; h: number }, fine: boolean): boolean {
  return fine ? was.w !== now.w || was.h !== now.h : turned(was, now);
}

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

/** How far a pane's tip may reach under a line of the chrome before the PC's old opening gives way: on a full-HD
 *  screen the AI floor's top corner crosses the legend's line (by 9 to 26 px, with the browser's bookmarks bar shown or
 *  not), and that opening stays as it was. */
const GRAZE = 28;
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

/** A PC OPENS ON THE WHOLE CATEGORY (2026-12-23: with four categories COLORIST holds twenty films, and at the wheel's
 *  0.5 they ran under the header, the legend, the list button and the tabs, and off the screen). Where every pane
 *  stands whole and clear at `pcOpening`, that is the opening, to the pixel. Else the panes are centred across the
 *  screen and stand as large as they can, whole and clear of the chrome, as near the middle as that allows, never
 *  under `TABLET_FLOOR`; world.ts lets the wheel back out to this scale. A window too small for even that shows the
 *  category as a tablet does, the chrome over it. */
export function wholeOpening(
  panes: FramePane[], screen: { w: number; h: number }, minScale: number, chrome: Box[], margin = 18,
): OpeningFrame {
  const pc = pcOpening(minScale);
  if (standsClear(panes, pc, screen, chrome, 0, -GRAZE)) return pc;
  let L = Infinity, R = -Infinity, T = Infinity, B = -Infinity;
  for (const p of panes) {
    const hh = p.halfH ?? p.halfW * 0.5625;
    L = Math.min(L, p.x - p.halfW);
    R = Math.max(R, p.x + p.halfW);
    T = Math.min(T, p.y - hh);
    B = Math.max(B, p.y + hh);
  }
  const fit = Math.min(minScale, (screen.w - 2 * margin) / (R - L), (screen.h - 2 * margin) / (B - T));
  for (let scale = fit; scale >= TABLET_FLOOR; scale *= 0.985) {
    // the room the panes' box has to move up and down on the screen, tried from its middle outwards
    const spare = Math.max(0, (screen.h - 2 * margin - (B - T) * scale) / 2);
    const x = 0 - ((L + R) / 2) * scale, y = 0 - ((T + B) / 2) * scale;
    for (let off = 0; off <= spare; off += 4) {
      for (const at of off ? [y + off, y - off] : [y]) {
        const f = { x, y: at, scale };
        if (standsClear(panes, f, screen, chrome, margin, AIR)) return f;
      }
    }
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
