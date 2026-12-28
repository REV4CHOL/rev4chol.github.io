/** THE LAKE'S SHARED PARTS (no figure of its own): the water's surface that cuts whatever stands in it, skins that
 *  bend (a fish's body, a wing, a hull's planks), one-pixel lines, splashes, and the timing helpers of every clip.
 *  Every length is in picture pixels: the set's figures are all built at scale 1. */
import { BufferAttribute, BufferGeometry, CylinderGeometry, Group, Line, Mesh, SphereGeometry, Vector3, type Object3D, type ShaderMaterial } from 'three';
import { boxG, partMat, tonesOf, type Kit } from '../../../src/works/list-machines';
import { ISO, RAMPS, snap, type Ink } from '../../../src/works/machines';
import { TAU } from '../figures';

export type Tone = Ink | readonly [string, string, string];
export const tones = (t: Tone): readonly [string, string, string] => (typeof t === 'string' ? RAMPS[t] : t);
export { tonesOf };

/* ------------------------------------------------------------------ time -- */

export const clamp = (x: number, a = 0, b = 1): number => Math.min(b, Math.max(a, x));
export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
export const smooth = (x: number): number => { const c = clamp(x); return c * c * (3 - 2 * c); };
export const wave = (u: number, beats = 1, ph = 0): number => Math.sin((u * beats + ph) * TAU);
/** a value keyed on frames, eased between its keys: `[[0, 0], [4, 1], [9, 0]]` */
export type Key = readonly [number, number] | readonly [number, number, 'hold' | 'line'];
export function keyed(keys: readonly Key[], i: number): number {
  if (i <= keys[0][0]) return keys[0][1];
  for (let j = 1; j < keys.length; j++) {
    const [f1, v1] = keys[j], [f0, v0, how] = keys[j - 1];
    if (i <= f1) {
      if (how === 'hold') return i === f1 ? v1 : v0;
      const t = (i - f0) / (f1 - f0);
      return lerp(v0, v1, how === 'line' ? t : smooth(t));
    }
  }
  return keys[keys.length - 1][1];
}

/* ------------------------------------------------------------- the water -- */

/** The water's surface at height `y`: it hides whatever is under it and draws nothing itself (part number 0 is the
 *  ink pass's "nothing here"), so a hull, a whale or a leaping fish is cut clean at the waterline, however it rolls. */
export function waterCut(y = 0): Mesh {
  const m = new Mesh(new CylinderGeometry(300, 300, 0.01, 24, 1), partMat(['#000000', '#000000', '#000000'], 0, { flat: true }));
  m.position.y = y;
  return m;
}

/* ------------------------------------------------------------ whole pixels -- */

const W = new Vector3();
/** `o` moved along the screen so its origin lands on a whole picture pixel (call after its parents are posed) */
export function onPixel(o: Object3D): void {
  if (!o.parent) return;
  o.parent.updateWorldMatrix(true, false);
  W.copy(o.position).applyMatrix4(o.parent.matrixWorld);
  const q = snap([W.x, W.y, W.z]);
  W.set(q[0], q[1], q[2]);
  o.position.copy(o.parent.worldToLocal(W));
}
export const RIGHT = new Vector3(...ISO.right), SCREEN_UP = new Vector3(...ISO.up), TO_EYE = new Vector3(...ISO.forward).negate();

/* ----------------------------------------------------------------- skins -- */

export type Grid = Vector3[][];
/** A skin over a grid of points (rows along it, columns across): its cells are inked by `inkAt`, all of it one part.
 *  `set` moves the points; the normals follow. `flip` turns its outer face over; `both` draws it from either side. */
export interface Skin { mesh: Mesh; set(p: Grid): void; id: number }
export function skin(k: Kit, rows: number, cols: number, inkAt: (r: number, c: number) => Tone, o: { flip?: boolean; both?: boolean; id?: number; flat?: boolean; closed?: boolean } = {}): Skin {
  const id = o.id ?? k.id();
  const kinds = new Map<string, { tone: Tone; cells: [number, number][] }>();
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const t = inkAt(r, c), key = tones(t).join();
    if (!kinds.has(key)) kinds.set(key, { tone: t, cells: [] });
    kinds.get(key)!.cells.push([r, c]);
  }
  const mats: ShaderMaterial[] = [];
  const g = new BufferGeometry();
  const n = rows * cols * 6;
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3);
  g.setAttribute('position', new BufferAttribute(pos, 3));
  g.setAttribute('normal', new BufferAttribute(nor, 3));
  const cells: [number, number][] = [];
  for (const kind of kinds.values()) {
    g.addGroup(cells.length * 6, kind.cells.length * 6, mats.length);
    mats.push(k.mat(tones(kind.tone), id, { side: o.both }));
    cells.push(...kind.cells);
  }
  const mesh = new Mesh(g, mats);
  mesh.frustumCulled = false;
  const du = new Vector3(), dv = new Vector3(), s = o.flip ? -1 : 1;
  const normalAt = (p: Grid, r: number, c: number): Vector3 => {
    const cw = (x: number) => (o.closed ? (x + cols) % cols : clamp(x, 0, cols));
    du.subVectors(p[Math.min(rows, r + 1)][c], p[Math.max(0, r - 1)][c]);
    dv.subVectors(p[r][cw(c + 1)], p[r][cw(c - 1)]);
    const v = new Vector3().crossVectors(du, dv).multiplyScalar(s);
    return v.lengthSq() < 1e-9 ? v.set(0, 1, 0) : v.normalize();
  };
  const set = (p: Grid): void => {
    const N: Vector3[][] = o.flat ? [] : p.map((row, r) => row.map((_, c) => normalAt(p, r, c)));
    let at = 0;
    const put = (r: number, c: number, fn?: Vector3) => {
      const v = p[r][c], m = fn ?? N[r][c];
      pos[at] = v.x; pos[at + 1] = v.y; pos[at + 2] = v.z; nor[at] = m.x; nor[at + 1] = m.y; nor[at + 2] = m.z; at += 3;
    };
    for (const [r, c] of cells) {
      let fn: Vector3 | undefined;
      if (o.flat) {
        du.subVectors(p[r + 1][c + 1], p[r][c]); dv.subVectors(p[r][c + 1], p[r + 1][c]);
        fn = new Vector3().crossVectors(du, dv).multiplyScalar(s).normalize();
      }
      const order: [number, number][] = o.flip ? [[r, c], [r, c + 1], [r + 1, c], [r + 1, c], [r, c + 1], [r + 1, c + 1]] : [[r, c], [r + 1, c], [r, c + 1], [r + 1, c], [r + 1, c + 1], [r, c + 1]];
      for (const [a, b] of order) put(a, b, fn);
    }
    g.attributes.position.needsUpdate = true; g.attributes.normal.needsUpdate = true;
  };
  return { mesh, set, id };
}

/** a body's spine: a point, which way it heads there, and its half width and half height */
export interface Rib { p: Vector3; yaw: number; w: number; h: number; /** the rib's own lift (a fish's hump) */ up?: number }
/** the rings of a body round its spine (columns go round it from its right flank over its back) */
export function rings(ribs: Rib[], cols: number): Grid {
  return ribs.map((b) => {
    const row: Vector3[] = [], cx = Math.cos(b.yaw), sx = Math.sin(b.yaw);
    for (let c = 0; c <= cols; c++) {
      const a = (c / cols) * TAU, x = Math.cos(a) * b.w, y = Math.sin(a) * b.h + (b.up ?? 0);
      row.push(new Vector3(b.p.x + x * cx, b.p.y + y, b.p.z - x * sx));
    }
    return row;
  });
}
/** A swimmer's spine from its nose (z = +len / 2) to its tail: a wave runs down it, wider toward the tail. `bend` is
 *  the tail's reach sideways, `waves` how many waves the body holds, `head` how much of the swing the nose has. */
export function spine(n: number, len: number, t: number, bend: number, waves: number, head = 0.18): { p: Vector3; yaw: number }[] {
  const x = (u: number) => bend * (head + (1 - head) * u ** 1.6) * Math.sin((t - u * waves) * TAU);
  const pts: { p: Vector3; yaw: number }[] = [];
  for (let j = 0; j <= n; j++) {
    const u = j / n, e = 0.02, dx = (x(Math.min(1, u + e)) - x(Math.max(0, u - e))) / (Math.min(1, u + e) - Math.max(0, u - e));
    pts.push({ p: new Vector3(x(u), 0, len / 2 - u * len), yaw: Math.atan2(-dx, len) });
  }
  return pts;
}

/* ----------------------------------------------------------------- lines -- */

/** a line one picture pixel wide through its points, no ink round it (`keep` below 1 dots it) */
export interface Thread { line: Line; set(p: Vector3[]): void; mat: ShaderMaterial }
export function thread(k: Kit, hex: string, keep = 1, max = 64): Thread {
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(max * 3), 3));
  const mat = k.mat([hex, hex, hex], k.glowId(), { flat: true, keep });
  const line = new Line(g, mat);
  line.frustumCulled = false;
  return { line, mat, set: (p) => {
    const a = g.attributes.position as BufferAttribute;
    p.slice(0, max).forEach((v, i) => a.setXYZ(i, v.x, v.y, v.z));
    a.needsUpdate = true; g.setDrawRange(0, Math.min(max, p.length));
  } };
}
/** a flat ring's points on the water */
export const ringPts = (x: number, z: number, r: number, y = 0.4, n = 40): Vector3[] =>
  Array.from({ length: n + 1 }, (_, j) => new Vector3(x + Math.cos((j / n) * TAU) * r, y, z + Math.sin((j / n) * TAU) * r));

/* ---------------------------------------------------------------- splash -- */

/** Drops thrown from the water: each a bright pixel block on its own arc, plus a crown of short spikes and two rings.
 *  `set(x, z, u)`: at (x, z), `u` from 0 (the break) to 1 (all fallen); outside that it is hidden. */
export interface Splash { group: Group; set(x: number, z: number, u: number, size?: number): void }
export function splash(k: Kit, drops = 14, seed = 1): Splash {
  const group = new Group();
  const rnd = (j: number, m: number) => { const s = Math.sin(j * 127.1 + m * 311.7 + seed * 74.7) * 43758.5453; return s - Math.floor(s); };
  const gid = k.glowId();
  const mk = (hex: string, keep: number) => k.mat([hex, hex, hex], gid, { flat: true, keep });
  const bone = mk('#EDEDE6', 1), lav = mk('#B79CFF', 1), blue = mk('#7d73ff', 1);
  const balls = Array.from({ length: drops }, (_, j) => {
    const big = rnd(j, 1) > 0.55, m = new Mesh(boxG(big ? 1.9 : 1.2, big ? 1.9 : 1.2, big ? 1.9 : 1.2), [bone, lav, bone, blue][j % 4]);
    group.add(m);
    return { m, a: (j / drops) * TAU + rnd(j, 2) * 0.7, out: 5 + rnd(j, 3) * 9, up: 13 + rnd(j, 4) * 15, late: rnd(j, 5) * 0.12 };
  });
  // the crown: thin jets leaning out of the ring, each a one-pixel line
  const spikes = Array.from({ length: 12 }, (_, j) => { const t = thread(k, j % 3 === 1 ? '#B79CFF' : '#EDEDE6', 1, 4); group.add(t.line); return { t, a: (j / 12) * TAU + 0.2, h: 7 + rnd(j, 6) * 9, late: rnd(j, 7) * 0.12 }; });
  const mound = k.beam(new SphereGeometry(1, 12, 6, 0, TAU, 0, Math.PI / 2), '#EDEDE6', 0.55); group.add(mound);
  const ring = [thread(k, '#EDEDE6', 1), thread(k, '#B79CFF', 0.6)];
  ring.forEach((r) => group.add(r.line));
  return { group, set: (x, z, u, size = 1) => {
    group.visible = u >= 0 && u <= 1;
    if (!group.visible) return;
    for (const b of balls) {
      const t = (u - b.late) / (1 - b.late);
      b.m.visible = t > 0 && t < 1;
      b.m.position.set(x + Math.cos(b.a) * b.out * t * size, 4 * b.up * size * t * (1 - t), z + Math.sin(b.a) * b.out * t * size);
    }
    for (const s of spikes) {
      const t = clamp((u - s.late) / 0.5), h = s.h * size * Math.sin(t * Math.PI), r = (3 + 8 * t) * size, q = r + 2.5 * size, foot = h * Math.max(0, t - 0.55) * 1.6;
      s.t.line.visible = t > 0 && t < 1 && h > 1.5;
      s.t.set([new Vector3(x + Math.cos(s.a) * r, foot, z + Math.sin(s.a) * r), new Vector3(x + Math.cos(s.a) * (r + 1), (foot + h) / 2, z + Math.sin(s.a) * (r + 1)), new Vector3(x + Math.cos(s.a) * q, h, z + Math.sin(s.a) * q)]);
    }
    const m = Math.sin(clamp(u / 0.42) * Math.PI); mound.visible = m > 0.1; mound.position.set(x, 0, z); mound.scale.set((3 + 7 * u) * size, 7 * m * size, (3 + 7 * u) * size);
    ring[0].line.visible = u < 0.75; ring[0].set(ringPts(x, z, (4 + 13 * u) * size));
    ring[1].line.visible = u > 0.2; ring[1].set(ringPts(x, z, (2 + 10 * u) * size));
  } };
}
/** the site's plus as a sparkle, one pixel thick: `set(at, r)`, r whole pixels of arm (0: gone) */
export interface Star { group: Group; set(at: Vector3, r: number): void }
export function star(k: Kit, hex: string): Star {
  const group = new Group(), h = thread(k, hex, 1, 2), v = thread(k, hex, 1, 2);
  group.add(h.line, v.line);
  return { group, set: (at, r) => {
    group.visible = r > 0;
    const q = snap([at.x, at.y, at.z]), c = new Vector3(q[0], q[1], q[2]).addScaledVector(RIGHT, 0.5).addScaledVector(SCREEN_UP, 0.5), e = r + 0.4;
    h.set([c.clone().addScaledVector(RIGHT, -e), c.clone().addScaledVector(RIGHT, e)]); v.set([c.clone().addScaledVector(SCREEN_UP, -e), c.clone().addScaledVector(SCREEN_UP, e)]);
  } };
}
