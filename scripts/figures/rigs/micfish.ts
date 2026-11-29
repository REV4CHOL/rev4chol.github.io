/** THE MIC ANGLERFISH: a deep-sea anglerfish whose lure is a boom microphone in its fluffy windshield. A round heavy
 *  ultramarine body, a big underslung steel jaw with bone teeth, one large pale eye with a pink pupil each side,
 *  steel fins and tail, and from its forehead a bent bone boom carrying the furry mic (wool) with a little lime record
 *  light beside it. It swims the dark floor as if it were the deep sea. Its trick: the snap. */
import { CatmullRomCurve3, Group, Mesh, TubeGeometry, Vector3, type Object3D } from 'three';
import { ballG, boxG, cylG, Rig, type Kit } from '../../../src/works/list-machines';
import { swing, TAU, type ClipDef, type FigureDef } from '../figures';

let jaw: Group | null = null;
let tail: Group | null = null;
let lure: Group | null = null;
let fins: Object3D[] = [];
let lamp: Mesh | null = null;
let flare: Mesh | null = null;
let gullet: Mesh | null = null;
/** the mouth always hangs a little open, as an anglerfish's does */
const GAPE = 0.2;

function build(k: Kit): Rig {
  const r = new Rig('micfish');
  fins = [];
  // the body: a heavy round ball, a little long, with a ridge of steel along its back
  const b = k.solid(ballG(8.5), 'body');
  b.scale.set(0.95, 0.9, 1.08);
  r.add(b, [0, 0, 0]);
  // the eyes, one each side: bone, a pink pupil looking forward
  for (const s of [-1, 1]) {
    r.add(k.solid(ballG(2.9), 'bone'), [s * 7.4, 1.6, 3.2], [s * 1.6, 0.4, 0.4]);
    r.add(k.solid(ballG(1.35), 'alt'), [s * 9.4, 1.7, 4.2], [s * 2.2, 0.4, 0.6]);
  }
  // the upper fangs, down from the lip, uneven
  [[-4.6, 2.2], [-1.6, 3], [1.6, 2.6], [4.6, 2]].forEach(([x, h], j) => {
    r.add(k.solid(boxG(1.2, h, 1.2), 'bone'), [x, -2.4 - h / 2, 7.6 - Math.abs(x) * 0.25], [0, -0.3, 0.8 + j * 0.05]);
  });
  // the jaw: hinged under the cheeks, a wide steel scoop jutting past the face, its fangs standing up from the lip,
  // the pink gullet inside
  const jw = new Group();
  jaw = jw;
  r.add(jw, [0, -4.4, -2], [0, -1.6, 0.6]);
  const scoop = k.solid(boxG(15, 3.2, 14.5), 'steel');
  scoop.position.set(0, -1.6, 8);
  jaw.add(scoop);
  gullet = k.solid(boxG(10.5, 1, 9), 'alt');
  gullet.position.set(0, 0.3, 8);
  jaw.add(gullet);
  [[-6, 2.4], [-3.4, 3.6], [-0.6, 2], [2.2, 3.8], [5, 2.6], [6.6, 1.8]].forEach(([x, h]) => {
    const t = k.solid(boxG(1.3, h, 1.3), 'bone');
    t.position.set(x, h / 2, 14.4 - Math.abs(x) * 0.35);
    jw.add(t);
  });
  // the fins, steel: two at the sides, one on the back
  for (const s of [-1, 1]) {
    const f = k.solid(boxG(0.9, 4.5, 5.5), 'steel');
    f.rotation.z = s * 0.5;
    fins.push(r.add(f, [s * 9, -3, -2], [s * 2, -1, 0]));
  }
  const dorsal = k.solid(boxG(1, 4.2, 7), 'steel');
  dorsal.rotation.x = -0.35;
  fins.push(r.add(dorsal, [0, 8.3, -4.2], [0, 2, -0.6]));
  // the tail: a stalk and a forked steel fan, swinging from the body's back
  tail = new Group();
  r.add(tail, [0, 0.5, -8.6], [0, 0, -2.2]);
  const stalk = k.solid(cylG(2.2, 4, 'z', 8), 'body');
  stalk.position.set(0, 0, -1.6);
  tail.add(stalk);
  for (const s of [-1, 1]) {
    const lobe = k.solid(boxG(1, 6.5, 4.6), 'steel');
    lobe.position.set(0, s * 3, -5.6);
    lobe.rotation.x = s * 0.55;
    tail.add(lobe);
  }
  // the lure: a bent bone boom from the forehead, the furry mic hung from its end, the record light beside it
  lure = new Group();
  r.add(lure, [0, 7.4, 3.4], [0, 2.6, 0.6]);
  const boom = new CatmullRomCurve3([new Vector3(0, 0, 0), new Vector3(0, 6, 2.5), new Vector3(0, 9, 9), new Vector3(0, 6.8, 14.6)]);
  lure.add(k.solid(new TubeGeometry(boom, 18, 0.7, 5, false), 'bone'));
  const mic = new Group();
  mic.position.set(0, 4.4, 16.2);
  lure.add(mic);
  for (const [x, y, z, rad] of [[0, 0, -2.6, 2.6], [0, 0.3, 0.2, 3.1], [0, -0.1, 3, 2.6], [0, 2, 0.8, 2], [0, -2, 0, 2.1], [1.6, 0.4, 1.4, 1.8]] as const) {
    const puff = k.solid(ballG(rad), 'wool');
    puff.position.set(x, y, z);
    mic.add(puff);
  }
  lamp = k.solid(ballG(1.3), 'sgn');
  lamp.position.set(2.2, -1.4, 18.4);
  lure.add(lamp);
  flare = k.beam(ballG(2.3), '#C8FF00', 0.4);
  flare.position.copy(lamp.position);
  lure.add(flare);
  return r;
}

interface Swim { tail: number; jaw: number; bob: number; light: boolean; flare: number; fin: number }
function act(s: Swim): void {
  if (tail) tail.rotation.y = s.tail;
  if (jaw) jaw.rotation.x = s.jaw;
  
  if (lure) { lure.rotation.x = s.bob; }
  if (lamp) lamp.visible = s.light;
  if (flare) { flare.visible = s.light; flare.scale.setScalar(s.flare); }
  fins.forEach((f, j) => { if (j < 2) f.rotation.x = s.fin * (j ? 1 : -1); });
}

const idle: ClipDef = {
  frames: 24,
  pose: (i, n) => ({ open: 0.14 + 0.12 * (0.5 - 0.5 * Math.cos((i / n) * TAU)), turn: swing(i, n, 1) * 0.08, rise: Math.round(1 - Math.cos((i / n) * TAU)) }),
  apply: (i, n) => act({
    tail: swing(i, n, 2) * 0.35,
    jaw: GAPE + 0.1 * (0.5 - 0.5 * Math.cos((i / n) * TAU * 2)),
    bob: swing(i, n, 1) * 0.12,
    light: i % 12 < 8,
    flare: 1,
    fin: swing(i, n, 2) * 0.4,
  }),
};
const swim = (turn: number): ClipDef => ({
  frames: 8,
  pose: (i, n) => ({ open: 0.18, turn: turn + swing(i, n, 2) * 0.1, rise: Math.round(1 - Math.cos((i / n) * TAU)) }),
  apply: (i, n) => act({
    tail: swing(i, n, 2) * 0.6,
    jaw: GAPE,
    bob: -0.12 + swing(i, n, 1) * 0.08,
    light: true,
    flare: 1,
    fin: swing(i, n, 2) * 0.6,
  }),
});
/** the snap: the jaw drops wide, holds, snaps shut; the lure flares as it shuts */
const snapAt = (i: number): number => [0.2, 0.32, 0.55, 0.8, 0.98, 1.05, 1.05, 1.0, 0, 0, 0.06, 0.12, 0.16, 0.18, 0.2, 0.2][i];
const actClip: ClipDef = {
  frames: 16,
  pose: (i) => ({ open: i === 8 || i === 9 ? 0.4 : 0.16 + snapAt(i) * 0.08, rise: [0, 0, 1, 1, 2, 2, 2, 2, 0, 0, 1, 1, 1, 0, 0, 0][i] }),
  apply: (i, n) => act({
    tail: i >= 8 && i < 12 ? swing(i - 8, 4, 1) * 0.5 : 0,
    jaw: snapAt(i),
    bob: i < 8 ? -0.18 * (i / 7) : i < 12 ? 0.25 * swing(i - 8, 4, 1) : 0,
    light: true,
    flare: i >= 8 && i < 12 ? 2.4 - (i - 8) * 0.4 : 1,
    fin: swing(i, n, 2) * 0.3,
  }),
};

export const figure: FigureDef = {
  name: 'micfish', scale: 1.9, ground: -27, build,
  rest: () => act({ tail: 0, jaw: GAPE, bob: 0, light: true, flare: 1, fin: 0 }),
  clips: { idle, 'move.sw': swim(0), 'move.se': swim(Math.PI / 2), 'move.ne': swim(Math.PI), 'move.nw': swim(-Math.PI / 2), act: actClip },
};
