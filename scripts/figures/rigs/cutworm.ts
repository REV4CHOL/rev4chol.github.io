/** THE TIMELINE CATERPILLAR: a caterpillar whose body is an edit's track. Six clips of different lengths in the site's
 *  inks lie end to end, each with its thumbnail painted at its head and a thin line of its waveform; the head is the
 *  playhead (a bone upright with its pink cap), with two feelers and a small painted face; little dark feet under the
 *  clips. It inches along on a wave that runs through the clips. Its trick is THE CUT: a blade of lime light drops
 *  between two clips, the track parts, two clips leapfrog each other and back again, and it closes up whole. */
import { ConeGeometry, Group, type Mesh, type Object3D } from 'three';
import { boxG, canvas2d, cylG, F, Rig, tex, type Kit } from '../../../src/works/list-machines';
import { RAMPS, type Ink } from '../../../src/works/machines';
import { breathe, swing, TAU, type ClipDef, type FigureDef } from '../figures';

const SCALE = 1.4, W = 5, H = 3.8, Y = 3.2, GAP = 0.7;
/** the clips from the tail to the head: their ink and length */
const CLIPS: [Ink, number][] = [['steel', 5], ['glass', 7], ['alt', 4], ['bone', 6.5], ['body', 8], ['sgn', 5]];
/** where the cut falls (between clips CUT - 1 and CUT) and the two clips that leapfrog (LEAP, LEAP + 1) */
const CUT = 3, LEAP = 3;

interface Seg { m: Mesh; L: number; z: number; feet: Object3D[] }
let segs: Seg[] = [];
let head: Group | null = null;
let feelers: Object3D[] = [];
let blade: Mesh | null = null;
let LEN = 0;

/** a clip's top as an editor's timeline draws it: its colour, its thumbnail at its head, a thin waveform line */
function clipTop(ink: Ink, L: number): HTMLCanvasElement {
  const w = Math.round(W * SCALE), h = Math.max(4, Math.round(L * SCALE));
  const [c, g] = canvas2d(w, h);
  const [dark, mid, light] = RAMPS[ink];
  g.fillStyle = light; g.fillRect(0, 0, w, h);
  g.fillStyle = mid; g.fillRect(0, 0, 1, h); g.fillRect(w - 1, 0, 1, h);
  // the thumbnail at the clip's start (the row at the tail end): a dark frame with a bright pixel
  g.fillStyle = '#0a0c2a'; g.fillRect(1, 0, w - 2, 3);
  g.fillStyle = ink === 'sgn' ? '#EDEDE6' : ink === 'bone' ? '#FF2E63' : '#C8FF00'; g.fillRect(2 + (L > 5 ? 1 : 0), 1, 1, 1);
  g.fillStyle = dark;
  for (let y = 4; y < h - 1; y++) g.fillRect(Math.round(w / 2 + Math.sin(y * 1.7 + L) * 1.2) - 1, y, 1, 1);
  return c;
}

function build(k: Kit): Rig {
  const r = new Rig('cutworm');
  segs = []; feelers = [];
  LEN = CLIPS.reduce((a, [, L]) => a + L, 0) + GAP * (CLIPS.length - 1);
  let z = -LEN / 2 - 2.5;
  CLIPS.forEach(([ink, L], j) => {
    const zc = z + L / 2;
    const m = k.skinned(boxG(W, H, L), ink, F.py, { map: tex(clipTop(ink, L)) });
    const boom = (zc / LEN) * 1.6;
    r.add(m, [0, Y, zc], [0, 0.4, boom]);
    const feet: Object3D[] = [];
    for (const s of [-1, 1]) feet.push(r.add(k.solid(boxG(1.2, 1.6, 1.3), 'steel'), [s * 1.8, 0.7, zc], [s * 0.3, -0.2, boom]));
    segs.push({ m, L, z: zc, feet });
    z += L + GAP;
    void j;
  });
  // the head: the playhead. A bone box with its face, the upright through it, the pink cap, two feelers
  const hz = z + 1.8;
  head = new Group();
  const [fc, fg] = canvas2d(4, 4);
  fg.fillStyle = '#EDEDE6'; fg.fillRect(0, 0, 4, 4);
  fg.fillStyle = '#0a0c2a'; fg.fillRect(0, 1, 1, 2); fg.fillRect(3, 1, 1, 2);
  fg.fillStyle = '#FF2E63'; fg.fillRect(1, 3, 2, 1);
  const face = k.skinned(boxG(4, 3.6, 3), 'bone', F.pz, { map: tex(fc) });
  face.position.set(0, 0, 0);
  head.add(face);
  const post = k.solid(boxG(0.9, 7.5, 0.9), 'bone');
  post.position.set(0, 5.2, -0.8);
  head.add(post);
  const cap = k.solid(new ConeGeometry(2, 2.6, 3), 'alt');
  cap.rotation.x = Math.PI;
  cap.position.set(0, 10.2, -0.8);
  head.add(cap);
  r.add(head, [0, Y + 0.3, hz], [0, 0.6, 1.6]);
  for (const s of [-1, 1]) {
    const f = new Group();
    const stalk = k.solid(cylG(0.45, 3.2, 'y', 4), 'glass');
    stalk.position.set(0, 1.6, 0);
    f.add(stalk);
    f.rotation.set(0.6, 0, -s * 0.5);
    feelers.push(r.add(f, [s * 1.5, Y + 1.9, hz + 0.8], [s * 0.4, 1.2, 2]));
  }
  blade = k.beam(boxG(W + 1, 9, 0.6), '#C8FF00', 0.85);
  r.group.add(blade);
  return r;
}

/** a hump of the wave at clip j's phase: up a little, the clip tilting with the slope, its feet lifted */
function lift(j: number, ph: number, amp: number): void {
  const s = segs[j], a = ph - j * 0.95, up = Math.max(0, Math.sin(a));
  const y = up * up * amp;
  s.m.position.y += y;
  s.m.rotation.x = -Math.cos(a) * (up > 0 ? 0.22 : 0) * amp / 2;
  s.m.position.z += -Math.cos(a) * 0.35 * amp;
  s.feet.forEach((f, q) => { f.position.y += y * 0.7 + (up > 0.3 ? 0.5 : 0); f.position.z += -Math.cos(a) * 0.35 * amp + (q ? 0.1 : -0.1); });
}
const headTo = (i: number, n: number, ph: number, amp: number, look: number): void => {
  if (!head) return;
  const a = ph - segs.length * 0.95, up = Math.max(0, Math.sin(a));
  head.position.y += up * up * amp * 0.8;
  head.position.z += -Math.cos(a) * 0.35 * amp;
  head.rotation.x = -look;
  feelers.forEach((f, j) => {
    f.position.y += up * up * amp * 0.8 + look * 1.2;
    f.position.z += -Math.cos(a) * 0.35 * amp;
    f.rotation.z = -(j ? 1 : -1) * (0.5 + swing(i, n, 2) * 0.18);
  });
};

/** the inch: one wave from the tail to the head each clip */
const inch = (turn: number): ClipDef => ({
  frames: 12,
  pose: (i, n) => ({ open: breathe(i, n, 0.06, 0.18), turn }),
  apply: (i, n) => {
    const ph = (i / n) * TAU;
    segs.forEach((_, j) => lift(j, ph, 2.8));
    headTo(i, n, ph, 2.8, 0.15);
  },
});

const ease = (t: number): number => { const c = Math.max(0, Math.min(1, t)); return c * c * (3 - 2 * c); };

export const figure: FigureDef = {
  name: 'cutworm', scale: SCALE, ground: 0, build,
  rest: () => {
    segs.forEach((s) => { s.m.rotation.x = 0; });
    if (head) head.rotation.x = 0;
    feelers.forEach((f, j) => { f.rotation.set(0.6, 0, -(j ? 1 : -1) * 0.5); });
    if (blade) { blade.visible = false; ((blade.material as unknown) as { uniforms: { uKeep: { value: number } } }).uniforms.uKeep.value = 0.85; }
  },
  clips: {
    idle: {
      frames: 24,
      pose: (i, n) => ({ open: breathe(i, n, 0.06, 0.24) }),
      apply: (i, n) => {
        const ph = (i / n) * TAU;
        segs.forEach((_, j) => lift(j, ph, 1.5));
        // the head looks up as the wave reaches it, and down again
        const look = 0.25 + 0.25 * Math.sin(ph - segs.length * 0.95);
        headTo(i, n, ph, 1.5, look);
      },
    },
    'move.sw': inch(0),
    'move.se': inch(Math.PI / 2),
    'move.ne': inch(Math.PI),
    'move.nw': inch(-Math.PI / 2),
    // THE CUT: the blade drops (0-3), the track parts (3-5), two clips leapfrog (5-8) and back (8-11), it closes (12-15)
    act: {
      frames: 16,
      pose: () => ({ open: 0.12 }),
      apply: (i) => {
        const part = ease((i - 2.5) / 2) - ease((i - 11.5) / 3);
        segs.forEach((s, j) => {
          const d = (j < CUT ? -1 : 1) * part * 1.3;
          s.m.position.z += d;
          s.feet.forEach((f) => { f.position.z += d; });
        });
        if (head) head.position.z += part * 1.3;
        feelers.forEach((f) => { f.position.z += part * 1.3; });
        // the blade: lime light from above into the gap, then it fades
        if (blade) {
          const g = (segs[CUT - 1].z + segs[CUT - 1].L / 2 + segs[CUT].z - segs[CUT].L / 2) / 2;
          blade.visible = i <= 7;
          blade.position.set(0, Y + 3 + Math.max(0, 3 - i) * 3.2, g);
          ((blade.material as unknown) as { uniforms: { uKeep: { value: number } } }).uniforms.uKeep.value = i <= 4 ? 0.9 : i <= 6 ? 0.55 : 0.3;
        }
        // the leapfrog: A (behind) over B to B's place, then B over A back to its own
        const A = segs[LEAP], B = segs[LEAP + 1];
        const start = A.z - A.L / 2;
        const A2 = start + B.L + GAP + A.L / 2, B2 = start + B.L / 2;
        const t1 = ease((i - 4.5) / 3.5), t2 = ease((i - 8.5) / 3);
        const arc = (t: number) => Math.sin(Math.PI * Math.max(0, Math.min(1, t))) * 5;
        const az = (A2 - A.z) * (t1 - t2), bz = (B2 - B.z) * (t1 - t2);
        const ay = arc((i - 4.5) / 3.5), by = arc((i - 8.5) / 3);
        A.m.position.z += az; A.m.position.y += ay; A.m.rotation.x = ay > 0.5 ? -Math.cos(Math.PI * ((i - 4.5) / 3.5)) * 0.5 : 0;
        B.m.position.z += bz; B.m.position.y += by; B.m.rotation.x = by > 0.5 ? Math.cos(Math.PI * ((i - 8.5) / 3)) * 0.5 : 0;
        A.feet.forEach((f) => { f.position.z += az; f.position.y += ay; });
        B.feet.forEach((f) => { f.position.z += bz; f.position.y += by; });
        if (head) head.rotation.x = -0.35 * part;
      },
    },
  },
};
