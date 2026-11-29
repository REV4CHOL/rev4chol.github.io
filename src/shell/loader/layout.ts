/** THE LOADER'S STAGE: the picture is drawn in art pixels, one art pixel a whole number U of device pixels (the
 *  link card's grid: one art pixel is three card pixels), centred. A landscape screen has the card's own cluster
 *  (400 x 240 art px); an upright one (a phone, an upright tablet) a narrower one (220 x 330), the name at 0.8.
 *  Shared by the boot's shell (where the inlined name stands from frame 0, where the log goes) and the lazy
 *  picture, so the name never moves when the picture joins. Pure: the tests hold it. */
import { NAME } from './name';

export interface Spec { w: number; h: number }
/** the cluster's own numbers: the name's place (art px) and its scale k (art px a 3 card px), the log's place */
export interface Cluster { k: number; nx: number; ny: number; log: [number, number] }
export const LAND: Spec = { w: 400, h: 240 };
export const PORT: Spec = { w: 220, h: 330 };
export const LAND_CLUSTER: Cluster = { k: 1, nx: 54, ny: 64, log: [95, 177] };
export const PORT_CLUSTER: Cluster = { k: 0.8, nx: -7, ny: 125, log: [22, 256] };

export interface Stage {
  dpr: number; vw: number; vh: number; dw: number; dh: number; portrait: boolean;
  U: number; aw: number; ah: number; ox: number; oy: number; G: Cluster;
}

export function stageFor(vw: number, vh: number, dpr: number): Stage {
  const dw = Math.round(vw * dpr), dh = Math.round(vh * dpr), portrait = vw / vh < 0.9;
  const s = portrait ? PORT : LAND;
  const U = Math.max(1, Math.floor(Math.min(dw / s.w, dh / s.h)));
  return { dpr, vw, vh, dw, dh, portrait, U, aw: s.w, ah: s.h, ox: Math.floor((dw - s.w * U) / 2), oy: Math.floor((dh - s.h * U) / 2), G: portrait ? PORT_CLUSTER : LAND_CLUSTER };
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
