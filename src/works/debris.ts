import { Container, Graphics } from 'pixi.js';
import { cellToWorld, STEP_H, STEP_W } from './constants';
import type { Berth } from './layout';
import { floorLight } from './overseer/light';
import type { Seat } from './overseer/plan';

/** Faint sheared cell grid extending a couple of rings past the carpet —
    reads as the station floor the screens are mounted on. No scattered text:
    the carpet itself is the texture. Its lines are as strong as the black hole's light is there (overseer/light.ts). */
export function buildDebris(placed: Berth[], seat: Seat): Container {
  const c = new Container();

  let minC = 0, maxC = 0, minR = 0, maxR = 0;
  for (const p of placed) {
    minC = Math.min(minC, Math.floor((p.u - p.w / 2) / STEP_W) - 1);
    maxC = Math.max(maxC, Math.ceil((p.u + p.w / 2) / STEP_W) + 1);
    minR = Math.min(minR, Math.floor((p.v - p.h / 2) / STEP_H) - 2);
    maxR = Math.max(maxR, Math.ceil((p.v + p.h / 2) / STEP_H) + 2);
  }

  const g = new Graphics(), lit = new Map<number, number[][]>(); // (the cells by how light they are: a stroke for each of a few steps)
  for (let col = minC; col <= maxC; col++) {
    for (let row = minR; row <= maxR; row++) {
      const a = cellToWorld(col - 0.5, row - 0.5);
      const b = cellToWorld(col + 0.5, row - 0.5);
      const d = cellToWorld(col + 0.5, row + 0.5);
      const e = cellToWorld(col - 0.5, row + 0.5);
      const step = Math.round(12 * floorLight(seat, (a.x + d.x) / 2, (a.y + d.y) / 2));
      lit.set(step, [...(lit.get(step) ?? []), [a.x, a.y, b.x, b.y, d.x, d.y, e.x, e.y]]);
    }
  }
  for (const [step, cells] of lit) {
    for (const at of cells) g.poly(at);
    g.stroke({ color: 0xc8ff00, alpha: 0.02 + 0.0115 * step, width: 1 });
  }
  c.addChild(g);
  return c;
}
