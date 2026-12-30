import { Container, FillGradient, Graphics, Matrix } from 'pixi.js';
import { floorLight } from './overseer/light';
import type { Seat } from './overseer/plan';
import { radiusOf, slabAt, type Carpet } from './slab';

const SIGNAL = 0xc8ff00;
const FIELD = 0x2418ff;
const ALERT = 0xff2e63;
const FLOURISH = 0xb79cff;
const BONE = 0xedede6;
/** An edge that is turned to the black hole. */
const RIM = 0xe8deff;

/** The slab's name among the furniture. */
export const SLAB_LABEL = 'slab';

type XY = readonly [number, number];

/** THE FURNITURE LIES IN THE BLACK HOLE'S LIGHT (owner, 2026-12-30: "These elements should also get the cinematic lighting
 *  treatment"; of three strengths they took "C: Deep"). A colour under `light` of it (overseer/light.ts, 0..1): the night's own
 *  blue where little comes, the paint itself where all of it does. */
export function under(colour: number, light: number): string {
  const night = 0.22 * Math.max(0, 1 - light);
  return `rgb(${[colour >> 16, (colour >> 8) & 255, colour & 255].map((v, i) => Math.round(Math.min(255, v * (night * [0.62, 0.72, 1.05][i] + 1.25 * light * [1, 0.98, 1.08][i])))).join(',')})`;
}
/** A plane that faces up never goes quite out: the far marks are still there to be found. */
const flat = (light: number): number => 0.2 + 0.8 * light;

/** Hard-edged graphic furniture on the floor plane, drawn in the same 2:1 basis
 *  as the carpet so it lies on the same ground.
 *
 *  RULE: the void is the ground, not a backdrop to be painted over. Everything
 *  here is a committed shape with a hard edge, sized and placed to
 *  RING the carpet — never a large translucent wash, which is what turned the
 *  whole viewport ultramarine and left the palette nowhere to sit.
 *
 *  Its marks are plates a few px thick: a top, the sides of it that face us, and where an edge is turned to the hole it burns.
 *  All of it is colour in the shapes: nothing is reckoned again once the floor stands. */
export function buildFields(b: Carpet, seat: Seat): Container {
  const cx = (b.minX + b.maxX) / 2;
  const cy = (b.minY + b.maxY) / 2;
  // radius of the carpet expressed in floor units: (u,v) -> (u - v, (u + v)/2)
  const R = radiusOf(b);

  const c = new Container();
  c.setFromMatrix(new Matrix(1, 0.5, -1, 0.5, cx, cy));
  const world = (u: number, v: number): XY => [cx + u - v, cy + (u + v) / 2], light = (u: number, v: number): number => floorLight(seat, ...world(u, v));

  // --- 1. flat ultramarine slab, upper right. one committed plane, hard edges. A piece of its own: the living meadow
  // (works/meadow/) lies in its place once it stands, and where it cannot, this is what the floor has.
  const slab = new Graphics({ label: SLAB_LABEL });
  const at = slabAt(b);
  slab.rect(at.p, at.q, at.w, at.h).fill({ color: FIELD, alpha: 1 });
  slab.rect(at.p, at.q + at.h - 0.04 * R, at.w, 7).fill({ color: BONE, alpha: 0.9 });
  slab.rect(at.p, at.q, 7, at.h).fill({ color: SIGNAL, alpha: 0.9 });

  const g = new Graphics(), paints: FillGradient[] = [];
  /** A colour from the hole's side of the floor to the far one, for what is too long to be one light. (Straight down the floor's
   *  own v, which is within a few degrees of the way the light falls: Pixi mirrors a gradient that runs down one axis and up the other.) */
  const near = [seat.from.x + 700 * seat.k - cx, seat.from.y - 500 * seat.k - cy], u0 = near[0] / 2 + near[1], v0 = near[1] - near[0] / 2, reach = 5100 * seat.k;
  const paint = (colour: number): FillGradient => {
    const p = new FillGradient({
      type: 'linear', textureSpace: 'global', start: { x: 0, y: v0 }, end: { x: 0, y: v0 + reach },
      colorStops: Array.from({ length: 9 }, (_, i) => ({ offset: i / 8, color: under(colour, light(u0, v0 + (reach * i) / 8)) })),
    });
    paints.push(p);
    return p;
  };
  /** The way out of an edge on the screen, y down: `inside` is a point of the shape. */
  const outOf = (a: XY, z: XY, inside: XY): XY => {
    const A = world(...a), Z = world(...z), I = world(...inside), n = [Z[1] - A[1], A[0] - Z[0]], long = Math.hypot(n[0], n[1]) || 1;
    const s = (n[0] * ((A[0] + Z[0]) / 2 - I[0]) + n[1] * ((A[1] + Z[1]) / 2 - I[1]) < 0 ? -1 : 1) / long;
    return [n[0] * s, n[1] * s];
  };
  /** An edge burns as far as it is turned to the hole and as much of the light as comes there. */
  const edge = (a: XY, z: XY, inside: XY, wide: number, least: number): void => {
    const n = outOf(a, z, inside), alpha = Math.min(1, Math.max(0, n[0] * 0.8 - n[1] * 0.6) * (least + 0.85 * light(...a)));
    if (alpha > 0.04) g.moveTo(...a).lineTo(...z).stroke({ color: RIM, width: wide, alpha });
  };
  const middle = (pts: XY[]): XY => [pts.reduce((s, p) => s + p[0], 0) / pts.length, pts.reduce((s, p) => s + p[1], 0) / pts.length];
  /** The sides of a plate that face us: the right ones get some of the light, the left ones hardly any. */
  const sides = (pts: XY[], colour: number, thick: number): void => pts.forEach((a, i) => {
    const z = pts[(i + 1) % pts.length], n = outOf(a, z, middle(pts));
    if (n[1] > 0) g.poly([...a, ...z, z[0] + thick, z[1] + thick, a[0] + thick, a[1] + thick]).fill(under(colour, light(...a) * (n[0] > 0 ? 0.33 : 0.05)));
  });
  /** A band round the middle, `thick` high; its edges as short straight pieces, each as light as it is turned. */
  const band = (r: number, from: number, to: number, wide: number, colour: number, alpha: number, thick: number): void => {
    const dot = (t: number, by: number, down = 0): XY => [Math.cos(t) * by + down, Math.sin(t) * by + down];
    if (thick) g.moveTo(...dot(from, r, thick)).arc(thick, thick, r, from, to).stroke({ color: under(colour, 0.03), width: wide });
    g.moveTo(...dot(from, r)).arc(0, 0, r, from, to).stroke({ fill: paint(colour), width: wide, alpha });
    if (wide < 5) return; // (a hairline is all edge)
    const n = Math.ceil((to - from) * 14), w = Math.min(3.2, wide * 0.4), step = (to - from) / n;
    for (let i = 0; i < n; i++) for (const e of [-1, 1]) {
      const t = from + i * step, by = r + (e * (wide - w)) / 2;
      edge(dot(t, by), dot(t + step, by), dot(t + step / 2, by - e * 40), w, 0.15);
    }
  };

  // --- 2. HUD rings. hairlines, not atmosphere.
  band(1.58 * R, 0, 2 * Math.PI, 3, SIGNAL, 0.9, 0);
  band(1.66 * R, 0, 2 * Math.PI, 1, SIGNAL, 0.34, 0);
  band(1.30 * R, Math.PI * 0.62, Math.PI * 1.18, 22, ALERT, 1, 7);
  band(2.05 * R, Math.PI * 1.22, Math.PI * 1.86, 9, FLOURISH, 0.75, 0);

  // --- 3. chevron track, lower left. reads as direction, like the refs' arrow rails. Each a solid arrow with a notched tail,
  // folded along its middle: a wing to the light, a wing away from it.
  for (let i = 0; i < 11; i++) {
    const u = -2.0 * R + i * 0.15 * R, v = 0.95 * R, h = 0.13 * R, tip: XY = [u + 0.11 * R, v + h / 2], notch: XY = [u + 0.045 * R, v + h / 2], l = light(...tip);
    sides([[u, v], tip, [u, v + h], notch], SIGNAL, 9);
    g.poly([u, v, ...tip, ...notch]).fill(under(SIGNAL, Math.min(1, flat(l) * 1.12)));
    g.poly([u, v + h, ...tip, ...notch]).fill(under(SIGNAL, l * 0.3));
    edge([u, v], tip, notch, 3.4, 0.4);
  }

  // --- 4. checkerboard strip, upper left: slabs.
  const cw = 0.075 * R;
  for (let i = 0; i < 18; i++) {
    for (let j = 0; j < 2; j++) {
      if ((i + j) % 2) continue;
      const u = -2.05 * R + i * cw, v = -1.35 * R + j * cw, pts: XY[] = [[u, v], [u + cw, v], [u + cw, v + cw], [u, v + cw]];
      sides(pts, BONE, 13);
      g.poly(pts.flat()).fill(under(BONE, flat(light(u, v))));
      pts.forEach((a, k) => edge(a, pts[(k + 1) % 4], middle(pts), 3.4, 0.4));
    }
  }

  // --- 5. registration marks + tick rail.
  for (const [u, v] of [[-1.75, -0.45], [1.85, 0.75], [-0.35, 1.55], [1.20, -1.30]]) {
    const r = 0.075 * R;
    g.rect(u * R - r, v * R - 1.5, r * 2, 3).rect(u * R - 1.5, v * R - r, 3, r * 2);
  }
  for (let i = 0; i < 40; i++) g.rect(-2.0 * R + i * 0.1 * R, -1.62 * R, 2, i % 5 === 0 ? 0.07 * R : 0.032 * R);
  g.fill(paint(ALERT));

  c.addChild(slab, g);
  c.once('destroyed', () => { for (const p of paints) p.destroy(); }); // (Pixi leaves a gradient's picture to whoever made it)
  return c;
}
