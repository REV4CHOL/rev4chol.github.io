/** THE REEL SNAIL: a snail whose shell is a film reel standing on its edge. Two steel flanges with their three holes,
 *  the film wound between them with its lime sync marks, the reel rolling as the soft lavender foot carries it; two
 *  eye stalks; a short tail of film strip (the calibration bars in its frames) trailing behind. Its trick: it pulls
 *  into the reel, the reel spins a full turn like a rewind, and it comes out again. */
import { Group, type Mesh, type Object3D } from 'three';
import { ballG, boxG, canvas2d, cylG, F, Rig, tex, type Kit } from '../../../src/works/list-machines';
import { RAMPS } from '../../../src/works/machines';
import { breathe, swing, TAU, type ClipDef, type FigureDef } from '../figures';

/** the reel turns about its own axle (x); these all turn together */
let reel: Object3D[] = [];
/** the foot's three lumps, rear to front, and the neck */
let foot: Mesh[] = [];
let neck: Mesh | null = null;
/** what pulls into the reel: the head, the stalks, the eyes */
let head: Object3D[] = [];
let stalks: Object3D[] = [];
let tail: Object3D[] = [];

const THIRD = TAU / 3;
const FOOT_SCALE: [number, number, number] = [1, 0.62, 1.55];

/** a reel's flange seen face on: the steel plate, its rim, three holes, the bone hub */
function reelFace(): HTMLCanvasElement {
  const [c, g] = canvas2d(24, 24);
  for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) {
    const px = x + 0.5 - 12, py = y + 0.5 - 12, d = Math.hypot(px, py);
    if (d > 12) continue;
    let col = d > 10.6 ? '#c4c4bc' : d > 9.6 ? '#262074' : d > 2.8 ? '#5f63a8' : d > 1.8 ? '#262074' : '#EDEDE6';
    // three holes, a third of a turn apart
    for (let h = 0; h < 3; h++) {
      const a = (h / 3) * TAU - Math.PI / 2, hx = Math.cos(a) * 6.2, hy = Math.sin(a) * 6.2;
      if (Math.hypot(px - hx, py - hy) < 2.7) col = '#0a0a12';
    }
    g.fillStyle = col; g.fillRect(x, y, 1, 1);
  }
  return c;
}

/** a length of the tail's film: bone perforations along both edges, two frames of picture between them (the site's
 *  own colours, as the calibration bars run) */
const PICTURES = [['#B79CFF', '#C8FF00'], ['#FF2E63', '#B79CFF'], ['#2418FF', '#EDEDE6']];
function filmPiece(j: number): HTMLCanvasElement {
  const [c, g] = canvas2d(8, 6);
  g.fillStyle = '#16162a'; g.fillRect(0, 0, 8, 6);
  g.fillStyle = '#c4c4bc';
  for (let x = j % 2; x < 8; x += 2) { g.fillRect(x, 0, 1, 1); g.fillRect(x, 5, 1, 1); }
  PICTURES[j % 3].forEach((col, f) => { g.fillStyle = col; g.fillRect(f * 4 + 1, 1, 3, 4); });
  return c;
}

function build(k: Kit): Rig {
  const r = new Rig('reelsnail');
  reel = []; foot = []; head = []; stalks = []; tail = [];
  const face = tex(reelFace());
  // the reel: two flanges a little apart, the wound film between them
  const RY = 10, RZ = -3.5;
  for (const s of [-1, 1]) {
    const id = k.id();
    const plate = k.ink('steel', id), painted = k.mat(RAMPS.steel, id, { map: face });
    const fl = k.solid(cylG(7.2, 0.8, 'x', 20), 'steel');
    fl.material = [plate, painted, painted];
    reel.push(r.add(fl, [s * 2.1, RY, RZ], [s * 1.6, 1.2, -0.4]));
  }
  const pack = new Group();
  pack.add(k.solid(cylG(5.4, 3.2, 'x', 18), 'rubber'));
  pack.add(k.solid(cylG(1.3, 5.4, 'x', 8), 'bone'));
  const markId = k.id();
  for (let h = 0; h < 3; h++) {
    const a = (h / 3) * TAU, m = k.solid(boxG(3.4, 1.2, 1.2), 'sgn', markId);
    m.position.set(0, Math.cos(a) * 5.3, Math.sin(a) * 5.3);
    m.rotation.x = -a;
    pack.add(m);
  }
  reel.push(r.add(pack, [0, RY, RZ], [0, 1.2, -0.4]));

  // the foot: three soft lumps along the ground, the neck rising to the head
  const lumps: [number, number][] = [[-7.5, 2.5], [-2, 3.1], [3.6, 3], [8.4, 2.4]];
  lumps.forEach(([z, rad], j) => {
    const m = k.solid(ballG(rad), 'glass');
    m.scale.set(...FOOT_SCALE);
    foot.push(r.add(m, [0, 1.6 - (j === 3 ? 0.3 : 0), z], [0, -0.3, (j - 1.5) * 1.4]) as Mesh);
  });
  neck = k.solid(ballG(2.3), 'glass');
  neck.scale.set(1, 1.4, 1);
  r.add(neck, [0, 4.6, 10.6], [0, 0.4, 2.2]);
  const hd = k.solid(ballG(2.6), 'wool');
  head.push(r.add(hd, [0, 7.6, 12.2], [0, 1, 2.8]));
  for (const s of [-1, 1]) {
    const st = k.solid(cylG(0.55, 4.6, 'y', 5), 'glass');
    st.rotation.z = -s * 0.3;
    st.rotation.x = 0.25;
    stalks.push(r.add(st, [s * 1.4, 11.4, 13], [s * 0.5, 2.2, 3]));
    const eye = k.solid(ballG(1.25), 'bone');
    stalks.push(r.add(eye, [s * 2.1, 14, 13.7], [s * 0.7, 3, 3.2]));
    stalks.push(r.add(k.solid(boxG(0.9, 0.9, 0.5), 'deep'), [s * 2.1, 14, 14.9], [s * 0.7, 3, 3.2]));
  }
  // the tail: the film run off the reel's foot, two lengths of strip on the ground, its frames to the sky
  [[-11.6, 1.6], [-16.8, 0.9], [-22, 0.5]].forEach(([z, y], j) => {
    const t = k.skinned(boxG(5.4, 0.5, 4.2), 'rubber', F.py, { map: tex(filmPiece(j)) });
    t.rotation.y = Math.PI / 2;
    tail.push(r.add(t, [0, y, z], [0, 0.2, -1.2 * (j + 1)]));
  });
  return r;
}

const turnReel = (a: number): void => { reel.forEach((p) => { p.rotation.x = a; }); };
const sway = (i: number, n: number, amt: number, beats = 2): void => {
  stalks.forEach((p, j) => {
    const s = j < 3 ? -1 : 1, w = swing(i, n, beats) * amt * (s < 0 ? 1 : -0.8);
    const k = j % 3 === 0 ? 0.5 : 1; // the stalk bends half as far as the eye at its tip
    p.position.x += w * 1.4 * k;
    p.position.z += Math.abs(w) * 0.5 * k;
    if (j % 3 === 0) p.rotation.z = -s * 0.3 - w * 0.25;
  });
};
const wag = (i: number, n: number, amt: number): void => {
  tail.forEach((p, j) => { p.position.y += Math.max(0, swing(i, n, 2) * (j + 1) * amt); p.rotation.z = swing(i, n, 2) * 0.12 * (j + 1); });
};

/** the crawl: a wave of the foot from tail to head, the reel rolling a third of a turn (its three marks: it closes) */
const crawl = (turn: number): ClipDef => ({
  frames: 12,
  pose: (i, n) => ({ open: breathe(i, n, 0.12, 0.26), turn }),
  apply: (i, n) => {
    const ph = (i / n) * TAU;
    foot.forEach((m, j) => {
      const w = Math.sin(ph - j * 1.3);
      m.position.z += w * 1.1;
      m.scale.z = FOOT_SCALE[2] * (1 + 0.16 * Math.cos(ph - j * 1.3));
      m.scale.y = FOOT_SCALE[1] * (1 - 0.1 * Math.cos(ph - j * 1.3));
    });
    const reach = Math.sin(ph - 3.9);
    for (const p of [...head, ...stalks]) p.position.z += reach * 1.4;
    if (neck) { neck.position.z += reach * 0.9; neck.scale.y = 1.4 - 0.15 * reach; }
    turnReel((i / n) * THIRD);
    sway(i, n, 0.35, 1);
    wag(i, n, 0.3);
  },
});

export const figure: FigureDef = {
  name: 'reelsnail', scale: 1.5, ground: -0.4, build,
  rest: () => {
    turnReel(0);
    foot.forEach((m) => { m.scale.set(...FOOT_SCALE); });
    if (neck) { neck.scale.set(1, 1.4, 1); neck.visible = true; }
    for (const p of [...head, ...stalks]) { p.visible = true; p.scale.setScalar(1); }
    stalks.forEach((p, j) => { if (j % 3 === 0) p.rotation.z = -(j < 3 ? -1 : 1) * 0.3; });
    tail.forEach((p) => { p.rotation.z = 0; });
  },
  clips: {
    idle: {
      frames: 24,
      pose: (i, n) => ({ open: breathe(i, n, 0.08, 0.32) }),
      apply: (i, n) => {
        turnReel((i / n) * THIRD);
        sway(i, n, 0.6, 2);
        const b = 0.5 - 0.5 * Math.cos((i / n) * TAU);
        foot[1].scale.y = FOOT_SCALE[1] * (1 + 0.12 * b);
        wag(i, n, 0.15);
      },
    },
    'move.sw': crawl(0),
    'move.se': crawl(Math.PI / 2),
    'move.ne': crawl(Math.PI),
    'move.nw': crawl(-Math.PI / 2),
    // THE REWIND: it pulls into the reel, the reel spins a full fast turn, it comes out again
    act: {
      frames: 16,
      pose: (i) => ({ open: i >= 5 && i <= 11 ? 0.42 : 0.1 }),
      apply: (i) => {
        // in: 0..4, hidden 5..11, out: 12..15
        const k = i <= 4 ? i / 4 : i <= 11 ? 1 : (15 - i) / 4 + 0.001;
        const e = k * k * (3 - 2 * k);
        for (const p of [...head, ...stalks]) {
          p.position.z -= e * 8;
          p.position.y -= e * 4;
          p.scale.setScalar(Math.max(0.05, 1 - e * 0.9));
          p.visible = e < 0.85;
        }
        if (neck) { neck.position.z -= e * 6; neck.scale.y = 1.4 - e * 0.9; neck.visible = e < 0.9; }
        foot.forEach((m, j) => { m.position.z -= e * (j - 0.5) * 2.2; m.scale.z = FOOT_SCALE[2] * (1 - 0.3 * e); });
        // the spin: a whole turn over the hidden frames, eased in and out (a little wind-up back first)
        const s = i < 4 ? -0.12 * Math.sin((i / 4) * Math.PI) : i <= 12 ? (1 - Math.cos(((i - 4) / 8) * Math.PI)) / 2 : 1;
        turnReel(s * TAU);
      },
    },
  },
};
