/* World geometry. Values marked TUNE may be adjusted during visual passes —
   the exported names and shapes are the contract and must not change. */
export const CARD_W = 400;
export const CARD_H = 225;
export const ISO = { a: 0.8, b: 0.4, c: -0.8, d: 0.4 }; // TUNE — resting 2:1 shear
export const HOVER_M = { a: 1.18, b: 0, c: 0, d: 1.18 }; // upright, magnified
export const HOVER_LIFT = 26; // the awake card rises this far off the floor (card units)
export const SIZE_MUL_LARGE = 2; // every pane = exactly 2×2 cells (the featured size, for all since the owner's equal-panes rule) so the carpet stays seamless
export const SEAM = 8; // TUNE — card-space gap between tiles (the only air in the carpet)
export const WORLD_PAD = 220;

export const STEP_W = CARD_W + SEAM;
export const STEP_H = CARD_H + SEAM;

/** A pane's card: the carpet's row height, the width its film's ratio gives (400 for 16:9, 300 for 4:3, 538 for
    scope); a tall pane (a vertical film's, layout.ts) is two rows and the seam between them high — 258 × 458 at 9:16, 366 × 458 at 4:5 (owner 2026-12-17: "A: 4:5 whole"):
    a portrait picture whole, narrower than a 16:9 pane, so a tall pane of either keeps one column of the carpet. */
export function cardSize(ratio: number, tall: boolean): { cw: number; ch: number } {
  const ch = tall ? 2 * CARD_H + SEAM : CARD_H;
  return { cw: Math.round(ch * ratio), ch };
}

/** The hover's scale on HOVER_M for a card `ch` units high at the floor's `zoom`: upright and lifted, it stands at most
    84% of the screen's height, so a tall pane's whole frame shows; never more than the lift asked for (`most`). */
export function hoverFit(ch: number, sizeMul: number, zoom: number, screenH: number, most = 1): number {
  return Math.min(most, (screenH * 0.84) / (ch * sizeMul * HOVER_M.d * zoom));
}

/** The hover's scale on HOVER_M that fits the upright card into a box `boxW` × `boxH` screen px at the floor's
    `zoom`; never more than the lift asked for (`most`; the review's walkthroughs, 2026-09-30: pinched in, a phone's preview stood wider than
    its screen). */
export function hoverFitIn(cw: number, ch: number, sizeMul: number, zoom: number, boxW: number, boxH: number, most = 1): number {
  return Math.min(most, boxW / (cw * sizeMul * HOVER_M.a * zoom), boxH / (ch * sizeMul * HOVER_M.d * zoom));
}

/** A mouse's preview never stands smaller than it does at this zoom: 378 px wide for a 16:9 film. */
export const PREVIEW_ZOOM = 0.4;

/** The lift a preview asks for on HOVER_M: the plain one (1), and for a mouse more where the wall opened further out than
    PREVIEW_ZOOM (2026-12-23: COLORIST's twenty films stand at 0.16 on a small laptop, where "HOVER A FILM TO PREVIEW IT"
    lifted a picture 149 px wide). */
export function previewLift(zoom: number, coarse: boolean): number {
  return coarse ? 1 : Math.max(1, PREVIEW_ZOOM / zoom);
}

/** How far, in screen px, a card `w` x `h` centred on (`cx`, `cy`) moves to stand inside `room`; along a side it does not
    fit, inside `box`; along a side it does not fit there either, to the box's middle. */
export function previewNudge(
  cx: number, cy: number, w: number, h: number,
  room: { x: number; y: number; w: number; h: number }, box: { x: number; y: number; w: number; h: number },
): { x: number; y: number } {
  const to = (c: number, size: number, spans: [number, number][]) => {
    for (const [at, len] of spans) if (size <= len) return Math.min(Math.max(c, at + size / 2), at + len - size / 2) - c;
    const [at, len] = spans[spans.length - 1]!;
    return at + len / 2 - c;
  };
  return { x: to(cx, w, [[room.x, room.w], [box.x, box.w]]), y: to(cy, h, [[room.y, room.h], [box.y, box.h]]) };
}

/** Whether a point (`dx`, `dy`) from a pane's middle, in world units, lies on the pane as it rests: a card `w` x `h`
    sheared by ISO. */
export function onRestingPane(dx: number, dy: number, w: number, h: number): boolean {
  return Math.abs(dx / 2 + dy) <= w * ISO.a / 2 && Math.abs(dx / 2 - dy) <= h * ISO.a / 2;
}

/** A touch screen's preview stands under the header and the switches… */
const PREVIEW_TOP = 132;
/** …and over the caption's room and the category tabs, one row of them. */
const PREVIEW_FOOT = 232;

/** How much higher than one row the category tabs stand, in screen px: 0 on one row, as they stand on a tablet and a
    computer since there are three; should the row ever wrap, every room kept over them grows by this. `tabs` is the
    whole switch's height, `row` one tab's. Hidden tabs (under THE LIST) measure 0 and tell nothing: null. */
export function tabsOver(tabs: number, row: number): number | null {
  return row > 0 ? Math.max(0, Math.round(tabs - row)) : null;
}

/** The box a lifted preview must fit, in screen px. A mouse lifts a pane where it lies: the box is the screen less the
    margins the tall pane always had. A touch screen has no pointer to follow, so the pane comes to the box's middle:
    between the header and the caption's room over the category tabs (`over`: what they stand higher than one row, tabsOver);
    at least 40% of a short screen's height. */
export function previewBox(screenW: number, screenH: number, coarse: boolean, over = 0): { x: number; y: number; w: number; h: number } {
  if (!coarse) return { x: screenW * 0.04, y: screenH * 0.08, w: screenW * 0.92, h: screenH * 0.84 };
  return { x: screenW * 0.04, y: PREVIEW_TOP, w: screenW * 0.92, h: Math.max(screenH * 0.4, screenH - PREVIEW_TOP - PREVIEW_FOOT - over) };
}

/** Lattice basis = the card's own projected edges, so tiles butt edge-to-edge
    into one contiguous floor (the floor796 read) instead of floating apart. */
export function cellToWorld(col: number, row: number): { x: number; y: number } {
  return {
    x: ISO.a * STEP_W * col + ISO.c * STEP_H * row,
    y: ISO.b * STEP_W * col + ISO.d * STEP_H * row,
  };
}

/** World position from a continuous u-offset (card-space px along the row
    axis) and a row index — the packed-carpet mapping, where mixed-width
    panes (4:3 beside 16:9) sit brick-tight instead of on fixed columns. */
export function rowAxisWorld(u: number, vRow: number): { x: number; y: number } {
  return {
    x: ISO.a * u + ISO.c * STEP_H * vRow,
    y: ISO.b * u + ISO.d * STEP_H * vRow,
  };
}
