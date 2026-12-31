import { ISO } from '../src/works/constants';
import { atHome, openingFor, type Box as Chrome } from '../src/works/opening';
import { castDot } from '../src/works/life-cast';
import { toWorld } from '../src/works/life-plan';
import { dotFor } from '../src/works/teddy/plan';
import type { chapterFloor } from './chapter-floor';

type Rect = { x: number; y: number; w: number; h: number };
/** What stands over the floor on a page `w` px wide, as measured (works/world.ts `chrome`): the brand, the header's
 *  links and switches; on a tablet the legend, the list button and the tabs too. */
export const chromeOf = (w: number, h: number, fine: boolean): Chrome[] => {
  const corners = [{ x: 28, y: 18, w: 201, h: 51 }, { x: w - 340, y: 35, w: 312, h: 30 }, { x: w - 465, y: 76, w: 437, h: 16 }];
  const [lw, lh] = w < 890 ? [w - 32, 42] : [800, 19]; // (the legend breaks in two on an upright tablet)
  return fine ? corners : [...corners, { x: (w - lw) / 2, y: 104, w: lw, h: lh }, { x: (w - 115) / 2, y: 114 + lh, w: 115, h: 36 }, { x: (w - 511) / 2, y: h - 83, w: 511, h: 59 }];
};
/** A chapter's floor as a window opens it: the scale (`home`: on the owner's PC), the part of the floor the visitor sees clear of the header and the
 *  tabs, and how large a dot of the bear's and of the robots' is there. `his`: what the bear is told, the window down to its foot and
 *  every word in it, the readouts too (works/world.ts `senses`). */
export function opened(f: ReturnType<typeof chapterFloor>, w = 1920, h = 950, fine = true): { scale: number; home: number; view: Rect; avoid: Rect[]; dot: number; toyDot: number; castDot: number; his: { view: Rect; avoid: Rect[] } } {
  const panes = f.panes.map((p) => ({ ...toWorld((p.u0 + p.u1) / 2, (p.v0 + p.v1) / 2), halfW: (ISO.a * (p.u1 - p.u0 + p.v1 - p.v0)) / 2, halfH: (ISO.b * (p.u1 - p.u0 + p.v1 - p.v0)) / 2, card: { w: p.u1 - p.u0, h: p.v1 - p.v0 }, featured: false }));
  const at = openingFor(panes, { w, h }, fine, Math.max(0.16, Math.min(0.5, w / 1920)), chromeOf(w, h, fine))!, s = at.scale;
  const top = 96, foot = 40, x = -w / 2 - at.x, y = -h / 2 - at.y;
  const word = (b: Chrome): Rect => ({ x: (x + b.x - 10) / s, y: (y + b.y - 10) / s, w: (b.w + 20) / s, h: (b.h + 20) / s }), avoid = chromeOf(w, h, false).map(word);
  const his = { view: { x: x / s, y: y / s, w: w / s, h: h / s }, avoid: [{ x: x / s, y: y / s, w: w / s, h: (fine ? 72 : top) / s }, ...avoid, ...[{ x: 28, y: h - 36, w: 130, h: 14 }, { x: w - 246, y: h - 36, w: 218, h: 14 }].map(word)] };
  return { scale: s, home: atHome(panes), view: { x: x / s, y: (y + top) / s, w: w / s, h: (h - top - foot) / s }, avoid, his, dot: dotFor(atHome(panes), s), toyDot: Math.max(1, Math.round(castDot(s, fine) * s)) / s, castDot: castDot(s, fine) };
}
