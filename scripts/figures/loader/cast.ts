/** THE LOADER'S CAST (`npm run figures:loader`): the link card's figures, each from THE LIST's own rig, at the card's
 *  size (one picture pixel a rig unit), each with clips that close on themselves. They go to their own small sheet
 *  (public/content/loader/cast.png, its map src/shell/loader/cast.json) and never into the floor's cast. `card` names
 *  the card's still of the figure (scripts/og/art): the bake finds where the first frame stands against it, so the
 *  loader puts each figure where the card has it. The three loose sets are the totem's televisions, built alone the
 *  way the totem builds them. */
import { buildFlatbed, buildLut, buildOrrery, buildSheep, buildTotem, boxG, cylG, ballG, F, Rig, type Kit } from '../../../src/works/list-machines';
import type { Ink, Vec } from '../../../src/works/machines';
import type { MatOpts } from '../../../src/works/list-machines';
import { breathe, hop, TAU, type FigureDef } from '../figures';

/** a television as the totem builds one: its shell, its screen on the face toward the eye (+z), a knob on its side */
function tv(r: Rig, k: Kit, w: number, h: number, d: number, at: Vec, boom: Vec, screen: MatOpts, shell: Ink): void {
  r.add(k.solid(boxG(w, h, d), shell), at, boom);
  r.add(k.skinned(boxG(w - 5, h - 5, 1), 'rubber', F.pz, screen), [at[0], at[1] + 0.5, at[2] + d / 2 + 0.3], boom);
  r.add(k.solid(cylG(1.2, 1.2, 'x', 6), shell === 'bone' ? 'deep' : 'bone'), [at[0] + w / 2 + 0.4, at[1] - h / 4, at[2] + d / 4], boom);
}
const set = (key: string, w: number, h: number, d: number, shell: Ink) => (k: Kit): Rig => {
  const r = new Rig(key);
  tv(r, k, w, h, d, [0, 0, 0], [0, 0, 0], { map: k.atlas, rect: k.rect(0) }, shell);
  return r;
};
function eyeSet(k: Kit): Rig {
  const r = new Rig('set-eye');
  tv(r, k, 22, 17, 15, [0, 0, 0], [0, 3, 0], { map: k.eye }, 'body');
  for (const s of [-1, 1]) {
    const ant = k.solid(cylG(0.5, 12, 'y', 5), 'bone');
    ant.rotation.z = -s * 0.45;
    r.add(ant, [s * 5, 13, 0], [s * 1, 8, 0]);
    r.add(k.solid(ballG(1.4), 'sgn'), [s * 7.6, 18.5, 0], [s * 1.5, 9, 0]);
  }
  return r;
}

/** the rig a clip's acting reaches (each build is the one the bake shoots next) */
let lut: Rig | null = null, flat: Rig | null = null;
const tumble = (frames: number) => ({ frames, pose: (i: number, n: number) => ({ open: breathe(i, n, 0.05, 0.35), turn: (i / n) * TAU }) });

export const figures: FigureDef[] = [
  {
    // the electric sheep: it trots (the runner, the leaper, the carriers) and it breathes at rest (the hanging one)
    name: 'sheep', loader: true, card: 'sheep', scale: 1, ground: -10.5, build: buildSheep,
    clips: {
      run: { frames: 12, pose: (i, n) => ({ open: breathe(i, n, 0.12, 0.3), rise: hop(i, n, 3, 2), turn: 0 }) },
      idle: { frames: 24, pose: (i, n) => ({ open: breathe(i, n, 0.1, 0.42), rise: hop(i, n, 2, 2), turn: 0 }) },
    },
  },
  {
    // the card's prism: THE LIST's orrery, its three planets round once a clip, the prism breathing open
    name: 'prism', loader: true, card: 'prism', scale: 1, ground: -19, build: buildOrrery,
    clips: { idle: { frames: 48, pose: (i, n) => ({ open: breathe(i, n, 0.1, 0.3), t: (60 * i) / n }) } },
  },
  {
    // the card's rack: THE LIST's LUT cube, flung open, one turn and one scan a clip
    name: 'rack', loader: true, card: 'rack', scale: 1, ground: -15, build: (k) => (lut = buildLut(k)),
    clips: {
      idle: {
        frames: 72, pose: (i, n) => ({ open: breathe(i, n, 0.6, 0.85), t: (6 * i) / n }),
        apply: (i, n) => { if (lut) lut.spin.rotation.y = 0.35 + (i / n) * TAU; },
      },
    },
  },
  {
    // the CRT totem: its sets float apart and back, the whole of it bobbing a pixel
    name: 'totem', loader: true, card: 'totem', scale: 1, ground: -37, build: buildTotem,
    clips: { idle: { frames: 24, pose: (i, n) => ({ open: breathe(i, n, 0.2, 0.55), rise: hop(i, n, 1, 1) }) } },
  },
  {
    // the flatbed: its platters turn once a clip, the film runs, the splicer cuts twice
    name: 'flatbed', loader: true, card: 'flatbed', scale: 1, ground: -10, build: (k) => (flat = buildFlatbed(k, 1)),
    clips: {
      idle: {
        frames: 60, pose: (i, n) => ({ open: breathe(i, n, 0.1, 0.3), t: i / 12, f: i }),
        apply: (i, n) => { if (flat) [1, -1, 1].forEach((m, j) => { flat!.parts[j].obj.rotation.y = 0.9 * j + m * (i / n) * TAU; }); },
      },
    },
  },
  { name: 'set-white', loader: true, card: 'set-white', scale: 1, ground: -5.5, build: set('set-white', 13, 11, 11, 'bone'), clips: { turn: tumble(16) } },
  { name: 'set-blue', loader: true, card: 'set-blue', scale: 1, ground: -5, build: set('set-blue', 10, 10, 10, 'body'), clips: { turn: tumble(16) } },
  {
    name: 'set-eye', loader: true, card: 'set-eye', scale: 1, ground: -8.5, build: eyeSet,
    clips: { idle: { frames: 24, pose: (i, n) => ({ open: breathe(i, n, 0.05, 0.5), rise: hop(i, n, 1, 2) }) } },
  },
];
