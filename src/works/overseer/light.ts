/** THE BLACK HOLE IS THE LIGHT of everything round the overseer (owner, 2026-12-30: "The central light came from our black hole,
 *  illuminate everything around it"; of four looks they took "B: Cinema"). He, the railway and what floats near are lit where
 *  they are baked (scripts/overseer/holelight.py: the same numbers, a test ties them); the city, the clouds and the meadow move
 *  or are drawn on the page, and are lit by this. Pure; no Pixi.
 *
 *  Places are dots from his middle, y down; `near`: how far towards us. */
import type { Three } from './city-plan';

/** Where the light stands for what it falls on: the brightest of the disc, brought up and forward. A true one behind him would
 *  leave every face we see in the dark. */
export const SUN = { x: 300, y: -550, near: 130 } as const;
/** It is a quarter as strong this far off. */
export const FAR = 900;
/** The city's share: the light that is everywhere (under its own paint), the hole's, how soft it goes round a corner, and how
 *  an edge that stands before the open burns. */
export const CITYLIGHT = { air: -0.21, key: 0.6, wrap: 0.2, rim: 0.34 } as const;
/** The clouds': what is left of the night's own light, and the hole's. */
export const CLOUDLIGHT = { night: 0.58, hole: 1.05 } as const;

const soft = (v: number, lo: number, hi: number): number => { const q = Math.min(1, Math.max(0, (v - lo) / (hi - lo))); return q * q * (3 - 2 * q); };
/** How much of it comes to a place: less far off; and before him he stands in its way, but for the right end of the ring. */
export function comes(x: number, y: number, near: number): number {
  const long = Math.hypot(SUN.x - x, SUN.y - y, SUN.near - near), before = soft(near, -40, 200);
  return (1.82 / (1 + 3 * (long / FAR) ** 2)) * (1 - 0.62 * before * (1 - soft(x, -260, 190)));
}
/** The way to it from there, in the eye's axes (y up). */
export function towards(x: number, y: number, near: number): Three {
  const long = Math.hypot(SUN.x - x, SUN.y - y, SUN.near - near);
  return [(SUN.x - x) / long, (y - SUN.y) / long, (SUN.near - near) / long];
}
