/** THE MEADOW'S FLOWERS: small groups on stems (poppies, daisies, lavender lupins), and the sunbloom, a tall flower
 *  whose head keeps turning to look about. Stems bend from the root; the heads come after them. */
import { Rig, type Kit } from '../../../src/works/list-machines';
import type { FigureDef } from '../figures';
import { LEAF, mix, Px, smooth, TAU, wind } from './leafkit';
import { blade, type Blade } from './grass';

interface Bloom { x: number; len: number; lean: number; d: number; art: number; ph: number }
interface Bed { name: string; ramp: string[]; art: string[][]; blooms: Bloom[]; leaves: Blade[]; frames: number; beats: number }

const BEDS: Bed[] = [
  {
    name: 'flowerpink', frames: 48, beats: 1,
    ramp: ['#7a0d2a', '#c41f4b', '#FF2E63', '#ff8aa6', '#C8FF00'],
    art: [['3.3.2', '33322', '32221', '.211.'], ['.3.', '32.', '221', '.1.'], ['3.2.', '3222', '3221', '.11.']],
    blooms: [{ x: -4, len: 4, lean: -2, d: 2, art: 2, ph: 0 }, { x: 0, len: 7, lean: 0, d: 1, art: 0, ph: 0.5 }, { x: 4, len: 5, lean: 2, d: 3, art: 0, ph: 1 }, { x: 1, len: 2, lean: 0, d: 5, art: 1, ph: 1.6 }],
    leaves: [[-3, 4, -3, 0, 2.6], [3, 3, 4, 0, 1.8], [-1, 5, -1, 3, 3], [1, 3, 2, 4, 2]],
  },
  {
    name: 'flowerbone', frames: 48, beats: 1,
    ramp: ['#5f63a8', '#a9abc9', '#c4c4bc', '#EDEDE6', '#C8FF00', '#FF2E63'],
    art: [['.3.3.', '33433', '.454.', '32423', '.2.1.'], ['.33.', '3443', '2442', '.21.'], ['.3.', '343', '.2.']],
    blooms: [{ x: -4, len: 5, lean: -1, d: 1, art: 0, ph: 0.2 }, { x: 1, len: 8, lean: 1, d: 0, art: 1, ph: 0.9 }, { x: 4, len: 4, lean: 2, d: 3, art: 0, ph: 0.6 }, { x: 0, len: 2, lean: 0, d: 5, art: 2, ph: 1.8 }, { x: -5, len: 1, lean: -2, d: 4, art: 2, ph: 1.3 }],
    leaves: [[-2, 4, -3, 0, 2.4], [2, 5, 3, 0, 1.8], [0, 3, 1, 4, 3], [-1, 3, -2, 4, 2.4]],
  },
  {
    name: 'flowerlav', frames: 48, beats: 1,
    ramp: ['#5c4d9e', '#8a73e6', '#B79CFF', '#d9cbff', '#EDEDE6'],
    art: [['.4.', '.3.', '32.', '.21', '321', '.10'], ['.3', '32', '21', '10'], ['.4.', '.32', '32.', '.21', '32.', '.21', '210']],
    blooms: [{ x: -4, len: 3, lean: -2, d: 2, art: 0, ph: 0 }, { x: 0, len: 5, lean: 0, d: 1, art: 2, ph: 0.6 }, { x: 4, len: 3, lean: 2, d: 3, art: 0, ph: 1.1 }, { x: 2, len: 2, lean: 1, d: 5, art: 1, ph: 1.6 }],
    leaves: [[-3, 5, -3, 0, 2.6], [3, 4, 3, 0, 1.8], [-1, 4, -2, 3, 3], [1, 3, 3, 4, 2]],
  },
];

function bed(b: Bed): FigureDef {
  let green: Px, heads: Px[] = [];
  return {
    name: b.name, scale: 1, ground: 0,
    build: (k: Kit) => {
      const r = new Rig(b.name);
      green = new Px(k, LEAF); r.add(green.mesh, [0, 0, 0]);
      heads = b.blooms.map(() => { const p = new Px(k, b.ramp); r.add(p.mesh, [0, 0, 0]); return p; });
      return r;
    },
    clips: { idle: { frames: b.frames, pose: () => ({ open: 0 }), apply: (i, n) => {
      const u = i / n;
      green.clear();
      b.leaves.forEach((l, j) => blade(green, l, 0, (h) => 1.2 * wind(u, b.beats, h + j * 0.5 + 1), 0.5));
      b.blooms.forEach((f, j) => {
        const push = (lag: number) => 1.5 * wind(u, b.beats, f.ph + lag) + 0.55 * wind(u, b.beats * 2 + 1, f.ph * 2 + lag);
        const [x, y] = blade(green, [f.x * 0.55, f.len, f.x * 0.45 + f.lean, f.d, 2.1], 0, (h) => push(h * 0.8));
        // the head hangs back: it stands where the stem was heading a beat ago
        const late = push(1.5), dx = clampStep(late - push(0.8)), dy = Math.round(0.6 * wind(u, b.beats, f.ph + 2));
        const px = heads[j];
        px.clear(); px.stamp(b.art[f.art], x + dx, y + 1 + dy, f.d + 6); px.done();
      });
      green.done();
    } } },
  };
}
const clampStep = (x: number): number => (x > 0.8 ? 1 : x < -0.8 ? -1 : 0);

/* ------------------------------------------------------------- sunbloom -- */

/** The head is a disc in space: turned aside it narrows, its rim shows, its petals run round it. */
function sunbloom(): FigureDef {
  let green: Px, head: Px, eye: Px;
  const petal = ['#4f6600', '#94c200', '#C8FF00', '#EDEDE6'];
  const core = ['#262074', '#5c4d9e', '#FF2E63', '#ff8aa6'];
  // where it looks over the loop: lower left, up at the sky, lower right, a moment on each
  const look = (u: number): [number, number] => {
    const s = (u - Math.floor(u)) * 3, k = Math.floor(s) % 3, e = smooth((s - Math.floor(s) - 0.45) / 0.55), P: [number, number][] = [[-0.75, 0.1], [0.05, 0.55], [0.85, -0.05]], a = P[k], b = P[(k + 1) % 3];
    return [mix(a[0], b[0], e), mix(a[1], b[1], e)];
  };
  return {
    name: 'sunbloom', scale: 1, ground: 0,
    build: (k: Kit) => {
      const r = new Rig('sunbloom');
      green = new Px(k, LEAF); r.add(green.mesh, [0, 0, 0]);
      head = new Px(k, petal); r.add(head.mesh, [0, 0, 0]);
      eye = new Px(k, core); r.add(eye.mesh, [0, 0, 0]);
      return r;
    },
    clips: { idle: { frames: 48, pose: () => ({ open: 0 }), apply: (i, n) => {
      const u = i / n, [yaw, tilt] = look(u), [y0] = look(u - 0.05);
      green.clear();
      const sway = (h: number) => 1.1 * wind(u, 2, h) + y0 * 1.6;
      const [x, y] = blade(green, [0, 11, 0, 0, 2.2], 0, sway, 0.95);
      for (const [s, h, l] of [[-1, 2, 5], [1, 4, 5]] as const) for (let q = 1; q <= l; q++) {
        const e = q / l, dx = Math.round(sway(h / 11) * (h / 11) ** 2), yy = h + Math.sin(e * 2.4) * 2.4 + 0.7 * wind(u, 2, 1 + h + e * 1.6) * e;
        green.put(s * q + dx, yy, 2, s < 0 ? 3 : 2); if (q > 1 && q < l) green.put(s * q + dx, yy - 1, 2, s < 0 ? 1.8 : 1);
      }
      green.done();
      head.clear(); eye.clear();
      const cx = x + Math.round(yaw * 1.6), cy = y + 2, w = Math.cos(yaw), h = Math.cos(tilt * 0.9), spin = 0.35 * wind(u, 1);
      for (let b = -7; b <= 7; b++) for (let a = -7; a <= 7; a++) {
        const X = (a - yaw * 0.6) / w, Y = (b - tilt * 0.8) / h, q = Math.hypot(X, Y), an = Math.atan2(Y, X) + spin;
        if (q < 2.3) { const ring = q < 1.1 ? 3 : (Math.round((an / TAU) * 6) & 1) ? 2 : 1; eye.put(cx + a, cy + b, 14, ring); continue; }
        const lobes = Math.cos(an * 8);
        if (q < 4.6 + 0.9 * lobes) head.put(cx + a, cy + b, 12, (q < 3 ? 1 : 2) - (lobes < -0.55 ? 1 : 0) + (-a * 0.5 + b * 0.8 > 3.6 ? 0.6 : 0) - (a * 0.5 - b * 0.8 > 3.2 ? 1 : 0));
      }
      head.done(); eye.done();
    } } },
  };
}

export const figures: FigureDef[] = [...BEDS.map(bed), sunbloom()];
