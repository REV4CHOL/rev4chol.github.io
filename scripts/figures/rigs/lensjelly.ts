/** THE LENS JELLY: a jellyfish whose bell is a camera lens. A stacked dome of glass over a steel focus ring with bone
 *  tick marks and a small painted face in its distance window; the iris at its heart is lime light; under it trail
 *  two film strips and three cables, one of them ending in a plug. It drifts high, pulsing like a jelly: the bell
 *  squeezes, it rises, the tentacles follow late. Its trick: the iris opens wide into a burst of lime while it turns. */
import { BufferAttribute, BufferGeometry, CatmullRomCurve3, Group, Mesh, SphereGeometry, TubeGeometry, Vector3, type Object3D } from 'three';
import { ballG, boxG, canvas2d, cylG, F, ringG, Rig, tex, type Kit } from '../../../src/works/list-machines';
import { ISO } from '../../../src/works/machines';
import { TAU, type ClipDef, type FigureDef } from '../figures';

const FWD = new Vector3(...ISO.forward);
/** the tentacles: where each hangs from under the bell (angle round it), what it is, how long */
const TENT: { a: number; kind: 'film' | 'cable' | 'plug'; len: number }[] = [
  { a: 0.35, kind: 'film', len: 22 },
  { a: 1.6, kind: 'cable', len: 18 },
  { a: 2.85, kind: 'film', len: 20 },
  { a: 4.1, kind: 'plug', len: 19 },
  { a: 5.25, kind: 'cable', len: 15 },
];
const HANG_R = 5.2, HANG_Y = -4.2;

let body: Group | null = null;
let bell: Group | null = null;
let tents: Mesh[] = [];
let plug: Object3D | null = null;
let glow: Mesh | null = null;
let halo: Mesh | null = null;
let rays: Mesh[] = [];
let blades: Object3D[] = [];

/** a film strip: a ribbon through the points, turned to the eye, its frames running along it */
function ribbon(pts: Vector3[], half: number, period: number): BufferGeometry {
  const curve = new CatmullRomCurve3(pts, false, 'centripetal');
  const M = 22, pos = new Float32Array(M * 6), uv = new Float32Array(M * 4), idx: number[] = [];
  const tan = new Vector3(), w = new Vector3();
  let len = 0, prev = curve.getPointAt(0);
  for (let m = 0; m < M; m++) {
    const u = m / (M - 1), p = curve.getPointAt(u);
    len += p.distanceTo(prev); prev = p;
    curve.getTangentAt(u, tan);
    w.crossVectors(tan, FWD).normalize().multiplyScalar(half);
    pos.set([p.x - w.x, p.y - w.y, p.z - w.z, p.x + w.x, p.y + w.y, p.z + w.z], m * 6);
    uv.set([len / period, 0, len / period, 1], m * 4);
    if (m < M - 1) { const a = m * 2, b = a + 2; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(pos, 3));
  g.setAttribute('uv', new BufferAttribute(uv, 2));
  g.setAttribute('normal', new BufferAttribute(new Float32Array(M * 6), 3));
  g.setIndex(idx);
  return g;
}

function build(k: Kit): Rig {
  const r = new Rig('lensjelly');
  tents = []; rays = []; blades = [];
  body = new Group(); bell = new Group();
  r.group.add(body); body.add(bell);
  // the focus ring: a steel skirt wider than the glass, its tick marks, the pink index dot every lens carries
  r.add(k.solid(cylG(11.2, 3.2, 'y', 20), 'steel'), [0, 0, 0], [0, 0, 0], bell);
  for (let j = 0; j < 12; j++) {
    const a = (j / 12) * TAU + 0.26, big = j % 3 === 0;
    const t = k.solid(boxG(big ? 1.1 : 0.8, big ? 2.4 : 1.4, 0.8), 'bone');
    t.rotation.y = -a;
    r.add(t, [Math.cos(a) * 11.5, big ? 0.4 : 0.9, Math.sin(a) * 11.5], [Math.cos(a) * 1, 0, Math.sin(a) * 1], bell);
  }
  r.add(k.solid(boxG(1.4, 1.4, 1.4), 'alt'), [Math.cos(-0.35) * 11.6, 2.2, Math.sin(-0.35) * 11.6], [Math.cos(-0.35) * 1.4, 0.6, Math.sin(-0.35) * 1.4], bell);
  // the mount under the ring
  r.add(k.solid(cylG(6.4, 2, 'y', 12), 'body'), [0, -2.9, 0], [0, -1.6, 0], bell);
  // the glass: a low dome, a small painted face on its front, the front element's steel ring floating over it
  const dome = k.solid(new SphereGeometry(10, 18, 6, 0, TAU, 0, Math.PI / 2), 'glass');
  dome.scale.set(1, 0.5, 1);
  r.add(dome, [0, 1.6, 0], [0, 1.2, 0], bell);
  const [c, g] = canvas2d(8, 4);
  g.fillStyle = '#B79CFF'; g.fillRect(0, 0, 8, 4);
  g.fillStyle = '#10123f'; g.fillRect(2, 0, 1, 3); g.fillRect(5, 0, 1, 3);
  g.fillStyle = '#FF2E63'; g.fillRect(0, 3, 1, 1); g.fillRect(7, 3, 1, 1);
  const face = k.skinned(boxG(6.4, 3.2, 0.6), 'glass', F.pz, { map: tex(c) });
  face.rotation.set(-0.8, Math.PI / 4, 0, 'YXZ');
  r.add(face, [5.4, 4.3, 5.4], [0.7, 1.2, 0.7], bell);
  r.add(k.solid(ringG(4.6, 0.9, 'y'), 'steel'), [0, 7.1, 0], [0, 3.6, 0], bell);
  // the iris: lime light at the heart, the dark blades round it that open in the trick
  glow = k.beam(ballG(2.6), '#C8FF00', 0.72);
  r.add(glow, [0, 6.8, 0], [0, 3.2, 0], bell);
  halo = k.beam(ballG(4.4), '#C8FF00', 0.3);
  r.add(halo, [0, 6.8, 0], [0, 3.2, 0], bell);
  for (let j = 0; j < 6; j++) {
    const a = (j / 6) * TAU;
    const b = k.solid(boxG(2.6, 0.7, 1.6), 'rubber');
    b.rotation.y = -a + Math.PI / 2;
    blades.push(r.add(b, [Math.cos(a) * 2.9, 7.3, Math.sin(a) * 2.9], [Math.cos(a) * 0.4, 3.6, Math.sin(a) * 0.4], bell));
  }
  // the burst's rays (shown in the trick only)
  for (let j = 0; j < 8; j++) {
    const ray = k.beam(boxG(1.2, 1.2, 9), '#C8FF00', 0.55);
    ray.visible = false;
    bell.add(ray);
    rays.push(ray);
  }
  // the tentacles: film strips and cables, rebuilt every frame
  const [fc, fg] = canvas2d(4, 3);
  fg.fillStyle = '#B79CFF'; fg.fillRect(0, 0, 4, 3);
  fg.fillStyle = '#EDEDE6'; fg.fillRect(0, 0, 1, 1); fg.fillRect(2, 0, 1, 1); fg.fillRect(0, 2, 1, 1); fg.fillRect(2, 2, 1, 1);
  fg.fillStyle = '#5c4d9e'; fg.fillRect(1, 0, 1, 1); fg.fillRect(3, 0, 1, 1); fg.fillRect(1, 2, 1, 1); fg.fillRect(3, 2, 1, 1); fg.fillRect(3, 1, 1, 1);
  const film = tex(fc);
  for (const t of TENT) {
    const m = t.kind === 'film'
      ? new Mesh(new BufferGeometry(), k.ink('glass', k.id(), { map: film, scroll: [1, 0], side: true }))
      : k.solid(new BufferGeometry(), t.kind === 'plug' ? 'bone' : 'steel');
    body.add(m);
    tents.push(m);
  }
  plug = new Group();
  const pid = k.id();
  plug.add(new Mesh(boxG(2.2, 2.2, 2.2), k.ink('bone', pid)));
  for (const s of [-1, 1]) { const pin = k.solid(boxG(0.6, 1.8, 0.6), 'alt'); pin.position.set(s * 0.6, -1.9, 0); plug.add(pin); }
  body.add(plug);
  return r;
}

interface Drift { pulse: number; lag: number; open: number; trail: number; sway: number; wave: number }
/** the tentacles hung from the bell: they splay as the bell opens, close as it squeezes, and wave a beat late */
function hang(d: Drift): void {
  TENT.forEach((t, j) => {
    const ca = Math.cos(t.a), sa = Math.sin(t.a);
    const pts: Vector3[] = [];
    for (let s = 0; s <= 5; s++) {
      const u = s / 5;
      const splay = (2.4 - 1.8 * d.lag) * u * (1 + d.open);
      const ph = d.wave - u * 2.6 + j * 1.3;
      pts.push(new Vector3(
        ca * (HANG_R + splay) + Math.sin(ph) * d.sway * u,
        HANG_Y - t.len * u * (0.92 + 0.08 * d.lag) + d.trail * 0.25 * u * u,
        sa * (HANG_R + splay) + Math.cos(ph) * d.sway * 0.6 * u - d.trail * u * u,
      ));
    }
    const m = tents[j];
    m.geometry.dispose();
    m.geometry = t.kind === 'film' ? ribbon(pts, 1.3, 2.6) : new TubeGeometry(new CatmullRomCurve3(pts), 18, t.kind === 'plug' ? 0.8 : 0.7, 5, false);
    if (t.kind === 'plug' && plug) plug.position.copy(pts[5]).add(new Vector3(0, -0.8, 0));
  });
}

/** the bell's squeeze: 0 open and wide, 1 squeezed tall and narrow */
const squeeze = (c: number): void => {
  if (!bell) return;
  bell.scale.set(1 - 0.12 * c, 1 + 0.14 * c, 1 - 0.12 * c);
};
/** a stroke: quick squeeze, slow release, over one beat (u 0 to 1) */
const stroke = (u: number): number => { const x = ((u % 1) + 1) % 1; return x < 0.3 ? Math.sin((x / 0.3) * Math.PI / 2) : 0.5 + 0.5 * Math.cos(((x - 0.3) / 0.7) * Math.PI); };

const idle: ClipDef = {
  frames: 24,
  pose: (i, n) => ({ open: 0.12 + 0.18 * stroke(i / n - 0.04), rise: Math.round(4 * stroke(i / n - 0.12)) }),
  apply: (i, n) => {
    const u = i / n;
    squeeze(stroke(u));
    hang({ pulse: stroke(u), lag: stroke(u - 0.18), open: 0.2 * (1 - stroke(u)), trail: 0, sway: 2.6, wave: u * TAU });
  },
};
const swim = (turn: number): ClipDef => ({
  frames: 8,
  pose: (i, n) => ({ open: 0.15 + 0.12 * stroke(i / n), rise: Math.round(2 * stroke(i / n - 0.15)), turn }),
  apply: (i, n) => {
    const u = i / n;
    if (body) body.rotation.x = 0.32;
    squeeze(stroke(u));
    hang({ pulse: stroke(u), lag: stroke(u - 0.25), open: 0.1, trail: 9 + 2 * stroke(u - 0.3), sway: 1.2, wave: u * TAU });
  },
});
const act: ClipDef = {
  frames: 16,
  pose: (i, n) => {
    const b = Math.sin((i / n) * Math.PI);
    return { open: 0.12 + 0.5 * b * b, rise: Math.round(3 * b), turn: (i / n) * TAU };
  },
  apply: (i, n) => {
    const u = i / n, b = Math.sin(u * Math.PI), burst = Math.max(0, Math.sin(((u - 0.25) / 0.5) * Math.PI));
    squeeze(-0.6 * b * b);
    if (glow) glow.scale.setScalar(1 + 1.1 * burst);
    if (halo) halo.scale.setScalar(1 + 1.6 * burst);
    rays.forEach((ray, j) => {
      const a = (j / rays.length) * TAU + u * 2;
      ray.visible = burst > 0.15;
      ray.position.set(Math.cos(a) * (9 + 6 * burst), 9.5, Math.sin(a) * (9 + 6 * burst));
      ray.rotation.set(0, -a + Math.PI / 2, 0);
      ray.scale.set(1, 1, 0.4 + 0.8 * burst);
    });
    const iris = Math.min(1, burst * 1.6);
    blades.forEach((bl, j) => { const a = (j / 6) * TAU; bl.position.x += Math.cos(a) * 3.2 * iris; bl.position.z += Math.sin(a) * 3.2 * iris; });
    hang({ pulse: 0, lag: b, open: 0.5 * b, trail: 0, sway: 2.6, wave: u * TAU * 2 });
  },
};

export const figure: FigureDef = {
  name: 'lensjelly', scale: 1.6, ground: -38, build,
  rest: () => {
    if (body) body.rotation.set(0, 0, 0);
    if (bell) bell.scale.set(1, 1, 1);
    if (glow) glow.scale.setScalar(1);
    if (halo) halo.scale.setScalar(1);
    rays.forEach((ray) => { ray.visible = false; });
  },
  clips: { idle, 'move.sw': swim(0), 'move.se': swim(Math.PI / 2), 'move.ne': swim(Math.PI), 'move.nw': swim(-Math.PI / 2), act },
};
