/** THE TRACKBALL CRAB: a colourist's grading panel that is a crab. A low steel shell carries lift, gamma and gain on its
 *  back (an ultramarine, a lime and a pink ball, each in a bone ring, each with a mark so its roll shows), two claws,
 *  eight short legs (lavender above the knee, bone below), two eye stalks with bright tips. It always faces you and scuttles sideways, as a crab does;
 *  its trick: claws up, the three balls float off its back, spin, and settle. */
import { Group, Mesh, Vector3, type BufferGeometry, type CanvasTexture, type Object3D } from 'three';
import { ballG, boxG, canvas2d, cylG, F, Rig, ringG, stretch, tex, type Kit } from '../../../src/works/list-machines';
import { RAMPS, type Ink } from '../../../src/works/machines';
import { TAU, type ClipDef, type FigureDef } from '../figures';

const FOOT_Y = -4.2;
/** at rest and in its trick it faces you square, the three balls side by side like a panel on a desk */
const FACE = Math.PI / 4;
const LEG_Z = [3.3, 1.1, -1.1, -3.3];
const BALL_X = [-4.3, 0, 4.3];

let shell: Object3D[] = [];          // everything that rides on the legs
let balls: Object3D[] = [];
let claws: Object3D[] = [];
let jaws: Object3D[] = [];
let tips: Object3D[] = [];
const arms: Mesh[] = [], thighs: Mesh[] = [], shins: Mesh[] = [];

function build(k: Kit): Rig {
  const r = new Rig('ballcrab');
  shell = []; balls = []; claws = []; jaws = []; tips = [];
  arms.length = 0; thighs.length = 0; shins.length = 0;
  // the panel: a dark deck with a row of bone keys at the front, three wells, two small lamps
  const [pc, pg] = canvas2d(14, 10);
  pg.fillStyle = '#5f63a8'; pg.fillRect(0, 0, 14, 10);
  pg.fillStyle = '#262074'; pg.fillRect(0, 3, 14, 1); pg.fillRect(0, 9, 14, 1);
  pg.fillStyle = '#EDEDE6'; for (let x = 1; x < 14; x += 2) pg.fillRect(x, 1, 1, 1);
  pg.fillStyle = '#0a0c2a'; for (const x of BALL_X) pg.fillRect(Math.round(x + 7) - 2, 4, 4, 4);
  pg.fillStyle = '#C8FF00'; pg.fillRect(12, 8, 1, 1);
  pg.fillStyle = '#FF2E63'; pg.fillRect(1, 8, 1, 1);
  // its front, the face it shows you: a dark grille for a mouth, bone knobs either side, two lamps
  const [fc, fg] = canvas2d(13, 3);
  fg.fillStyle = '#5f63a8'; fg.fillRect(0, 0, 13, 3);
  fg.fillStyle = '#EDEDE6'; for (const x of [1, 3, 9, 11]) fg.fillRect(x, 1, 1, 1);
  fg.fillStyle = '#151b55'; fg.fillRect(5, 1, 3, 1);
  fg.fillStyle = '#C8FF00'; fg.fillRect(5, 2, 1, 1);
  fg.fillStyle = '#FF2E63'; fg.fillRect(7, 2, 1, 1);
  shell.push(r.add(painted(k, boxG(13, 2.6, 9.6), 'steel', { [F.py]: tex(pc), [F.pz]: tex(fc) }), [0, 0.3, 0], [0, 0.4, 0]));
  shell.push(r.add(k.solid(boxG(14.2, 1.6, 10.6), 'body'), [0, -1.8, 0], [0, -0.5, 0]));
  // lift, gamma, gain: a ball in a bone ring each, a mark on each ball
  const inks: [Ink, Ink][] = [['fld', 'bone'], ['sgn', 'deep'], ['alt', 'bone']];
  BALL_X.forEach((x, j) => {
    shell.push(r.add(k.solid(ringG(2.45, 0.55, 'y'), 'bone'), [x, 2.1, -0.6], [x * 0.12, 0.9, 0]));
    const g = new Group();
    const id = k.id(); // the mark shares the ball's number, so no ink line rings it: it reads as a spot painted on the ball
    g.add(k.solid(ballG(2.05), inks[j][0], id));
    const mark = k.solid(boxG(1.2, 1.2, 1.2), inks[j][1], id);
    mark.position.set(0, 1.05, 1.3);
    g.add(mark);
    balls.push(r.add(g, [x, 3.4, -0.6], [x * 0.12, 2, 0]));
    shell.push(balls[j]);
  });
  // two claws: a palm, a fixed jaw and a jaw that opens
  for (const s of [-1, 1]) {
    const c = new Group();
    c.add(k.solid(boxG(3.6, 3, 3.4), 'glass'));
    const low = k.solid(boxG(1.7, 1.1, 3.4), 'bone');
    low.position.set(-s * 0.4, -0.7, 2.9);
    c.add(low);
    const pivot = new Group();
    pivot.position.set(-s * 0.4, 0.6, 1.5);
    const up = k.solid(boxG(1.7, 1.1, 3.4), 'bone');
    up.position.set(0, 0.2, 1.5);
    pivot.add(up);
    c.add(pivot);
    jaws.push(pivot);
    c.userData.yaw = s * 0.55;
    claws.push(r.add(c, [s * 7.6, 1.2, 5.6], [s * 1, 0.2, 1.2]));
    const a = k.solid(cylG(0.6, 1, 'y', 5), 'glass');
    r.group.add(a);
    arms.push(a);
  }
  // the eyes on their stalks
  for (const s of [-1, 1]) {
    shell.push(r.add(k.solid(cylG(0.5, 4.6, 'y', 5), 'glass'), [s * 6.6, 3.6, 3.4], [s * 1, 1.2, 1]));
    const t = r.add(k.solid(ballG(1.2), 'bone'), [s * 6.6, 6.5, 3.4], [s * 1, 2.4, 1]);
    tips.push(t); shell.push(t);
  }
  // eight legs, two bone segments each, placed every frame
  for (let j = 0; j < 8; j++) {
    const t = k.solid(cylG(0.55, 1, 'y', 5), 'glass'), sh = k.solid(cylG(0.5, 1, 'y', 5), 'bone');
    r.group.add(t, sh);
    thighs.push(t); shins.push(sh);
  }
  return r;
}

/** a box in one ink with any of its faces painted ('+x' ... '-z' in BoxGeometry's order, as F names them) */
function painted(k: Kit, g: BufferGeometry, ink: Ink, faces: Record<number, CanvasTexture>): Mesh {
  const id = k.id(), plain = k.ink(ink, id);
  return new Mesh(g, [0, 1, 2, 3, 4, 5].map((f) => (faces[f] ? k.mat(RAMPS[ink], id, { map: faces[f] }) : plain)));
}

const smooth = (x: number): number => { const c = Math.min(1, Math.max(0, x)); return c * c * (3 - 2 * c); };
const plateau = (t: number, up: number, down: number): number => (t < up ? smooth(t / up) : t > 1 - down ? smooth((1 - t) / down) : 1);

const ride = (dx: number, dy: number): void => { for (const o of [...shell, ...claws]) { o.position.x += dx; o.position.y += dy; } };
/** the jaws open (0 shut, 1 wide) */
const pinch = (o: number): void => { jaws.forEach((j) => { j.rotation.x = -0.75 * o; }); };

/** the legs and the arms, from where the shell stands now; `step(side, q)` gives a foot's sideways offset and lift */
const legs = (step: (side: number, q: number) => [number, number]): void => {
  const sx = shell[1].position.x, sy = shell[1].position.y + 1.8;
  for (let j = 0; j < 8; j++) {
    const side = j < 4 ? -1 : 1, q = j % 4, z = LEG_Z[q];
    const [dx, lift] = step(side, q);
    const hip = new Vector3(sx + side * 6.2, sy - 1, z);
    const foot = new Vector3(side * 11.4 + dx, FOOT_Y + lift, z * 1.25);
    const knee = hip.clone().lerp(foot, 0.6).add(new Vector3(side * 0.2, 3.4, 0));
    stretch(thighs[j], hip, knee);
    stretch(shins[j], knee, foot);
  }
  claws.forEach((c, n) => {
    const s = n ? 1 : -1;
    stretch(arms[n], new Vector3(sx + s * 6, sy - 0.8, 3.4), new Vector3(c.position.x - s * 0.6, c.position.y - 0.4, c.position.z - 1));
  });
};
const still = (): [number, number] => [0, 0];

/** the scuttle: a sideways run toward its own +x (`dir` 1) or -x (-1); the legs ripple, two quick steps a clip */
const scuttle = (turn: number, dir: number): ClipDef => ({
  frames: 8,
  pose: () => ({ open: 0.12, turn }),
  apply: (i, n) => {
    ride(0, 0.35 * Math.cos((i / n) * TAU * 4));
    pinch(0.25 + 0.25 * Math.sin((i / n) * TAU * 2));
    tips.forEach((t, m) => { t.position.y += 0.4 * Math.sin((i / n) * TAU * 2 + m * Math.PI); });
    balls.forEach((b, m) => { b.rotation.z = -dir * (i / n) * TAU * (m === 1 ? 2 : 1); });
    legs((side, q) => {
      const p = ((i / n) * 2 + q / 4 + (side > 0 ? 0.125 : 0)) % 1, A = 1.3;
      if (p < 0.5) { const s = p * 2; return [dir * (-A + 2 * A * smooth(s)), Math.sin(Math.PI * s) * 1.8]; }
      return [dir * (A - 2 * A * (p - 0.5) * 2), 0];
    });
  },
});

export const figure: FigureDef = {
  name: 'ballcrab', scale: 1.5, ground: FOOT_Y, build,
  rest: () => {
    balls.forEach((b) => b.rotation.set(0, 0, 0));
    claws.forEach((c) => c.rotation.set(0, c.userData.yaw as number, 0));
    pinch(0);
  },
  clips: {
    // the balls roll (lift one way, gamma the other, gain twice), the claws open and close, the eyes bob
    idle: {
      frames: 24,
      pose: (i, n) => ({ open: 0.1 + 0.18 * (0.5 - 0.5 * Math.cos((i / n) * TAU)), turn: FACE }),
      apply: (i, n) => {
        const t = i / n;
        ride(0, 0.4 * Math.sin(t * TAU * 2));
        balls[0].rotation.x = t * TAU;
        balls[1].rotation.z = -t * TAU;
        balls[2].rotation.x = -t * TAU * 2;
        pinch(0.5 - 0.5 * Math.cos(t * TAU * 2));
        tips.forEach((tp, m) => { tp.position.y += 0.6 * Math.sin(t * TAU * 2 + m * 1.4); });
        legs(still);
      },
    },
    // it always faces you (turn 0 or a quarter turn) and runs sideways along its own x: +1 toward its +x, -1 toward its -x
    'move.sw': scuttle(Math.PI / 2, -1),
    'move.se': scuttle(0, 1),
    'move.ne': scuttle(Math.PI / 2, 1),
    'move.nw': scuttle(0, -1),
    // the trick: claws up and wide, the three balls float off its back one after another, spin, settle
    act: {
      frames: 12,
      pose: (i, n) => ({ open: 0.12 + 0.12 * plateau(i / n, 0.3, 0.4), turn: FACE }),
      apply: (i, n) => {
        const t = i / n, e = plateau(t, 0.3, 0.4);
        ride(0, -0.6 * e);
        claws.forEach((c) => { c.rotation.x = -0.9 * e; c.position.y += 2.6 * e; });
        pinch(e);
        balls.forEach((b, m) => {
          const f = plateau(Math.min(1, Math.max(0, (t - m * 0.06) / 0.82)), 0.35, 0.45);
          b.position.y += 5.5 * f;
          b.rotation.y = smooth(t) * TAU;
          b.rotation.x = smooth(t) * TAU * (m === 1 ? -1 : 1);
        });
        tips.forEach((tp) => { tp.position.y += 0.8 * e; });
        legs(still);
      },
    },
  },
};
