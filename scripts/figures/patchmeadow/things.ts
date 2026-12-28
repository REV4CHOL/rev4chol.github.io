/** WHAT STANDS IN THE MEADOW: three rocks, a gas lamp, a fence section and its post, a mailbox, a plank jetty. Built from the kit's own solids and inks; what grows on them is the
 *  meadow's. */
import { ConeGeometry, Group, Mesh, type Object3D } from 'three';
import { ballG, boxG, canvas2d, cylG, F, Rig, tex, type Kit } from '../../../src/works/list-machines';
import { ISO, LIGHT, RAMPS, type Vec } from '../../../src/works/machines';
import type { FigureDef } from '../figures';
import { clamp, fract, gust, LEAF, Px, scr, seeded, STONE, TAU, wind } from './leafkit';
import { blade, type Blade } from './grass';

const R = ISO.right, U = ISO.up, T: Vec = [-ISO.forward[0], -ISO.forward[1], -ISO.forward[2]];
const dot3 = (a: readonly number[], b: readonly number[]): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/* ---------------------------------------------------------------- rocks -- */

interface Face { x: number; y: number; d: number; c: number; t: number; up: number }
/** a stone: an ellipsoid (half sizes a, b, c along the floor's x, up, the floor's z) cut by flat faces, its foot on the ground */
function hew(a: number, b: number, c: number, n: number, seed: number): { faces: Face[]; y0: number } {
  const rnd = seeded(seed), faces: Face[] = [], g = Math.PI * (3 - Math.sqrt(5)), a0 = rnd() * TAU;
  const add = (v: Vec, h: number) => {
    const s = dot3(v, LIGHT);
    const t = clamp((s - 0.2) * 2.9, 0, 2.3), f = t % 1; // (a flat face stands near one tone: its dither stays sparse)
    faces.push({ x: dot3(v, R), y: dot3(v, U), d: dot3(v, T), c: h, t: t - f + (f < 0.5 ? f * 0.76 : 1 - (1 - f) * 0.76), up: v[1] });
  };
  for (let i = 0; i < n; i++) {
    const y = 1 - ((i + 0.5) / n) * 1.25, q = Math.sqrt(Math.max(0, 1 - y * y)), an = a0 + i * g + (rnd() - 0.5) * 0.5;
    const v: Vec = [Math.cos(an) * q, y, Math.sin(an) * q];
    add(v, Math.hypot(a * v[0], b * v[1], c * v[2]) * (0.76 + rnd() * 0.2));
  }
  const cy = b * (1 - 0.2); // (a fifth of it is sunk in the ground)
  faces.push({ x: 0, y: dot3([0, -1, 0], U), d: dot3([0, -1, 0], T), c: cy, t: 0, up: -1 });
  return { faces, y0: cy * U[1] };
}
function setStone(px: Px, moss: Px | null, st: { faces: Face[]; y0: number }, x0: number, d0: number, seed: number, mossy: number, glint = -1): void {
  const N = 40, oy = Math.round(st.y0), od = st.y0 * 0.577;
  for (let y = -N; y <= N; y++) for (let x = -N; x <= N; x++) {
    let front = 1e9, back = -1e9, f: Face | null = null, next = 1e9;
    for (const q of st.faces) {
      const v = q.c - q.x * (x + 0.5) - q.y * (y + 0.5);
      if (q.d > 1e-4) { const d = v / q.d; if (d < front) { next = front; front = d; f = q; } else if (d < next) next = d; } else if (q.d < -1e-4) back = Math.max(back, v / q.d); else if (v < 0) back = 1e9;
    }
    if (!f || front < back) continue;
    // pits and a light edge where two faces meet
    const h = fract(Math.sin((x + seed) * 12.9898 + y * 78.233) * 43758.5453), edge = next - front < 0.6 ? (f.t > 1 ? 0.9 : 0.5) : 0;
    const shine = glint >= 0 && Math.abs(x * 0.8 + y * 0.5 - glint) < 1 && f.t > 1.6 ? 1 : 0;
    px.put(x0 + x, oy + y, d0 + od + front, f.t + edge + shine - (h > 0.93 ? 0.9 : 0));
    if (moss && f.up > 0.35) {
      const m = Math.sin(x * 0.55 + seed) + Math.sin(y * 0.8 + x * 0.3 + seed * 2) * 0.8 + (h - 0.5) * 0.9 + (f.up - 0.6);
      if (m > 1.35 - mossy) moss.put(x0 + x, oy + y, d0 + od + front + 0.2, clamp(f.t * 0.95 + (h > 0.7 ? 0.7 : 0) - (m < 1.6 - mossy ? 0.8 : 0), 0, 3.2));
    }
  }
}
const GRASS = (x: number, d: number, big = 1): Blade[] => [[x - 2, 3 * big, -2, d, 2.2], [x, 5 * big, -1, d + 0.2, 3], [x + 1, 4 * big, 2, d + 0.1, 2], [x + 3, 2 * big, 2, d, 1.6]];

function rock(name: string, make: (k: Kit, r: Rig, stone: (seedId?: number) => Px, plant: () => Px) => (u: number) => void): FigureDef {
  let step: (u: number) => void = () => {};
  return {
    name, scale: 1, ground: 0,
    build: (k) => {
      const r = new Rig(name);
      const stone = (id = k.id()) => { const p = new Px(k, STONE, id); r.add(p.mesh, [0, 0, 0]); return p; };
      const plant = () => { const p = new Px(k, LEAF); r.add(p.mesh, [0, 0, 0]); return p; };
      step = make(k, r, stone, plant);
      return r;
    },
    clips: { idle: { frames: 24, pose: () => ({ open: 0 }), apply: (i, n) => step(i / n) } },
  };
}
const rocks = (): FigureDef[] => [
  // a boulder leaning on a smaller one, moss on their heads, grass at the foot
  rock('rocka', (k, r, stone, plant) => {
    const id1 = k.id(), id2 = k.id(), a = stone(id1), b = stone(id2), g = plant();
    const ma = new Px(k, LEAF, id1), mb = new Px(k, LEAF, id2); r.add(ma.mesh, [0, 0, 0]); r.add(mb.mesh, [0, 0, 0]);
    const A = hew(12, 13, 10, 12, 3), B = hew(8, 7, 7, 9, 9);
    return (u) => {
      for (const p of [a, b, g, ma, mb]) p.clear();
      setStone(a, ma, A, -3, 0, 3, 0.9); setStone(b, mb, B, 9, 9, 8, 0.5);
      for (const bl of [...GRASS(-10, 16), ...GRASS(3, 30)]) blade(g, bl, -2 - (bl[3] > 20 ? 3 : 0), (h) => 1.4 * wind(u, 1, h + bl[0] * 0.15) + 0.5 * wind(u, 3, h * 2 + bl[0]));
      for (const p of [a, b, g, ma, mb]) p.done();
    };
  }),
  // a low stone with lavender crystals grown through it; a glint climbs them
  rock('rockb', (k, r, stone, plant) => {
    const a = stone(), g = plant(), A = hew(9.5, 7, 8, 10, 21);
    const X = [[-2, 9, 1, 0], [2, 12, 0, 1], [5, 7, 2, 2]].map(([x, h, d, j]) => { const p = new Px(k, ['#5c4d9e', '#8a73e6', '#B79CFF', '#d9cbff', '#EDEDE6']); r.add(p.mesh, [0, 0, 0]); return { p, x, h, d, j }; });
    return (u) => {
      a.clear(); g.clear();
      setStone(a, null, A, 0, 0, 4, 0);
      for (const { p, x, h, d, j } of X) {
        p.clear();
        const lean = (x - 1) * 0.12;
        for (let y = 0; y <= h; y++) for (let w = -1; w <= 1; w++) {
          if (y === h && w !== 0) continue; if (y === h - 1 && w === 1) continue;
          const glint = Math.abs(fract(u + j * 0.3) * 30 - 4 - y - w) < 1.1 ? 1.6 : 0;
          p.put(x + w + lean * y, 3 + y, 16 + d, (w === -1 ? 2 : w === 0 ? 2.9 : 0.9) + glint);
        }
        p.done();
      }
      for (const bl of GRASS(-7, 22, 0.9)) blade(g, bl, -2, (h) => 1.3 * wind(u, 1, h + bl[0] * 0.2) + 0.5 * wind(u, 2, h * 2));
      a.done(); g.done();
    };
  }),
  // two pebbles and a blade or two
  rock('rockc', (_k, _r, stone, plant) => {
    const a = stone(), b = stone(), g = plant(), A = hew(6, 5.4, 5, 9, 33), B = hew(3.8, 3.2, 3.4, 8, 41);
    return (u) => {
      a.clear(); b.clear(); g.clear();
      setStone(a, null, A, -1, 0, 6, 0); setStone(b, null, B, 4, 6, 9, 0);
      for (const bl of [[-4, 4, -2, 14, 2.6], [-3, 5, 0, 14.2, 3], [-2, 3, 1, 14.1, 2]] as Blade[]) blade(g, bl, -2, (h) => 1.4 * wind(u, 1, h + bl[0] * 0.3));
      a.done(); b.done(); g.done();
    };
  }),
];

/* ------------------------------------------------------------- lamppost -- */

function lamppost(): FigureDef {
  let wheel: Px, glass: Px, ribs: Px, halo: Px, haze: Px, steam: Px, moth: Px;
  const CY = 24; // (the light's middle, pixels up)
  return {
    name: 'lamppost', scale: 1, ground: 0,
    build: (k) => {
      const r = new Rig('lamppost'), post = 'body';
      r.add(k.solid(cylG(3.8, 1.8, 'y', 8), 'steel'), [0, 0.9, 0]);
      r.add(k.solid(cylG(2.6, 3.4, 'y', 8), post), [0, 3.5, 0]);
      r.add(k.solid(cylG(1.2, 17.2, 'y', 8), post), [0, 13, 0]);
      r.add(k.solid(cylG(1.9, 1.3, 'y', 8), 'bone'), [0, 6, 0]);
      r.add(k.solid(cylG(1.9, 1.3, 'y', 8), 'bone'), [0, 16.2, 0]);
      // the lamplighter's bar, across the screen, a ball at each end
      const id = k.id(), bar = r.add(new Group(), [0, 19.4, 0]);
      const rod = new Mesh(boxG(9, 0.9, 0.9), k.ink('steel', id)); rod.rotation.y = Math.PI / 4; bar.add(rod);
      for (const q of [-1, 1]) { const b = new Mesh(ballG(1), k.ink('bone', id)); b.position.set(q * 3.4, 0, -q * 3.4); bar.add(b); }
      const hat = new ConeGeometry(5.2, 4, 10);
      r.add(k.solid(cylG(3, 1.1, 'y', 10), post), [0, 22.6, 0]);
      r.add(k.solid(hat, post), [0, 36.2, 0]);
      r.add(k.solid(cylG(1.3, 2, 'y', 6), 'steel'), [0, 38.8, 0]);
      const lit = k.id();
      glass = new Px(k, ['#4f6600', '#94c200', '#C8FF00', '#EDEDE6', '#FF2E63'], lit); r.add(glass.mesh, [0, 0, 0]);
      ribs = new Px(k, [RAMPS.steel[0], RAMPS.steel[1], RAMPS.steel[2]], lit); r.add(ribs.mesh, [0, 0, 0]);
      wheel = new Px(k, ['#7a0d2a', '#c41f4b', '#FF2E63', '#ff8aa6']); r.add(wheel.mesh, [0, 0, 0]);
      halo = new Px(k, ['#C8FF00'], k.glowId(), 0.26); r.add(halo.mesh, [0, 0, 0]);
      haze = new Px(k, ['#94c200'], k.glowId(), 0.13); r.add(haze.mesh, [0, 0, 0]);
      steam = new Px(k, ['#a9abc9', '#EDEDE6'], k.glowId(), 0.6); r.add(steam.mesh, [0, 0, 0]);
      moth = new Px(k, ['#EDEDE6', '#B79CFF'], k.glowId()); r.add(moth.mesh, [0, 0, 0]);
      return r;
    },
    clips: { idle: { frames: 48, pose: () => ({ open: 0 }), apply: (i, n) => {
      const u = i / n;
      // the flame: a slow breath, a quick shiver, and two moments when the gas nearly goes
      const dip = [13, 14, 16, 37].includes(i) ? 1 : 0, on = clamp(0.72 + 0.16 * wind(u, 2) + 0.12 * wind(u, 7, 1) - dip * 0.75);
      for (const p of [glass, ribs, wheel, halo, haze, steam, moth]) p.clear();
      // the glass: wider at the top, brightest round the flame
      const tall = on > 0.78 ? 4 : on > 0.35 ? 3 : 1, lean = Math.round(0.7 * wind(u, 5, 0.6));
      for (let y = -4; y <= 3; y++) {
        const w = y > 1 ? 4 : 3;
        for (let x = -w; x < w; x++) {
          const q = Math.hypot(x + 0.5, (y + 1) * 0.8);
          glass.put(x, CY + y, 20, clamp(2.7 * on + 0.6 - q * 0.42, 0, 2.2));
        }
        ribs.put(-w - 1, CY + y, 21, 2); ribs.put(w, CY + y, 21, 0.4);
        if (y === 3 || y === -4) for (let x = -w; x < w; x++) ribs.put(x, CY + y, 22, 1);
      }
      for (let y = 0; y < tall; y++) { const top = y === tall - 1 && tall > 1; glass.put(-1 + (top ? lean : 0), CY - 3 + y, 23, y === 0 ? 4 : 3); if (!top && tall > 1) glass.put(-2, CY - 3 + y, 23, y === 0 ? 4 : 3); }
      // the valve on the post, turning a notch at a time
      wheel.stamp(Math.floor(i / 6) % 2 ? ['.2.', '232', '.1.'] : ['3.2', '.2.', '2.1'], 0, 9, 24);
      const g = 9 + on * 3;
      for (let y = -16; y <= 16; y++) for (let x = -16; x <= 16; x++) { const q = Math.hypot(x + 0.5, y + 0.5); if (q < g - 4) halo.put(x, CY + y, -30, 0); else if (q < g) haze.put(x, CY + y, -30, 0); }
      // the chimney's puffs
      for (let j = 0; j < 3; j++) { const p = fract(u + j / 3), y = 35 + p * 6, x = Math.round(1.8 * Math.sin(p * 4 + j) * p) - 1; if (p < 0.85) { steam.put(x, y, 45, 1 - p); if (p > 0.2) steam.put(x + 1, y, 45, 1 - p); if (p > 0.45) { steam.put(x, y + 1, 45, 1); steam.put(x + 1, y + 1, 45, 0); } } }
      // a moth that cannot leave it alone
      const a = u * TAU * 2, mx = Math.round(Math.cos(a) * 8), my = CY + Math.round(Math.sin(a) * 3 + 2 * wind(u, 5)), md = Math.sin(a) > 0 ? -20 : 50;
      moth.put(mx, my, md, 0); const lift = i % 2; moth.put(mx - 1, my + lift, md, 1); moth.put(mx + 1, my + lift, md, 1);
      for (const p of [glass, ribs, wheel, halo, haze, steam, moth]) p.done();
    } } },
  };
}

/* ---------------------------------------------------------------- fence -- */

/** 24 px across and 12 down the screen, on the floor */
export const RUN = 24 / Math.SQRT1_2;
const WOOD = RAMPS.bone;
function postAt(k: Kit, r: Rig, at: Vec): void {
  r.add(new Mesh(boxG(3, 12, 3), k.mat(WOOD, k.id())), [at[0], 6, at[2]]);
  r.add(k.solid(boxG(3.8, 1.2, 3.8), 'body'), [at[0], 12.6, at[2]]);
  r.add(k.solid(ballG(1.5), 'alt'), [at[0], 14.6, at[2]]);
}
function fence(): FigureDef {
  let sprig: Px, buds: Px;
  const at = (s: number, y: number, off = 0): Vec => [s, y, off];
  return {
    name: 'fencex', scale: 1, ground: 0,
    build: (k) => {
      const r = new Rig('fencex');
      postAt(k, r, [0, 0, 0]);
      const rail = k.id();
      for (const y of [3.2, 8.2]) r.add(new Mesh(boxG(RUN - 3, 1.6, 0.9), k.mat([WOOD[0], WOOD[0], WOOD[1]], rail)), at(RUN / 2, y, -1.2));
      for (let j = 1; j < 3; j++) {
        const id = k.id(), m = k.mat(WOOD, id), s = (RUN * j) / 3, tall = 10.4;
        const g = r.add(new Group(), at(s, 0, 0.8));
        const slat = new Mesh(boxG(3.6, tall, 1), m); slat.position.y = tall / 2; g.add(slat);
        const tip = new Mesh(boxG(1.5, 1.5, 1), m); tip.position.y = tall + 0.7; g.add(tip);
      }
      sprig = new Px(k, LEAF); r.add(sprig.mesh, [0, 0, 0]);
      buds = new Px(k, ['#c41f4b', '#FF2E63', '#ff8aa6', '#EDEDE6', '#C8FF00']); r.add(buds.mesh, [0, 0, 0]);
      return r;
    },
    clips: { idle: { frames: 24, pose: () => ({ open: 0 }), apply: (i, n) => {
      const u = i / n;
      sprig.clear(); buds.clear();
      // a little grass at its foot, and one flower that leans on the rail
      for (const [s, len, lean, tone] of [[0.42, 4, -1, 2.6], [0.47, 5, 1, 3]] as const) {
        const [x, y, d] = scr(...at(s * RUN, 0, 2.4));
        blade(sprig, [Math.round(x), len, lean, d + 2, tone], Math.round(y), (h) => 1.3 * wind(u, 1, h + s * 4));
      }
      const [x, y, d] = scr(...at(0.86 * RUN, 0, 2)), push = (h: number) => 1.5 * wind(u, 1, h + 0.6), [hx, hy] = blade(sprig, [Math.round(x), 6, 0, d + 2, 2.4], Math.round(y), push);
      sprig.put(Math.round(x) + 1, y + 2, d + 2, 2); sprig.put(Math.round(x) - 1, y + 3, d + 2, 3);
      buds.stamp(['.2.', '242', '.1.'], hx + Math.round(0.4 * wind(u, 1, 2.4)), hy + 1, d + 6);
      sprig.done(); buds.done();
    } } },
  };
}
function fencepost(): FigureDef {
  let g: Px;
  return {
    name: 'fencepost', scale: 1, ground: 0,
    build: (k) => { const r = new Rig('fencepost'); postAt(k, r, [0, 0, 0]); g = new Px(k, LEAF); r.add(g.mesh, [0, 0, 0]); return r; },
    clips: { idle: { frames: 24, pose: () => ({ open: 0 }), apply: (i, n) => {
      g.clear();
      for (const bl of [[-4, 4, -2, 14, 2.6], [-3, 5, 0, 14.2, 3], [2, 4, 1, 14.1, 2], [3, 3, 2, 14, 1.8]] as Blade[]) blade(g, bl, -2, (h) => 1.4 * wind(i / n, 1, h + bl[0] * 0.2));
      g.done();
    } } },
  };
}

/* -------------------------------------------------------------- mailbox -- */

function mailbox(): FigureDef {
  let flag: Object3D, top: Object3D, g: Px;
  return {
    name: 'mailbox', scale: 1, ground: 0,
    build: (k) => {
      const r = new Rig('mailbox');
      r.add(new Mesh(boxG(2, 9, 2), k.mat(WOOD, k.id())), [0, 4.5, 0]);
      top = r.add(new Group(), [0, 11.6, 0]);
      const id = k.id(), ink = 'body';
      const low = new Mesh(boxG(6.6, 3.6, 9.4), k.ink(ink, id)); low.position.y = -0.6; top.add(low);
      const arch = new Mesh(cylG(3.3, 9.4, 'z', 14), k.ink(ink, id)); arch.position.y = 1.2; top.add(arch);
      const rim = k.solid(cylG(3.5, 0.9, 'z', 14), 'steel'); rim.position.set(0, 1.2, 4.7); top.add(rim);
      const [c, x] = canvas2d(6, 6), face = RAMPS[ink];
      x.fillStyle = face[1]; x.fillRect(0, 0, 6, 6); x.fillStyle = face[2]; x.fillRect(0, 0, 6, 1); x.fillStyle = '#060606'; x.fillRect(1, 2, 4, 1); x.fillStyle = '#EDEDE6'; x.fillRect(1, 4, 4, 1);
      const door = k.skinned(boxG(5, 4.6, 0.8), ink, F.pz, { map: tex(c) }); door.position.set(0, 0.2, 5.4); top.add(door);
      flag = new Group(); flag.position.set(4, 0.6, -1); top.add(flag);
      const pole = k.solid(boxG(0.8, 6.4, 0.9), 'steel'); pole.position.y = 3; flag.add(pole);
      const cloth = new Mesh(boxG(0.8, 3, 4), k.mat(['#FF2E63', '#FF2E63', '#ff8aa6'], k.id())); cloth.position.set(0, 5, -1.8); flag.add(cloth);
      g = new Px(k, LEAF); r.add(g.mesh, [0, 0, 0]);
      return r;
    },
    rest: () => { top.rotation.set(0, 0, 0); },
    clips: { idle: { frames: 48, pose: () => ({ open: 0 }), apply: (i, n) => {
      const u = i / n;
      // down at rest; up it snaps, past upright and back, and the box jumps; later it drops again
      const at = (f: number, list: number[]) => (i >= f && i < f + list.length ? list[i - f] : null);
      const swing = at(12, [0.5, 1.15, 1.08, 0.94, 1.03]) ?? at(38, [0.7, 0.2, -0.08, 0.05]) ?? (i > 12 && i < 38 ? 1 : 0);
      flag.rotation.x = -(1 - swing) * 1.45;
      if (i === 13 || i === 39) { const p = U; top.position.x += p[0]; top.position.y += p[1]; top.position.z += p[2]; }
      if (i === 14 || i === 40) top.rotation.z = 0.05;
      g.clear();
      for (const bl of [[2, 4, -1, 14.1, 2.2], [3, 6, 1, 14.2, 3], [4, 5, 2, 14.1, 2.4], [5, 3, 3, 14, 1.8]] as Blade[]) blade(g, bl, -2, (h) => 1.4 * wind(u, 2, h + bl[0] * 0.2));
      g.done();
    } } },
  };
}

/* ---------------------------------------------------------------- jetty -- */

/** Planks on piles, from the shore (the anchor) out over the water toward the screen's lower left; the water's level is
 *  WATER below its deck. */
function jetty(): FigureDef {
  const LONG = 40 / Math.SQRT1_2, N_PLANKS = 11, STEP = LONG / N_PLANKS, WATER = -6;
  let rings: Px, lamp: Px, glow: Px, planks: Object3D[] = [];
  const PILES: [number, number][] = [[-6.4, 18], [6.4, 18], [-6.4, 36], [6.4, 36], [-6.4, LONG - 2], [6.4, LONG - 2]];
  return {
    name: 'jetty', scale: 1, ground: 0,
    build: (k) => {
      const r = new Rig('jetty'), rnd = seeded(91);
      const tones: (readonly [string, string, string])[] = [['#5c4d9e', '#8a73e6', '#B79CFF'], ['#5f63a8', '#8e8e9e', '#c4c4bc'], ['#5c4d9e', '#8a73e6', '#d9cbff']];
      planks = [];
      for (const s of [-4.4, 4.4]) r.add(k.solid(boxG(1.4, 1.6, LONG - 2), 'deep'), [s, 0.2, LONG / 2]);
      for (let j = 0; j < N_PLANKS; j++) {
        const p = new Mesh(boxG(12.5 + Math.round(rnd() * 2) * 0.8, 1.3, STEP - 0.5), k.mat(tones[Math.floor(rnd() * 3)], k.id()));
        planks.push(r.add(p, [(rnd() - 0.5) * 1, 1.6, STEP * (j + 0.5)]));
      }
      PILES.forEach(([x, z], j) => {
        const tall = j > 3 ? 14.5 : 11;
        r.add(new Mesh(cylG(1.5, tall, 'y', 8), k.mat(tones[1], k.id())), [x, WATER + tall / 2 - 1.2, z]);
        r.add(k.solid(cylG(1.9, 1.1, 'y', 8), j > 3 ? 'alt' : 'steel'), [x, WATER + tall - 1.2, z]);
      });
      lamp = new Px(k, ['#4f6600', '#94c200', '#C8FF00', '#EDEDE6']); r.add(lamp.mesh, [0, 0, 0]);
      glow = new Px(k, ['#C8FF00'], k.glowId(), 0.2); r.add(glow.mesh, [0, 0, 0]);
      rings = new Px(k, ['#8a73e6', '#d9cbff', '#EDEDE6'], k.glowId()); r.add(rings.mesh, [0, 0, 0]);
      return r;
    },
    clips: { idle: { frames: 48, pose: () => ({ open: 0 }), apply: (i, n) => {
      const u = i / n;
      rings.clear(); lamp.clear(); glow.clear();
      // the water rings each pile; a ring widens and breaks
      PILES.forEach(([x, z], j) => {
        const [cx, cy, d] = scr(x, WATER, z);
        for (let q = 0; q < 2; q++) {
          const p = fract(u * 2 + j * 0.37 + q * 0.5), rx = 2.6 + p * 4.2;
          for (let a = 0; a < 26; a++) { const an = (a / 26) * TAU; if (p > 0.45 && (a + j) % 3 !== 0) continue; if (p > 0.75 && a % 2) continue; rings.put(cx + Math.cos(an) * rx - 0.5, cy + Math.sin(an) * rx * 0.5 - 0.5, d - 6, p < 0.3 ? 2 : p < 0.6 ? 1 : 0); }
        }
      });
      // a lamp on the outermost pile
      const [lx, ly, ld] = scr(-6.4, WATER + 14.6, LONG - 2), on = 0.5 + 0.5 * wind(u, 2, 0.4);
      lamp.stamp(on > 0.45 ? ['.2.', '232', '232', '.1.'] : ['.1.', '121', '121', '.0.'], lx, ly + 2, ld + 4);
      for (let y = -7; y <= 7; y++) for (let x = -7; x <= 7; x++) if (Math.hypot(x, y) < 3.5 + on * 3) glow.put(lx + x, ly + 2 + y, -40, 0);
      rings.done(); lamp.done(); glow.done();
      // one loose plank gives, now and then
      const g = gust(u, 0.5, 0.2), p = planks[6]; if (g > 0.6) { p.position.x -= U[0]; p.position.y -= U[1]; p.position.z -= U[2]; }
    } } },
  };
}

export const figures: FigureDef[] = [...rocks(), lamppost(), fence(), fencepost(), mailbox(), jetty()];
