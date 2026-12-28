/** THE FISHERMAN: a round-headed robot in a sun hat and a pink scarf, sat on the rail of a small riveted rowing boat,
 *  its boots dangling over the side and its rod out over the water. A lantern on the bow, a lidded bucket beside it, two shipped
 *  oars. It fishes the lake for clockwork koi and is very pleased with every one.
 *
 *  Everything is posed from one record of numbers (`P`). `BASE` is idle's first pose; every clip leaves it and comes
 *  back to it, but for the fight: `strike` runs BASE to HOOKED, `bite` loops on HOOKED, `catch` runs HOOKED to BASE.
 *  The rig's origin is on the water, amidships: `ground` is the waterline. */
import { BoxGeometry, CatmullRomCurve3, CylinderGeometry, Group, Matrix4, Mesh, SphereGeometry, TorusGeometry, TubeGeometry, Vector3, type Object3D, type ShaderMaterial } from 'three';
import { ballG, boxG, canvas2d, cylG, ringG, Rig, stretch, tex, type Kit } from '../../../src/works/list-machines';
import { TAU, type ClipDef, type FigureDef } from '../figures';
import { KOI, mechFish, V, type MechFish } from './mechfish';
import { clamp, keyed, lerp, onPixel, RIGHT, ringPts, SCREEN_UP, skin, splash, star, thread, TO_EYE, waterCut, wave, type Grid, type Key, type Skin, type Splash, type Star, type Thread } from './water';

/* ------------------------------------------------------------------ pose -- */

const BASE = {
  // the boat: its roll (toward the rod's side), pitch and heave
  roll: 0, pitch: 0, heave: 0,
  // the robot: lean (minus: back), twist, how high it sits, its breath
  lean: 0.05, twist: 0, sit: 0, breath: 0,
  // the head: yaw (plus: toward the viewer), pitch (plus: down), tilt; the hat's lift; the antenna's lag
  hy: 0.42, hp: 0.08, hr: 0, hat: 0, ant: 0,
  // the rod: the grip (from the hips), its climb, its swing sideways, its bend (plus: down at the tip)
  gx: -8.5, gy: 9, gz: 10, el: 0.92, ry: 0, bend: 7,
  // the left hand (in the boat), and how much of it is on the reel, turning it
  lx: 8, ly: 17.5, lz: 15, reel: 0, turn: 0,
  // the boots over the side: how far each kicks out
  tapL: 0.05, tapR: -0.05,
  // the float on the water, the line's slack and sway
  bx: -15, by: 0, bz: 56, slack: 3, sway: 0,
  // the bucket's lid: how far it is open, how far it hops
  lid: 0, lidY: 0,
  // the lantern's swing, its light; the scarf's phase and its lift
  lan: 0, glow: 1, scarf: 0, wind: 1, oar: 0,
  // the fish: shown, its lip, which way its nose points on the screen (0 right, a quarter turn up), its roll, its flap
  fish: 0, fx: 0, fy: 0, fz: 0, fa: 0, froll: 0, flap: 0, flapT: 0,
  // the rings round the float, the splash (u below 0: none)
  ringA: -1, ringB: -1, sp: -1, sx: 0, sz: 0, sk: 1,
  // the heart lamp's beat, the sparkles of a proud moment
  heart: 0, star: -1,
};
type P = typeof BASE;
type Face = 'look' | 'left' | 'right' | 'blink' | 'alert' | 'strain' | 'happy' | 'soft';
const mix = (a: P, b: P, t: number): P => { const o = { ...a }; for (const key of Object.keys(a) as (keyof P)[]) o[key] = lerp(a[key], b[key], t); return o; };

const HOOKED: P = {
  ...BASE, roll: 0.05, lean: -0.16, sit: 1, hy: 0.1, hp: -0.02, hat: 1, ant: -0.25, gx: -6, gy: 10, gz: 10, el: 1.08, bend: 24,
  lx: 0, ly: 27, lz: 22, reel: 1, by: -4, slack: 0, wind: 1.3, tapL: 0.7, tapR: 0.5, ringA: 0.3, ringB: 0.75, heart: 1,
};

/* ------------------------------------------------------------- the parts -- */

const SEAT = V(-6, 14.6, 8);
const HIP = 3.8, BUCKET = V(18, 11, -1);
const ROD = 60, UPPER = 10.5, LOWER = 11;
let boat: Group, bot: Group, head: Group, hat: Group, antenna: Group, lantern: Group, lid: Group, crank: Group, oar: Group, torso: Object3D, belly: Object3D;
let arms: { up: Mesh; low: Mesh; elbow: Mesh; hand: Group; ball: Mesh }[] = [];
let legs: { up: Mesh; low: Mesh; knee: Mesh; boot: Group; side: number }[] = [];
let shoulders: Mesh[] = [];
let rod: Mesh, butt: Group, bobber: Group, line: Thread, ringsOn: Thread[], scarfs: Skin[] = [], fish: MechFish, spl: Splash;
let halo: Mesh, core: Mesh, lampHalo: Mesh, antGlow: Mesh, stars: Star[] = [];
let faceTex: Record<Face, ReturnType<typeof tex>>, visor: ShaderMaterial;

/* the hull's plan: `s` from the stern (0) to the bow (1) */
const X0 = -36, X1 = 37;
const beam = (s: number): number => (s < 0.42 ? lerp(13, 17.5, Math.sin((s / 0.42) * Math.PI / 2)) : 17.5 * (1 - ((s - 0.42) / 0.58) ** 2.5) + 0.4);
const sheer = (s: number): number => 13 + (s < 0.42 ? 3 * (1 - s / 0.42) ** 2 : 9 * ((s - 0.42) / 0.58) ** 2);
/** a point of the hull's side: `v` 1 at the gunwale, 0 at the water, below 0 under it */
const side = (s: number, v: number, sz: number, inset = 0): Vector3 => {
  const f = v > 0 ? 0.985 + 0.015 * v : 0.985 + 0.5 * v;
  return V(lerp(X0, X1, s) + 5 * s * s * v - 2.5 * (1 - s) ** 3 * v, sheer(s) * v, sz * Math.max(0, beam(s) * f - inset));
};

function hull(k: Kit): void {
  const N = 18, at = (r: number) => r / N;
  // the near side: three strakes, the top one bone with a pink line under the rail, rivets along every seam
  const edges = [1, 0.66, 0.3, -0.5];
  const inks = ['bone', 'body', 'body'] as const;
  inks.forEach((ink, j) => {
    const s = skin(k, N, 1, () => ink, { flip: true });
    s.set(Array.from({ length: N + 1 }, (_, r) => [side(at(r), edges[j], 1), side(at(r), edges[j + 1], 1)]));
    boat.add(s.mesh);
    if (j) for (let r = 1; r < 9; r++) {
      const p = side((r + (j - 1) * 0.5) / 9.4, edges[j] - 0.14, 1);
      const b = new Mesh(boxG(1.2, 1.3, 1.2), k.ink('bone', s.id)); b.position.copy(p).add(V(0, 0, 0.2)); boat.add(b);
    }
  });
  // the far side seen from inside, the stern's board, the floor
  const inner = skin(k, N, 1, () => 'body', { flip: true });
  inner.set(Array.from({ length: N + 1 }, (_, r) => [side(at(r), 1, -1, 1.4), side(at(r), 0.1, -1, 1.4)]));
  boat.add(inner.mesh);
  const board = skin(k, 1, 1, () => 'steel', { flat: true, both: true });
  board.set([[side(0, 1, -1, 1), side(0, 1, 1, 1)], [side(0, 0.1, -1, 1), side(0, 0.1, 1, 1)]]);
  boat.add(board.mesh);
  const floor = skin(k, N, 1, () => 'deep', { flat: true, both: true });
  floor.set(Array.from({ length: N + 1 }, (_, r) => [side(at(r), 0.24, 1, 1).setY(3), side(at(r), 0.24, -1, 1).setY(3)]));
  boat.add(floor.mesh);
  // the rail: one steel band round the whole of it
  const rid = k.id();
  for (const sz of [1, -1]) {
    const rail = skin(k, N, 4, () => 'steel', { flat: true, id: rid, both: true });
    rail.set(Array.from({ length: N + 1 }, (_, r) => {
      const o = side(at(r), 1, sz), i = side(at(r), 1, sz, 2.6);
      return [V(o.x, o.y - 0.9, o.z + sz * 0.7), V(o.x, o.y + 0.9, o.z + sz * 0.7), V(i.x, i.y + 0.9, i.z), V(i.x, i.y - 0.9, i.z), V(o.x, o.y - 0.9, o.z + sz * 0.7)];
    }));
    boat.add(rail.mesh);
  }
  const back = new Mesh(boxG(2.6, 1.8, 2 * beam(0)), k.ink('steel', rid)); back.position.set(X0 - 1.4, sheer(0), 0); boat.add(back);
  // the stem: a bone post at the bow
  const stem = k.solid(boxG(2.6, 7, 2.6), 'bone'); stem.position.copy(side(1, 1, 0)).add(V(0.4, -1, 0)); boat.add(stem);
  // the benches
  for (const [x, w] of [[-24, 7], [-6, 11], [18, 12]]) {
    const b = k.solid(boxG(w, 1.6, 2 * (beam((x - X0) / (X1 - X0)) - 2)), 'glass'); b.position.set(x, 10.2, 0); boat.add(b);
  }
  // one oar out in its lock on the near side, its blade trailing in the water; it drifts late
  oar = new Group(); oar.position.copy(side(0.66, 1, 1)).add(V(0, 2.6, -1)); boat.add(oar);
  const oid = k.id(), a = V(-7, 6, -11), b = V(15, -14.5, 14), dir = b.clone().sub(a).normalize();
  const shaft = new Mesh(cylG(1, 1, 'y', 6), k.ink('bone', oid)); stretch(shaft, a, b); oar.add(shaft);
  const grip = new Mesh(cylG(1.5, 5, 'y', 6), k.ink('alt', oid)); grip.position.copy(a); grip.quaternion.setFromUnitVectors(V(0, 1, 0), dir); oar.add(grip);
  const blade = new Mesh(boxG(5.4, 13, 1.4), k.ink('bone', oid)); blade.position.copy(b).addScaledVector(dir, 3); blade.quaternion.setFromUnitVectors(V(0, 1, 0), dir); oar.add(blade);
  const band = new Mesh(boxG(5.6, 2.4, 1.7), k.ink('alt', oid)); band.position.copy(b).addScaledVector(dir, -1); band.quaternion.copy(blade.quaternion); oar.add(band);
  const lock = k.solid(ringG(1.9, 0.8, 'y'), 'steel'); lock.position.set(0, 0.2, 0); oar.add(lock);
}

function paintFaces(k: Kit): void {
  const W = 26, H = 12;
  const draw = (f: Face): HTMLCanvasElement => {
    const [c, g] = canvas2d(W, H);
    const ink = f === 'alert' || f === 'strain' ? '#FF2E63' : '#C8FF00';
    g.fillStyle = f === 'alert' ? '#3a0d2a' : '#0a0c2a'; g.fillRect(0, 0, W, H);
    g.fillStyle = f === 'alert' ? '#5c1236' : '#151b55'; g.fillRect(0, 0, W, 2);
    g.fillStyle = '#5f63a8'; g.fillRect(2, 1, 5, 1);
    g.fillStyle = ink;
    const eye = (x: number) => {
      if (f === 'blink') g.fillRect(x - 1, 7, 5, 2);
      else if (f === 'happy') { const q = x < W / 2 ? x - 1 : x + 1; g.fillRect(q - 1, 3, 6, 3); g.fillRect(q - 3, 5, 3, 5); g.fillRect(q + 4, 5, 3, 5); }
      else if (f === 'strain') { const s = x < W / 2 ? 1 : -1, a = s > 0 ? x - 2 : x + 3; g.fillRect(a, 1, 3, 3); g.fillRect(a + 3 * s, 4, 3, 4); g.fillRect(a, 8, 3, 3); }
      else if (f === 'alert') { g.fillRect(x - 1, 2, 5, 8); g.fillStyle = '#EDEDE6'; g.fillRect(x, 3, 2, 3); g.fillStyle = ink; }
      else if (f === 'soft') g.fillRect(x - 1, 5, 5, 4);
      else g.fillRect(x, 3, 4, 7);
    };
    const d = f === 'left' ? -2 : f === 'right' ? 4 : f === 'look' ? 2 : 1;
    eye(6 + d); eye(16 + d);
    return c;
  };
  faceTex = {} as typeof faceTex;
  for (const f of ['look', 'left', 'right', 'blink', 'alert', 'strain', 'happy', 'soft'] as Face[]) faceTex[f] = tex(draw(f));
  visor = k.mat(['#000000', '#000000', '#000000'], k.id(), { map: faceTex.look });
}

function robot(k: Kit): void {
  bot = new Group(); boat.add(bot);
  // the trunk: a bellows belly, a bone chest with a lamp for a heart, a collar
  belly = new Group();
  for (const y of [1.4, 4]) { const m = k.solid(cylG(6, 2.4, 'y', 12), 'steel'); m.position.y = y; belly.add(m); }
  bot.add(belly);
  const chest = new CylinderGeometry(9.2, 7.4, 13, 16, 1); chest.scale(1, 1, 0.84);
  torso = k.solid(chest, 'bone'); bot.add(torso);
  core = k.solid(ballG(2.3), 'alt'); core.position.set(2.2, 1.6, 7); torso.add(core);
  halo = k.beam(ballG(3.4), '#FF2E63', 0.35); halo.position.copy(core.position); torso.add(halo);
  shoulders = [-1, 1].map(() => { const m = k.solid(ballG(3), 'steel'); boat.add(m); return m; });
  // the scarf: a ring round the neck, two tails in the wind
  const sid = k.id();
  const wrap = new Mesh(new TorusGeometry(5.2, 2.1, 6, 14).rotateX(Math.PI / 2), k.ink('alt', sid)); wrap.position.y = 19.4; bot.add(wrap);
  const knot = new Mesh(ballG(2.4), k.ink('alt', sid)); knot.position.set(4.6, 18.8, 2.8); bot.add(knot);
  scarfs = [0, 1].map(() => { const s = skin(k, 8, 1, (r) => (r === 7 || r === 5 ? ['#8e8e9e', '#EDEDE6', '#EDEDE6'] : ['#c41f4b', '#FF2E63', '#FF2E63']), { both: true }); boat.add(s.mesh); return s; });
  // the head: a bone globe, a wide curved visor, ears
  head = new Group(); bot.add(head);
  const globe = new SphereGeometry(9.6, 20, 14); globe.scale(1, 0.92, 0.96);
  head.add(k.solid(globe, 'bone'));
  const patch = (r: number, w: number, a: number, b: number) => { const g = new SphereGeometry(r, 18, 8, Math.PI / 2 - w / 2, w, a, b - a); g.scale(1, 0.92, 0.96); return g; };
  head.add(new Mesh(patch(9.9, 2.3, 1.0, 1.78), k.ink('steel', k.id())));
  paintFaces(k);
  head.add(new Mesh(patch(10.3, 1.98, 1.1, 1.69), visor));
  for (const s of [-1, 1]) {
    const e = k.solid(cylG(3, 2.4, 'x', 10), 'steel'); e.position.set(s * 9.8, 0, -0.6); head.add(e);
    const d = k.solid(cylG(1.4, 1, 'x', 8), 'alt'); d.position.set(s * 11.4, 0, -0.6); head.add(d);
  }
  // the antenna, from the ear nearer the eye
  antenna = new Group(); antenna.position.set(10, 2, -0.8); head.add(antenna);
  const mast = k.solid(cylG(0.7, 14, 'y', 5), 'bone'); mast.position.y = 7; antenna.add(mast);
  const tipB = k.solid(ballG(1.9), 'sgn'); tipB.position.y = 14.6; antenna.add(tipB);
  antGlow = k.beam(ballG(3.4), '#C8FF00', 0.35); antGlow.position.y = 14.6; antenna.add(antGlow);
  // the sun hat, pushed back off the visor: a wide brim, a lime band, a crown
  hat = new Group(); head.add(hat);
  const hid = k.id();
  const brim = new CylinderGeometry(9, 14, 2.4, 20, 1); hat.add(new Mesh(brim, k.ink('glass', hid)));
  const band = k.solid(new CylinderGeometry(7.9, 8.2, 2.2, 16, 1), 'alt'); band.position.y = 2.1; hat.add(band);
  const crown = k.solid(new CylinderGeometry(5.6, 7.7, 4.6, 16, 1), 'glass'); crown.position.y = 5.2; hat.add(crown);
  // the arms and legs: bones between balls
  arms = [0, 1].map(() => {
    const up = k.solid(cylG(1.9, 1, 'y', 8), 'steel'), low = k.solid(new CylinderGeometry(2.5, 1.9, 1, 8, 1), 'bone'), elbow = k.solid(ballG(2.3), 'steel');
    const hand = new Group(), ball = k.solid(ballG(2.7), 'glass'); hand.add(ball);
    for (const m of [up, low, elbow, hand]) boat.add(m);
    return { up, low, elbow, hand, ball };
  });
  legs = [-1, 1].map((s) => {
    const up = k.solid(cylG(2.6, 1, 'y', 8), 'steel'), low = k.solid(new CylinderGeometry(2.3, 2.9, 1, 8, 1), 'bone'), knee = k.solid(ballG(2.9), 'steel');
    const boot = new Group(), id = k.id();
    const foot = new Mesh(new BoxGeometry(5, 3.4, 8.4), k.ink('alt', id)); foot.position.set(0, 1.7, 2); boot.add(foot);
    const cuff = new Mesh(cylG(3.1, 3.4, 'y', 8), k.ink('alt', id)); cuff.position.set(0, 4.4, -0.4); boot.add(cuff);
    const sole = k.solid(boxG(5.6, 1.3, 9), 'bone'); sole.position.set(0, -0.3, 2); boot.add(sole);
    for (const m of [up, low, knee, boot]) boat.add(m);
    return { up, low, knee, boot, side: s };
  });
}

function tackle(k: Kit, r: Rig): void {
  // the rod, rebuilt as it bends; its cork and reel; the line, the float, the rings it makes
  rod = k.solid(new TubeGeometry(new CatmullRomCurve3([V(0, 0, 0), V(0, 0, 1)]), 1, 1, 5), 'bone'); boat.add(rod);
  butt = new Group(); boat.add(butt);
  const cork = k.solid(cylG(1.5, 15, 'z', 8), 'glass'); cork.position.z = 1; butt.add(cork);
  const reel = k.solid(cylG(2.9, 2.6, 'x', 10), 'steel'); reel.position.set(0.6, -2.6, 5); butt.add(reel);
  crank = new Group(); crank.position.set(2.4, -2.6, 5); butt.add(crank);
  const cid = k.id();
  const arm = new Mesh(boxG(0.9, 4.2, 1.1), k.ink('bone', cid)); arm.position.y = 1.6; crank.add(arm);
  const knob = new Mesh(ballG(1.3), k.ink('alt', cid)); knob.position.set(0.8, 3.4, 0); crank.add(knob);
  line = thread(k, '#d9cbff', 1); r.group.add(line.line);
  bobber = new Group(); r.group.add(bobber);
  const low = k.solid(ballG(2.5), 'bone'); bobber.add(low);
  const cap = k.solid(new SphereGeometry(2.8, 12, 5, 0, TAU, 0, Math.PI / 2), 'alt'); cap.position.y = 0.2; bobber.add(cap);
  const pin = k.solid(cylG(0.7, 3, 'y', 5), 'bone'); pin.position.y = 4; bobber.add(pin);
  ringsOn = [thread(k, '#EDEDE6', 0.8), thread(k, '#B79CFF', 0.55)]; ringsOn.forEach((t) => r.group.add(t.line));
  spl = splash(k, 16, 3); r.group.add(spl.group);
  fish = mechFish(k, { ...KOI, len: 22 }); r.group.add(fish.group);
  // the bucket, its lid hinged at the back
  const b = new Group(); b.position.copy(BUCKET); boat.add(b);
  const pail = new CylinderGeometry(6.2, 4.9, 9.4, 14, 1); const pm = k.solid(pail, 'steel'); pm.position.y = 4.7; b.add(pm);
  const hoop = k.solid(cylG(6, 1.2, 'y', 14), 'bone'); hoop.position.y = 3.2; hoop.scale.set(0.96, 1, 0.96); b.add(hoop);
  const dark = k.solid(cylG(5.4, 0.4, 'y', 14), 'rubber'); dark.position.y = 9.5; b.add(dark);
  const rim = k.solid(ringG(6, 0.8, 'y'), 'bone'); rim.position.y = 9.4; b.add(rim);
  lid = new Group(); lid.position.set(BUCKET.x, BUCKET.y + 10.2, BUCKET.z - 6); boat.add(lid);
  const plate = k.solid(cylG(6.4, 1.4, 'y', 14), 'glass'); plate.position.z = 6; lid.add(plate);
  const nub = k.solid(ballG(1.6), 'alt'); nub.position.set(0, 1.8, 6); lid.add(nub);
  // the lantern: a crook at the bow, a cage, its light
  const crook = new CatmullRomCurve3([V(33, 18, 0), V(33, 32, 0), V(34.5, 41, 0), V(39, 44, 0), V(43, 41.5, 0)]);
  boat.add(k.solid(new TubeGeometry(crook, 16, 1, 6), 'steel'));
  lantern = new Group(); lantern.position.set(43, 41, 0); boat.add(lantern);
  const lid2 = k.solid(new CylinderGeometry(1, 4.4, 3, 8, 1), 'steel'); lid2.position.y = -2.6; lantern.add(lid2);
  const flame = new Mesh(cylG(3, 6, 'y', 8), k.mat(['#94c200', '#C8FF00', '#C8FF00'], k.id())); flame.position.y = -7; lantern.add(flame);
  const foot = k.solid(cylG(4, 1.8, 'y', 8), 'steel'); foot.position.y = -10.8; lantern.add(foot);
  // (its glow stands behind it, so the lamp itself stays clean)
  lampHalo = k.beam(new CylinderGeometry(10, 10, 0.1, 20), '#C8FF00', 0.24); lampHalo.quaternion.setFromUnitVectors(V(0, 1, 0), TO_EYE); lampHalo.position.set(0, -7, 0).addScaledVector(TO_EYE, -4.5); lantern.add(lampHalo);
  // the sparkles of a proud moment: the site's plus
  stars = [0, 1, 2, 3].map((j) => star(k, j % 2 ? '#EDEDE6' : '#C8FF00'));
  stars.forEach((t) => r.group.add(t.group));
}

function build(k: Kit): Rig {
  const r = new Rig('fisher');
  boat = new Group(); r.group.add(boat);
  r.group.add(waterCut(0));
  hull(k); robot(k); tackle(k, r);
  return r;
}

/* ------------------------------------------------------------ the posing -- */

/** the middle joint of a two-bone limb from `a` to `b`, bent toward `pole` */
function joint(a: Vector3, b: Vector3, l1: number, l2: number, pole: Vector3): { mid: Vector3; end: Vector3 } {
  const d = b.clone().sub(a), D = d.length(); d.normalize();
  if (D > l1 + l2 - 0.4) { const k = D / (l1 + l2 - 0.4); l1 *= k; l2 *= k; } // (a robot's arm: it telescopes)
  const x = (l1 * l1 - l2 * l2 + D * D) / (2 * D), h = Math.sqrt(Math.max(0, l1 * l1 - x * x));
  const n = pole.clone().addScaledVector(d, -pole.dot(d)).normalize();
  return { mid: a.clone().addScaledVector(d, x).addScaledVector(n, h), end: a.clone().addScaledVector(d, D) };
}

const M = new Matrix4();
/** the hull rolls in small steps and holds between them: its planks move as one and never shimmer */
const held = (x: number, step: number): number => Math.round(x / step) * step;
function put(p: P, face: Face): void {
  boat.position.set(0, Math.round(p.heave), 0); boat.rotation.set(held(p.roll, 0.013), 0, held(p.pitch, 0.009));
  boat.updateMatrix();
  bot.position.copy(SEAT).add(V(0, p.sit, 0)); bot.rotation.set(p.lean, p.twist, 0); bot.updateMatrix();
  const inBoat = (v: Vector3) => v.clone().applyMatrix4(bot.matrix);
  const inRig = (v: Vector3) => v.clone().applyMatrix4(boat.matrix);
  const toBoat = (v: Vector3) => v.clone().applyMatrix4(M.copy(boat.matrix).invert());
  belly.scale.set(1, 1 + p.breath * 0.05, 1);
  torso.position.set(0, 11.8 + p.breath * 0.7, 0); torso.scale.set(1 + p.breath * 0.025, 1, 1 + p.breath * 0.04);
  halo.scale.setScalar(0.8 + 0.5 * p.heart); halo.visible = p.heart > 0.2;
  head.position.set(0, 30.6 + p.breath * 0.9, 0.4); head.rotation.set(p.hp, p.hy, p.hr, 'YXZ');
  hat.position.set(0, 6.2 + p.hat, -1.8); hat.rotation.set(-0.3 - p.hat * 0.04, 0, 0);
  antenna.rotation.set(p.ant, 0, -0.2 + p.ant * 0.5);
  antGlow.visible = face === 'alert' || p.heart > 0.55;
  visor.uniforms.uMap.value = faceTex[face];
  onPixel(head);
  // the rod: from the grip, up and out, bending under its load
  const grip = inBoat(V(p.gx, p.gy, p.gz));
  const D = V(Math.sin(p.ry) * Math.cos(p.el), Math.sin(p.el), Math.cos(p.ry) * Math.cos(p.el));
  const N = V(-Math.sin(p.ry) * Math.sin(p.el), Math.cos(p.el), -Math.cos(p.ry) * Math.sin(p.el));
  const L = ROD, pts: Vector3[] = [];
  for (let j = 0; j <= 8; j++) { const u = j / 8, b = p.bend * u ** 2.2; pts.push(grip.clone().addScaledVector(D, L * u - (b * b) / (L * 1.6) * u).addScaledVector(N, -b)); }
  rod.geometry.dispose(); rod.geometry = new TubeGeometry(new CatmullRomCurve3(pts), 28, 0.8, 5, false);
  butt.position.copy(grip); butt.lookAt(0, 0, 0); // (its turn is set outright below)
  butt.rotation.set(-p.el, p.ry, 0, 'YXZ');
  crank.rotation.x = p.turn * TAU;
  // the arms: the right one holds the rod, the left one is free, or on the reel
  butt.updateMatrix(); crank.updateMatrix();
  const knob = V(1.6, 3.4, 0).applyMatrix4(crank.matrix).applyMatrix4(butt.matrix);
  const left = V(p.lx, p.ly, p.lz).lerp(knob, p.reel);
  const ends = [grip.clone().add(V(-0.6, -0.4, 0)), left];
  arms.forEach((a, j) => {
    const s = j ? 1 : -1, sh = inBoat(V(s * 10, 15.6 + p.breath * 0.9, 0.4));
    shoulders[j].position.copy(sh);
    const { mid, end } = joint(sh, ends[j], UPPER, LOWER, j ? V(0.9, -0.7, -0.25) : V(-0.7, -0.8, -0.4));
    stretch(a.up, sh, mid); stretch(a.low, mid, end); a.elbow.position.copy(mid); a.hand.position.copy(end);
  });
  // the legs: over the rail at the knee, the shins swinging outside the hull
  legs.forEach((l, j) => {
    const a = j ? p.tapL : p.tapR, hip = SEAT.clone().add(V(l.side * HIP, 2.4, 2)), knee = SEAT.clone().add(V(l.side * 5, 3.4 + 2 * Math.max(0, a), 13.4));
    const ankle = knee.clone().add(V(l.side * 0.5, -8.4 * Math.cos(a), 8.4 * Math.sin(a)));
    stretch(l.up, hip, knee); stretch(l.low, knee, ankle); l.knee.position.copy(knee);
    l.boot.position.copy(ankle).add(V(0, -4.4 * Math.cos(a), 4.4 * Math.sin(a))); l.boot.rotation.set(-a * 0.9, l.side * 0.2, 0);
  });
  // the scarf's tails, out behind on the wind: they follow late
  scarfs.forEach((s, j) => {
    const root = inBoat(V(4, 19.2, -3.5)), rows: Grid = [];
    for (let q = 0; q <= 8; q++) {
      const u = q / 8, w = Math.sin((p.scarf - u * 0.9 + j * 0.22) * TAU), len = (j ? 15 : 20) * (0.85 + 0.15 * p.wind);
      const c = root.clone().add(V(0.74 * len * u, (-7 + 7 * p.wind) * u - (j ? 5 : 1) * u + w * 2.6 * u, -0.62 * len * u + w * 1.2 * u));
      rows.push([c.clone().add(V(0, 1.7, 0)), c.clone().add(V(0, -1.7, 0))]);
    }
    s.set(rows);
  });
  oar.rotation.set(-p.roll * 0.7, p.oar, 0);
  // the bucket's lid, the lantern
  lid.position.y = BUCKET.y + 10.2 + p.lidY; lid.rotation.x = -p.lid;
  lantern.rotation.set(p.lan * 0.6 - p.roll, 0, p.lan - p.pitch); lampHalo.scale.setScalar(p.glow);
  // the fish
  fish.group.visible = p.fish > 0.5;
  // (always broadside to the eye, its back a little toward it: its nose along the screen angle)
  const nose = RIGHT.clone().multiplyScalar(Math.cos(p.fa)).addScaledVector(SCREEN_UP, Math.sin(p.fa));
  const flank = TO_EYE.clone().applyAxisAngle(nose, p.froll), back = nose.clone().cross(flank);
  fish.group.quaternion.setFromRotationMatrix(new Matrix4().makeBasis(flank, back, nose));
  fish.group.position.set(p.fx, p.fy, p.fz).addScaledVector(nose, -fish.len / 2);
  fish.pose(p.flapT, p.flap);
  // the float and the line
  bobber.position.set(Math.round(p.bx), Math.round(p.by * 1.16) / 1.16, Math.round(p.bz)); onPixel(bobber);
  const tip = inRig(pts[8]), end = bobber.position.clone().add(V(0, 5, 0)), run: Vector3[] = [];
  for (let j = 0; j <= 14; j++) {
    const u = j / 14, sag = Math.sin(u * Math.PI);
    run.push(tip.clone().lerp(end, u).add(V(p.sway * sag * 0.7, -p.slack * sag, -p.sway * sag * 0.7 - p.slack * 0.8 * sag)));
  }
  if (p.fish > 0.5 && p.star < 0 && p.lid < 0.05 && p.sp >= 0 && p.sp < 0.8) {
    fish.group.updateMatrix();
    run.push(V(0, 0, fish.len / 2).applyMatrix4(fish.group.matrix));
  }
  line.set(run);
  // the water's own answers
  ringsOn.forEach((t, j) => {
    const u = j ? p.ringB : p.ringA;
    t.line.visible = u >= 0 && u <= 1;
    if (t.line.visible) { t.set(ringPts(Math.round(p.bx), Math.round(p.bz), 3.5 + 8 * u)); t.mat.uniforms.uKeep.value = u < 0.45 ? 1 : 1.25 - u; }
  });
  spl.set(p.sx, p.sz, p.sp, p.sk);
  stars.forEach((t, j) => {
    const v = p.star < 0 ? -1 : (p.star * 3 + j * 0.27) % 1, c = [[-22, 74, 8], [46, 70, -12], [6, 88, -8], [46, 40, -4]][j];
    t.set(V(c[0], c[1], c[2]), v < 0 ? 0 : [1, 2, 3, 2, 1, 0, 0][Math.floor(v * 7)]);
  });
  void toBoat;
}

/* ------------------------------------------------------------- the clips -- */

/** the water under every clip: whole beats, so each one leaves and meets BASE */
const afloat = (p: P, u: number, beats = 1, k = 1): P => {
  p.roll += 0.034 * k * wave(u, beats); p.pitch += 0.016 * k * wave(u, beats === 1 ? 1 : beats / 2);
  p.heave += 0.9 * k * (Math.cos(u * beats * TAU) - 1) * 0.6;
  p.oar += 0.11 * k * (wave(u, beats, -0.2) - wave(0, beats, -0.2));
  p.lan += 0.13 * k * wave(u, beats, -0.12) + 0.13 * k * Math.sin(0.12 * TAU);
  p.lean += 0.018 * k * wave(u, beats, 0.5);
  return p;
};
const at = (i: number, ...keys: Key[]): number => keyed(keys, i);
const clip = (frames: number, f: (i: number, u: number, n: number) => [P, Face]): ClipDef => ({ frames, pose: () => ({ open: 0 }), apply: (i, n) => { const [p, face] = f(i, i / n, n); put(p, face); } });

const idle = clip(48, (i, u) => {
  const p = afloat({ ...BASE }, u, 2);
  p.breath = 0.5 - 0.5 * Math.cos(u * TAU * 2);
  // it watches the float, looks round at you, then up after something in the sky, and back
  p.hy = at(i, [0, BASE.hy], [9, BASE.hy], [13, 0.78], [22, 0.78], [27, -0.12], [35, -0.12], [41, BASE.hy]);
  p.hp = at(i, [0, BASE.hp], [9, BASE.hp], [13, 0], [22, 0.02], [27, -0.2], [35, -0.2], [41, BASE.hp]);
  p.hr = at(i, [0, 0], [13, 0], [16, 0.14], [21, 0.14], [25, 0]);
  p.ant = at(i, [0, 0], [10, 0], [13, -0.28], [16, 0.2], [18, -0.1], [20, 0], [24, 0], [27, 0.28], [30, -0.16], [32, 0], [38, 0], [41, -0.2], [44, 0.1], [47, 0]);
  // the boot keeps time, twice
  p.tapL = BASE.tapL + 0.34 * wave(u, 4) + (i >= 14 && i < 22 ? [0.4, 0.2, 0, 0.2][i % 4] : 0); p.tapR = BASE.tapR - 0.3 * wave(u, 4);
  p.scarf = u * 3; p.sway = 1.8 * wave(u, 2, 0.1) - 1.8 * wave(0, 2, 0.1);
  // a small twitch of the rod: the float answers late
  const jig = at(i, [0, 0], [36, 0], [38, 1], [40, -0.3], [42, 0]);
  p.el += 0.07 * jig; p.gy += 0.8 * jig;
  p.by = 0.6 * wave(u, 3) + at(i, [0, 0], [38, 0], [39, 1.6], [41, -1.4], [43, 0.6], [45, 0]);
  p.ringA = (i % 24) / 14; p.ringB = i >= 40 ? (i - 40) / 8 : -1;
  if (p.ringA > 1) p.ringA = -1;
  // whatever is in the bucket knocks
  p.lidY = [0, 1.6, 0, 1, 0][i - 23] ?? 0; p.lid = [0, 0.12, 0, 0.07, 0][i - 23] ?? 0;
  p.glow = 1 + 0.08 * wave(u, 5) + 0.06 * wave(u, 7);
  p.heart = 0.5 + 0.5 * wave(u, 4, -0.25);
  const face: Face = [7, 8, 24, 37].includes(i) ? 'blink' : i >= 14 && i <= 20 ? (i >= 17 ? 'happy' : 'look') : i >= 28 && i <= 35 ? (i < 32 ? 'left' : 'right') : 'look';
  return [p, face];
});

/** the fight's own shake, on top of HOOKED: `t` runs a whole loop, so frame 0 of the loop is HOOKED itself */
const fight = (p: P, t: number, k = 1): P => {
  const jerk = wave(t, 3), pull = wave(t, 1);
  p.bend += 4 * k * jerk; p.el += 0.05 * k * pull - 0.03 * k * jerk;
  p.roll += 0.02 * k * jerk + 0.015 * k * pull; p.pitch += 0.012 * k * wave(t, 2); p.lean += 0.035 * k * wave(t, 1, 0.5);
  p.bx += 4 * k * pull; p.bz += 2.5 * k * wave(t, 2); p.by += k * (2.6 * jerk);
  p.ant += 0.22 * k * wave(t, 3, 0.35) - 0.22 * k * Math.sin(0.35 * TAU); p.hat += 0.8 * k * wave(t, 3);
  p.turn += t * 2; p.scarf += t * 2; p.oar += 0.1 * k * wave(t, 2); p.hr += 0.07 * k * wave(t, 2); p.lan += 0.2 * k * wave(t, 2);
  p.tapL += 0.22 * k * wave(t, 3); p.tapR -= 0.22 * k * wave(t, 3);
  p.ringA = (0.3 + t * 2) % 1; p.ringB = (0.75 + t * 2) % 1; p.heart = 0.5 + 0.5 * Math.cos(t * 3 * TAU);
  p.lidY += Math.max(0, 1.2 * k * wave(t, 2));
  return p;
};

const bite = clip(12, (i, u) => [fight({ ...HOOKED }, u), i % 6 >= 4 ? 'strain' : 'alert']);
const strike = clip(6, (i) => {
  const p = mix(BASE, HOOKED, at(i, [0, 0], [2, 0.25], [6, 1]));
  p.by = [0, -3, -5, -2, -5, -4][i]; p.bend = [BASE.bend, 10, 17, 26, 19, 25][i]; p.hat = [0, 0, 2, 4, 3, 1.6][i]; p.sit = [0, 0, 1, 2.4, 1.8, 1.2][i];
  p.ant = [0, 0.2, -0.3, -0.45, -0.1, -0.3][i]; p.ringA = i / 7; p.scarf = 0; p.lidY = [0, 0, 1, 1.6, 0.6, 0][i];
  return [p, i < 1 ? 'look' : i < 2 ? 'blink' : 'alert'];
});

const cast = clip(16, (i, u) => {
  const p = afloat({ ...BASE }, u, 1, 0.6);
  // back over the shoulder, a beat of stillness, the whip, the follow-through
  p.el = at(i, [0, BASE.el], [2, 1.15], [5, 2.15], [6, 2.25], [7, 1.5, 'line'], [8, 0.62], [10, 0.55], [13, 0.98], [16, BASE.el]);
  p.bend = at(i, [0, BASE.bend], [2, 9], [4, 16], [6, 2], [7, 26], [8, 14], [9, -6], [11, 8], [13, 4], [16, BASE.bend]);
  p.gy = at(i, [0, BASE.gy], [5, 17], [6, 17.5], [8, 13], [10, 9], [16, BASE.gy]); p.gz = at(i, [0, BASE.gz], [5, 5], [6, 4], [8, 14], [10, 14], [16, BASE.gz]);
  p.lean = at(i, [0, BASE.lean], [5, -0.2], [6, -0.22], [8, 0.24], [10, 0.2], [14, BASE.lean]); p.sit = at(i, [0, 0], [5, 1], [8, 0]);
  p.reel = at(i, [0, 0], [3, 0], [5, 0.5], [6, 0.5], [8, 0]); p.roll += at(i, [0, 0], [6, -0.03], [9, 0.045], [12, -0.015], [16, 0]);
  p.hy = at(i, [0, BASE.hy], [4, 0.4], [6, 0.4], [8, 0.05], [12, 0.05], [16, BASE.hy]); p.hp = at(i, [0, BASE.hp], [6, -0.12], [9, 0.12], [16, BASE.hp]);
  p.ant = at(i, [0, 0], [4, 0.25], [7, 0.35], [9, -0.4], [11, 0.2], [13, -0.08], [16, 0]); p.scarf = u; p.hat = at(i, [0, 0], [7, 0], [8, 1.6], [10, 0]);
  p.tapL = at(i, [0, BASE.tapL], [6, -0.25], [8, 0.8], [12, -0.1], [16, BASE.tapL]); p.tapR = at(i, [0, BASE.tapR], [6, -0.3], [9, 0.6], [13, -0.15], [16, BASE.tapR]);
  // the float: plucked out, swung behind, thrown in an arc, down in its place
  if (i < 7) { p.bx = at(i, [0, -15], [3, -15], [6, -14]); p.bz = at(i, [0, 56], [1, 54], [3, 34], [5, -4], [6, -12]); p.by = at(i, [0, 0], [1, 7], [3, 46], [5, 70], [6, 66]); }
  else { p.bx = at(i, [7, -14], [12, -15]); p.bz = at(i, [7, -2, 'line'], [8, 28, 'line'], [11, 53, 'line'], [12, 56]); p.by = [78, 72, 52, 28, 9, -3, 1.5, -1, 0][i - 7] ?? 0; }
  p.slack = at(i, [0, 3], [2, 0], [6, 0], [8, 7], [10, 12], [12, 8], [16, 3]);
  if (i >= 12) { p.sp = (i - 12) / 4.5; p.sx = -15; p.sz = 56; p.sk = 0.42; }
  p.ringA = i >= 13 ? (i - 13) / 4 : i < 4 ? i / 4 : -1;
  p.heart = at(i, [0, 0], [4, 0.6], [8, 0], [12, 1], [16, 0]);
  return [p, i >= 3 && i <= 6 ? 'soft' : i === 9 ? 'blink' : i >= 12 && i <= 14 ? 'happy' : 'look'];
});

const HOLD: P = { ...BASE, lean: -0.08, sit: 1.4, hy: 0.62, hp: -0.1, el: 1.2, ry: -0.3, bend: 3, gx: -9.5, gy: 8, gz: 9, lx: 18.5, ly: 49, lz: 4, slack: 6 };
const caught = clip(36, (i, u) => {
  let p: P, face: Face = 'strain';
  if (i < 7) {
    // the heave: it leans right back, the rod doubles over, the fish comes up
    p = fight({ ...HOOKED }, i / 12, 1 - i / 14);
    const h = at(i, [0, 0], [3, 0.35], [6, 1]);
    p.lean -= 0.2 * h; p.el += 0.3 * h; p.bend += at(i, [0, 0], [4, 7], [6, 2]); p.bz -= 5 * h; p.bx -= p.bx * 0 + 0; p.roll += 0.05 * h; p.turn = i * 0.34;
    face = i < 1 ? 'alert' : 'strain';
  } else if (i < 26) {
    p = mix(mix({ ...HOOKED, lean: -0.36, el: 1.16 }, HOLD, at(i, [7, 0], [14, 1])), HOLD, 0);
    p.scarf = i / 12; p.ringA = -1; p.ringB = -1; p.turn = at(i, [7, 2.4], [13, 4]);
    p.reel = at(i, [7, 1], [8, 1], [11, 0]); p.oar = 0.12 * Math.sin((i - 7) * 0.6) * Math.max(0, 1 - (i - 7) / 16);
    face = i < 9 ? 'alert' : 'happy';
  } else {
    p = mix(HOLD, BASE, at(i, [27, 0], [32, 1]));
    p.scarf = i / 12; p.ringA = -1; p.ringB = -1;
    face = i < 31 ? 'look' : i === 33 ? 'blink' : 'look';
  }
  p.scarf = i / 12;
  // the boat answers every heave late
  p.roll += at(i, [0, 0], [6, 0], [9, -0.075], [13, 0.05], [17, -0.03], [21, 0.018], [27, 0], [30, 0.03], [33, -0.012], [36, 0]);
  p.pitch += at(i, [0, 0], [7, 0], [11, 0.03], [15, -0.02], [20, 0], [27, 0], [29, -0.028], [32, 0.014], [36, 0]);
  p.heave += Math.round(at(i, [0, 0], [6, 0], [8, 1], [11, -1.4], [15, 0], [36, 0]));
  p.lan += at(i, [0, 0], [7, 0], [10, 0.4], [14, -0.3], [18, 0.2], [22, -0.12], [27, 0], [30, 0.24], [33, -0.1], [36, 0]);
  if (i >= 7) p.ant = at(i, [7, -0.3], [9, 0.4], [12, -0.3], [15, 0.2], [18, -0.1], [21, 0.1], [24, 0], [28, 0.3], [31, -0.15], [34, 0]);
  // the fish: out of the water nose first, over the hat in an arc on the line, into the hand; up; nose first into the
  // bucket. (fx, fy, fz) is its lip
  if (i >= 6 && i <= 29) {
    p.fish = 1; p.flapT = i / 3; p.flap = at(i, [6, 5], [14, 6], [17, 4], [24, 3.6], [29, 2]); p.froll = 0.5;
    const up = Math.PI / 2;
    p.fx = at(i, [6, -14, 'line'], [8, -16, 'line'], [9, -14, 'line'], [10, -8, 'line'], [11, 2, 'line'], [12, 13, 'line'], [13, 22], [14, 28], [15, 31], [24, 31], [26, 24], [27, 18], [29, 18]);
    p.fy = at(i, [6, 4, 'line'], [7, 27, 'line'], [8, 50, 'line'], [9, 69, 'line'], [10, 81, 'line'], [11, 84, 'line'], [12, 79, 'line'], [13, 71], [14, 71], [15, 65], [24, 65], [26, 52], [27, 34, 'line'], [28, 14, 'line'], [29, 0]);
    p.fz = at(i, [6, 52, 'line'], [8, 44, 'line'], [9, 34, 'line'], [10, 22, 'line'], [11, 12, 'line'], [13, 5], [15, -3], [24, -3], [27, -1]);
    p.fa = at(i, [6, up, 'line'], [8, up - 0.05, 'line'], [9, up - 0.35, 'line'], [10, 0.75, 'line'], [11, 0.1, 'line'], [12, -0.5, 'line'], [13, -0.75], [15, 0.72], [24, 0.72], [26, -1.1], [27, -up]);
    // a wriggle in the hand
    if (i > 15 && i < 25) { p.fa += [0.22, 0, -0.24, 0][i % 4]; p.fy += [0, 1, 0, 0][i % 4]; }
    // the line runs to its lip, the float a little above
    if (i <= 13) { p.bx = p.fx; p.by = p.fy + (i < 9 ? 5 : 3); p.bz = p.fz; p.slack = at(i, [6, 0], [10, 0], [13, 5]); }
    // the hand goes up to meet it, and holds it round the middle
    const nose = RIGHT.clone().multiplyScalar(Math.cos(p.fa)).addScaledVector(SCREEN_UP, Math.sin(p.fa));
    const grab = V(p.fx, p.fy, p.fz).addScaledVector(nose, -12).add(V(0, -3.6, 0)), out = V(p.lx, p.ly, p.lz).lerp(V(22, 46, 6), at(i, [8, 0], [11, 1])).lerp(grab, at(i, [11, 0], [13, 1]));
    if (i >= 8 && i < 27) { p.lx = out.x; p.ly = out.y; p.lz = out.z; }
    if (i >= 27) { p.lx = 17; p.ly = 40; p.lz = 2; }
    if (i <= 14) { p.hp = at(i, [6, 0], [10, -0.42], [12, -0.36], [14, -0.12]); p.hy = at(i, [6, 0.1], [10, 0.3], [13, 0.8], [14, 0.62]); }
  }
  p.twist = at(i, [0, 0], [12, 0], [15, 0.16], [24, 0.16], [28, 0.34], [31, 0.2], [35, 0]);
  if (i >= 16 && i <= 25) { p.sit = 1.4 + [0, 1, 1.6, 1][i % 4] * 0.9; p.breath = 1; p.star = (i - 16) / 10; p.hr = [0, 0.09, 0, -0.09][Math.floor(i / 2) % 4]; p.tapL = [0.7, 0.2, -0.2, 0.2][i % 4]; p.tapR = [-0.2, 0.2, 0.7, 0.2][i % 4]; p.heart = 1; }
  // the float hangs from the raised rod until it is swung out again
  if (i >= 14) {
    p.bx = at(i, [14, -20], [16, -26], [28, -26], [31, -19], [34, -15]); p.bz = at(i, [14, 30], [16, 27], [18, 35], [21, 29], [24, 33], [28, 31], [31, 46], [34, 56]);
    p.by = at(i, [14, 44], [16, 48], [28, 48], [31, 38], [32, 20, 'line'], [33, 6], [34, -2.4], [35, 1], [36, 0]); p.slack = at(i, [16, 0], [31, 1], [34, 5], [36, 3]);
  }
  if (i >= 28) { p.hy = at(i, [28, 0.85], [31, 0.85], [34, BASE.hy]); p.hp = at(i, [28, 0.3], [31, 0.25], [34, BASE.hp]); }
  // the lid: up for it, down with a clap, two knocks from inside
  p.lid = at(i, [0, 0], [23, 0], [26, 1.75], [28, 1.75], [30, 0, 'line'], [31, 0.5], [32, 0.02], [33, 0.26], [34, 0]);
  p.lidY = at(i, [0, 0], [29, 0], [30, 0], [31, 2.6], [32, 0], [33, 1.2], [34, 0]) + (i < 7 ? p.lidY : 0);
  if (i >= 30 && i <= 34) { p.lx = at(i, [30, 18], [34, BASE.lx]); p.ly = at(i, [30, 38], [31, 40], [34, BASE.ly]); p.lz = at(i, [30, 2], [34, BASE.lz]); }
  // the water breaks as the fish leaves it, and once more, small, for the float
  if (i >= 6 && i <= 15) { p.sp = (i - 6) / 9.5; p.sx = -13; p.sz = 50; p.sk = 1.1; }
  if (i >= 34) { p.sp = (i - 34) / 3; p.sx = -15; p.sz = 56; p.sk = 0.35; }
  void u;
  return [p, face];
});

const rest = clip(24, (i, u) => {
  const p = afloat({ ...BASE }, u, 1);
  const e = at(i, [0, 0], [5, 1], [18, 1], [23, 0]);
  // the rod laid down over the knee and the rail, the line slack
  p.el = lerp(BASE.el, 0.34, e); p.gz = lerp(BASE.gz, 8, e); p.gy = lerp(BASE.gy, 6.4, e); p.bend = lerp(BASE.bend, 2, e); p.slack = lerp(BASE.slack, 9, e) ; p.lean = lerp(p.lean, -0.1, e);
  p.breath = 0.5 - 0.5 * Math.cos(u * TAU);
  // a look down at the bucket, a pat, a knock back
  p.hy = lerp(BASE.hy, 0.95, e); p.hp = lerp(BASE.hp, 0.2, e); p.hr = -0.1 * e; p.twist = 0.12 * e;
  const pat = [0, 0, 0, 0, 0, 0, 0, 1, 0, 1, 0, 1, 0, 0, 0][i] ?? 0;
  p.lx = lerp(BASE.lx, 16, e); p.ly = lerp(BASE.ly, 27 - pat * 1.8 + (i >= 13 && i <= 18 ? [3, 4, 2, 3, 1, 1][i - 13] : 0), e) + 4 * Math.sin(clamp(i / 5) * Math.PI) + 3 * Math.sin(clamp((i - 18) / 5) * Math.PI); p.lz = lerp(BASE.lz, 1, e);
  p.lidY = [2, 0.6, 1.4, 0][i - 13] ?? 0; p.lid = [0.2, 0.06, 0.12, 0][i - 13] ?? 0;
  p.scarf = u; p.sway = 1.2 * wave(u, 1); p.by = 0.6 * wave(u, 2); p.ringA = i < 14 ? i / 14 : -1;
  p.tapL = BASE.tapL + 0.28 * wave(u, 2); p.tapR = BASE.tapR - 0.28 * wave(u, 2); p.ant = at(i, [0, 0], [4, -0.25], [7, 0.12], [9, 0], [19, 0], [21, 0.2], [23, 0]);
  p.heart = 0.5 + 0.5 * wave(u, 2, -0.25);
  return [p, i === 4 || i === 20 ? 'blink' : i >= 13 && i <= 18 ? 'happy' : i >= 5 && i < 13 ? 'soft' : 'look'];
});

export const figure: FigureDef = {
  name: 'fisher', scale: 1, ground: 0, build,
  clips: { idle, cast, strike, bite, catch: caught, rest },
};
