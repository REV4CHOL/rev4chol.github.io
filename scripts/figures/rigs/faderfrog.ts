/** THE FADER FROG: a frog that is a mixing desk's channel strip. A squat ultramarine body with the strip's scale
 *  painted down its back and a fader slot in it, the bone fader cap sliding as it breathes; two knobs for eyes, their
 *  lime pointers turning each its own way; a wide mouth that is a level meter (dark lime through lime to pink); strong
 *  folded lavender hind legs. It hops. Its trick is THE CROAK: the meter runs up into the pink, the eyes pop up on
 *  their float, and a ring of sound in dithered light spreads from it and fades. */
import { type CanvasTexture, type Mesh, type Object3D, type ShaderMaterial } from 'three';
import { boxG, canvas2d, cylG, Rig, ringG, tex, type Kit } from '../../../src/works/list-machines';
import { RAMPS } from '../../../src/works/machines';
import { breathe, swing, TAU, type ClipDef, type FigureDef } from '../figures';

const SCALE = 1.6, BW = 11, BH = 4.6, BD = 9.5, BY = 3.3;
let body: Mesh | null = null;
let fader: Object3D | null = null;
let knobs: Object3D[] = [];
let skirts: Object3D[] = [];
let thighs: Object3D[] = [];
let feet: Object3D[] = [];
let hands: Object3D[] = [];
let rings: Mesh[] = [];
let meterG: CanvasRenderingContext2D | null = null;
let meterT: CanvasTexture | null = null;

/** the meter's lights, left to right, and the mouth they sit in, on the body's front face */
const LIGHTS = ['#94c200', '#94c200', '#C8FF00', '#C8FF00', '#FF2E63', '#FF2E63'];
const FW = Math.round(BW * SCALE), FH = Math.round(BH * SCALE);
function meter(level: number): void {
  const g = meterG;
  if (!g || !meterT) return;
  g.fillStyle = RAMPS.body[1]; g.fillRect(0, 0, FW, FH);
  g.fillStyle = '#0a0c2a'; g.fillRect(0, 1, FW, 5);
  const x0 = Math.round((FW - (LIGHTS.length * 3 - 1)) / 2);
  LIGHTS.forEach((c, j) => {
    g.fillStyle = j < level ? c : '#262074';
    g.fillRect(x0 + j * 3, 2, 2, 3);
  });
  meterT.needsUpdate = true;
}

/** the channel strip's scale beside the fader slot, on the body's top */
function stripTop(): HTMLCanvasElement {
  const w = Math.round(BW * SCALE), h = Math.round(BD * SCALE);
  const [c, g] = canvas2d(w, h);
  g.fillStyle = RAMPS.body[2]; g.fillRect(0, 0, w, h);
  g.fillStyle = RAMPS.body[1]; g.fillRect(0, 0, 1, h); g.fillRect(w - 1, 0, 1, h);
  g.fillStyle = '#EDEDE6';
  for (let y = 3; y < h - 2; y += 2) { const l = (y - 3) % 6 === 0 ? 2 : 1; g.fillRect(Math.round(w / 2) - 3 - l + 1, y, l, 1); g.fillRect(Math.round(w / 2) + 2, y, l, 1); }
  return c;
}

/** a knob's top: steel, its lime pointer from the middle to the rim */
function knobTop(): HTMLCanvasElement {
  const [c, g] = canvas2d(9, 9);
  for (let y = 0; y < 9; y++) for (let x = 0; x < 9; x++) {
    const d = Math.hypot(x - 4, y - 4);
    g.fillStyle = d > 3.8 ? '#5f63a8' : '#EDEDE6';
    g.fillRect(x, y, 1, 1);
  }
  g.fillStyle = '#C8FF00'; g.fillRect(4, 0, 1, 3);
  g.fillStyle = '#0a0c2a'; g.fillRect(3, 3, 3, 3);
  return c;
}

function build(k: Kit): Rig {
  const r = new Rig('faderfrog');
  knobs = []; skirts = []; thighs = []; feet = []; hands = []; rings = [];
  const [mc, mg] = canvas2d(FW, FH);
  meterG = mg; meterT = tex(mc);
  const id = k.id(), plain = k.ink('body', id);
  body = k.solid(boxG(BW, BH, BD), 'body', id);
  body.material = [plain, plain, k.mat(RAMPS.body, id, { map: tex(stripTop()) }), plain, k.mat(RAMPS.body, id, { map: meterT }), plain];
  meter(3);
  r.add(body, [0, BY, 0], [0, 0, 0]);
  // the fader: its slot down the back, the bone cap riding it
  r.add(k.solid(boxG(1.4, 0.6, BD - 3), 'rubber'), [0, BY + BH / 2 + 0.3, -1.4], [0, 0.6, 0]);
  fader = r.add(k.solid(boxG(3.4, 1.6, 1.8), 'bone'), [0, BY + BH / 2 + 1.2, -2], [0, 1.6, 0]);
  // the knob eyes, on their floats: a bone skirt and the steel knob with its pointer
  const face = tex(knobTop());
  for (const s of [-1, 1]) {
    skirts.push(r.add(k.solid(cylG(2.8, 0.8, 'y', 14), 'glass'), [s * 3.2, BY + BH / 2 + 0.6, 2.6], [s * 0.6, 1.8, 0.6]));
    const kid = k.id(), ks = k.ink('steel', kid);
    const knob = k.solid(cylG(2.3, 1.8, 'y', 12), 'steel', kid);
    knob.material = [ks, k.mat(RAMPS.steel, kid, { map: face }), ks];
    knobs.push(r.add(knob, [s * 3.2, BY + BH / 2 + 2, 2.6], [s * 0.6, 2.6, 0.6]));
  }
  // the hind legs folded at the sides, the feet flat under them; small front hands
  for (const s of [-1, 1]) {
    const th = k.solid(boxG(2.6, 3.2, 5.6), 'glass');
    th.rotation.x = -0.35;
    thighs.push(r.add(th, [s * 6.6, 2.6, -2.4], [s * 1.6, 0, -0.6]));
    feet.push(r.add(k.solid(boxG(2.8, 0.9, 4.6), 'glass'), [s * 7, 0.45, 1], [s * 1.8, 0, 0.6]));
    hands.push(r.add(k.solid(boxG(1.4, 2.2, 1.6), 'steel'), [s * 3.8, 1, 4.4], [s * 0.6, -0.2, 1.2]));
  }
  // the croak's ring of sound: five widths of dithered light, shown one after the other
  for (const R of [7, 9.5, 12, 14.5, 17]) {
    const m = k.beam(ringG(R, 0.9, 'y'), '#C8FF00', 0.7);
    m.position.set(0, BY, 0);
    r.group.add(m);
    rings.push(m);
  }
  return r;
}

const keep = (m: Mesh, v: number): void => { (m.material as ShaderMaterial).uniforms.uKeep.value = v; };
const turnEyes = (a: number, b: number): void => { if (knobs[0]) knobs[0].rotation.y = a; if (knobs[1]) knobs[1].rotation.y = b; };
const lift = (objs: Object3D[], y: number): void => { objs.forEach((o) => { o.position.y += y; }); };

/** THE HOP, one in ten frames: crouch, leap (up 9), land with a squash, settle */
const RISE = [0, 0, 4, 8, 9, 8, 5, 0, 0, 0];
const hopClip = (turn: number): ClipDef => ({
  frames: 10,
  pose: (i) => ({ open: i >= 2 && i <= 6 ? 0.3 : 0.12, rise: RISE[i], turn }),
  apply: (i) => {
    const crouch = i === 1 || i === 7 ? 1 : i === 8 ? 0.5 : 0;
    const air = i >= 2 && i <= 6 ? Math.sin(((i - 1.5) / 5.5) * Math.PI) : 0;
    if (body) {
      body.scale.set(1 + 0.1 * crouch, 1 - 0.16 * crouch + 0.06 * air, 1 - 0.04 * crouch + 0.05 * air);
      body.position.y -= crouch * 0.6;
      body.rotation.x = i === 2 || i === 3 ? -0.18 : i === 6 ? 0.12 : 0;
    }
    lift([fader!, ...knobs, ...skirts], -crouch * 1.1 - (i === 6 ? 0.8 : 0));
    // the legs kick out behind in the air, fold under at the crouch
    thighs.forEach((t) => { t.rotation.x = -0.35 + air * 0.9; t.position.z -= air * 1.6; t.position.y -= crouch * 0.5; });
    feet.forEach((f) => { f.position.z -= air * 4.2; f.position.y += air * 0.4; });
    hands.forEach((h) => { h.position.z += air * 1.4; h.position.y += air * 0.6; });
    if (fader) fader.position.z += air * -2 + crouch * 1.2;
    meter(i >= 2 && i <= 5 ? 5 + Math.min(2, i - 2) : i === 6 ? 4 : 3);
    turnEyes(air * 0.6, -air * 0.6);
  },
});

export const figure: FigureDef = {
  name: 'faderfrog', scale: SCALE, ground: 0, build,
  rest: () => {
    if (body) { body.scale.setScalar(1); body.rotation.x = 0; }
    turnEyes(0, 0);
    thighs.forEach((t) => { t.rotation.x = -0.35; });
    rings.forEach((m) => { m.visible = false; m.scale.setScalar(1); });
    meter(3);
  },
  clips: {
    idle: {
      frames: 24,
      pose: (i, n) => ({ open: breathe(i, n, 0.08, 0.3) }),
      apply: (i, n) => {
        const b = 0.5 - 0.5 * Math.cos((i / n) * TAU);
        if (body) body.scale.set(1 + 0.04 * b, 1 + 0.06 * b, 1);
        // the fader rides the breath, the meter pulses three times, the eyes turn each its own way
        if (fader) fader.position.z += -1.6 + 3.6 * b;
        meter(2 + Math.round(2.4 * Math.abs(Math.sin((i / n) * Math.PI * 3))));
        turnEyes(swing(i, n, 1) * 1.1, -swing(i, n, 2) * 0.8);
      },
    },
    'move.sw': hopClip(0),
    'move.se': hopClip(Math.PI / 2),
    'move.ne': hopClip(Math.PI),
    'move.nw': hopClip(-Math.PI / 2),
    // THE CROAK
    act: {
      frames: 14,
      pose: (i) => ({ open: i >= 4 && i <= 10 ? 0.4 : 0.12 }),
      apply: (i) => {
        const swell = i >= 3 && i <= 9 ? Math.sin(((i - 2.5) / 7.5) * Math.PI) : 0;
        if (body) body.scale.set(1 + 0.12 * swell, 1 + 0.1 * swell, 1 + 0.06 * swell);
        meter(i < 7 ? Math.min(7, 2 + i) : i < 10 ? 7 : Math.max(2, 7 - (i - 9) * 2));
        // the eyes pop up on their float and spin, then settle back
        const pop = i >= 4 && i <= 10 ? Math.sin(((i - 3.5) / 7.5) * Math.PI) : 0;
        lift(knobs, pop * 4);
        lift(skirts, pop * 2.4);
        turnEyes((i / 14) * TAU, -(i / 14) * TAU);
        if (fader) fader.position.z += 2.2 * swell;
        // the ring: born at the croak's peak, it spreads one width a frame and thins away
        rings.forEach((m, j) => {
          const age = i - 5 - j;
          m.visible = age === 0 || age === 1;
          keep(m, age === 0 ? 0.8 - j * 0.1 : 0.32);
        });
      },
    },
  },
};
