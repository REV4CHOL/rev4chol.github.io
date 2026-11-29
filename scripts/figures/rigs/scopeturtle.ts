/** THE SCOPE TURTLE: a turtle whose shell is a waveform monitor. A boxy stepped steel shell with knobs on its front
 *  panel and a screen on its back where a lime trace runs, stubby lavender legs and head with small bone eyes, a short
 *  cable and plug for a tail. Slow and dignified. Its trick: it pulls in its head and legs, settles its shell to the
 *  ground, the screen shows the site's colour bars, then it comes out again. */
import type { Object3D } from 'three';
import { CatmullRomCurve3, TubeGeometry, Vector3 } from 'three';
import { boxG, canvas2d, cylG, F, paintNoSignal, Rig, tex, type Kit } from '../../../src/works/list-machines';
import { TAU, type ClipDef, type FigureDef } from '../figures';

const FOOT_Y = -5.1;
const SW = 8, SH = 8;            // the screen's canvas: x across the shell, rows from its front (top row) to its back
const LEGS: [number, number][] = [[-1, 1], [1, 1], [-1, -1], [1, -1]]; // (x side, z side): front left, front right, back left, back right

let shell: Object3D[] = [];         // shell, plastron, dome, screen, tail: what settles
let head: Object3D;
let neck: Object3D;
let legs: Object3D[] = [];
let tail: Object3D[] = [];
let screenG: CanvasRenderingContext2D;
let screenT: ReturnType<typeof tex>;
let faceG: CanvasRenderingContext2D;
let faceT: ReturnType<typeof tex>;

/** the waveform at `ph` (radians, so any whole number of turns closes a clip): a luma cloud a column, a brighter sweep */
/** one slow wave: neighbouring columns differ by a row at most */
const traceRow = (x: number, ph: number): number => Math.max(0, Math.min(SH - 2, Math.round(3.5 - 2.5 * Math.sin(x * 0.45 + ph))));

function paintScope(ph: number, sweep: number): void {
  const g = screenG;
  g.fillStyle = '#0a0c2a'; g.fillRect(0, 0, SW, SH);
  g.fillStyle = '#151b55';
  g.fillRect(0, 2, SW, 1); g.fillRect(0, 5, SW, 1);
  for (let x = 0; x < SW; x++) {
    const y = traceRow(x, ph), was = x ? traceRow(x - 1, ph) : y;
    g.fillStyle = '#4f6600'; g.fillRect(x, y + 1, 1, 1);
    g.fillStyle = x === sweep ? '#EDEDE6' : '#C8FF00';
    g.fillRect(x, Math.min(y, was), 1, Math.abs(y - was) + 1); // joined to its neighbour: one unbroken trace
  }
  screenT.needsUpdate = true;
}
/** the site's calibration bars (paintNoSignal's colours), turned a quarter so they stack from the screen's front to its
 *  back, each bar running side to side; the last two are the void and nearly the void: the screen's own black */
const paintBars = (): void => {
  const [bc, bg] = canvas2d(SH, SW);
  paintNoSignal(bg, 0, 0, SH, SW);
  for (let x = 0; x < SW; x++) for (let y = 0; y < SH; y++) screenG.drawImage(bc, y, x, 1, 1, x, y, 1, 1);
  screenT.needsUpdate = true;
};

/** the face: lavender, two small bone eyes (or shut: a dark line), a dark beak line */
function paintFace(open: boolean, look: number): void {
  const g = faceG;
  g.fillStyle = '#8a73e6'; g.fillRect(0, 0, 8, 7);
  g.fillStyle = '#5c4d9e'; g.fillRect(0, 6, 8, 1); g.fillRect(3, 5, 2, 1);
  for (const x of [1, 5]) {
    if (open) { g.fillStyle = '#EDEDE6'; g.fillRect(x, 1, 2, 3); g.fillStyle = '#0a0c2a'; g.fillRect(x + (look > 0.3 ? 1 : 0), 2, 1, 2); }
    else { g.fillStyle = '#262074'; g.fillRect(x, 3, 2, 1); }
  }
  faceT.needsUpdate = true;
}

function build(k: Kit): Rig {
  const r = new Rig('scopeturtle');
  shell = []; legs = []; tail = [];
  // the shell: a steel case with a knob panel at its front, a stepped dome, the screen on top
  const [fc, fg] = canvas2d(13, 4);
  fg.fillStyle = '#5f63a8'; fg.fillRect(0, 0, 13, 4);
  fg.fillStyle = '#262074'; fg.fillRect(0, 3, 13, 1);
  fg.fillStyle = '#EDEDE6'; for (const x of [1, 3, 9, 11]) fg.fillRect(x, 1, 1, 1);
  fg.fillStyle = '#FF2E63'; fg.fillRect(6, 1, 1, 1);
  shell.push(r.add(k.skinned(boxG(13, 3.6, 14), 'steel', F.pz, { map: tex(fc) }), [0, 0, 0], [0, 0, 0]));
  shell.push(r.add(k.solid(boxG(12, 1.2, 13), 'body'), [0, -2.5, 0], [0, -1, 0]));
  shell.push(r.add(k.solid(boxG(11, 2, 12), 'steel'), [0, 2.85, -0.2], [0, 2.2, 0]));
  const [sc, sg] = canvas2d(SW, SH);
  screenG = sg; screenT = tex(sc);
  paintScope(0, -1);
  shell.push(r.add(k.skinned(boxG(8.6, 0.8, 9.2), 'rubber', F.py, { map: screenT }), [0, 4.25, -0.2], [0, 4.2, 0]));
  // the head on a short neck
  const [hc, hg] = canvas2d(8, 7);
  faceG = hg; faceT = tex(hc);
  paintFace(true, 0);
  neck = r.add(k.solid(cylG(1.3, 3, 'z', 8), 'glass'), [0, -0.9, 8], [0, 0, 2]);
  head = r.add(k.skinned(boxG(4.8, 4.2, 4.2), 'glass', F.pz, { map: faceT }), [0, -0.2, 10.8], [0, 0.6, 4]);
  // four stubby legs
  for (const [sx, sz] of LEGS) legs.push(r.add(k.solid(cylG(1.6, 3.4, 'y', 8), 'glass'), [sx * 5.2, -3.4, sz * 4.8], [sx * 2.4, 0, sz * 2]));
  // the tail: a short cable and its plug, two lime pins
  const cable = new CatmullRomCurve3([new Vector3(0, -1, -6.8), new Vector3(1.2, -1.4, -8.8), new Vector3(-0.4, -2.4, -10.6), new Vector3(0.6, -3, -12)]);
  tail.push(r.add(k.solid(new TubeGeometry(cable, 12, 0.6, 4, false), 'rubber'), [0, 0, 0], [0, 0, -1]));
  tail.push(r.add(k.solid(boxG(2, 1.6, 2.2), 'bone'), [0.6, -3.1, -13.1], [0, -0.3, -2]));
  for (const s of [-1, 1]) tail.push(r.add(k.solid(boxG(0.6, 0.6, 1.2), 'sgn'), [0.6 + s * 0.5, -3.1, -14.7], [0, -0.3, -2.4]));
  shell.push(...tail);
  return r;
}

const smooth = (x: number): number => { const c = Math.min(1, Math.max(0, x)); return c * c * (3 - 2 * c); };
const plateau = (t: number, up: number, down: number): number => (t < up ? smooth(t / up) : t > 1 - down ? smooth((1 - t) / down) : 1);
const sweepAt = (t: number, laps: number): number => Math.floor(t * laps * SW) % SW;

/** the body (shell, head, neck) moved together */
const ride = (dy: number, dz = 0): void => { for (const o of [...shell, head, neck]) { o.position.y += dy; o.position.z += dz; } };

/** the slow walk: diagonal pairs, each foot lifts and reaches forward, then pushes back under the shell */
const walk = (turn: number): ClipDef => ({
  frames: 12,
  pose: () => ({ open: 0.14, turn }),
  apply: (i, n) => {
    const t = i / n, A = 1.5;
    legs.forEach((leg, j) => {
      const [sx, sz] = LEGS[j];
      const p = (t + (sx * sz > 0 ? 0 : 0.5)) % 1;
      if (p < 0.5) { const s = p * 2; leg.position.z += -A + 2 * A * smooth(s); leg.position.y += Math.sin(Math.PI * s) * 1.6; }
      else leg.position.z += A - 2 * A * (p - 0.5) * 2;
    });
    ride(0.35 * Math.cos(t * TAU * 2));
    head.position.z += 0.5 * Math.sin(t * TAU * 2);
    neck.position.z += 0.25 * Math.sin(t * TAU * 2);
    paintScope(t * TAU, sweepAt(t, 1));
    paintFace(i % 12 !== 6, 0);
  },
});

export const figure: FigureDef = {
  name: 'scopeturtle', scale: 1.75, ground: FOOT_Y, build,
  rest: () => { head.rotation.set(0, 0, 0); },
  clips: {
    // the waveform runs, the head looks about, it blinks
    idle: {
      frames: 24,
      pose: (i, n) => ({ open: 0.08 + 0.3 * (0.5 - 0.5 * Math.cos((i / n) * TAU)) }),
      apply: (i, n) => {
        const t = i / n, look = Math.sin(t * TAU);
        head.rotation.y = 0.5 * look;
        head.position.x += 0.6 * look;
        head.position.y += 0.4 * Math.sin(t * TAU * 2);
        ride(0.3 * Math.sin(t * TAU * 2));
        paintScope(t * TAU * 2, sweepAt(t, 2));
        paintFace(!(i === 15 || i === 16), look);
      },
    },
    'move.sw': walk(0),
    'move.se': walk(Math.PI / 2),
    'move.ne': walk(Math.PI),
    'move.nw': walk(-Math.PI / 2),
    // the trick: head and legs in, the shell settles, the screen shows the colour bars, then out again
    act: {
      frames: 16,
      pose: (i, n) => ({ open: 0.1 + 0.1 * plateau(i / n, 0.3, 0.3) }),
      apply: (i, n) => {
        const t = i / n, e = plateau(t, 0.3, 0.3);
        head.position.z -= 7 * e; neck.position.z -= 5.5 * e;
        legs.forEach((leg, j) => {
          const [sx, sz] = LEGS[j];
          leg.position.x -= sx * 1.8 * e; leg.position.z -= sz * 1.6 * e; leg.position.y += 1.2 * e;
        });
        tail.forEach((o) => { o.position.z += 2 * e; });
        ride(-1.9 * e);
        if (e > 0.97) paintBars(); else paintScope(t * TAU, sweepAt(t, 1));
        paintFace(e < 0.5, 0);
      },
    },
  },
};
