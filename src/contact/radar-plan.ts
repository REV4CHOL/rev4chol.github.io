/** THE RADAR'S PLAN (pure, tested): where CONTACT's blips stand, where the arm points at a step, how lit a blip is and
 *  where its label goes. Bearings are degrees clockwise from north, as on a real scope. */
import { rng } from '../shell/loader/engine';
import { FREQ_KEY, type ContactChannel } from './art-contract';

/** one turn of the arm: 72 steps at 12 a second, six seconds */
export const TURN = 72;
export const RATE = 12;
/** the rings, as parts of the rim's radius: the address stands on the inner one, the channels on the middle one */
export const INNER = 0.5;
export const MIDDLE = 0.76;
/** the least angle between two blips (while the dial has room for it) */
export const APART = 50;
/** a blip's glow between two passes, and the steps it takes to fall back to it */
export const REST = 0.4;
export const FADE = 6;
/** the address stands up and to the left, clear of the graticule's cross */
const HOME = 300;

export interface Blip { key: string; label: string; deg: number; r: number }
export interface Dial { cx: number; cy: number; R: number }
export interface Pt { x: number; y: number }
export interface Box { x: number; y: number; w: number; h: number }

/** The address first on its bearing, then the channels round the dial, each somewhere in its own equal share. */
export function planBlips(channels: ContactChannel[], seed = 26): Blip[] {
  const r = rng(seed), share = 360 / Math.max(1, channels.length), play = Math.max(0, share - APART) / 2;
  let slot = 0;
  return channels.map(({ key, label }) => {
    const own = key === FREQ_KEY, sway = (r() * 2 - 1) * play;
    // (the address keeps to its bearing; the first share is its own, whatever place it has in the list)
    const at = own ? 0 : ++slot;
    return { key, label, deg: (HOME + at * share + (own ? 0 : sway)) % 360, r: own ? INNER : MIDDLE };
  });
}

/** The dial in a square of a x a art px. The runner needs 16 px beside the rim and its whole height above it. */
export function dialOf(a: number): Dial {
  const cx = Math.floor(a / 2), R = cx - 16;
  return { cx, cy: Math.floor(a) - 3 - R, R };
}
export function blipAt(d: Dial, deg: number, r: number): Pt {
  const u = (deg * Math.PI) / 180;
  return { x: Math.round(d.cx + Math.sin(u) * d.R * r), y: Math.round(d.cy - Math.cos(u) * d.R * r) };
}

export const armStep = (t: number): number => Math.floor(t * RATE + 1e-6);
export const armDeg = (s: number): number => ((((s % TURN) + TURN) % TURN) * 360) / TURN;
/** full as the arm passes, then down to the resting glow over FADE steps */
export function litAt(s: number, deg: number): number {
  const since = (((armDeg(s) - deg) % 360) + 360) % 360 / (360 / TURN);
  return since >= FADE ? REST : 1 - (1 - REST) * (since / FADE);
}

const meets = (a: Box, b: Box, pad: number): boolean => a.x < b.x + b.w + pad && b.x < a.x + a.w + pad && a.y < b.y + b.h + pad && b.y < a.y + a.h + pad;

/** Each label's top left (px of the box): beside its blip, else above or below it, else the nearest free place. Never
 *  out of the box, over another label, over a blip or over an `avoid` box; null when there is no such place. */
export function placeLabels(at: Pt[], size: { w: number; h: number }[], W: number, H: number, avoid: Box[], gap: number): (Pt | null)[] {
  const taken: Box[] = [...avoid, ...at.map((p) => ({ x: p.x - gap / 2, y: p.y - gap / 2, w: gap, h: gap }))];
  return at.map((p, i) => {
    const { w, h } = size[i], b: Box = { x: 0, y: 0, w, h };
    const free = (x: number, y: number): boolean => {
      b.x = x; b.y = y;
      return x >= 0 && y >= 0 && x + w <= W && y + h <= H && !taken.some((o) => meets(b, o, 1));
    };
    const out = p.x < W / 2 ? -1 : 1, right = p.x + gap, left = p.x - gap - w, mid = p.y - h / 2, over = p.y - gap - h, under = p.y + gap;
    const near: [number, number][] = [
      [out > 0 ? right : left, mid], [out > 0 ? left : right, mid], [p.x - w / 2, p.y < H / 2 ? over : under], [p.x - w / 2, p.y < H / 2 ? under : over],
      [right, over], [left, over], [right, under], [left, under],
    ];
    let best = near.find(([x, y]) => free(x, y)) ?? null;
    if (!best) {
      let d = Infinity;
      for (let y = 0; y + h <= H; y += 4) for (let x = 0; x + w <= W; x += 4) {
        const far = Math.hypot(x + w / 2 - p.x, y + h / 2 - p.y);
        if (far < d && free(x, y)) { d = far; best = [x, y]; }
      }
    }
    if (!best) return null;
    taken.push({ x: best[0], y: best[1], w, h });
    return { x: best[0], y: best[1] };
  });
}
