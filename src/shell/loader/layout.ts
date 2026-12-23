/** THE LOADER'S STAGE: the picture is drawn in art pixels, one art pixel a whole number U of device pixels (the
 *  link card's grid: one art pixel is three card pixels), centred, then lowered by the cluster's `drop`. A landscape screen has the card's own cluster
 *  (400 x 240 art px); an upright one (a phone, an upright tablet) a narrower one (220 x 330), the name at 0.8.
 *  Shared by the boot's shell (where the inlined name stands from frame 0, where the log goes) and the lazy
 *  picture, so the name never moves when the picture joins. Pure: the tests hold it. */
import { NAME } from './name';

export interface Spec { w: number; h: number }
/** the cluster's own numbers: the name's place (art px) and its scale k (art px a 3 card px), the log's place, and
 *  `drop`: how many art px lower than centred the whole stage stands (below) */
export interface Cluster { k: number; nx: number; ny: number; log: [number, number]; drop: number }
export const LAND: Spec = { w: 400, h: 240 };
export const PORT: Spec = { w: 220, h: 330 };
export const LAND_CLUSTER: Cluster = { k: 1, nx: 54, ny: 64, log: [95, 177], drop: 23 };
export const PORT_CLUSTER: Cluster = { k: 0.8, nx: -7, ny: 125, log: [22, 256], drop: 18 };

/** THE GROUP STANDS IN THE MIDDLE (owner, 2026-12-23, asked: "Centre the group"). The log under the name is not shown
 *  since that morning (base.css), and without it the name and the figures stood above the screen's middle. So the whole
 *  stage stands `drop` art px lower than centred: the name, the figures and the unseen log alike, nothing moves against
 *  anything else. THE TWO NUMBERS ARE MEASURED, NOT WORKED OUT FROM THE LOG'S PLACE (that was tried first and put a
 *  phone's picture as far under the middle as it had stood over it: the pictures draw well below the log's first line).
 *  The middle of what a visitor sees lies, in art px before the drop: the name alone (Back, Forward, MOTION OFF) at 95
 *  lying and 150 upright; picture A once settled at 99 and 143; picture C at its finale at 97 and 151. Each number is
 *  the middle of what those three ask for, so none stands more than 4 art px off the middle. Picture C before its
 *  finale stands higher (its lower figures have not come yet): not chased, the name is where it is. The lowest thing
 *  drawn is at 195 lying and 266 upright, so nothing is pushed past the screen's foot (tests/loader.test.ts). On the
 *  failure screen the log is shown again, a little lower than it stood: the boot lifts its box until it fits, as before. */
export interface Stage {
  dpr: number; vw: number; vh: number; dw: number; dh: number; portrait: boolean;
  U: number; aw: number; ah: number; ox: number; oy: number; G: Cluster;
}

export function stageFor(vw: number, vh: number, dpr: number): Stage {
  const dw = Math.round(vw * dpr), dh = Math.round(vh * dpr), portrait = vw / vh < 0.9;
  const s = portrait ? PORT : LAND;
  const U = Math.max(1, Math.floor(Math.min(dw / s.w, dh / s.h)));
  const G = portrait ? PORT_CLUSTER : LAND_CLUSTER;
  return { dpr, vw, vh, dw, dh, portrait, U, aw: s.w, ah: s.h, ox: Math.floor((dw - s.w * U) / 2), oy: Math.floor((dh - s.h * U) / 2) + G.drop * U, G };
}

/** An art px point in CSS px. */
export const cssAt = (L: Stage, ax: number, ay: number): [number, number] => [(L.ox + ax * L.U) / L.dpr, (L.oy + ay * L.U) / L.dpr];

/** Where the inlined (flat) name stands, CSS px: exactly where the picture draws it. */
export function nameBox(L: Stage): { x: number; y: number; w: number; h: number } {
  const dens = (L.U * L.G.k) / 3, F = NAME.flat;
  return { x: (L.ox + L.G.nx * L.U + F.x * dens) / L.dpr, y: (L.oy + L.G.ny * L.U + F.y * dens) / L.dpr, w: (F.w * dens) / L.dpr, h: (F.h * dens) / L.dpr };
}

/** Where the log goes (CSS px) and how wide it may be. */
export function logBox(L: Stage): { x: number; y: number; w: number } {
  const [x, y] = cssAt(L, L.G.log[0], L.G.log[1]);
  return { x, y, w: Math.min(420, ((L.aw - 2 * L.G.log[0]) * L.U) / L.dpr) };
}
