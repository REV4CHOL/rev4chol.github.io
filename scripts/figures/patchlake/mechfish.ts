/** THE LAKE'S CLOCKWORK FISH (parts only: robofish.ts gives them clips, fisher.ts catches one). A fish of hard plates
 *  strung on one spine: the wave runs down the spine, and each plate turns with its own stretch of it. */
import { CylinderGeometry, Group, Mesh, Vector3, type BufferGeometry, type Object3D } from 'three';
import { ballG, boxG, type Kit } from '../../../src/works/list-machines';
import { spine, tones, type Tone } from './water';

export interface Plate { u0: number; u1: number; /** half widths, front and back */ a: number; b: number; ink: Tone; /** height over width */ tall?: number }
export interface MechFish { group: Group; /** `t` 0 to 1 is one beat of the tail, `bend` how far it reaches sideways, px */ pose(t: number, bend: number): void; at(u: number): Object3D; len: number; lamp: Object3D | null }

const frustum = (a: number, b: number, len: number, tall: number): BufferGeometry => {
  const g = new CylinderGeometry(a, b, len, 8, 1);
  g.rotateY(Math.PI / 8); g.rotateX(Math.PI / 2); g.scale(1, tall, 1);
  return g;
};

export interface MechSpec {
  len: number; plates: Plate[]; waves?: number; head?: number;
  /** one part number for the lot: a small fish has no room for ink between its plates */
  one?: boolean;
  /** what rides on the spine: built round the origin, facing +z, at `u` along it */
  extra?: (k: Kit, id: number) => { u: number; o: Object3D }[];
}
export function mechFish(k: Kit, s: MechSpec): MechFish {
  const group = new Group(), id = k.id();
  const nodes: { u: number; span: number; o: Object3D }[] = [];
  for (const p of s.plates) {
    const m = new Mesh(frustum(p.a, p.b, (p.u1 - p.u0) * s.len, p.tall ?? 0.85), k.mat(tones(p.ink), s.one ? id : k.id()));
    nodes.push({ u: (p.u0 + p.u1) / 2, span: (p.u1 - p.u0) / 2, o: m });
    group.add(m);
  }
  for (const e of s.extra?.(k, id) ?? []) { nodes.push({ u: e.u, span: 0.05, o: e.o }); group.add(e.o); }
  const N = 40;
  const pose = (t: number, bend: number): void => {
    const sp = spine(N, s.len, t, bend, s.waves ?? 0.7, s.head ?? 0.2);
    const pt = (u: number) => sp[Math.round(Math.min(1, Math.max(0, u)) * N)];
    for (const n of nodes) {
      const a = pt(n.u - n.span).p, b = pt(n.u + n.span).p;
      n.o.position.set(pt(n.u).p.x, n.o.userData.y ?? 0, s.len / 2 - n.u * s.len);
      n.o.rotation.y = Math.atan2(a.x - b.x, a.z - b.z);
    }
  };
  pose(0, 0);
  return { group, pose, at: (u) => nodes.reduce((m, n) => (Math.abs(n.u - u) < Math.abs(m.u - u) ? n : m)).o, len: s.len, lamp: null };
}

/** an upright fin: a thin blade in the fish's own plane, `back` raked */
export function blade(k: Kit, ink: Tone, id: number, len: number, high: number, thick = 1.2, rake = 0.5): Mesh {
  const g = boxG(thick, high, len).clone();
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) p.setZ(i, p.getZ(i) - high * rake);
  g.computeVertexNormals();
  return new Mesh(g, k.mat(tones(ink), id));
}
/** a flat fin lying in the water's plane: root toward the body, swept back */
export function vane(k: Kit, ink: Tone, id: number, side: number, out: number, len: number, sweep = 0.6, thick = 1.1): Mesh {
  const g = boxG(out, thick, len).clone();
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const far = p.getX(i) * side > 0;
    p.setX(i, p.getX(i) + (side * out) / 2);
    if (far) p.setZ(i, p.getZ(i) * 0.45 - out * sweep);
  }
  g.computeVertexNormals();
  return new Mesh(g, k.mat(tones(ink), id));
}
/** eyes, one each side */
export function eyes(k: Kit, ink: Tone, id: number, x: number, y: number, z: number, r: number): Group {
  const g = new Group();
  for (const s of [-1, 1]) { const m = new Mesh(ballG(r), k.mat(tones(ink), id)); m.position.set(s * x, y, z); g.add(m); }
  return g;
}
export const V = (x: number, y: number, z: number): Vector3 => new Vector3(x, y, z);

/** THE CLOCKWORK KOI: four plates of steel and pink on black joints, lime lamps for eyes, bone fins. */
export const KOI: MechSpec = {
  len: 24, waves: 0.62,
  plates: [
    { u0: 0.0, u1: 0.1, a: 1.7, b: 3.0, ink: 'steel' },
    { u0: 0.11, u1: 0.3, a: 3.3, b: 4.2, ink: 'alt' },
    { u0: 0.32, u1: 0.5, a: 4.2, b: 3.9, ink: 'steel' },
    { u0: 0.52, u1: 0.67, a: 3.6, b: 2.8, ink: 'alt' },
    { u0: 0.69, u1: 0.8, a: 2.5, b: 1.7, ink: 'steel' },
  ],
  extra: (k, id) => {
    const tail = new Group();
    for (const s of [-1, 1]) { const f = blade(k, 'bone', id, 4.2, 4.6, 1.4, 0.9); f.scale.y = s; f.position.set(0, s * 2.1, -2.2); tail.add(f); }
    const fins = new Group();
    for (const s of [-1, 1]) { const f = vane(k, 'bone', id, s, 4.2, 3.4, 0.6); f.position.set(s * 3.4, -1.2, 0); fins.add(f); }
    const back = blade(k, 'bone', id, 5, 2.6, 1.3, 0.5); back.userData.y = 4.4;
    return [{ u: 0.835, o: tail }, { u: 0.27, o: fins }, { u: 0.44, o: back }, { u: 0.12, o: eyes(k, 'sgn', k.id(), 2.9, 1.1, 0, 1.3) }];
  },
};
