/** THE CHART MOTH: a moth of the grading suite. Its two wings are one colour-checker chart cut down the middle, each
 *  half a thin panel painted with the site's own palette in patches (the accents, the blues, a row of neutrals) in a
 *  bone frame. A fuzzy wool thorax, a lavender abdomen, two bone feelers, and its own tiny lime work light: the one
 *  moth that brings the light with it. On the floor it is drawn to a film that lights up. */
import { Group, Mesh, type Material, type Object3D } from 'three';
import { ballG, boxG, canvas2d, cylG, F, Rig, tex, type Kit } from '../../../src/works/list-machines';
import { RAMPS, type Ink } from '../../../src/works/machines';
import { swing, TAU, type ClipDef, type FigureDef } from '../figures';

/** the chart, three patches across and three deep, front row first, inner column first: each wing carries the
 *  same chart, mirrored, as a moth's wings mirror (the accents, then lavender, bone and steel, then the neutrals) */
const CHART = [
  ['#C8FF00', '#FF2E63', '#2418FF'],
  ['#B79CFF', '#EDEDE6', '#6a5cff'],
  ['#c4c4bc', '#8e8e9e', '#151b55'],
];

let pose: Group | null = null;
let wings: Object3D[] = [];
let feelers: Object3D[] = [];
let lamp: Mesh | null = null;

function painted(k: Kit, w: number, h: number, d: number, ink: Ink, faces: Partial<Record<number, HTMLCanvasElement>>): Mesh {
  const id = k.id();
  const plain = k.ink(ink, id);
  const mats: Material[] = [plain, plain, plain, plain, plain, plain];
  for (const [f, c] of Object.entries(faces)) if (c) mats[Number(f)] = k.mat(RAMPS[ink], id, { map: tex(c) });
  return new Mesh(boxG(w, h, d), mats);
}

/** one wing's chart seen from above: canvas left is the rig's -x, canvas top its back (-z); `outward` is +1 for the
 *  right wing (inner column at canvas left), -1 for the left */
function chart(outward: number): HTMLCanvasElement {
  const P = 3, N = 3, W = N * P + 2, H = N * P + 2;
  const [c, g] = canvas2d(W, H);
  g.fillStyle = '#EDEDE6'; g.fillRect(0, 0, W, H);
  for (let x = 0; x < N; x++) for (let r = 0; r < N; r++) {
    g.fillStyle = CHART[r][outward > 0 ? x : N - 1 - x];
    g.fillRect(1 + x * P, 1 + (N - 1 - r) * P, P, P);
  }
  return c;
}

function build(k: Kit): Rig {
  const r = new Rig('chartmoth');
  wings = []; feelers = [];
  pose = new Group();
  r.group.add(pose);
  // the body: a wool thorax with a collar puff, a two-ball abdomen, a steel head
  r.add(k.solid(ballG(2.5), 'wool'), [0, 0.2, 0.4], [0, 0.3, 0], pose);
  r.add(k.solid(ballG(1.6), 'wool'), [0, 1.4, 2.2], [0, 0.6, 0.8], pose);
  r.add(k.solid(ballG(1.9), 'glass'), [0, -0.5, -2.8], [0, -0.3, -1.2], pose);
  r.add(k.solid(ballG(1.4), 'glass'), [0, -0.9, -5.1], [0, -0.5, -2.4], pose);
  r.add(k.solid(ballG(1.5), 'steel'), [0, 0.6, 3.8], [0, 0.3, 1.6], pose);
  // its own work light, under the chin
  lamp = k.beam(ballG(0.8), '#C8FF00', 0.95);
  r.add(lamp, [0, -0.6, 5.2], [0, -0.3, 2.2], pose);
  // the feelers
  for (const s of [-1, 1]) {
    const f = k.solid(cylG(0.35, 3.8, 'y', 4), 'bone');
    f.rotation.set(0.75, 0, -s * 0.45);
    feelers.push(r.add(f, [s * 1.1, 2.4, 4.8], [s * 0.4, 1, 1.8], pose));
  }
  // the wings: the chart cut in two
  for (const s of [-1, 1]) {
    const w = new Group();
    r.add(w, [s * 2, 0.9, 0.2], [s * 2, 0.3, 0], pose);
    const half = chart(s);
    const m = painted(k, 6.4, 0.6, 6.4, 'bone', { [F.py]: half, [F.ny]: chart(-s) });
    m.position.set(s * 3.2, 0, -0.4);
    w.add(m);
    wings.push(w);
  }
  return r;
}

/** wings lifted by `a` radians (0 flat out) */
const lift = (a: number): void => { wings.forEach((w, j) => { w.rotation.z = (j ? 1 : -1) * a; }); };
/** the idle's wing angle: up to a high V and down to just below flat */
const beat = (i: number, n: number, beats: number): number => 0.45 + swing(i + 0.25, n, beats) * 0.75;
/** the body rises on each down-stroke: 0 to 2 px, its mean 1 in every clip */
const bob = (i: number, n: number, beats: number): number => Math.round(1 - swing(i + 0.25, n, beats));

const fly = (turn: number): ClipDef => ({
  frames: 8,
  pose: (i, n) => ({ open: 0.3, turn, rise: bob(i, n, 2) }),
  apply: (i, n) => {
    lift(beat(i, n, 2));
    if (pose) pose.rotation.x = 0.3;
    feelers.forEach((f) => { f.rotation.x = 0.35; });
  },
});

const IDLE = 12;
export const figure: FigureDef = {
  name: 'chartmoth', scale: 1.7, ground: -9, build,
  rest: () => {
    lift(0.45);
    if (pose) pose.rotation.set(0, 0, 0);
    if (lamp) lamp.visible = true;
    feelers.forEach((f) => { f.rotation.x = 0.75; });
  },
  clips: {
    // hovering: three beats of the wings, the body bobbing against them, the lamp flickering once
    idle: {
      frames: IDLE,
      pose: (i, n) => ({ open: 0.2 + 0.12 * (1 + swing(i, n, 1)), rise: bob(i, n, 3) }),
      apply: (i, n) => {
        lift(beat(i, n, 3));
        if (lamp) lamp.visible = i !== 7;
        feelers.forEach((f, j) => { f.rotation.x = 0.75 + swing(i, n, 1) * 0.2 * (j ? 1 : -1); });
      },
    },
    'move.sw': fly(0),
    'move.se': fly(Math.PI / 2),
    'move.ne': fly(Math.PI),
    'move.nw': fly(-Math.PI / 2),
    // the show: it lays its wings out flat to show the whole chart and turns right round, then beats again
    act: {
      frames: 12,
      pose: (i, n) => {
        const t = Math.min(1, Math.max(0, (i - 2) / 8));
        return { open: 0.2 + 0.12 * (1 + swing(i, n, 1)), turn: TAU * (t * t * (3 - 2 * t)), rise: i < 2 || i > 9 ? bob(i, IDLE, 3) : 1 };
      },
      apply: (i) => {
        const flat = [0, 0.6, 1, 1, 1, 1, 1, 1, 1, 1, 0.6, 0][i];
        lift(beat(i, IDLE, 3) * (1 - flat) - 0.08 * flat);
        if (pose) pose.rotation.x = -0.1 * flat;
      },
    },
  },
};
