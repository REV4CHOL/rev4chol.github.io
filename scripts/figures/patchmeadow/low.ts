/** THE UNDERGROWTH: a bush, a berry bush, a fern, and mushrooms lit from within. */
import { Rig, type Kit } from '../../../src/works/list-machines';
import type { FigureDef } from '../figures';
import { clamp, Clump, fract, LEAF, mix, Px, seeded, SMALL, wind, lit, smooth } from './leafkit';

type At = [number, number, number, number, number];
function bush(berries: boolean): FigureDef {
  const name = berries ? 'bushberry' : 'bush';
  let parts: { px: Px; c: Clump; ph: number }[] = [], fruit: Px;
  const at: At[] = berries
    ? [[-4, 7, 0, 5, 0], [5, 7, 0, 4.8, -0.5], [0, 11, 1, 5, 0.1], [-4, 3, 8, 4, 0], [4, 3.5, 8, 4.2, -0.3]]
    : [[-5, 6, 0, 5, 0], [6, 6, 0, 4.6, -0.6], [0, 9, 1, 5.6, 0.1], [-5, 3, 8, 3.8, 0.1], [2, 3.5, 8, 4.4, 0], [8, 3, 8, 3, -0.5]];
  const spots: [number, number, number][] = [[-7, 7, 0.2], [-3, 4, 1.4], [-2, 12, 0.7], [2, 9, 2.2], [3, 3, 0.9], [6, 6, 1.8]];
  return {
    name, scale: 1, ground: 0,
    build: (k: Kit) => {
      const r = new Rig(name), rnd = seeded(berries ? 61 : 52), ids = [k.id(), k.id()];
      parts = at.map(([x, y, d, rr, bias]) => {
        const px = new Px(k, LEAF, ids[d > 3 ? 1 : 0]); r.add(px.mesh, [0, 0, 0]);
        return { px, c: new Clump(px, { x, y, d, r: rr, bias: bias - (berries ? 0.35 : 0), flat: 0.9 }, rnd, { stamps: SMALL, gap: 1.9, top: 3.2, low: 0.1, tips: 0.12, jitter: 0.6, core: 1.3, fray: 0.9 }), ph: x * 0.12 + d * 0.1 };
      });
      fruit = new Px(k, ['#7a0d2a', '#c41f4b', '#FF2E63', '#EDEDE6']); r.add(fruit.mesh, [0, 0, 0]);
      return r;
    },
    clips: { idle: { frames: 48, pose: () => ({ open: 0 }), apply: (i, n) => {
      const u = i / n;
      for (const { px, c, ph } of parts) {
        px.clear();
        const a = 0.35 + c.at.y * 0.06;
        c.draw(a * wind(u, 1, ph), 0, (l) => { const g = Math.min(1, l.y / 6); return [g * (a * wind(u, 1, ph + 0.6 + l.out) + 0.6 * wind(u, 2, l.x * 0.5 + l.y * 0.2)), g * 0.6 * wind(u, 2, ph + l.x * 0.3)]; }, (l) => 0.5 * Math.max(0, wind(u, 1, l.x * 0.25)) ** 2);
        px.done();
      }
      fruit.clear();
      if (berries) spots.forEach(([x, y, ph]) => fruit.stamp(['32', '21'], x + (0.4 + y * 0.06) * wind(u, 1, ph * 0.3 + 0.9), y + 0.7 * wind(u, 2, ph), 16));
      fruit.done();
    } } },
  };
}

/* ----------------------------------------------------------------- fern -- */

/** Fronds thrown out of one root like a fountain: each an arched blade with a light rib, its leaflets marked in slanting
 *  pairs and their ends hanging off its lower edge. */
function fern(): FigureDef {
  let px: Px[] = [];
  // each frond: how far it reaches, how high it arches, how much its tip falls again, its half width, its depth, its tone
  const F: [number, number, number, number, number, number][] = [
    [-5, 17, 1, 2, 0, 2.3], [6, 16, 1.5, 2, 0.5, 1.6],
    [-12, 14, 6, 2.2, 3, 2.7], [12, 13, 6, 2.2, 3.5, 1.9],
    [-14, 7, 7, 2.1, 6, 3], [14, 6, 7, 2.1, 6.5, 2.1], [-3, 7, 7, 2, 9, 2.9], [5, 6, 7, 2, 10, 2.3],
  ];
  return {
    name: 'fern', scale: 1, ground: 0,
    build: (k: Kit) => {
      const r = new Rig('fern');
      px = F.map(() => { const p = new Px(k, LEAF); r.add(p.mesh, [0, 0, 0]); return p; });
      return r;
    },
    clips: { idle: { frames: 48, pose: () => ({ open: 0 }), apply: (i, n) => {
      const u = i / n;
      F.forEach(([reach, rise, drop, wide, d, t], j) => {
        const p = px[j], S = 26, C: [number, number][] = [], out = Math.sign(reach);
        for (let s = 0; s <= S; s++) {
          const h = s / S, nod = 1.7 * wind(u, 1, j * 0.55 + h * 1.3) + 0.7 * wind(u, 3, j + h * 2);
          C.push([reach * h ** 1.1 + nod * h * h, rise * Math.sin(h * Math.PI * 0.6) - drop * h ** 2.6 - out * 0.6 * nod * h * h]);
        }
        p.clear();
        for (let y = -8; y <= 22; y++) for (let x = -20; x <= 20; x++) {
          let best = 9, at = 0, side = 0, run = 0, along = 0;
          for (let s = 1; s <= S; s++) {
            const [ax, ay] = C[s - 1], [bx, by] = C[s], vx = bx - ax, vy = by - ay, len = Math.hypot(vx, vy) || 0.01;
            const q = Math.min(1, Math.max(0, ((x + 0.5 - ax) * vx + (y + 0.5 - ay) * vy) / (len * len))), dd = Math.hypot(x + 0.5 - ax - vx * q, y + 0.5 - ay - vy * q);
            if (dd < best) { best = dd; at = (s - 1 + q) / S; side = ((x + 0.5 - ax) * vy - (y + 0.5 - ay) * vx) / len; along = run + q * len; }
            run += len;
          }
          const under = side * out > 0, body = at < 0.12 ? 0.6 : wide * Math.min(1, (1.04 - at) * 1.7), cut = (((along - best * 0.7) % 3) + 3) % 3 < 1;
          if (best > (under ? body + (cut ? -0.4 : 0.8) : Math.min(1.1, body))) continue;
          const shade = t * (0.5 + at * 0.5);
          p.put(x, y, d, at > 0.95 && t > 2.2 ? 4 : Math.round(clamp(under ? shade - (cut ? 1.2 : 0.3) : shade + 0.5, 0, 3)));
        }
        p.done();
      });
    } } },
  };
}

/* ------------------------------------------------------------- mushroom -- */

function mushroom(): FigureDef {
  let stems: Px, caps: Px[] = [], gills: Px, halo: Px, spores: Px;
  const cap = ['#7a0d2a', '#c41f4b', '#FF2E63', '#ff8aa6', '#EDEDE6'];
  // x, height, the cap's half width, depth, its turn in the pulse
  const M: [number, number, number, number, number][] = [[1, 6, 4.6, 2, 0], [-5, 3, 3, 4, 1.4], [5, 2, 2.1, 6, 2.6]];
  return {
    name: 'mushroom', scale: 1, ground: 0,
    build: (k: Kit) => {
      const r = new Rig('mushroom');
      halo = new Px(k, ['#C8FF00'], k.glowId(), 0.26); r.add(halo.mesh, [0, 0, 0]);
      spores = new Px(k, ['#4f6600', '#94c200', '#C8FF00'], k.glowId()); r.add(spores.mesh, [0, 0, 0]);
      stems = new Px(k, ['#8e8e9e', '#c4c4bc', '#EDEDE6', '#C8FF00']); r.add(stems.mesh, [0, 0, 0]);
      gills = new Px(k, ['#4f6600', '#94c200', '#C8FF00', '#EDEDE6']); r.add(gills.mesh, [0, 0, 0]);
      caps = M.map(() => { const p = new Px(k, cap); r.add(p.mesh, [0, 0, 0]); return p; });
      return r;
    },
    clips: { idle: { frames: 48, pose: () => ({ open: 0 }), apply: (i, n) => {
      const u = i / n;
      stems.clear(); gills.clear(); halo.clear(); spores.clear();
      M.forEach(([x, h, R, d, ph], j) => {
        const on = 0.5 + 0.5 * wind(u, 2, ph), dx = Math.round(0.8 * (h / 6) * wind(u, 1, ph * 0.6)), sq = on > 0.8 ? 1 : 0, w = R > 4 ? 2 : 1, hw = w >> 1;
        for (let y = 0; y <= h; y++) for (let a = 0; a <= w; a++) stems.put(x - hw + a + Math.round((dx * y) / h), y, d, y > h - 3 && on > 0.3 ? 3 : a === w && w > 0 ? 0.6 : 2);
        const cx = x + dx, cy = h + sq * (j === 0 ? 1 : 0), H = Math.round(R * 0.95), px = caps[j];
        px.clear();
        for (let y = -1; y <= H; y++) {
          const half = R * Math.sqrt(Math.max(0, 1 - Math.max(0, y / (H + 0.6)) ** 2)) - (y < 0 ? 1.2 : 0);
          for (let a = Math.ceil(-half); a <= half; a++) {
            const nx = a / R, ny = Math.max(0, y) / H, nd = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny)), s = lit(nx, ny, nd);
            if (y < 0) { gills.put(cx + a, cy + y, d + 5, 0.7 + on * 1.5); continue; }
            px.put(cx + a, cy + y, d + 6 + nd, mix(0.4, 2.7, smooth((s + 0.1) / 1)) + on * 0.55 * (1 - ny));
          }
        }
        // the spots
        for (const [sx, sy] of j === 0 ? [[-3, 1], [0, 3], [3, 1], [-1, 1]] : j === 1 ? [[-1, 1], [1, 1]] : [[0, 1]]) { px.put(cx + sx, cy + sy, d + 14, 4); if (j === 0 && sx !== 3) px.put(cx + sx + 1, cy + sy, d + 14, 3); }
        px.done();
        // the light it throws on the air round its cap, no wider than it can hold
        const g = R + 1.6 + on * 1.6;
        for (let y = -9; y <= 9; y++) for (let a = -9; a <= 9; a++) if (Math.hypot(a, y * 1.1) < g && cy + 1 + y >= 0) halo.put(cx + a, cy + 1 + y, -10 - j * 0.1, 0);
      });
      // the spores it lets go, one after another, winding up out of the light
      for (let q = 0; q < 6; q++) {
        const v = fract(u + q / 6), [mx, mh] = [[1, 8], [-5, 5], [4, 8], [5, 4], [-2, 9], [2, 9]][q];
        if (v < 0.82) spores.put(mx + 2.4 * Math.sin(v * 7 + q * 1.9) * v + 0.4, mh + 2 + v * 11, 20, v < 0.45 ? 2 : v < 0.7 ? 1 : 0);
      }
      stems.done(); gills.done(); halo.done(); spores.done();
    } } },
  };
}

export const figures: FigureDef[] = [bush(false), bush(true), fern(), mushroom()];
