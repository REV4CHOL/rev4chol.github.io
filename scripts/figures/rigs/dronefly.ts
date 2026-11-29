/** THE DRONE DRAGONFLY: the camera drone as an insect. An ultramarine thorax, four rotor-wings in two pairs (each a
 *  thin disc of dithered light round a bone blade, so it reads as a blur), a long segmented steel tail boom with a
 *  bone tip, bone landing legs, and for a head a gimbal camera: a glass lens and a pink REC dot. It hovers, it darts,
 *  and for its trick it rolls right round and flashes its lens. */
import { Group, Mesh, type Object3D, type ShaderMaterial } from 'three';
import { ballG, boxG, cylG, Rig, type Kit } from '../../../src/works/list-machines';
import { breathe, swing, TAU, type ClipDef, type FigureDef } from '../figures';

let roll: Group | null = null;
let gimbal: Object3D | null = null;
let rec: Mesh | null = null;
let flash: Object3D[] = [];
let discs: ShaderMaterial[] = [];
let blades: Object3D[] = [];
let tail: Object3D[] = [];

function build(k: Kit): Rig {
  const r = new Rig('dronefly');
  flash = []; discs = []; blades = []; tail = [];
  roll = new Group();
  r.group.add(roll);
  // the thorax, and a steel cap on it where the arms meet
  r.add(k.solid(boxG(4, 3, 6), 'body'), [0, 0, 0], [0, 0, 0], roll);
  r.add(k.solid(boxG(2.8, 1, 4), 'steel'), [0, 2.1, 0], [0, 1, 0], roll);
  // the head: a gimbal camera hung at the front
  gimbal = new Group();
  r.add(gimbal, [0, -0.3, 4.2], [0, -0.3, 1.8], roll);
  r.add(k.solid(boxG(1.2, 1.2, 1.2), 'steel'), [0, 0.6, 0], [0, 0.3, 0], gimbal);
  r.add(k.solid(boxG(3.6, 3, 3), 'steel'), [0, -1.2, 1.2], [0, -0.4, 0.4], gimbal);
  r.add(k.solid(cylG(1.3, 1.6, 'z', 10), 'glass'), [0, -1.2, 3.4], [0, -0.4, 1.2], gimbal);
  rec = k.solid(boxG(1.1, 1.1, 1.1), 'alt');
  r.add(rec, [1.2, 0.7, 1.8], [0.4, 0.6, 0.4], gimbal);
  for (const g of [ballG(1.5), boxG(0.7, 5, 0.7), boxG(5, 0.7, 0.7)]) flash.push(r.add(k.beam(g, '#EDEDE6', 0.95), [0, -1.2, 5.2], [0, -0.4, 1.6], gimbal));
  // the tail boom: six segments, steel and ultramarine by turns, a bone tip
  for (let j = 0; j < 6; j++) {
    const z = -3.8 - j * 2.3;
    tail.push(r.add(k.solid(boxG(1.5 - j * 0.08, 1.5 - j * 0.08, 1.9), j % 2 ? 'body' : 'steel'), [0, 0.2 + j * 0.15, z], [0, 0, -0.5 - j * 0.5], roll));
  }
  tail.push(r.add(k.solid(boxG(1.2, 2.2, 1.2), 'bone'), [0, 1.4, -18.2], [0, 0.4, -3.6], roll));
  // the rotor-wings: arm, hub, a long blurred disc (a dragonfly's wing), a steel blade spinning inside it
  for (const s of [-1, 1]) for (const zz of [1.7, -1.7]) {
    r.add(k.solid(boxG(3.6, 0.7, 0.7), 'steel'), [s * 3.6, 1.6, zz], [s * 0.8, 0.5, 0], roll);
    r.add(k.solid(cylG(0.6, 1, 'y', 6), 'bone'), [s * 6.4, 1.9, zz * 1.4], [s * 1.6, 0.8, zz * 0.4], roll);
    const d = k.beam(cylG(3, 0.25, 'y', 16), '#B79CFF', 0.5);
    d.scale.set(1.6, 1, 0.62);
    discs.push(d.material as ShaderMaterial);
    r.add(d, [s * 6.4, 2.5, zz * 1.4], [s * 1.6, 0.9, zz * 0.4], roll);
    blades.push(r.add(k.solid(boxG(5.6, 0.5, 0.7), 'steel'), [s * 6.4, 2.6, zz * 1.4], [s * 1.6, 1, zz * 0.4], roll));
  }
  // the landing legs
  for (const s of [-1, 1]) for (const zz of [1.4, -1.4]) {
    const l = k.solid(cylG(0.4, 2.8, 'y', 4), 'bone');
    l.rotation.z = s * 0.35;
    r.add(l, [s * 1.9, -2.6, zz], [s * 0.4, -0.9, 0], roll);
  }
  return r;
}

/** the rotors at frame f: each blade on by an eighth of a turn, the disc's dither by turns denser and thinner */
const spin = (f: number): void => {
  blades.forEach((b, j) => { b.rotation.y = (f + j * 2) * (Math.PI / 4) * (j % 2 ? -1 : 1); });
  discs.forEach((m, j) => { m.uniforms.uKeep.value = (f + j) % 2 ? 0.3 : 0.55; });
};
/** the tail's wave, a pixel or so a segment */
const sway = (i: number, n: number, amp: number): void => {
  tail.forEach((t, j) => { t.position.x += swing(i - j * 0.6, n, 1) * amp * (j / tail.length); });
};

const dart = (turn: number): ClipDef => ({
  frames: 8,
  pose: (i, n) => ({ open: 0.22, turn, rise: Math.round(1 + swing(i + 0.25, n, 1)) }),
  apply: (i, n) => {
    spin(i);
    if (roll) { roll.rotation.x = 0.32; roll.rotation.z = swing(i + 0.25, n, 1) * 0.08; }
    if (gimbal) gimbal.rotation.x = -0.3;
    tail.forEach((t, j) => { t.position.y += j * 0.12; });
    sway(i, n, 0.6);
    if (rec) rec.visible = i % 4 < 2;
  },
});

export const figure: FigureDef = {
  name: 'dronefly', scale: 1.5, ground: -10, build,
  rest: () => {
    if (roll) roll.rotation.set(0, 0, 0);
    if (gimbal) gimbal.rotation.set(0, 0, 0);
    if (rec) rec.visible = true;
    flash.forEach((f) => { f.visible = false; });
    blades.forEach((b) => { b.rotation.set(0, 0, 0); });
    discs.forEach((m) => { m.uniforms.uKeep.value = 0.45; });
  },
  clips: {
    // hovering: a slow bob, the rotors spinning, the gimbal eye panning left and right, the REC dot blinking
    idle: {
      frames: 12,
      pose: (i, n) => ({ open: breathe(i, n, 0.1, 0.35), rise: Math.round(1 - swing(i + 0.25, n, 1)) }),
      apply: (i, n) => {
        spin(i);
        if (gimbal) gimbal.rotation.y = swing(i, n, 1) * 0.6;
        if (roll) roll.rotation.z = swing(i, n, 1) * 0.06;
        sway(i, n, 1);
        if (rec) rec.visible = i % 6 < 3;
      },
    },
    'move.sw': dart(0),
    'move.se': dart(Math.PI / 2),
    'move.ne': dart(Math.PI),
    'move.nw': dart(-Math.PI / 2),
    // the trick: a roll right round its long axis, and at the top of it the lens flashes
    act: {
      frames: 12,
      pose: (i, n) => ({ open: breathe(i, n, 0.1, 0.4), rise: Math.round(1 - swing(i + 0.25, 12, 1)) + [0, 1, 2, 3, 3, 3, 3, 3, 2, 1, 0, 0][i] }),
      apply: (i) => {
        spin(i);
        const t = Math.min(1, Math.max(0, (i - 1) / 9));
        if (roll) roll.rotation.z = TAU * (t * t * (3 - 2 * t));
        flash.forEach((f, j) => { f.visible = i === 6 || (i === 7 && j === 0); });
        if (rec) rec.visible = true;
      },
    },
  },
};
