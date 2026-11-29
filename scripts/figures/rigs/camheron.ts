/** THE CAMERA HERON: a studio film camera that wades on its tripod. An ultramarine body under the two round magazines
 *  of an old studio camera (the "mouse ears", their reels turning), a steel barrel with a lavender iris and an open
 *  matte box for a beak, a pink tally that blinks, the pan bar for a tail, on three long bone legs that bend at a knee
 *  and step one at a time. Its trick: it leans in, racks its lens out long, and a lime flash fires at the iris. */
import { Group, Mesh, Vector3, type Object3D } from 'three';
import { ballG, boxG, canvas2d, cylG, F, Rig, stretch, tex, type Kit } from '../../../src/works/list-machines';
import { TAU, type ClipDef, type FigureDef } from '../figures';

const HUB_Y = -7.6;           // the tripod's spider, under the head
const GROUND = -40;           // where the feet stand
const HIP_R = 2.4, FOOT_R = 10.5, BONE = 18.3;
const ANG = [0, TAU / 3, (2 * TAU) / 3]; // the three legs: one ahead (+z), two behind
const STRIDE = 5.5;           // half a step, rig units

let head: Object3D;
let fluid: Object3D;
let hub: Object3D;
let lens: Object3D[] = [];    // what racks out: barrel, ring, glass, the matte box's four flags
let barrel: Mesh;
let flash: Mesh;
let tally: Mesh;
let mags: Mesh[] = [];
const thighs: Mesh[] = [], shins: Mesh[] = [], knees: Mesh[] = [], feet: Mesh[] = [];

function build(k: Kit): Rig {
  const r = new Rig('camheron');
  lens = []; mags = [];
  thighs.length = 0; shins.length = 0; knees.length = 0; feet.length = 0;

  head = r.add(new Group(), [0, 0, 0], [0, 2, 0]);
  // the body, a door on its right side with two screws and a small counter
  const [dc, dg] = canvas2d(11, 7);
  dg.fillStyle = '#2418FF'; dg.fillRect(0, 0, 11, 7);
  dg.fillStyle = '#151b55'; dg.fillRect(2, 1, 7, 5);
  dg.fillStyle = '#EDEDE6'; dg.fillRect(1, 1, 1, 1); dg.fillRect(1, 5, 1, 1);
  dg.fillStyle = '#FF2E63'; dg.fillRect(3, 2, 3, 1);
  dg.fillStyle = '#5f63a8'; dg.fillRect(3, 4, 5, 1);
  r.add(k.skinned(boxG(7, 7, 11), 'body', F.px, { map: tex(dc) }), [0, 0, 0], [0, 0, 0], head);
  // the lens: a steel barrel, a bone focus ring, the glass with its iris
  barrel = k.solid(cylG(2.5, 5, 'z', 10), 'steel');
  lens.push(r.add(barrel, [0, -0.4, 8], [0, 0, 2.6], head));
  lens.push(r.add(k.solid(cylG(2.85, 1.1, 'z', 10), 'bone'), [0, -0.4, 8.6], [0, 0, 3.6], head));
  const [ic, ig] = canvas2d(8, 8);
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
    const d = Math.hypot(x + 0.5 - 4, y + 0.5 - 4);
    ig.fillStyle = d < 1.6 ? '#0a0c2a' : d < 2.6 ? '#5c4d9e' : d < 3.3 ? '#8a73e6' : '#B79CFF';
    ig.fillRect(x, y, 1, 1);
  }
  ig.fillStyle = '#EDEDE6'; ig.fillRect(5, 2, 1, 1);
  lens.push(r.add(k.skinned(cylG(2.1, 0.8, 'z', 10), 'glass', 1, { map: tex(ic) }), [0, -0.4, 10.7], [0, 0, 5], head));
  // the matte box: four flags round an open front, the top one tipped up like a French flag
  const top = k.solid(boxG(6.6, 0.8, 3.2), 'steel');
  top.rotation.x = -0.28;
  lens.push(r.add(top, [0, 3, 12.6], [0, 2, 6.5], head));
  lens.push(r.add(k.solid(boxG(6.6, 0.8, 3), 'steel'), [0, -3.6, 12.5], [0, -1.6, 6.5], head));
  for (const s of [-1, 1]) lens.push(r.add(k.solid(boxG(0.8, 5.6, 3), 'steel'), [s * 3.4, -0.3, 12.5], [s * 2, 0, 6.5], head));
  flash = k.beam(ballG(3.4), '#C8FF00', 0.85);
  lens.push(r.add(flash, [0, -0.4, 15.4], [0, 0, 6.5], head));
  // the two magazines: the old studio camera's mouse ears, reels turning in them
  for (const z of [3.4, -3.6]) {
    const m = k.skinned(cylG(3.7, 2.2, 'x', 14), 'steel', 1, { map: k.reel });
    mags.push(m);
    r.add(m, [0, 8.2, z], [0, 4.5, z * 0.6], head);
  }
  r.add(k.solid(boxG(2.4, 1.2, 5), 'steel'), [0, 4.1, -0.1], [0, 2, 0], head);
  // the viewfinder on its right, a lavender eyecup at its end
  r.add(k.solid(cylG(0.9, 5, 'z', 6), 'steel'), [4.6, 2.2, -1.4], [3, 0.8, 0], head);
  r.add(k.solid(boxG(1.8, 1.8, 1.2), 'glass'), [4.6, 2.2, -4.6], [3, 0.8, -2], head);
  // the tally: pink, on top at the front, on a small socket
  r.add(k.solid(boxG(1.4, 0.6, 1.4), 'steel'), [2.2, 3.8, 4], [0.8, 2, 0.8], head);
  tally = k.solid(ballG(0.9), 'alt');
  r.add(tally, [2.2, 4.7, 4], [0.8, 3.4, 0.8], head);
  // the pan bar: its tail, a lavender grip at the end
  const bar = k.solid(cylG(0.55, 8, 'z', 5), 'bone');
  bar.rotation.x = -0.38;
  r.add(bar, [-2, -2.4, -9.2], [-0.8, -0.8, -3.5], head);
  r.add(k.solid(boxG(1.4, 1.4, 2.4), 'glass'), [-2, -4, -13.6], [-0.8, -1.2, -5.5], head);

  // the fluid head and the spider the legs hang from
  fluid = r.add(k.solid(cylG(2.4, 2, 'y', 8), 'steel'), [0, -5.1, 0], [0, -1.8, 0]);
  hub = r.add(k.solid(cylG(3, 1.4, 'y', 6), 'body'), [0, HUB_Y, 0], [0, -3.6, 0]);
  // three legs, each a thigh and a shin of bone, a steel knee and a steel foot (placed every frame by `stand`)
  for (let j = 0; j < 3; j++) {
    const t = k.solid(cylG(0.6, 1, 'y', 6), 'bone'), s = k.solid(cylG(0.6, 1, 'y', 6), 'bone');
    const kn = k.solid(ballG(1.05), 'steel'), f = k.solid(boxG(1.7, 0.9, 3), 'steel');
    f.rotation.y = ANG[j];
    r.group.add(t, s, kn, f);
    thighs.push(t); shins.push(s); knees.push(kn); feet.push(f);
  }
  return r;
}

const smooth = (x: number): number => { const c = Math.min(1, Math.max(0, x)); return c * c * (3 - 2 * c); };
/** 0 at a clip's ends, 1 on its plateau: in over `up` of the clip, out over `down` */
const plateau = (t: number, up: number, down: number): number => (t < up ? smooth(t / up) : t > 1 - down ? smooth((1 - t) / down) : 1);

/** the upper rig moved by (dx, dy, dz): head, fluid head and spider ride together */
const ride = (dx: number, dy: number, dz: number): void => {
  for (const o of [head, fluid, hub]) { o.position.x += dx; o.position.y += dy; o.position.z += dz; }
};

/** every leg from the spider to its foot; `step(j)` says where foot j stands off its rest place (forward, up) */
const stand = (step: (j: number) => [number, number]): void => {
  for (let j = 0; j < 3; j++) {
    const a = ANG[j], [dz, lift] = step(j);
    const hip = new Vector3(hub.position.x + Math.sin(a) * HIP_R, hub.position.y - 0.6, hub.position.z + Math.cos(a) * HIP_R);
    const foot = new Vector3(Math.sin(a) * FOOT_R, GROUND + 0.45 + lift, Math.cos(a) * FOOT_R + dz);
    const d = foot.clone().sub(hip), len = d.length(), dn = d.clone().normalize();
    const half = Math.min(len / 2, BONE - 0.01), h = Math.sqrt(BONE * BONE - half * half);
    const out = new Vector3(Math.sin(a), 0.5, Math.cos(a));
    out.addScaledVector(dn, -out.dot(dn)).normalize();
    const knee = hip.clone().addScaledVector(d, 0.5).addScaledVector(out, h);
    stretch(thighs[j], hip, knee);
    stretch(shins[j], knee, foot);
    knees[j].position.copy(knee);
    feet[j].position.copy(foot);
  }
};
const planted = (): [number, number] => [0, 0];

/** the lens racked out by `R` rig units: the barrel grows, the glass and the matte box ride out */
const rack = (R: number): void => {
  barrel.scale.z = (5 + R) / 5;
  lens.forEach((o, n) => { o.position.z += n === 0 ? R / 2 : R; });
};

/** the tripod's gait: one leg at a time lifts and reaches while the other two push back */
const gait = (i: number, n: number) => (j: number): [number, number] => {
  const p = (i / n + j / 3) % 1;
  if (p < 1 / 3) { const s = p * 3; return [-STRIDE + 2 * STRIDE * smooth(s), Math.sin(Math.PI * s) * 6]; }
  return [STRIDE - 2 * STRIDE * ((p - 1 / 3) * 1.5), 0];
};
const walk = (turn: number): ClipDef => ({
  frames: 12,
  pose: () => ({ open: 0.16, turn }),
  apply: (i, n) => {
    const b = Math.cos((i / n) * TAU * 3);
    ride(0, 0.75 * b, 0);
    head.position.z += 0.9 * Math.sin((i / n) * TAU * 3); // the heron's nod: the head bobs forward and back with each step
    head.rotation.x = 0.05 * b;
    rack(0.4 + 0.4 * b);
    tally.visible = i % 6 < 3;
    mags.forEach((m) => { m.rotation.x = -(i / n) * TAU; });
    stand(gait(i, n));
  },
});

export const figure: FigureDef = {
  name: 'camheron', scale: 1.5, ground: GROUND, build,
  rest: () => {
    head.rotation.set(0, 0, 0);
    barrel.scale.z = 1;
    flash.visible = false;
    flash.scale.setScalar(1);
    tally.visible = true;
    mags.forEach((m) => { m.rotation.x = 0; });
  },
  clips: {
    // it sways on its legs, the lens breathes in and out, the tally blinks, the head pans a little each way
    idle: {
      frames: 24,
      pose: (i, n) => ({ open: 0.1 + 0.3 * (0.5 - 0.5 * Math.cos((i / n) * TAU)) }),
      apply: (i, n) => {
        const t = i / n;
        ride(0.7 * Math.sin(t * TAU), 0.5 * Math.sin(t * TAU * 2), -0.5 * Math.sin(t * TAU));
        head.rotation.y = 0.42 * Math.sin(t * TAU);
        head.rotation.x = 0.06 * Math.sin(t * TAU * 2);
        rack(1.4 - 1.4 * Math.cos(t * TAU * 2));
        tally.visible = i % 8 < 4;
        mags.forEach((m) => { m.rotation.x = -t * TAU; });
        stand(planted);
      },
    },
    'move.sw': walk(0),
    'move.se': walk(Math.PI / 2),
    'move.ne': walk(Math.PI),
    'move.nw': walk(-Math.PI / 2),
    // the trick: it leans in, racks the lens out long toward you, a lime flash at the iris, and back
    act: {
      frames: 16,
      pose: (i, n) => ({ open: 0.14 + 0.14 * plateau(i / n, 0.38, 0.4) }),
      apply: (i, n) => {
        const t = i / n, e = plateau(t, 0.38, 0.4);
        ride(0, -2.2 * e, 2.6 * e);
        head.rotation.x = 0.26 * e;
        rack(7 * e);
        flash.visible = i === 7 || i === 8;
        if (i === 8) flash.scale.setScalar(0.55); // the flash dies down
        tally.visible = true;
        mags.forEach((m) => { m.rotation.x = -smooth(t) * TAU; });
        stand(planted);
      },
    },
  },
};
