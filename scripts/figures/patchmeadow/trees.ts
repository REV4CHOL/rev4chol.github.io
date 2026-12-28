/** THE MEADOW'S TREES: the oak, the pine, the willow, the blossom, the sapling. The crowns are clumps of leaves that
 *  ride the wind each at its own moment, the leaves a little behind their clump. */
import { Rig, type Kit } from '../../../src/works/list-machines';
import type { FigureDef } from '../figures';
import { BARK, Clump, type ClumpLook, fall, type Fall, LEAF, LEAF_DEEP, limb, mix, PETAL, Px, seeded, SMALL, wind } from './leafkit';

const N = 48;
const still = (): { open: number } => ({ open: 0 });

interface Tuft3 { px: Px; c: Clump; ph: number; amp: number }
/** x, y, depth, radius, tone bias, height over width */
type At = [number, number, number, number, number, number?];
function crownOf(k: Kit, r: Rig, ramp: string[], at: At[], seed: number, look: ClumpLook, amp: (y: number) => number, id?: number): Tuft3[] {
  const rnd = seeded(seed);
  return at.map(([x, y, d, rr, bias, flat], i) => {
    const px = new Px(k, ramp, id ?? k.id());
    r.add(px.mesh, [0, 0, 0]);
    return { px, c: new Clump(px, { x, y, d, r: rr, bias, flat }, rnd, look), ph: x * 0.05 - y * 0.02 + (i % 3) * 0.7, amp: amp(y) };
  });
}
/** the wind through a crown: each clump rides it whole, its outer leaves come after, a light runs over them */
function rustle(crown: Tuft3[], u: number, shine = 0.6): void {
  for (const { px, c, ph, amp } of crown) {
    px.clear();
    c.draw(amp * wind(u, 1, ph) + 0.5 * wind(u, 2, ph * 1.7 + 1), 0.6 * wind(u, 2, ph + 0.8), (l) => {
      const late = ph + 0.5 + l.out * 0.9 + (l.x * 0.03 - l.y * 0.02);
      return [amp * wind(u, 1, late) + 0.55 * wind(u, 3, late * 2.1 + l.x * 0.35), 0.6 * wind(u, 2, late + 0.8)];
    }, (l) => shine * Math.max(0, wind(u, 1, l.x * 0.11 - l.y * 0.05)) ** 3);
    px.done();
  }
}

/* ------------------------------------------------------------------ oak -- */

function oak(): FigureDef {
  let bark: Px, eyes: Px, loose: Px, lamp: Px, glow: Px, crown: Tuft3[] = [];
  const falls: Fall[] = [
    { x: -17, y: 32, to: 1, phase: 0.0, swing: 3, drift: -3, t: 4, turns: 2, big: true },
    { x: 12, y: 30, to: 0, phase: 0.37, swing: 2.5, drift: 5, t: 3, turns: 2 },
    { x: 20, y: 34, to: 3, phase: 0.62, swing: 3, drift: 2, t: 4, turns: 3, big: true },
    { x: -6, y: 26, to: -2, phase: 0.8, swing: 2, drift: -5, t: 3, turns: 2 },
  ];
  const at: At[] = [
    [-13, 48, -16, 11, -0.8], [14, 48, -16, 11, -1], [3, 60, -12, 11, -0.1],
    [-21, 35, -4, 9, -0.1], [21, 38, -4, 9.5, -0.7], [-11, 56, 0, 11, 0.35], [12, 54, 0, 9.5, -0.1],
    [-10, 37, 10, 9, -0.05], [8, 34, 10, 8.5, -0.5], [0, 46, 12, 11.5, 0.25], [-22, 46, 2, 7.5, 0.2],
  ];
  return {
    name: 'treeoak', scale: 1, ground: 0,
    build: (k) => {
      const r = new Rig('treeoak');
      bark = new Px(k, BARK);
      r.add(bark.mesh, [0, 0, 0]);
      crown = crownOf(k, r, LEAF, at, 11, { tips: 0.22 }, (y) => 0.8 + (y - 34) * 0.022);
      eyes = new Px(k, ['#060606', '#EDEDE6', '#C8FF00']);
      r.add(eyes.mesh, [0, 0, 0]);
      lamp = new Px(k, ['#262074', '#5f63a8', '#a9abc9', '#94c200', '#C8FF00', '#EDEDE6']);
      r.add(lamp.mesh, [0, 0, 0]);
      glow = new Px(k, ['#C8FF00'], k.glowId(), 0.2);
      r.add(glow.mesh, [0, 0, 0]);
      loose = new Px(k, LEAF, k.glowId());
      r.add(loose.mesh, [0, 0, 0]);
      return r;
    },
    clips: { idle: { frames: N, pose: still, apply: (i, n) => {
      const u = i / n;
      bark.clear();
      limb(bark, [[-8, -2, 4, 1.1], [-4, 1, 3, 2.2], [-1, 8, 0, 3.4]], { seed: 1 });
      limb(bark, [[8, -1, 2, 1.1], [4, 1, 2, 2.2], [1, 8, 0, 3.2]], { seed: 2 });
      limb(bark, [[1, -3, 6, 1.3], [0, 4, 2, 4.4], [-1, 12, 0, 3.8], [0, 22, 0, 3.6], [1, 32, 0, 3]], { seed: 3 });
      limb(bark, [[0, 19, 0, 2.6], [-8, 25, 0, 2], [-17, 32, 0, 1.3]], { seed: 4 });
      limb(bark, [[0, 17, 0, 2.4], [8, 24, 0, 1.9], [17, 33, 0, 1.3]], { seed: 5 });
      bark.done();
      // the hollow and who lives in it: two eyes that look one way, then the other, and blink
      eyes.clear();
      for (let y = 12; y <= 16; y++) for (let x = -3; x <= 1; x++) if (Math.abs(x + 1) + Math.abs(y - 14) < 4) eyes.put(x, y, 7, 0);
      if (![9, 10, 30, 33, 34].includes(i)) { const s = i > 18 && i < 38 ? 1 : 0; eyes.put(-3 + s, 14, 7.5, 2); eyes.put(s, 14, 7.5, 2); }
      eyes.done();
      // a lantern somebody hung from the right bough: it swings a beat behind the crown
      lamp.clear(); glow.clear();
      const LX = 14, sw = 1.9 * wind(u, 1, 1.4) + 0.5 * wind(u, 3, 2), burn = 0.5 + 0.5 * wind(u, 4, 0.7) * 0.6 + 0.2 * wind(u, 9);
      for (let y = 0; y < 6; y++) lamp.put(LX + (sw * y) / 11, 27 - y, 14, 2);
      const lx = Math.round(LX + sw * 0.8), ly = 19;
      lamp.stamp(['.12.', '1221', '3443', '3543', '3443', '0110'], lx + 1, ly - 1, 15, 0);
      for (let y = -7; y <= 7; y++) for (let x = -7; x <= 7; x++) if (Math.hypot(x, y) < 4.6 + burn * 1.8) glow.put(lx + x, ly - 2 + y, -30, 0);
      lamp.done(); glow.done();
      rustle(crown, u);
      loose.clear();
      fall(loose, falls, u, 24);
      loose.done();
    } } },
  };
}

/* ----------------------------------------------------------------- pine -- */

/** Skirts of needles stacked on a mast, no two of a size: every skirt a ring of drooping boughs; the mast bends from
 *  its foot and the boughs' tips lift late. */
function pine(): FigureDef {
  let bark: Px, tiers: Px[] = [], tip: Px;
  const TIERS = 7, TOP = 70, WOB = [0, 0.9, -0.8, 0.8, -0.6, 0.4, 0], SHIFT = [0, -1, 0.6, -0.4, 0.6, 0.4, 0];
  const skirt = (t: number) => { const h = t / (TIERS - 1); return { y: mix(19, 60, h ** 0.94), R: mix(14, 3.6, h ** 0.95) + WOB[t], drop: mix(9, 7, h) }; };
  return {
    name: 'treepine', scale: 1, ground: 0,
    build: (k) => {
      const r = new Rig('treepine');
      bark = new Px(k, BARK); r.add(bark.mesh, [0, 0, 0]);
      tiers = Array.from({ length: TIERS }, () => { const p = new Px(k, LEAF_DEEP); r.add(p.mesh, [0, 0, 0]); return p; });
      tip = new Px(k, LEAF_DEEP); r.add(tip.mesh, [0, 0, 0]);
      return r;
    },
    clips: { idle: { frames: N, pose: still, apply: (i, n) => {
      const u = i / n, lean = (y: number, lag = 0) => 2.2 * (y / TOP) ** 1.6 * wind(u, 1, (y / TOP) * 0.9 + lag) + 0.5 * (y / TOP) * wind(u, 3, lag + y * 0.03);
      bark.clear();
      limb(bark, [[-5, -1, 2, 1], [0, 3, 0, 2.4]], { seed: 1 });
      limb(bark, [[5, -1, 2, 1], [0, 3, 0, 2.2]], { seed: 2 });
      limb(bark, [[0, -2, 3, 1.3], [0, 4, 0, 2.4], [0, 20, 0, 1.9]], { seed: 3 });
      bark.done();
      tiers.forEach((px, t) => {
        const { y, R, drop } = skirt(t), dx = Math.round(lean(y) + SHIFT[t]), rnd = seeded(140 + t), d0 = t * 5;
        px.clear();
        // the shade under the boughs
        for (let yy = Math.round(y - drop); yy <= y + 3; yy++) { const w = R * 0.86 * Math.min(1, (y + 4 - yy) / (drop + 1)); for (let x = Math.ceil(-w); x <= w; x++) px.put(x + dx, yy, d0, 0.2); }
        const M = Math.max(5, Math.round(R * 1.05));
        for (let j = 0; j < M; j++) {
          const a = mix(-1.75, 1.75, (j + 0.5) / M) + (rnd() - 0.5) * 0.16, late = 0.7 + Math.abs(a) * 0.3 + rnd() * 0.5;
          const reach = R * (0.9 + rnd() * 0.2), near = Math.cos(a);
          const tipX = Math.sin(a) * reach + (lean(y, late) - lean(y)) * 1.1, tipY = y - drop * (0.92 + rnd() * 0.2) - near * R * 0.36 + 0.8 * wind(u, 2, late + a) * (R / 15);
          const side = 0.42 - Math.sin(a) * 0.8, steps = Math.ceil(Math.max(Math.abs(tipX), Math.abs(y - tipY)));
          for (let s = 1; s <= steps; s++) {
            const q = s / steps, x = dx + tipX * q, yy = y + 2 + (tipY - y - 2) * q ** 0.8, d = d0 + 2 + near * 3 * q + j * 0.01;
            const tone = 0.7 + q * 1.8 + side;
            // (whole tones: a needle keeps its colour as the bough moves)
            px.put(x, yy, d, Math.round(tone));
            px.put(x, yy - 1, d - 0.2, Math.round(tone - 0.8));
            px.put(x, yy - 2, d - 0.4, Math.round(tone - 1.6));
            if (q > 0.35 && q < 0.95 && s % 3 === 0) px.put(x, yy + 1, d - 0.1, Math.round(tone + 0.3));
          }
          if (side > 0.35 && rnd() < 0.5) px.put(dx + tipX, tipY, d0 + 8, 4);
        }
        px.done();
      });
      tip.clear();
      for (let s = 0; s < 6; s++) { const y = 62 + s; tip.put(lean(y, 0.3), y, 60, s > 4 ? 4 : 2.6); if (s < 5) { tip.put(lean(y, 0.3) + 1, y, 59, 1.4); if (s % 2) tip.put(lean(y, 0.3) - 1, y - 1, 59, 2); } }
      tip.done();
    } } },
  };
}

/* --------------------------------------------------------------- willow -- */

/** A fountain: locks of long strands thrown out over the crown in three tiers, the lowest nearly to the ground, parted
 *  before the trunk. A swing runs down every lock, its foot trailing far behind its root. */
function willow(): FigureDef {
  let bark: Px, crown: Tuft3[] = [], hang: Px[] = [], loose: Px;
  interface Lock { x: number; y: number; end: number; d: number; t: number; ph: number; out: number; cut: number[]; tier: number }
  const locks: Lock[] = [], far: { x: number; end: number; ph: number }[] = [];
  { const rnd = seeded(8);
    for (let x = -24; x <= 24; x++) far.push({ x, end: 9 + Math.abs(x) * 0.1 + rnd() * 5, ph: x * 0.05 });
    // [locks, half width, root height, how much nearer ones start lower, where they end]
    const RINGS: [number, number, number, number, number][] = [[15, 21, 46, 6, 1], [9, 15, 55, 6, 21], [5, 7, 61, 3, 38]];
    RINGS.forEach(([M, R, y, low, end], tier) => {
      for (let j = 0; j < M; j++) {
        const a = mix(-1.9, 1.9, j / (M - 1)) + (rnd() - 0.5) * 0.12, near = Math.cos(a), x = Math.sin(a) * R, part = tier === 0 && Math.abs(x) < 8;
        locks.push({ x, y: y - near * low, end: part ? 23 + rnd() * 4 : end + rnd() * 7 + (tier === 0 && Math.abs(x) < 13 ? 5 : 0) - (1 - near) * (tier ? 3 : 0), d: 8 + near * 12 + tier * 14 + rnd(), t: 1.55 - Math.sin(a) * 0.7 + tier * 0.15 + (rnd() - 0.5) * 0.3, ph: rnd() * 0.6 + x * 0.05, out: Math.sin(a), cut: Array.from({ length: 5 }, () => rnd() * 4), tier });
      }
    }); }
  const falls: Fall[] = [
    { x: -22, y: 14, to: 0, phase: 0.1, swing: 2, drift: -4, t: 3, turns: 2 }, { x: 16, y: 16, to: -1, phase: 0.55, swing: 2, drift: 4, t: 4, turns: 2 },
  ];
  const at: At[] = [[-12, 47, -6, 11, -0.4, 0.8], [12, 47, -6, 11, -0.7, 0.8], [0, 54, -3, 11, 0, 0.8]];
  const WIDE = [0.1, 0.7, 0.35, -0.5, -1.4];
  return {
    name: 'treewillow', scale: 1, ground: 0,
    build: (k) => {
      const r = new Rig('treewillow');
      bark = new Px(k, BARK); r.add(bark.mesh, [0, 0, 0]);
      const low = k.id(), high = k.id(); // (the crown and the locks that spring from it are one mass)
      hang = [low, high, high].map((id) => { const p = new Px(k, LEAF, id); r.add(p.mesh, [0, 0, 0]); return p; });
      crown = crownOf(k, r, LEAF, at, 23, { stamps: SMALL, gap: 2, top: 3, jitter: 0.6 }, (y) => 0.6 + (y - 40) * 0.03, high);
      loose = new Px(k, LEAF, k.glowId()); r.add(loose.mesh, [0, 0, 0]);
      return r;
    },
    clips: { idle: { frames: N, pose: still, apply: (i, n) => {
      const u = i / n;
      bark.clear();
      limb(bark, [[-9, -2, 4, 1.1], [-3, 2, 2, 2.4], [0, 8, 0, 3.2]], { seed: 1 });
      limb(bark, [[7, -2, 4, 1.1], [3, 2, 2, 2.4], [0, 8, 0, 3]], { seed: 2 });
      limb(bark, [[0, -3, 5, 1.3], [0, 4, 1, 4.2], [2, 13, 0, 3.6], [0, 24, 0, 3.4], [-3, 34, 0, 2.8], [-3, 44, 0, 2.2]], { seed: 6 });
      limb(bark, [[1, 20, 0, 2.2], [8, 32, 0, 1.9], [13, 42, 0, 1.5]], { seed: 4 });
      bark.done();
      for (const p of hang) p.clear();
      const reach = (ph: number, h: number) => 0.7 * wind(u, 1, ph) + 3.6 * h ** 1.4 * wind(u, 1, ph + 0.3 + h * 1.6) + 0.9 * h * wind(u, 3, ph * 2 + h * 3.2);
      for (const f of far) for (let y = 46; y >= f.end; y--) { const h = (46 - y) / 40; hang[0].put(f.x + reach(f.ph, h) * 0.6, y, -14, (f.x + Math.floor(y / 3)) % 4 === 0 ? 0.9 : 0.1); }
      for (const s of locks) for (let w = 0; w < 5; w++) {
        const L = Math.round(s.y - s.end - Math.abs(w - 1.6) * 3 - s.cut[w]), px = hang[s.tier];
        for (let q = 0; q <= L; q++) {
          const h = q / 40, end = q / L;
          // thrown out, then down
          const x = s.x + w - 2 + s.out * 7.5 * (1 - Math.exp(-q / 7)) + reach(s.ph + w * 0.07, h), y = s.y - q + 1.5 * Math.exp(-q / 4) + Math.abs(wind(u, 1, s.ph + 1)) * h * 1.2;
          const m = (q + w * 2) % 5, t = s.t + WIDE[w] + (m === 0 ? 0.9 : m === 2 ? -0.8 : 0) + (end > 0.8 ? 0.5 : 0) + (q < 6 ? 0.4 : 0) - (s.tier === 1 && y > 40 && y < 47 ? 0.7 : 0);
          px.put(x, y, s.d - Math.abs(w - 2) * 0.3, q === L && w === 1 && s.t > 1.9 ? 4 : Math.min(3.2, t));
          if (w === 0 && m === 0) px.put(x - 1, y - 1, s.d - 1, t - 0.4);
          if (w === 4 && m === 1) px.put(x + 1, y - 1, s.d - 1, t - 0.2);
        }
      }
      for (const p of hang) p.done();
      rustle(crown, u);
      loose.clear(); fall(loose, falls, u, 60); loose.done();
    } } },
  };
}

/* ------------------------------------------------------------- sapling -- */

/** A young tree: a thin stem that whips in the wind, three small clumps that swing wide. */
function sapling(): FigureDef {
  let bark: Px, crown: Tuft3[] = [];
  const at: At[] = [[-6, 18, 0, 5.6, 0], [6, 20, 0, 5.4, -0.5], [0, 26, 2, 6.4, 0.25], [1, 17, 6, 5, 0.05]];
  return {
    name: 'treesapling', scale: 1, ground: 0,
    build: (k) => {
      const r = new Rig('treesapling');
      bark = new Px(k, BARK); r.add(bark.mesh, [0, 0, 0]);
      crown = crownOf(k, r, LEAF, at, 71, { stamps: SMALL, gap: 2, top: 3.25, low: 0.1, tips: 0.2, jitter: 0.6, core: 1.1, fray: 1.1 }, (y) => 1 + (y - 17) * 0.06);
      return r;
    },
    clips: { idle: { frames: N, pose: still, apply: (i, n) => {
      const u = i / n, top = 0.9 * wind(u, 1, -0.3);
      bark.clear();
      limb(bark, [[-3, -1, 2, 0.8], [0, 1, 1, 1.4]], { seed: 1 });
      limb(bark, [[3, -1, 2, 0.8], [0, 1, 1, 1.3]], { seed: 2 });
      limb(bark, [[0, -1, 2, 1.2], [0, 6, 0, 1.4], [top * 0.4, 14, 0, 1.2], [top, 24, 0, 1]], { seed: 3 });
      limb(bark, [[top * 0.3, 12, 0, 1], [5 + top * 0.7, 20, 0, 0.8]], { seed: 4 });
      bark.done();
      rustle(crown, u);
    } } },
  };
}

/* -------------------------------------------------------------- blossom -- */

export const BLOSSOM: string[] = ['#7a0d2a', '#FF2E63', '#ff8aa6', '#ffc6d2', '#EDEDE6'];
function blossom(): FigureDef {
  let bark: Px, crown: Tuft3[] = [], loose: Px;
  const rnd = seeded(77);
  const falls: Fall[] = Array.from({ length: 9 }, (_, j) => ({
    x: mix(-20, 18, rnd()), y: mix(20, 30, rnd()), to: mix(-3, 5, rnd()), phase: j / 9 + rnd() * 0.05, swing: 2 + rnd() * 2, drift: mix(-6, 3, rnd()), t: j % 3 ? 3 : 1.9, turns: 2 + (j % 2), big: j % 3 === 0,
  }));
  const at: At[] = [
    [-9, 47, -14, 10, -0.7, 0.75], [12, 45, -14, 10, -0.9, 0.75], [1, 52, -8, 10.5, 0.1, 0.75],
    [-18, 38, 0, 8.5, 0.2, 0.72], [18, 36, 0, 8.5, -0.45, 0.72], [9, 47, 2, 8.5, 0, 0.75], [-7, 44, 6, 9.5, 0.35, 0.75], [5, 37, 10, 9, -0.05, 0.72], [-20, 28, 6, 5.5, -0.1, 0.72],
  ];
  return {
    name: 'treeblossom', scale: 1, ground: 0,
    build: (k) => {
      const r = new Rig('treeblossom');
      bark = new Px(k, BARK); r.add(bark.mesh, [0, 0, 0]);
      crown = crownOf(k, r, BLOSSOM, at, 31, { stamps: PETAL, gap: 2.7, top: 3.4, low: 0.4, jitter: 0.75, core: 0.9, tips: 0.05, fray: 2 }, (y) => 0.8 + (y - 32) * 0.03);
      loose = new Px(k, BLOSSOM, k.glowId()); r.add(loose.mesh, [0, 0, 0]);
      return r;
    },
    clips: { idle: { frames: N, pose: still, apply: (i, n) => {
      const u = i / n;
      bark.clear();
      limb(bark, [[-6, -2, 4, 1], [-2, 1, 2, 2], [1, 6, 0, 2.6]], { seed: 1 });
      limb(bark, [[7, -1, 3, 1], [3, 2, 2, 1.9], [2, 7, 0, 2.4]], { seed: 2 });
      limb(bark, [[1, -2, 4, 1.2], [2, 5, 1, 3], [4, 12, 0, 2.6], [1, 20, 0, 2.5], [-3, 28, 0, 2.2], [-5, 40, 0, 1.6]], { seed: 9 });
      limb(bark, [[3, 14, 0, 2], [10, 22, 0, 1.6], [16, 32, 0, 1.2]], { seed: 4 });
      limb(bark, [[0, 21, 0, 1.6], [-9, 25, 1, 1.3], [-18, 27, 2, 1]], { seed: 5 });
      limb(bark, [[-2, 26, 0, 1.6], [4, 36, 0, 1.3]], { seed: 6 });
      bark.done();
      rustle(crown, u, 0.5);
      loose.clear(); fall(loose, falls, u, 26, 0.8); loose.done();
    } } },
  };
}

export const figures: FigureDef[] = [oak(), pine(), willow(), blossom(), sapling()];
