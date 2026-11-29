/** THE CHIP BEETLE: an integrated circuit that walks. A steel package with its marking on top, three bone pins a side
 *  for legs, a lime status light on its back that blinks, two feelers. The smallest of the cast: they go about in
 *  numbers. */
import type { Mesh, Object3D } from 'three';
import { ballG, boxG, canvas2d, cylG, F, Rig, tex, type Kit } from '../../../src/works/list-machines';
import { breathe, hop, swing, TAU, type ClipDef, type FigureDef } from '../figures';

let legs: Object3D[] = [];
let feelers: Object3D[] = [];
let led: Mesh | null = null;

function build(k: Kit): Rig {
  const r = new Rig('beetle');
  legs = []; feelers = [];
  // the marking: two lines of type and pin 1's dot, as on any chip
  const [c, g] = canvas2d(7, 10);
  g.fillStyle = '#151b55'; g.fillRect(0, 0, 7, 10);
  g.fillStyle = '#EDEDE6'; g.fillRect(1, 2, 5, 1); g.fillRect(1, 4, 3, 1);
  g.fillStyle = '#C8FF00'; g.fillRect(5, 8, 1, 1);
  r.add(k.skinned(boxG(7, 3.4, 10), 'steel', F.py, { map: tex(c) }), [0, 0, 0]);
  for (const s of [-1, 1]) {
    for (const z of [-3.2, 0, 3.2]) legs.push(r.add(k.solid(boxG(2.6, 0.9, 0.9), 'bone'), [s * 4.6, -1.5, z], [s * 1.3, -0.5, z * 0.15]));
    const f = k.solid(cylG(0.4, 4.2, 'z', 4), 'bone');
    f.rotation.y = s * 0.45;
    feelers.push(r.add(f, [s * 1.7, 0.8, 6.8], [s * 0.5, 0.5, 1.4]));
    r.add(k.solid(boxG(1.1, 1.1, 0.7), 'alt'), [s * 1.9, 0.3, 5.2], [0, 0, 0.7]);
  }
  led = k.solid(ballG(1.4), 'sgn');
  r.add(led, [0, 2.7, -2.4], [0, 1.8, 0]);
  return r;
}

/** the six legs in two sets of three, a set up and forward while the other pushes */
const step = (i: number, n: number): void => {
  legs.forEach((leg, j) => {
    const a = (i / n + (j % 2 ? 0 : 0.5)) * TAU;
    leg.position.y += Math.sin(a) > 0 ? 0.9 : 0;
    leg.position.z += Math.cos(a) * 0.9;
  });
};
const walk = (turn: number): ClipDef => ({ frames: 6, pose: () => ({ open: 0.15, turn }), apply: step });

export const figure: FigureDef = {
  name: 'beetle', scale: 1.5, ground: -2.3, build,
  rest: () => { if (led) led.visible = true; feelers.forEach((f) => { f.rotation.x = 0; }); },
  clips: {
    idle: {
      frames: 16,
      pose: (i, n) => ({ open: breathe(i, n, 0.05, 0.4) }),
      apply: (i, n) => {
        if (led) led.visible = i % 8 < 5;
        feelers.forEach((f, j) => { f.rotation.x = swing(i, n, 2) * 0.35 * (j ? 1 : -1); });
      },
    },
    'move.sw': walk(0),
    'move.se': walk(Math.PI / 2),
    'move.ne': walk(Math.PI),
    'move.nw': walk(-Math.PI / 2),
    // the trick: it jumps and turns right round in the air, its light on
    act: {
      frames: 12,
      pose: (i, n) => ({ open: breathe(i, n, 0.1, 0.5), rise: hop(i, n, 7), turn: (i / n) * TAU }),
    },
  },
};
