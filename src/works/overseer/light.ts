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
/** The city's share (owner, 2026-12-30: "the train should also have our cinema lighting effect too"; of three strengths they took
 *  "B: Cinema"): the light that is everywhere (under its own paint), the hole's, how soft it goes round a corner; how an edge
 *  that stands before the open burns; how much of what he takes from it in front of him it gets back; and how far its roofs
 *  and upper floors turn to the hole's colour while its streets stay dark. */
export const CITYLIGHT = { air: -0.26, key: 0.9, wrap: 0.18, rim: 0.95, front: 0.75, wash: 0.75 } as const;
/** The clouds': what is left of the night's own light, and the hole's. */
export const CLOUDLIGHT = { night: 0.58, hole: 1.05 } as const;

const soft = (v: number, lo: number, hi: number): number => { const q = Math.min(1, Math.max(0, (v - lo) / (hi - lo))); return q * q * (3 - 2 * q); };
/** How much of it comes to a place: less far off; and before him he stands in its way, but for the right end of the ring. */
export function comes(x: number, y: number, near: number): number {
  const long = Math.hypot(SUN.x - x, SUN.y - y, SUN.near - near), before = soft(near, -40, 200);
  return (1.82 / (1 + 3 * (long / FAR) ** 2)) * (1 - 0.62 * before * (1 - soft(x, -260, 190)));
}
/** ...and how much of it the city gets there: it goes right in front of him, and has to stand out from him. */
export function onCity(x: number, y: number, near: number): number {
  const c = comes(x, y, near);
  return CITYLIGHT.key * (c + (Math.max(c, 0.95) - c) * CITYLIGHT.front);
}
/** The way to it from there, in the eye's axes (y up). */
export function towards(x: number, y: number, near: number): Three {
  const long = Math.hypot(SUN.x - x, SUN.y - y, SUN.near - near);
  return [(SUN.x - x) / long, (y - SUN.y) / long, (SUN.near - near) / long];
}

/** How much of it comes to a place of the films' floor, 0..1 (world px; `s`: where the floor has him): all of it behind the
 *  meadow, half of it by the wall's right end, a fifth past its left one. */
export function floorLight(s: { from: { x: number; y: number }; k: number }, x: number, y: number): number {
  const long = Math.hypot(x - (s.from.x + 700 * s.k), (y - (s.from.y - 500 * s.k)) * 1.3) / s.k;
  return Math.min(1, 1.1 / (1 + (long / 2700) ** 2));
}
