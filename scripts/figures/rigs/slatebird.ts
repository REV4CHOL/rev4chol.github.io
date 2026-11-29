/** THE SLATE BIRD: a crow of the camera department. Its beak is a clapperboard: the upper beak the striped clap stick,
 *  hinged at the head, the lower beak the slate itself (chalk marks on its sides, the striped stick along its top).
 *  A round slate-grey body, two ultramarine slab wings, thin bone legs, and a tail fan of three film-strip feathers.
 *  It perches on things and claps: MARK IT. */
import { Group, Mesh, type Material, type Object3D, type ShaderMaterial } from 'three';
import { ballG, boxG, canvas2d, cylG, F, Rig, tex, type Kit } from '../../../src/works/list-machines';
import { RAMPS, type Ink } from '../../../src/works/machines';
import { breathe, swing, type ClipDef, type FigureDef } from '../figures';

const BONE = '#EDEDE6', NIGHT = '#0A0A12', DEEP = '#151b55', STEEL_D = '#262074', STEEL_M = '#5f63a8', GLASS = '#B79CFF';

let pose: Group | null = null;
let head: Object3D | null = null;
let stick: Object3D | null = null;
let slate: Object3D | null = null;
let wings: Object3D[] = [];
let legs: Object3D[] = [];
let tail: Object3D | null = null;
let spark: Object3D[] = [];
let eyes: ShaderMaterial[] = [];
let eyeOpen: ReturnType<typeof tex>[] = [];
let eyeShut: ReturnType<typeof tex>[] = [];

/** a box in one ink with some of its faces painted (all one part: one id) */
function painted(k: Kit, w: number, h: number, d: number, ink: Ink, faces: Partial<Record<number, HTMLCanvasElement>>): Mesh {
  const id = k.id();
  const plain = k.ink(ink, id);
  const mats: Material[] = [plain, plain, plain, plain, plain, plain];
  for (const [f, c] of Object.entries(faces)) if (c) mats[Number(f)] = k.mat(RAMPS[ink], id, { map: tex(c) });
  return new Mesh(boxG(w, h, d), mats);
}

/** the clap stick's bars, bone and night, `band` px wide; `slant` leans them (1 one way, -1 the other, 0 square) */
function stripes(w: number, h: number, band: number, slant = 1): HTMLCanvasElement {
  const [c, g] = canvas2d(w, h);
  for (let x = 0; x < w; x++) for (let y = 0; y < h; y++) {
    g.fillStyle = Math.floor((x + slant * y + 64) / band) % 2 ? STEEL_D : BONE;
    g.fillRect(x, y, 1, 1);
  }
  return c;
}

/** the slate's side: the lower stick's bars along its top, then the board in night blue with chalk ticks (scene,
 *  take), a bone rim at its foot */
function slateSide(front: 'left' | 'right'): HTMLCanvasElement {
  const [c, g] = canvas2d(12, 6);
  g.drawImage(stripes(12, 2, 3, 0), 0, 0);
  g.fillStyle = DEEP; g.fillRect(0, 2, 12, 3);
  g.fillStyle = BONE; g.fillRect(0, 5, 12, 1);
  g.fillStyle = '#c4c4bc';
  const at = (x: number, w: number) => (front === 'left' ? x : 12 - x - w);
  g.fillRect(at(1, 3), 3, 3, 1); g.fillRect(at(5, 1), 3, 1, 1); g.fillRect(at(7, 3), 3, 3, 1);
  return c;
}

/** the head's side with its eye toward the front; `shut` draws the lid */
function eyeSide(front: 'left' | 'right', shut: boolean): HTMLCanvasElement {
  const [c, g] = canvas2d(8, 8);
  g.fillStyle = '#a9abc9'; g.fillRect(0, 0, 8, 8);
  g.fillStyle = STEEL_M; g.fillRect(0, 6, 8, 2);
  const x = front === 'left' ? 1 : 3;
  if (shut) { g.fillStyle = NIGHT; g.fillRect(x, 3, 4, 1); }
  else {
    g.fillStyle = BONE; g.fillRect(x, 1, 4, 4);
    g.fillStyle = NIGHT; g.fillRect(front === 'left' ? x : x + 2, 2, 2, 3);
    g.fillStyle = '#C8FF00'; g.fillRect(front === 'left' ? x : x + 3, 2, 1, 1);
  }
  return c;
}

/** a film-strip feather: night film, bone perforations at both edges, lavender frames */
function filmFeather(): HTMLCanvasElement {
  const [c, g] = canvas2d(4, 12);
  g.fillStyle = STEEL_D; g.fillRect(0, 0, 4, 12);
  for (let y = 0; y < 12; y++) {
    g.fillStyle = y % 2 ? STEEL_D : BONE;
    g.fillRect(0, y, 1, 1); g.fillRect(3, y, 1, 1);
  }
  g.fillStyle = GLASS; g.fillRect(1, 1, 2, 3); g.fillRect(1, 5, 2, 3); g.fillRect(1, 9, 2, 2);
  return c;
}

function build(k: Kit): Rig {
  const r = new Rig('slatebird');
  wings = []; legs = []; spark = []; eyes = []; eyeOpen = []; eyeShut = [];
  pose = new Group();
  r.group.add(pose);

  r.add(k.solid(ballG(4.3), 'steel'), [0, 0, 0], [0, 0, 0], pose);
  // the head: a block with an eye a side; the beak hangs from it
  head = new Group();
  r.add(head, [0, 5.4, 2.6], [0, 2.6, 1.6], pose);
  const hd = painted(k, 4.2, 4, 4.2, 'steel', { [F.px]: eyeSide('left', false), [F.nx]: eyeSide('right', false) });
  r.add(hd, [0, 0, 0], [0, 0, 0], head);
  const mats = hd.material as Material[];
  for (const [f, side] of [[F.px, 'left'], [F.nx, 'right']] as const) {
    const m = mats[f] as ShaderMaterial;
    eyes.push(m);
    eyeOpen.push(tex(eyeSide(side, false)));
    eyeShut.push(tex(eyeSide(side, true)));
  }
  // the lower beak: the slate, its top edge the lower stick
  slate = r.add(painted(k, 3, 3, 7, 'steel', { [F.px]: slateSide('left'), [F.nx]: slateSide('right'), [F.py]: stripes(6, 14, 4, -1), [F.pz]: stripes(6, 6, 3, 0) }), [0, -1.4, 5.4], [0, -0.6, 1.2], head);
  // the upper beak: the clap stick, hinged at the head's brow
  stick = new Group();
  r.add(stick, [0, 0.55, 2], [0, 0.25, 0.9], head);
  const st = painted(k, 3.2, 1.5, 8, 'bone', { [F.px]: stripes(12, 3, 3, 0), [F.nx]: stripes(12, 3, 3, 0), [F.py]: stripes(6, 16, 4, 1), [F.ny]: stripes(6, 16, 4, 1), [F.pz]: stripes(6, 3, 3, 0) });
  st.position.set(0, 0.75, 4);
  stick.add(st);
  // the spark at the hinge: the site's plus, lime, seen only at the snap
  for (const g of [boxG(0.8, 5, 0.8), boxG(5, 0.8, 0.8), boxG(0.8, 0.8, 5)]) spark.push(r.add(k.beam(g, '#C8FF00', 0.95), [2.2, 2.6, 4.4], [0.6, 0.6, 0.6], head));
  for (const g of [boxG(0.6, 2.6, 0.6), boxG(2.6, 0.6, 0.6)]) spark.push(r.add(k.beam(g, '#C8FF00', 0.95), [-1.4, 2.4, 9.6], [0, 0.6, 0.6], head));

  // the wings: ultramarine slabs hinged at the shoulder
  for (const s of [-1, 1]) {
    const w = new Group();
    r.add(w, [s * 3.9, 1.6, -0.4], [s * 2.6, 0.4, 0], pose);
    const m = k.solid(boxG(1, 3.4, 7), 'body');
    m.position.set(s * 0.5, -1.7, -1);
    w.add(m);
    wings.push(w);
  }
  // the legs and their feet
  for (const s of [-1, 1]) {
    legs.push(r.add(k.solid(cylG(0.45, 3.6, 'y', 4), 'bone'), [s * 1.5, -5.6, 0.4], [0, -1.1, 0], pose));
    legs.push(r.add(k.solid(boxG(1.6, 0.7, 2.4), 'bone'), [s * 1.5, -7.6, 1], [0, -1.4, 0.2], pose));
  }
  // the tail: three film-strip feathers in a fan
  tail = new Group();
  r.add(tail, [0, 0.8, -3.8], [0, 0.8, -2.8], pose);
  const film = filmFeather();
  for (const a of [-0.5, 0, 0.5]) {
    const f = new Group();
    f.rotation.set(0.55, a, 0);
    const m = painted(k, 1.8, 0.6, 6.4, 'steel', { [F.py]: film });
    m.position.set(0, 0, -3.2);
    f.add(m);
    tail.add(f);
  }
  return r;
}

/** the eyes open or shut */
const blink = (shut: boolean): void => { eyes.forEach((m, j) => { m.uniforms.uMap.value = shut ? eyeShut[j] : eyeOpen[j]; }); };
/** the beak open by `a` radians */
const beak = (a: number): void => { if (stick) stick.rotation.x = -a; };
/** wings out by `a` (0 folded at the sides, PI / 2 straight out) */
const spread = (a: number): void => { wings.forEach((w, j) => { w.rotation.z = (j ? 1 : -1) * a; }); };
/** the legs drawn up under the body, the feet back */
const tuck = (): void => {
  legs.forEach((l, j) => {
    l.position.y += 2.2; l.position.z -= 1.6;
    l.rotation.x = 1.1;
    if (j % 2) { l.position.y += 0.8; l.position.z -= 1.4; }
  });
};

const fly = (turn: number): ClipDef => ({
  frames: 8,
  pose: (i, n) => ({ open: 0.3, turn, rise: Math.round(1 + swing(i + 0.25, n, 2)) }),
  apply: (i, n) => {
    // two beats: down (the push, rising) then up
    spread(1.45 + swing(i + 0.25, n, 2) * 0.95);
    tuck();
    if (pose) pose.rotation.x = 0.28;
    if (tail) tail.rotation.x = -0.25;
    if (head) head.rotation.x = -0.2;
  },
});

export const figure: FigureDef = {
  name: 'slatebird', scale: 2, ground: -8.3, build,
  rest: () => {
    blink(false); beak(0.04); spread(0.35);
    spark.forEach((s) => { s.visible = false; });
    legs.forEach((l) => { l.rotation.x = 0; });
    if (pose) pose.rotation.set(0, 0, 0);
    if (head) head.rotation.set(0, 0, 0);
    if (tail) tail.rotation.set(0, 0, 0);
  },
  clips: {
    // perched: it breathes, cocks its head one way and the other, blinks, and mouths a soft half-clap once
    idle: {
      frames: 24,
      pose: (i, n) => ({ open: breathe(i, n, 0.1, 0.42) }),
      apply: (i, n) => {
        if (head) { head.rotation.z = swing(i, n, 1) * 0.22; head.rotation.y = swing(i, n, 1) * 0.25; }
        if (tail) tail.rotation.x = swing(i, n, 2) * 0.12;
        blink(i === 6 || i === 7);
        const open = [0, 0.25, 0.45, 0.45, 0.2][i - 15] ?? 0;
        beak(0.04 + open);
        spread(0.35 + breathe(i, n, 0, 0.1));
      },
    },
    'move.sw': fly(0),
    'move.se': fly(Math.PI / 2),
    'move.ne': fly(Math.PI),
    'move.nw': fly(-Math.PI / 2),
    // THE CLAP: the stick lifts wide over five frames, snaps shut in one; a lime spark at the hinge, a little hop back
    act: {
      frames: 12,
      pose: (i, n) => ({ open: i < 5 ? 0.1 + i * 0.04 : breathe(i, n, 0.1, 0.42) * (i === 5 ? 1.3 : 1), rise: [0, 0, 0, 0, 0, 0, 3, 4, 3, 1, 0, 0][i] }),
      apply: (i) => {
        const a = [0.04, 0.22, 0.42, 0.58, 0.7, 0, 0, 0.04, 0.04, 0.04, 0.04, 0.04][i];
        beak(a);
        if (slate) slate.position.y -= [0, 0.2, 0.4, 0.6, 0.7, 0, 0, 0, 0, 0, 0, 0][i];
        if (head) head.rotation.x = [0, -0.06, -0.12, -0.18, -0.24, 0.2, 0.12, 0.05, 0, 0, 0, 0][i];
        if (pose) pose.rotation.x = [0, 0, 0, 0, 0, -0.15, -0.2, -0.12, -0.05, 0, 0, 0][i];
        spread(0.35 + [0, 0, 0.1, 0.2, 0.3, 1.2, 1.0, 0.6, 0.3, 0.1, 0, 0][i]);
        spark.forEach((s, j) => { s.visible = i === 5 || (i === 6 && j >= 3); });
        blink(i === 5);
        if (tail) tail.rotation.x = [0, 0, 0, 0, 0, 0.3, 0.2, 0.1, 0, 0, 0, 0][i];
      },
    },
  },
};
