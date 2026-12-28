/** WHAT BREAKS THE LAKE'S SURFACE: a fish that leaps, a small round whale that comes up to breathe, a ring that widens
 *  and falls to dots, lily pads, a clump of reeds. The rig's origin is on the water: `ground` is the waterline, and
 *  whatever is under it is cut away. */
import { CatmullRomCurve3, CylinderGeometry, Group, Mesh, SphereGeometry, TubeGeometry, type Object3D } from 'three';
import { ballG, boxG, Rig, type Kit } from '../../../src/works/list-machines';
import { TAU, type FigureDef } from '../figures';
import { blade, eyes, V, vane } from './mechfish';
import { clamp, keyed, lerp, RIGHT, ringPts, rings, SCREEN_UP, skin, spine, splash, thread, waterCut, wave, type Grid, type Rib, type Skin, type Splash, type Thread } from './water';

/** the lily's greens and the reeds': the site's lime, held back so its signals still lead */
const LEAF = ['#2c3a00', '#4f6600', '#4f6600'] as const, LEAF_LIT = ['#4f6600', '#94c200', '#94c200'] as const, STEM = ['#4f6600', '#94c200', '#C8FF00'] as const;
const keep = (t: Thread, k: number): void => { t.line.visible = k > 0.04; t.mat.uniforms.uKeep.value = k; };

/* ---------------------------------------------------------------- leaper -- */

const leaper: FigureDef = (() => {
  let fish: Group, body: Skin, parts: { u: number; y: number; o: Object3D }[], out: Splash, back: Splash, ring: Thread;
  const N = 18, LEN = 21, HALF = 21;
  return {
    name: 'leaper', scale: 1, ground: 0,
    build: (k) => {
      const r = new Rig('leaper'); r.group.add(waterCut(0));
      fish = new Group(); fish.rotation.order = 'YXZ'; r.group.add(fish);
      body = skin(k, N, 14, (row, c) => (c / 14 > 0.5 || c < 1 || c > 5 ? 'bone' : row === 5 || row === 9 || row === 13 ? 'sgn' : 'glass'), { closed: true });
      const tail = new Group(); for (const s of [-1, 1]) { const b = blade(k, 'alt', body.id, 4.4, 4.2, 1.3, 0.9); b.scale.y = s; b.position.set(0, s * 2.1, -1.8); tail.add(b); }
      const fins = new Group(); for (const s of [-1, 1]) { const f = vane(k, 'alt', body.id, s, 6, 4, 0.7); f.position.set(s * 2.6, 0, 0); fins.add(f); }
      parts = [{ u: 1, y: 0, o: tail }, { u: 0.3, y: 0, o: fins }, { u: 0.42, y: 3.6, o: blade(k, 'alt', body.id, 6, 3, 1.2, 0.5) }, { u: 0.12, y: 0.8, o: eyes(k, 'rubber', body.id, 2.7, 0.5, 0, 1) }];
      fish.add(body.mesh, ...parts.map((p) => p.o));
      out = splash(k, 12, 5); back = splash(k, 16, 9); ring = thread(k, '#EDEDE6', 1);
      r.group.add(out.group, back.group, ring.line);
      return r;
    },
    clips: { act: { frames: 20, pose: () => ({ open: 0 }), apply: (i) => {
      // up at 2, over the top at 8, in again at 14: the body bows into its arc and straightens
      const t = (i - 1.6) / 12.2, x = lerp(-HALF - 6, HALF + 6, t), y = -10 + 4 * 40 * t * (1 - t);
      fish.visible = t > -0.02 && t < 1.06;
      const pitch = Math.atan2(4 * 40 * (1 - 2 * t), 2 * HALF + 12);
      fish.position.set(Math.round(x), Math.round(y), 0); fish.rotation.set(-pitch, Math.PI / 2, 0.35 * wave(i / 20, 1));
      const sp = spine(N, LEN, i / 5, 3, 0.5, 0.1), bow = 5 * Math.sin(clamp(t) * Math.PI);
      const arch = (u: number) => -bow * (2 * u - 1) ** 2 + bow * 0.4;
      body.set(rings(sp.map((q, j): Rib => { const u = j / N, w = 3.6 * (u < 0.35 ? Math.sin((0.02 + (u / 0.35) * 0.98) * Math.PI / 2) ** 0.62 : lerp(1, 0.24, ((u - 0.35) / 0.65) ** 1.2)); return { p: q.p.clone().add(V(0, arch(u), 0)), yaw: q.yaw, w, h: w * 1.12 }; }), 14));
      for (const e of parts) { const q = sp[Math.round(e.u * N)]; e.o.position.set(q.p.x, e.y + arch(e.u), q.p.z); e.o.rotation.set(-(e.u - 0.5) * bow * 0.16, q.yaw, 0); }
      (parts[1].o as Group).children.forEach((f, j) => { f.rotation.z = (j ? 1 : -1) * (0.35 + 0.3 * Math.sin(i * 1.6)); });
      out.set(-HALF + 1, 0, (i - 2) / 8, 0.8); back.set(HALF - 1, 0, (i - 13) / 7.5, 1.05);
      ring.line.visible = i < 2 || i > 9 && i < 13;
      if (i < 2) ring.set(ringPts(-HALF + 1, 0, 3 + 2 * i)); else ring.set(ringPts(-HALF + 1, 0, 13 + (i - 9)));
      ring.mat.uniforms.uKeep.value = i < 2 ? 1 : 0.5 - 0.1 * (i - 10);
    } } },
  };
})();

/* ----------------------------------------------------------------- whale -- */

const whale: FigureDef = (() => {
  let all: Group, body: Skin, tail: Group, fins: Group, lids: Mesh[] = [], orbs: Group[] = [], foam: Thread[] = [], drops: Mesh[] = [], jets: Thread[] = [], blow: Splash, dive: Splash;
  const N = 26, LEN = 54;
  /** the rows stand closer toward the nose, where it turns */
  const ROW = (j: number): number => (j / N) ** 1.6;
  const w = (u: number): number => (u < 0.42 ? 17 * Math.sin((0.004 + (u / 0.42) * 0.996) * Math.PI / 2) ** 0.55 : lerp(17, 2.6, ((u - 0.42) / 0.58) ** 0.85));
  return {
    name: 'whale', scale: 1, ground: 0,
    build: (k) => {
      const r = new Rig('whale'); r.group.add(waterCut(0)); lids = []; orbs = []; foam = []; drops = []; jets = [];
      all = new Group(); r.group.add(all);
      // blue above, bone below with grooves, the smile a dark line between them at the front
      body = skin(k, N, 28, (row, c) => {
        const v = c / 28; // (0 the right flank, a quarter the back, a half the left flank)
        if (row < 13 && (c === 14 || c === 27)) return 'rubber';
        if (v >= 0.5) return row > 4 && row < 17 && c % 3 === 0 ? ['#5c4d9e', '#8e8e9e', '#c4c4bc'] : 'bone';
        return (row === 11 || row === 12) && (c === 6 || c === 7) ? 'rubber' : row > 14 && row < 22 && [[16, 4], [15, 9], [18, 6], [19, 10], [20, 4]].some(([a, b]) => a === row && b === c) ? 'glass' : 'body';
      }, { closed: true });
      all.add(body.mesh);
      for (const s of [-1, 1]) {
        const g = new Group(), id = k.id(), e = new Mesh(ballG(2.6), k.ink('rubber', id)), gl = new Mesh(boxG(1.4, 1.4, 1.4), k.ink('bone', id)), l = new Mesh(ballG(3.3), k.ink('body', body.id)); g.userData.open = [e, gl];
        gl.position.set(s * 1.7, 1.2, 1.2); g.add(e, gl, l); lids.push(l); all.add(g); orbs.push(g);
        g.visible = s > 0; // (its far eye would stand out past the brow)
        const cheek = new Mesh(ballG(1.7), k.ink('alt', body.id)); cheek.position.set(s * 1.2, -4, 3.4); g.add(cheek);
      }
      tail = new Group(); fins = new Group(); all.add(tail, fins);
      for (const s of [-1, 1]) { const f = vane(k, 'body', body.id, s, 13, 9, 0.35, 2); f.position.set(s * 0.6, 0, -2); tail.add(f); const p = vane(k, 'body', k.id(), s, 12, 8, 0.6, 2); p.position.set(s * 14, 0, 0); fins.add(p); }
      foam = [thread(k, '#EDEDE6', 1), thread(k, '#B79CFF', 0.6), thread(k, '#EDEDE6', 0.5)]; foam.forEach((t) => r.group.add(t.line));
      jets = Array.from({ length: 5 }, (_, j) => thread(k, j % 2 ? '#B79CFF' : '#EDEDE6', 1, 12)); jets.forEach((t) => r.group.add(t.line));
      const gid = k.glowId(), mk = (hex: string) => k.mat([hex, hex, hex], gid, { flat: true }), inks = [mk('#EDEDE6'), mk('#B79CFF'), mk('#EDEDE6'), mk('#7d73ff')];
      for (let j = 0; j < 26; j++) { const q = j % 3 ? 1.3 : 2, m = new Mesh(boxG(q, q, q), inks[j % 4]); r.group.add(m); drops.push(m); }
      blow = splash(k, 18, 11); dive = splash(k, 16, 4); r.group.add(blow.group, dive.group);
      return r;
    },
    clips: { act: { frames: 40, pose: () => ({ open: 0 }), apply: (i) => {
      const k = (...keys: Parameters<typeof keyed>[0]) => keyed(keys, i);
      // up nose first, settles, breathes out, then rolls over and goes down tail last
      const y = k([0, -34], [2, -34], [8, 10], [11, 4], [14, 7], [18, 5.4], [22, 7], [26, 6], [29, 7], [35, -12], [39, -40]);
      const pitch = k([0, -0.75], [3, -0.7], [8, -0.22], [12, 0.06], [16, 0], [26, 0], [29, -0.12], [35, 0.85], [39, 1.25]);
      all.position.set(0, Math.round(y), k([0, -8], [9, 0], [28, 0], [39, 12])); all.rotation.x = pitch;
      const droop = k([0, 0], [28, 0], [34, 9], [39, 12]) + 2 * wave(i / 40, 3), at = (u: number) => V(1.2 * wave(i / 40, 2, -u) * u, (droop - 6) * Math.max(0, u - 0.4) ** 1.5, LEN * 0.42 - u * LEN);
      const breath = 1 + 0.035 * wave(i / 40, 2) + k([13, 0], [15, 0.05], [18, -0.03], [24, 0]);
      body.set(rings(Array.from({ length: N + 1 }, (_, j): Rib => { const u = ROW(j); return { p: at(u), yaw: 0, w: w(u) * breath, h: w(u) * (u < 0.5 ? 0.86 : lerp(0.86, 0.7, (u - 0.5) * 2)) * (2 - breath) }; }), 28));
      tail.position.copy(at(1)); tail.rotation.x = 0.22 * wave(i / 40, 4) - k([28, 0], [34, 0.8], [39, 0.4]);
      fins.position.copy(at(0.44)).add(V(0, -4, 0)); fins.children.forEach((f, j) => { f.rotation.z = (j ? 1 : -1) * (0.12 + 0.3 * wave(i / 40, 4)); });
      orbs.forEach((g, j) => { const s = j ? 1 : -1, p = at(0.2); g.position.set(p.x + s * w(0.2) * 0.97 * breath, p.y + 0.8, p.z); });
      const blink = [12, 13, 17, 18, 19, 25].includes(i); lids.forEach((l) => { l.visible = blink; }); orbs.forEach((g) => { for (const o of g.userData.open as Mesh[]) o.visible = !blink; });
      // the water round it
      const near = clamp((y + 16) / 14), sway = i / 8;
      foam.forEach((t, j) => { const u = (sway + j / 3) % 1; keep(t, near > 0.1 ? near * (1 - u) * 1.1 : i < 4 ? 0.6 : 0); t.set(ringPts(0, 0, near > 0.1 ? 17 + 9 * u : 4 + i * 2 + j * 3)); });
      blow.set(0, 5, (i - 4) / 9, 1.35); dive.set(0, -6, (i - 33) / 6.6, 1.2);
      // the breath: a column that opens into two falling plumes
      const s = clamp((i - 14) / 3) * clamp((27 - i) / 4), hole = V(0, y + w(0.27) * 0.86 + 1, LEN * 0.42 - 0.27 * LEN), top = 27 * s;
      jets.forEach((t, j) => {
        const o = (j - 2) / 2; t.line.visible = s > 0.12;
        t.set(Array.from({ length: 10 }, (_, q) => { const v = q / 9; return hole.clone().addScaledVector(SCREEN_UP, top * (Math.sin(v * 2.2) / 0.98) * (1 - 0.18 * Math.abs(o))).addScaledVector(RIGHT, o * (1.4 + 9 * v ** 2.4) * (0.4 + 0.6 * s)); }));
      });
      drops.forEach((m, j) => {
        const age = ((i - 14) / 7 - (j % 13) / 13), p = age - Math.floor(age), on = age >= 0 && i < 31 && Math.floor(age) <= Math.floor((24 - 14) / 7 - (j % 13) / 13 + 0.999);
        const side = j % 2 ? 1 : -1, reach = 8 + (j * 7) % 9;
        m.visible = on && p < 0.97; if (!m.visible) return;
        m.position.copy(hole).addScaledVector(SCREEN_UP, 4 * 27 * p * (1 - p) * (0.8 + 0.05 * (j % 5)) + (1 - p) * 4 - 6 * p).addScaledVector(RIGHT, side * reach * p);
      });
    } } },
  };
})();

/* ---------------------------------------------------------------- ripple -- */

const ripple: FigureDef = (() => {
  let t: Thread[] = [];
  return {
    name: 'ripple', scale: 1, ground: 0,
    build: (k) => { const r = new Rig('ripple'); t = [thread(k, '#EDEDE6'), thread(k, '#B79CFF'), thread(k, '#7d73ff')]; t.forEach((x) => r.group.add(x.line)); return r; },
    clips: { act: { frames: 10, pose: () => ({ open: 0 }), apply: (i) => {
      t.forEach((x, j) => { const u = (i - j * 1.6) / 9; x.line.visible = u >= 0; if (u >= 0) { x.set(ringPts(0, 0, 2 + 14 * Math.sqrt(u) * (1 - j * 0.12), 0)); keep(x, u < 0.3 ? 1 : lerp(1, 0.14, (u - 0.3) / 0.7)); } });
    } } },
  };
})();

/* ----------------------------------------------------------------- lilies -- */

/** one leaf: a notched disc, its rim turned up a little, its veins lit, all one part */
function pad(k: Kit, r: number, notch: number): Skin {
  const C = 26, R = 5;
  const s = skin(k, R, C, (a, c) => (a > 0 && a < 4 && c % 5 === 2 ? LEAF_LIT : a === R - 1 ? LEAF_LIT : LEAF), { flip: true, both: true });
  s.set(Array.from({ length: R + 1 }, (_, a) => Array.from({ length: C + 1 }, (_, c) => { const f = notch + 0.3 + (c / C) * (TAU - 0.6), q = r * (a / R); return V(Math.cos(f) * q, 0.9 + (a === R ? 0.9 : 0) + 0.3 * Math.sin(f * 3) * (a / R), Math.sin(f) * q); })));
  return s;
}
function lily(name: string, flower: boolean): FigureDef {
  let leaves: { g: Group; x: number; z: number; ph: number }[] = [], ring: Thread, dew: Mesh, petals: { g: Group; a: number; row: number }[] = [], bloom: Group;
  return {
    name, scale: 1, ground: 0,
    build: (k) => {
      const r = new Rig(name); leaves = []; petals = [];
      for (const [x, z, q, a, ph] of flower ? [[2, 2, 9, 0.5, 0], [-8, -7, 5, 3.4, 0.3]] : [[0, 0, 9, 0.7, 0]]) { const g = new Group(); g.add(pad(k, q, a).mesh); r.group.add(g); leaves.push({ g, x, z, ph }); }
      ring = thread(k, '#B79CFF', 0.5); r.group.add(ring.line);
      dew = new Mesh(boxG(1.5, 1.5, 1.5), k.mat(['#EDEDE6', '#EDEDE6', '#EDEDE6'], k.glowId(), { flat: true })); leaves[0].g.add(dew);
      if (flower) {
        bloom = new Group(); leaves[0].g.add(bloom); bloom.position.set(-1, 1.6, -1);
        const id = k.id(); // (one part: no ink between petals this small)
        [[7, 0], [5, 1]].forEach(([n, row]) => { for (let j = 0; j < n; j++) {
          const g = new Group(), m = new Mesh(new SphereGeometry(1, 8, 6), k.ink(row ? 'bone' : 'alt', id)); m.scale.set(1.7 - row * 0.3, 0.9, 3.9 - row * 1.3); m.position.z = 3.9 - row * 1.5; g.add(m); bloom.add(g); petals.push({ g, a: ((j + row * 0.5) / n) * TAU, row });
        } });
        const heart = new Mesh(ballG(1.7), k.ink('sgn', id)); heart.position.y = 2.4; bloom.add(heart);
      }
      return r;
    },
    clips: { idle: { frames: 24, pose: () => ({ open: 0 }), apply: (i, n) => {
      const u = i / n;
      leaves.forEach((l) => { const b = u + l.ph; l.g.position.set(l.x + Math.round(0.8 * wave(b, 1)), Math.round(0.7 + 0.7 * wave(b, 2, 0.1)), l.z); l.g.rotation.set(0.1 * wave(b, 2, 0.2), 0.16 * wave(b, 1, 0.1), 0.1 * wave(b, 1)); });
      const f = 2.4 + 0.5 * wave(u, 1); dew.position.set(Math.cos(f) * (flower ? 6 : 4.4), 1.9, Math.sin(f) * (flower ? 6 : 4.4)); dew.visible = ![9, 10, 21].includes(i);
      const v = (u * 2) % 1; ring.set(ringPts(leaves[0].x, leaves[0].z, (flower ? 9 : 9.6) + 4 * v, 0)); keep(ring, 0.75 * (1 - v));
      petals.forEach((p) => { const open = 0.18 + p.row * 0.3 + 0.16 * wave(u, 1, -0.1 * p.row); p.g.rotation.set(-open, p.a, 0, 'YXZ'); });
      if (flower) bloom.rotation.z = 0.08 * wave(u, 1, -0.2);
    } } },
  };
}

/* ----------------------------------------------------------------- reeds -- */

const reeds: FigureDef = (() => {
  interface Stalk { x: number; z: number; h: number; lean: number; ph: number; m: Mesh; head: Group | null }
  let stalks: Stalk[] = [], blades: { s: Skin; x: number; z: number; h: number; a: number; ph: number }[] = [], ring: Thread;
  return {
    name: 'reeds', scale: 1, ground: 0,
    build: (k) => {
      const r = new Rig('reeds'); stalks = []; blades = [];
      const green = k.id();
      for (const [x, z, h, lean, ph, head] of [[-1, -2, 27, 0.3, 0, 1], [3.5, 1, 22, 2.2, 0.12, 1], [-4, 2, 18, -2.4, 0.26, 1], [1, 4, 13, 0.8, 0.4, 0]]) {
        const m = new Mesh(new TubeGeometry(new CatmullRomCurve3([V(0, 0, 0), V(0, 1, 0)]), 1, 1, 4), k.mat(STEM, k.id())); r.group.add(m);
        let g: Group | null = null;
        if (head) { g = new Group(); const id = k.id(), c = new Mesh(new CylinderGeometry(1.6, 1.8, 6, 8), k.ink('alt', id)), t = new Mesh(boxG(1, 3, 1), k.ink('bone', id)); t.position.y = 4.2; g.add(c, t); r.group.add(g); }
        stalks.push({ x, z, h, lean, ph, m, head: g });
      }
      for (const [x, z, h, a, ph] of [[-3, 3, 17, 2.5, 0.1], [2, 3, 15, 0.9, 0.2], [4, -1, 18, -0.3, 0.35], [-4, -2, 15, 3.6, 0.05], [0, 1, 20, 1.7, 0.28]]) { const s = skin(k, 9, 1, (q) => (q > 3 ? LEAF_LIT : LEAF), { both: true, id: h > 17 ? k.id() : green }); r.group.add(s.mesh); blades.push({ s, x, z, h, a, ph }); }
      ring = thread(k, '#B79CFF', 0.5); r.group.add(ring.line);
      return r;
    },
    clips: { idle: { frames: 24, pose: () => ({ open: 0 }), apply: (i, n) => {
      const u = i / n, gust = (ph: number) => 2.6 * wave(u, 1, -ph) + 0.9 * wave(u, 3, -ph * 2);
      stalks.forEach((s) => {
        const q = gust(s.ph), at = (v: number) => V(s.x, v * s.h, s.z).addScaledVector(RIGHT, (s.lean + q) * v ** 1.8);
        s.m.geometry.dispose(); s.m.geometry = new TubeGeometry(new CatmullRomCurve3([0, 0.3, 0.6, 0.85, 1].map(at)), 14, 0.7, 4, false);
        if (s.head) { s.head.position.copy(at(0.96)); s.head.rotation.set(0, Math.PI / 4, 0); s.head.rotation.z = -(s.lean + q) * 0.05; }
      });
      blades.forEach((b) => {
        const q = gust(b.ph + 0.08), rows: Grid = Array.from({ length: 10 }, (_, j) => { const v = j / 9, c = V(b.x, b.h * (v - 0.22 * v ** 3), b.z).add(V(Math.cos(b.a) * 6 * v ** 2, 0, Math.sin(b.a) * 6 * v ** 2)).addScaledVector(RIGHT, q * 1.1 * v ** 1.7), w = 1.5 * (1 - v ** 2) + 0.35; return [c.clone().addScaledVector(RIGHT, -w), c.clone().addScaledVector(RIGHT, w)]; });
        b.s.set(rows);
      });
      const v = (u * 2) % 1; ring.set(ringPts(0, 1, 7 + 5 * v, 0)); keep(ring, 0.8 * (1 - v));
    } } },
  };
})();

export const figures: FigureDef[] = [leaper, whale, ripple, lily('lilypad', false), lily('lilyflower', true), reeds];
