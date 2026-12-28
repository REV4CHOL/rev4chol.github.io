/** WHERE THE FLOOR'S SLAB LIES: the plane at the carpet's upper right, which works/fields.ts lays in ultramarine and
 *  works/meadow/ covers with the living scene. One place for its numbers, because three things keep to it: the
 *  furniture, the scene, and the cast that stays off it (works/life-plan.ts). Pure; no Pixi. */
import { toFloor, type Box, type WorldRect } from './life-plan';

/** Its far corner and its two sides, in R (the carpet's radius), in the furniture's basis: x = p - q, y = (p + q) / 2. */
export const SLAB = { p: 0.62, q: -2.15, w: 1.45, h: 1.62 } as const;

/** The carpet's radius in floor units: what the furniture is measured in. */
export const radiusOf = (c: WorldRect): number => Math.max((c.maxX - c.minX) / 4, (c.maxY - c.minY) / 2);

/** The slab's far corner (the top of its diamond) in world px, and the length of its two sides along the floor. */
export function slabPlace(c: WorldRect): { x: number; y: number; w: number; h: number } {
  const R = radiusOf(c), p = SLAB.p * R, q = SLAB.q * R;
  return { x: (c.minX + c.maxX) / 2 + p - q, y: (c.minY + c.maxY) / 2 + (p + q) / 2, w: SLAB.w * R, h: SLAB.h * R };
}

/** The slab as a box of the floor's own coordinates (the furniture's basis is 0.8 of them). */
export function slabBox(c: WorldRect): Box {
  const s = slabPlace(c), at = toFloor(s.x, s.y);
  return { u0: at.u, v0: at.v, u1: at.u + s.w / 0.8, v1: at.v + s.h / 0.8 };
}
