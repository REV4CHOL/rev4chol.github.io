/** THE CLOCKWORK SHOAL, seen through the water: a sardine of three steel plates that swims in crowds, the koi the
 *  fisherman is after (steel and pink), and an angler with a lime lamp on a wire before its jaw. */
import { CatmullRomCurve3, Group, Mesh, TubeGeometry, type Object3D } from 'three';
import { ballG, boxG, Rig, type Kit } from '../../../src/works/list-machines';
import type { ClipDef, FigureDef } from '../figures';
import { blade, eyes, KOI, mechFish, V, vane, type MechFish, type MechSpec } from './mechfish';
import { wave } from './water';

export const TURNS = {
  'move.sw': 0, 'move.s': Math.PI / 4, 'move.se': Math.PI / 2, 'move.e': (3 * Math.PI) / 4,
  'move.ne': Math.PI, 'move.n': (-3 * Math.PI) / 4, 'move.nw': -Math.PI / 2, 'move.w': -Math.PI / 4, // (the floor's four ways and the four between: a fish turns in half steps)
};
/** the four swims of whatever `swim(i, n)` poses */
export const swims = (frames: number, swim: (i: number, n: number) => void): Record<string, ClipDef> =>
  Object.fromEntries(Object.entries(TURNS).map(([name, turn]) => [name, { frames, pose: () => ({ open: 0, turn }), apply: swim }]));

function robo(name: string, spec: MechSpec, frames: number, beats: number, bend: number, more?: (f: MechFish, i: number, n: number) => void): FigureDef {
  let f: MechFish;
  return {
    name, scale: 1, ground: 0,
    build: (k: Kit) => { const r = new Rig(name); f = mechFish(k, spec); r.group.add(f.group); return r; },
    clips: swims(frames, (i, n) => { f.pose((i / n) * beats, bend); more?.(f, i, n); }),
  };
}

const SARDINE: MechSpec = {
  len: 15, waves: 0.55, one: true, head: 0.25,
  plates: [
    { u0: 0, u1: 0.22, a: 1.1, b: 2.2, ink: 'bone', tall: 1 },
    { u0: 0.22, u1: 0.5, a: 2.3, b: 2.2, ink: 'steel', tall: 1 },
    { u0: 0.5, u1: 0.6, a: 1.3, b: 1.3, ink: 'body', tall: 1 },
    { u0: 0.6, u1: 0.8, a: 1.9, b: 1.1, ink: 'steel', tall: 1 },
  ],
  extra: (k, id) => {
    const tail = new Group();
    for (const s of [-1, 1]) { const b = blade(k, 'glass', id, 2.4, 2.6, 1.3, 0.8); b.scale.y = s; b.position.set(0, s * 1.2, -0.8); tail.add(b); }
    return [{ u: 0.88, o: tail }, { u: 0.12, o: eyes(k, 'sgn', id, 1.7, 0.9, 0, 0.9) }];
  },
};

let lure: Group, lamp: Object3D, glow: Mesh, jaw: Mesh;
const ANGLER: MechSpec = {
  len: 25, waves: 0.5, head: 0.12,
  plates: [
    { u0: 0.05, u1: 0.3, a: 4.6, b: 6.6, ink: 'glass', tall: 0.95 },
    { u0: 0.32, u1: 0.52, a: 6.4, b: 5, ink: 'body', tall: 0.95 },
    { u0: 0.54, u1: 0.68, a: 4.2, b: 2.8, ink: 'glass', tall: 0.95 },
    { u0: 0.7, u1: 0.8, a: 2.1, b: 1.7, ink: 'body', tall: 1 },
  ],
  extra: (k, id) => {
    // the jaw: a steel tray with bone teeth, dropped open under the snout
    const mouth = new Group();
    jaw = k.solid(boxG(9.6, 2.2, 8), 'bone'); jaw.position.set(0, -4.6, 3.4); mouth.add(jaw);
    const throat = k.solid(boxG(7.4, 1, 6), 'alt'); throat.position.set(0, -3.2, 3); mouth.add(throat);
    for (const x of [-3.6, 0, 3.6]) { const t = new Mesh(boxG(1.5, 2.6, 1.5), jaw.material as Mesh['material']); t.position.set(x, -2.6, 6.4); mouth.add(t); }
    // the lamp on its wire
    lure = new Group();
    lure.add(k.solid(new TubeGeometry(new CatmullRomCurve3([V(0, 0, 0), V(0, 7, 1), V(0, 11, 7), V(0, 10, 14)]), 16, 0.7, 5), 'bone'));
    lamp = k.solid(ballG(1.9), 'sgn'); lamp.position.set(0, 9, 14.8); lure.add(lamp);
    glow = k.beam(ballG(4.2), '#C8FF00', 0.34); glow.position.copy(lamp.position); lure.add(glow);
    lure.userData.y = 4.6;
    // its tail: a pink fork, as the koi's is bone
    const tail = new Group();
    for (const s of [-1, 1]) { const b = blade(k, 'alt', id, 4.4, 5, 1.5, 0.8); b.scale.y = s; b.position.set(0, s * 2.3, -1.6); tail.add(b); }
    const fins = new Group();
    for (const s of [-1, 1]) { const f = vane(k, 'alt', k.id(), s, 4.6, 4.4, 0.5, 1.2); f.position.set(s * 5, -1, 0); fins.add(f); }
    return [{ u: 0.08, o: mouth }, { u: 0.2, o: lure }, { u: 0.86, o: tail }, { u: 0.4, o: fins }, { u: 0.14, o: eyes(k, 'bone', k.id(), 5, 2, 0, 1.9) }, { u: 0.12, o: eyes(k, 'alt', k.id(), 5.9, 2.3, 0.7, 1.1) }];
  },
};

export const figures: FigureDef[] = [
  robo('robosardine', SARDINE, 8, 1, 2.2),
  robo('robokoi', KOI, 12, 1, 4.4),
  robo('roboangler', ANGLER, 12, 1, 3.4, (_, i, n) => {
    const u = i / n;
    lure.rotation.x = 0.12 * wave(u, 1, 0.2); lure.rotation.z = 0.12 * wave(u, 1);
    glow.visible = i % 6 < 4; glow.scale.setScalar(1 + 0.25 * wave(u, 1));
    lamp.scale.setScalar(i % 6 < 4 ? 1.08 : 0.85);
    jaw.position.y = -4.6 - 0.7 * (0.5 + 0.5 * wave(u, 2));
  }),
];
