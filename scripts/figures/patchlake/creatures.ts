/** THE LAKE'S LIVING THINGS, seen through the water: a minnow for the crowds, a bone and pink koi, a ray with a slow
 *  wing, a lime-backed turtle, an eel in long curves, a small jelly, an octopus curling its arms. */
import { CatmullRomCurve3, CylinderGeometry, Group, Mesh, SphereGeometry, TubeGeometry, Vector3, type Object3D } from 'three';
import { ballG, boxG, ringG, Rig, type Kit } from '../../../src/works/list-machines';
import { TAU, type ClipDef, type FigureDef } from '../figures';
import { blade, eyes, V, vane } from './mechfish';
import { swims } from './robofish';
import { clamp, lerp, rings, skin, spine, thread, wave, type Grid, type Rib, type Skin, type Thread, type Tone } from './water';

/* ----------------------------------------------------------------- fishes -- */

interface FishSpec {
  name: string; len: number; frames: number; bend: number; waves: number; head?: number;
  /** half width and half height along the body, nose to tail root */
  width: (u: number) => number; tall: number; rows: number; cols: number;
  ink: (u: number, c: number) => Tone;
  extra: (k: Kit, id: number) => { u: number; y?: number; o: Object3D }[];
  live?: (i: number, n: number, parts: Object3D[]) => void;
}
/** a soft-bodied fish: one skin on a spine, and whatever rides along it */
function softFish(s: FishSpec): FigureDef {
  let body: Skin, parts: { u: number; y?: number; o: Object3D }[];
  const N = s.rows;
  const swim = (i: number, n: number): void => {
    const sp = spine(N, s.len, i / n, s.bend, s.waves, s.head ?? 0.18);
    const ribs: Rib[] = sp.map((q, j) => ({ ...q, w: s.width(j / N), h: s.width(j / N) * s.tall }));
    body.set(rings(ribs, s.cols));
    for (const e of parts) {
      const q = sp[Math.round(e.u * N)];
      e.o.position.set(q.p.x, e.y ?? 0, q.p.z); e.o.rotation.y = q.yaw;
    }
    s.live?.(i, n, parts.map((e) => e.o));
  };
  return {
    name: s.name, scale: 1, ground: 0,
    build: (k) => {
      const r = new Rig(s.name);
      body = skin(k, N, s.cols, (row, c) => s.ink((row + 0.5) / N, (c + 0.5) / s.cols), { closed: true });
      r.group.add(body.mesh);
      parts = s.extra(k, body.id); for (const e of parts) r.group.add(e.o);
      return r;
    },
    clips: swims(s.frames, swim),
  };
}
/** a tail fin standing upright: two raked blades */
const fork = (k: Kit, ink: Tone, id: number, len: number, high: number, rake = 0.9): Group => {
  const g = new Group();
  for (const s of [-1, 1]) { const b = blade(k, ink, id, len, high, 1.3, rake); b.scale.y = s; b.position.set(0, (s * high) / 2, -len * 0.4); g.add(b); }
  return g;
};
const pair = (k: Kit, ink: Tone, id: number, x: number, y: number, out: number, len: number, sweep = 0.6): Group => {
  const g = new Group();
  for (const s of [-1, 1]) { const f = vane(k, ink, id, s, out, len, sweep); f.position.set(s * x, y, 0); g.add(f); }
  return g;
};

const minnow = softFish({
  name: 'minnow', len: 9, frames: 8, bend: 1.6, waves: 0.5, rows: 6, cols: 6, tall: 1,
  width: (u) => 1.9 * Math.sin(Math.PI * clamp(0.12 + u * 0.82)) ** 0.7,
  ink: (_, c) => (c > 0.5 ? 'bone' : 'glass'),
  extra: (k, id) => [{ u: 1, o: fork(k, 'alt', id, 1.8, 2, 0.6) }],
});

// the koi: bone, three pink patches over its back, the big fins trailing
const PATCH = (u: number, c: number): boolean => {
  const back = c > 0.06 && c < 0.44; // (columns run from the right flank over the back to the left)
  if (!back) return false;
  const side = c - 0.25;
  return (u > 0.04 && u < 0.17 && Math.abs(side) < 0.12) || (u > 0.28 && u < 0.5 && side > -0.14) || (u > 0.6 && u < 0.76 && side < 0.12);
};
const koi = softFish({
  name: 'koi', len: 23, frames: 12, bend: 4.6, waves: 0.66, rows: 22, cols: 16, tall: 0.92,
  width: (u) => 4.1 * (u < 0.35 ? Math.sin((0.03 + (u / 0.35) * 0.97) * Math.PI / 2) ** 0.62 : lerp(1, 0.24, ((u - 0.35) / 0.65) ** 1.3)),
  ink: (u, c) => (PATCH(u, c) ? 'alt' : 'bone'),
  extra: (k, id) => [
    { u: 1, o: fork(k, 'glass', id, 5, 4, 0.9) }, { u: 0.27, y: -1.4, o: pair(k, 'glass', id, 3.2, 0, 5, 3.6, 0.7) },
    { u: 0.45, y: 4.2, o: blade(k, 'glass', id, 6, 2.6, 1.2, 0.6) }, { u: 0.09, y: 1, o: eyes(k, 'rubber', id, 2.8, 0.3, 0, 1) },
  ],
  live: (i, n, p) => { const f = p[1] as Group; f.children.forEach((c, j) => { c.rotation.z = (j ? 1 : -1) * (0.1 + 0.3 * wave(i / n, 1, 0.1)); }); },
});

// the eel: a long lavender ribbon of a body with lime sparks down its side, a fin along its back
const eel = softFish({
  name: 'eel', len: 46, frames: 12, bend: 7.5, waves: 1.45, head: 0.4, rows: 46, cols: 10, tall: 1,
  width: (u) => 2.7 * (u < 0.08 ? Math.sin((0.05 + (u / 0.08) * 0.95) * Math.PI / 2) ** 0.6 : u > 0.5 ? lerp(1, 0.22, (u - 0.5) / 0.5) : 1),
  ink: (u, c) => (c > 0.5 ? 'bone' : u > 0.1 && u < 0.86 && Math.floor(u * 46) % 5 === 0 && c > 0.1 && c < 0.4 ? 'sgn' : 'glass'),
  extra: (k, id) => [{ u: 0.05, y: 1.2, o: eyes(k, 'rubber', id, 1.8, 0.2, 0, 0.9) }],
});

/* -------------------------------------------------------------------- ray -- */

/** the ray: two broad wings that beat slowly, the beat running out to the tips; bone below, stars on its back */
const ray: FigureDef = (() => {
  let top: Skin, under: Skin, tail: Skin, look: Group, horns: Group;
  const R = 14, C = 28, HALF = 17, LEN = 20;
  const grid = (t: number, low: number): Grid => Array.from({ length: R + 1 }, (_, r) => Array.from({ length: C + 1 }, (_, c) => {
    const s = (c / C) * 2 - 1, a = Math.abs(s), v = r / R;
    const front = lerp(LEN * 0.46, -LEN * 0.12, a ** 1.25), back = lerp(-LEN * 0.42, -LEN * 0.2, a ** 0.7);
    const flap = 6.2 * a ** 1.5 * Math.sin((t - a * 0.22) * TAU) + 1.2 * a;
    const thick = 2.6 * (1 - a) ** 0.8 * Math.sin(Math.PI * clamp(0.1 + v * 0.8));
    return V(s * HALF * (1 - 0.06 * Math.abs(Math.sin((t - 0.2) * TAU))), flap + (low ? -thick * 0.6 : thick), lerp(front, back, v) - 1.4 * a * Math.cos((t - a * 0.22) * TAU));
  }));
  const spots = new Set(['5,14', '3,10', '3,18', '6,8', '6,20', '8,11', '8,17', '5,5', '5,23', '9,14']);
  return {
    name: 'ray', scale: 1, ground: 0,
    build: (k) => {
      const r = new Rig('ray'), id = k.id();
      top = skin(k, R, C, (a, c) => (spots.has(`${a},${c}`) || spots.has(`${a},${c - 1}`) ? 'bone' : c < 2 || c > C - 3 ? 'alt' : a < 1 || a === R - 1 ? 'glass' : 'body'), { id, flip: true });
      under = skin(k, R, C, () => 'bone', { id });
      tail = skin(k, 16, 6, (a) => (a > 13 ? 'alt' : 'glass'), { closed: true });
      look = eyes(k, 'sgn', k.id(), 3.6, 2, 7, 1.2);
      horns = new Group(); for (const s of [-1, 1]) { const h = new Mesh(boxG(1.6, 1.4, 4), k.ink('glass', id)); h.position.set(s * 2.4, 0.2, LEN * 0.46 + 1.6); h.rotation.y = -s * 0.25; horns.add(h); }
      r.group.add(top.mesh, under.mesh, tail.mesh, look, horns);
      return r;
    },
    clips: swims(12, (i, n) => {
      const t = i / n;
      top.set(grid(t, 0)); under.set(grid(t, 1));
      const ribs: Rib[] = Array.from({ length: 17 }, (_, j) => { const u = j / 16; return { p: V(2.6 * u ** 1.4 * Math.sin((t - u * 0.7) * TAU), 0.4 + 1.6 * u * Math.sin((t - 0.3 - u * 0.4) * TAU), -LEN * 0.36 - u * 17), yaw: 0, w: lerp(1.3, 0.7, u), h: lerp(1.3, 0.7, u) }; });
      tail.set(rings(ribs, 6));
    }),
  };
})();

/* ----------------------------------------------------------------- turtle -- */

/** the turtle: a lime shell in plates with dark seams, lavender flippers that row, the back pair a beat behind */
const turtle: FigureDef = (() => {
  let all: Group, head: Group, fore: Group[] = [], hind: Group[] = [];
  return {
    name: 'turtle', scale: 1, ground: 0,
    build: (k) => {
      const r = new Rig('turtle'); all = new Group(); r.group.add(all); fore = []; hind = [];
      // the shell: a low dome, its cells inked by where they lie, seams in the dark tone
      const R = 10, C = 24, id = k.id();
      const at = (a: number, c: number) => { const t = (a / R) * Math.PI / 2, f = (c / C) * TAU; return V(Math.cos(f) * Math.sin(t) * 8.6 * (1 - 0.1 * Math.sin(f)), Math.cos(t) * 5.6, Math.sin(f) * Math.sin(t) * 10.4); };
      const shell = skin(k, R, C, (a, c) => (a >= 9 ? 'bone' : a === 4 || (a > 4 && c % 4 === 0) || (a < 4 && a > 0 && c % 8 === 2) ? ['#2c3a00', '#4f6600', '#4f6600'] : 'sgn'), { closed: true, id, flip: true });
      shell.set(Array.from({ length: R + 1 }, (_, a) => Array.from({ length: C + 1 }, (_, c) => at(a, c))));
      const belly = new Mesh(new CylinderGeometry(8, 6, 2.4, 16), k.ink('bone', id)); belly.scale.z = 1.2; belly.position.y = -1; all.add(shell.mesh, belly);
      head = new Group(); all.add(head);
      const hid = k.id(), skull = new Mesh(ballG(3.6), k.ink('glass', hid)); skull.scale.set(0.9, 0.85, 1.25); head.add(skull, eyes(k, 'rubber', hid, 2.6, 1, 1.7, 1.25));
      const flip = (s: number, len: number, w: number): Group => {
        const g = new Group(), f = vane(k, 'glass', k.id(), s, len, w, 0.5, 1.5); g.add(f); all.add(g); return g;
      };
      for (const s of [-1, 1]) { fore.push(flip(s, 11.5, 9)); hind.push(flip(s, 6.5, 6)); }
      const tail = k.solid(boxG(1.6, 1.4, 3.6), 'glass'); tail.position.set(0, -0.6, -11.6); all.add(tail);
      return r;
    },
    clips: swims(12, (i, n) => {
      const t = i / n, row = wave(t, 1), late = wave(t, 1, -0.18);
      all.rotation.set(0.05 * wave(t, 1, 0.3), 0, 0.05 * wave(t, 1, 0.1));
      head.position.set(0, 0.6 + 0.6 * wave(t, 1, 0.25), 12.4 + 0.8 * wave(t, 1, 0.25)); head.rotation.y = 0.14 * wave(t, 1);
      fore.forEach((f, j) => { const s = j ? 1 : -1; f.position.set(s * 6.4, 0, 6); f.rotation.set(0.35 * late, s * (0.1 + 0.45 * row), s * 0.55 * late, 'YXZ'); });
      hind.forEach((f, j) => { const s = j ? 1 : -1; f.position.set(s * 5.4, -0.6, -8); f.rotation.set(0, s * (0.5 - 0.42 * late), s * 0.2 * row, 'YXZ'); });
    }),
  };
})();

/* ------------------------------------------------------------------ jelly -- */

/** the lake's jelly: a small clear bell, four pink rings in it, a fringe of threads and four frilled arms */
const lakejelly: FigureDef = (() => {
  let bell: Skin, lip: Skin, clover: Group, threads: Thread[] = [], arms: Mesh[] = [];
  const C = 20, squeeze = (u: number) => { const x = ((u % 1) + 1) % 1; return x < 0.28 ? Math.sin((x / 0.28) * Math.PI / 2) : 0.5 + 0.5 * Math.cos(((x - 0.28) / 0.72) * Math.PI); };
  return {
    name: 'lakejelly', scale: 1, ground: -14,
    build: (k) => {
      const r = new Rig('lakejelly'); threads = []; arms = [];
      bell = skin(k, 8, C, (a, c) => (a > 5 && c % 5 === 0 ? 'bone' : 'glass'), { closed: true, flip: true });
      lip = skin(k, 1, C, (_, c) => (c % 2 ? 'bone' : 'glass'), { closed: true, flip: true, both: true });
      clover = new Group(); const id = bell.id;
      for (let j = 0; j < 4; j++) { const m = new Mesh(ringG(2, 0.75, 'y'), k.ink('alt', id)); m.position.set(Math.cos((j / 4) * TAU + 0.78) * 3.6, 0, Math.sin((j / 4) * TAU + 0.78) * 3.6); clover.add(m); }
      r.group.add(bell.mesh, lip.mesh, clover);
      for (let j = 0; j < 9; j++) { const t = thread(k, j % 3 ? '#B79CFF' : '#EDEDE6', 1, 10); r.group.add(t.line); threads.push(t); }
      for (let j = 0; j < 3; j++) { const m = k.solid(new TubeGeometry(new CatmullRomCurve3([V(0, 0, 0), V(0, -1, 0)]), 1, 1, 5), j % 2 ? 'bone' : 'alt'); r.group.add(m); arms.push(m); }
      return r;
    },
    clips: { idle: { frames: 24, pose: () => ({ open: 0 }), apply: (i, n) => {
      const u = i / n, b = u * 2, s = squeeze(b), l = squeeze(b - 0.16), y = 3.4 * squeeze(b - 0.1) - 1.5 + 0.8 * wave(u, 1);
      const w = 10 - 2.6 * s, h = 6.2 + 2.6 * s;
      const at = (t: number, f: number) => V(Math.cos(f) * Math.sin(t) * w, y + Math.cos(t) * h, Math.sin(f) * Math.sin(t) * w);
      bell.set(Array.from({ length: 9 }, (_, a) => Array.from({ length: C + 1 }, (_, c) => at((a / 8) * Math.PI / 2, (c / C) * TAU))));
      const lw = w - 1.8 + 2.2 * (1 - l);
      lip.set([0, 1].map((a) => Array.from({ length: C + 1 }, (_, c) => { const f = (c / C) * TAU; return a ? V(Math.cos(f) * lw, y - 2.2 - (c % 2) * 1.2, Math.sin(f) * lw) : V(Math.cos(f) * w, y, Math.sin(f) * w); })));
      clover.position.y = y + h * 0.88; clover.scale.set(w / 10, 1, w / 10);
      threads.forEach((t, j) => { const f = (j / 9) * TAU + 0.2, len = 9 + (j % 3) * 3; t.set(Array.from({ length: 8 }, (_, q) => { const v = q / 7, sw = Math.sin((b - v * 0.7 + j * 0.23) * TAU) * 1.8 * v; return V(Math.cos(f) * (lw - 1.5 * v * l) + sw, y - 2.4 - v * len * (0.9 + 0.14 * l), Math.sin(f) * (lw - 1.5 * v * l) + sw * 0.6); })); });
      arms.forEach((m, j) => { const f = (j / 3) * TAU + 0.9, pts = Array.from({ length: 6 }, (_, q) => { const v = q / 5, sw = Math.sin((b - v * 0.8 + j * 0.33) * TAU) * 2.6 * v; return V(Math.cos(f) * 2.6 + sw, y - 1 - v * (13 + j) * (0.92 + 0.1 * l), Math.sin(f) * 2.6 - sw * 0.5); }); m.geometry.dispose(); m.geometry = new TubeGeometry(new CatmullRomCurve3(pts), 14, 1.05, 5, false); });
    } } as ClipDef },
  };
})();

/* ---------------------------------------------------------------- octopus -- */

/** the octopus: a pink mantle that breathes, two wide eyes that look about and blink, eight arms curling in turn */
const octopus: FigureDef = (() => {
  let mantle: Group, lids: Mesh[] = [], pupils: Mesh[] = [], arms: Skin[] = [], brow: Group;
  return {
    name: 'octopus', scale: 1, ground: -2,
    build: (k) => {
      const r = new Rig('octopus'); lids = []; pupils = []; arms = []; mantle = new Group(); brow = new Group(); r.group.add(mantle, brow);
      const id = k.id(), dome = new SphereGeometry(7.6, 16, 12); dome.scale(1, 1.12, 1);
      const m = new Mesh(dome, k.ink('alt', id)); m.position.set(-2.6, 11, -2.6); m.rotation.set(-0.42, 0, 0.42); mantle.add(m);
      for (const [x, y, z, q] of [[0.6, 18.2, -1.8, 1.7], [-6, 17, 3, 1.3], [-1, 14.6, 5.2, 1.1], [4.4, 14, -2, 1.4]]) { const s = new Mesh(ballG(q), k.ink('bone', id)); s.position.set(x, y, z); s.scale.setScalar(1); mantle.add(s); }
      const skirt = new Mesh(ballG(6.4), k.ink('alt', id)); skirt.scale.y = 0.62; skirt.position.y = 2.4; brow.add(skirt);
      for (const s of [-1, 1]) {
        const g = new Group(); g.position.set(s > 0 ? 6.2 : -0.6, 6.6, s > 0 ? -0.6 : 6.2); brow.add(g);
        const wid = k.id(), e = new Mesh(ballG(3.2), k.mat(['#c4c4bc', '#EDEDE6', '#EDEDE6'], wid)), p = new Mesh(boxG(1.9, 2.6, 1.9), k.ink('rubber', wid)), l = new Mesh(ballG(3.4), k.ink('alt', k.id()));
        g.add(e, p, l); pupils.push(p); lids.push(l);
      }
      for (let j = 0; j < 8; j++) { const a = skin(k, 16, 8, (q, c) => (c >= 5 && c <= 6 && q % 2 === 0 && q > 2 ? 'bone' : 'alt'), { closed: true }); r.group.add(a.mesh); arms.push(a); }
      return r;
    },
    clips: { idle: { frames: 24, pose: () => ({ open: 0 }), apply: (i, n) => {
      const u = i / n, br = wave(u, 1), bob = 1.2 + 1.2 * wave(u, 1, -0.1);
      mantle.position.y = bob; mantle.scale.set(1 + 0.06 * br, 1 - 0.06 * br, 1 + 0.06 * br); mantle.rotation.set(0.05 * wave(u, 1, 0.2), 0, 0.07 * wave(u, 1, 0.4)); brow.position.y = bob * 0.6;
      const blink = i === 9 || i === 10 || i === 19; lids.forEach((l) => { l.visible = blink; });
      const look = Math.round(1.2 * wave(u, 1, 0.1)); pupils.forEach((p) => { p.position.set(1.9 + look * 0.55, 1.2, 1.9 - look * 0.55); });
      arms.forEach((a, j) => {
        const f = (j / 8) * TAU + 0.39, curl = 0.5 + 0.5 * wave(u, j % 3 ? 1 : 2, j * 0.37), ribs: Rib[] = [], p = V(Math.cos(f) * 3.4, 2 + bob * 0.4, Math.sin(f) * 3.4);
        let head = f, tilt = -0.42; const step = 1.15;
        for (let q = 0; q <= 16; q++) {
          const v = q / 16; ribs.push({ p: p.clone(), yaw: Math.atan2(-Math.cos(head), -Math.sin(head)), w: lerp(2.5, 0.6, v ** 0.8), h: lerp(2.3, 0.6, v ** 0.8) });
          head += (j % 2 ? 1 : -1) * (0.02 + 0.5 * curl * v * v) + 0.05 * wave(u, 2, v + j * 0.2); tilt += v > 0.25 ? 0.035 + 0.13 * curl * v : 0;
          p.add(new Vector3(Math.cos(head) * Math.cos(tilt) * step, Math.sin(clamp(tilt, -0.5, 1.1)) * step, Math.sin(head) * Math.cos(tilt) * step)); if (p.y < 0) p.y = 0;
        }
        a.set(rings(ribs, 8));
      });
    } } as ClipDef },
  };
})();

export const figures: FigureDef[] = [minnow, koi, eel, ray, turtle, lakejelly, octopus];
