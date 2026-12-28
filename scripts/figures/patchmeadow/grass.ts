/** THE MEADOW'S GRASS: a short tuft, and a long one that a gust lays over and lets spring back. */
import { Rig, type Kit } from '../../../src/works/list-machines';
import type { FigureDef } from '../figures';
import { gust, LEAF, Px, wind } from './leafkit';

/** a blade: where it stands, how long, how far its tip leans at rest, its depth, its tone at the tip */
export type Blade = [x: number, len: number, lean: number, d: number, tone: number];
/** a blade drawn from its root up; `push(h)` is the wind's reach at height h (0 root, 1 tip), in pixels. Gives back
 *  where the tip stands. */
export function blade(px: Px, [x, len, lean, d, tone]: Blade, y0: number, push: (h: number) => number, wide = 0): [number, number] {
  let last: [number, number] | null = null;
  for (let s = 0; s <= len; s++) {
    const h = s / len, bend = lean * h * h + push(h) * h * h, dip = Math.abs(bend) * h * 0.25;
    const p: [number, number] = [Math.round(x + bend), Math.round(y0 + s - dip)];
    const t = tone * Math.min(1, 0.2 + h * 1.05);
    if (last) px.line(last[0], last[1], p[0], p[1], d, t); else px.put(p[0], p[1], d, t);
    if (wide && h < wide) px.put(p[0] + 1, p[1], d - 0.1, Math.max(0, t - 0.9));
    last = p;
  }
  return last ?? [x, y0];
}

function tuft(): FigureDef {
  let a: Px;
  const blades: Blade[] = [[-3, 4, -3, 0, 2], [3, 4, 3, 0, 1.6], [-1, 8, -2, 1, 3], [1, 7, 2, 1, 2], [0, 9, 1, 2, 4], [-2, 4, -2, 3, 3], [2, 4, 2, 3, 2]];
  return {
    name: 'tuft', scale: 1, ground: 0,
    build: (k: Kit) => { const r = new Rig('tuft'); a = new Px(k, LEAF); r.add(a.mesh, [0, 0, 0]); return r; },
    clips: {
      idle: {
        frames: 24, pose: () => ({ open: 0 }),
        apply: (i, n) => {
          a.clear();
          blades.forEach((b, j) => blade(a, b, 0, (h) => 1.7 * wind(i / n, 1, h * 1.2 + j * 0.35) + 0.6 * wind(i / n, 3, h * 2 + j), 0.4));
          a.done();
        },
      },
    },
  };
}

function tuftlong(): FigureDef {
  let a: Px, ears: Px;
  const blades: Blade[] = [[-3, 7, -4, 0, 1.8], [3, 7, 4, 0, 1.4], [-2, 10, -3, 1, 2.6], [2, 9, 3, 1, 1.9], [0, 13, 1, 2, 3], [-1, 9, -1, 3, 3.2], [1, 7, 2, 3, 2.2], [-3, 5, -3, 4, 3], [3, 4, 3, 4, 2]];
  const EARED = [2, 4, 3];
  return {
    name: 'tuftlong', scale: 1, ground: 0,
    build: (k: Kit) => {
      const r = new Rig('tuftlong');
      a = new Px(k, LEAF); r.add(a.mesh, [0, 0, 0]);
      ears = new Px(k, ['#8e8e9e', '#c4c4bc', '#EDEDE6', '#C8FF00']); r.add(ears.mesh, [0, 0, 0]);
      return r;
    },
    clips: {
      idle: {
        frames: 48, pose: () => ({ open: 0 }),
        apply: (i, n) => {
          a.clear(); ears.clear();
          const u = i / n;
          blades.forEach((b, j) => {
            const [x, y] = blade(a, b, 0, (h) => 1.3 * wind(u, 2, h * 1.3 + j * 0.3) + 5.5 * gust(u - h * 0.05 - j * 0.006, 0.45, 0.62), 0.35);
            // the seed heads nod after the blade
            if (EARED.includes(j)) { const lag = 6 * gust(u - 0.1, 0.45, 0.62) - 6 * gust(u - 0.05, 0.45, 0.62); ears.stamp(['.2', '21', '10', '1.'], x + (lag < -1 ? -1 : lag > 1 ? 1 : 0), y, b[3] + 0.5); }
          });
          a.done(); ears.done();
        },
      },
    },
  };
}

export const figures: FigureDef[] = [tuft(), tuftlong()];
