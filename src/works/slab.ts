/** WHERE THE FLOOR'S SLAB LIES: the plane at the carpet's upper right, which works/fields.ts lays in ultramarine and
 *  works/meadow/ covers with the living scene. One place for its numbers, because three things keep to it: the
 *  furniture, the scene, and the cast that stays off it (works/life-plan.ts). Pure; no Pixi. */
import { AIR } from './layout';
import { toFloor, type Box, type WorldRect } from './life-plan';

/** The wall's box in world px, and in the floor's own units. */
export interface Carpet extends WorldRect { wall?: Box }

/** Its far corner and its two sides, in R (the carpet's radius), in the furniture's basis: x = p - q, y = (p + q) / 2. */
export const SLAB = { p: 0.62, q: -2.15, w: 1.45, h: 1.62 } as const;

/** The carpet's radius in floor units: what the furniture is measured in. */
export const radiusOf = (c: WorldRect): number => Math.max((c.maxX - c.minX) / 4, (c.maxY - c.minY) / 2);

/** How much of the wall's back edge the slab lies along, from the wall's right end. */
const BESIDE = 0.36;
/** The slab in the furniture's basis: IT LIES AGAINST THE WALL AS ONE MORE TILE, the panes' own seam between them (owner,
 *  2026-12-29, of a row that ran into it: "Pull this row of panes back a bit so it would not eat into the sea patch",
 *  then: "I want it to still be connected to each other, not clearly divided"). So no pane is ever over the water. */
export function slabAt(c: Carpet): { p: number; q: number; w: number; h: number } {
  const R = radiusOf(c), w = SLAB.w * R, h = SLAB.h * R;
  if (!c.wall) return { p: SLAB.p * R, q: SLAB.q * R, w, h };
  const mid = toFloor((c.minX + c.maxX) / 2, (c.minY + c.maxY) / 2), { u0, u1, v0 } = c.wall;
  return { p: (u1 - BESIDE * (u1 - u0) - mid.u) * 0.8, q: (v0 - AIR - mid.v) * 0.8 - h, w, h };
}
/** The slab's far corner (the top of its diamond) in world px, and the length of its two sides along the floor. */
export function slabPlace(c: Carpet): { x: number; y: number; w: number; h: number } {
  const { p, q, w, h } = slabAt(c);
  return { x: (c.minX + c.maxX) / 2 + p - q, y: (c.minY + c.maxY) / 2 + (p + q) / 2, w, h };
}

/** The slab as a box of the floor's own coordinates (the furniture's basis is 0.8 of them). */
export function slabBox(c: Carpet): Box {
  const s = slabPlace(c), at = toFloor(s.x, s.y);
  return { u0: at.u, v0: at.v, u1: at.u + s.w / 0.8, v1: at.v + s.h / 0.8 };
}
