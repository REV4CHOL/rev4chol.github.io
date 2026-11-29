/** THE PROJECTOR SAUCER: a flying saucer that is a film projector. A steel disc hull with a low glass dome, two film
 *  reels standing on top like ears and turning as a projector's do, a ring of rim lights chasing in pink and lime, and
 *  a lens underneath throwing a see-through cone of light to the ground, where the picture it projects lies: the
 *  site's calibration bars, NO SIGNAL. It hovers. Its trick: the beam widens and sweeps round as it turns. */
import { BoxGeometry, CylinderGeometry, Group, Mesh, Vector3, type ShaderMaterial } from 'three';
import { ballG, boxG, canvas2d, cylG, F, Rig, setTones, stretch, tex, type Kit } from '../../../src/works/list-machines';
import { RAMPS } from '../../../src/works/machines';
import { TAU, type ClipDef, type FigureDef } from '../figures';

const SCALE = 1.8, HOVER = 26, LIGHTS = 12, PX = 1 / (SCALE * Math.sqrt(3) / 2);
const LENS = new Vector3(0, -4.6, 0);

let hull: Group | null = null;
let reels: Mesh[] = [];
let lights: Mesh[] = [];
let cone: Mesh | null = null;
let core: Mesh | null = null;
let picture: Group | null = null;

function build(k: Kit): Rig {
  const r = new Rig('saucer');
  reels = []; lights = [];
  hull = new Group();
  r.group.add(hull);
  // the hull: two shallow steel cones back to back, a body-blue band between them
  r.add(k.solid(new CylinderGeometry(7, 13, 3, 20, 1), 'steel'), [0, 1.5, 0], [0, 0.6, 0], hull);
  r.add(k.solid(cylG(13.4, 1.2, 'y', 20), 'body'), [0, -0.6, 0], [0, 0, 0], hull);
  r.add(k.solid(new CylinderGeometry(13, 6, 2.6, 20, 1), 'steel'), [0, -2.5, 0], [0, -0.8, 0], hull);
  // the dome, low and glass, with the pilot's two eyes looking out of its front
  const dome = k.solid(ballG(5.6), 'glass');
  dome.scale.set(1, 0.6, 1);
  r.add(dome, [0, 3.2, 0], [0, 1.6, 0], hull);
  const [c, g] = canvas2d(6, 3);
  g.fillStyle = '#10123f'; g.fillRect(0, 0, 6, 3);
  g.fillStyle = '#EDEDE6'; g.fillRect(1, 1, 1, 1); g.fillRect(4, 1, 1, 1);
  r.add(k.skinned(boxG(4.4, 2.2, 0.6), 'rubber', F.pz, { map: tex(c) }), [0, 4.4, 4.6], [0, 1.8, 0.8], hull);
  // the two reels, standing on arms like ears, their faces to the right
  for (const z of [-6.5, 6.5]) {
    r.add(k.solid(boxG(1, 6, 1), 'bone'), [0, 6, z * 0.8], [0, 2, z * 0.1], hull);
    const id = k.id();
    const face = k.ink('steel', id, { map: k.reel });
    const reel = new Mesh(cylG(5, 1.4, 'x', 18), [k.ink('steel', id), face, face]);
    reels.push(r.add(reel, [0.4, 11.5, z], [0, 4, z * 0.25], hull) as Mesh);
  }
  // the rim lights
  for (let j = 0; j < LIGHTS; j++) {
    const a = (j / LIGHTS) * TAU;
    const l = k.solid(boxG(1.9, 1.6, 1.9), j % 2 ? 'alt' : 'sgn');
    lights.push(r.add(l, [Math.cos(a) * 13.9, -0.6, Math.sin(a) * 13.9], [Math.cos(a) * 1.2, 0, Math.sin(a) * 1.2], hull) as Mesh);
  }
  // the lens underneath: a steel barrel and its glass
  r.add(k.solid(cylG(2.6, 2.4, 'y', 10), 'steel'), [0, -4.4, 0], [0, -1.6, 0], hull);
  r.add(k.solid(ballG(1.9), 'bone'), [0, -5.8, 0], [0, -2.2, 0], hull);
  // the beam: a cone of light, the bright core along it, and the picture where it lands
  cone = k.beam(new CylinderGeometry(10.5, 2, 1, 16, 1, true), '#EDEDE6', 0.28);
  core = k.beam(new CylinderGeometry(3, 0.9, 1, 8, 1, true), '#EDEDE6', 0.45);
  r.group.add(cone, core);
  picture = new Group();
  const bars = new Mesh(new BoxGeometry(15, 0.3, 10), k.mat(['#EDEDE6', '#EDEDE6', '#EDEDE6'], k.glowId(), { flat: true, keep: 0.8, map: k.atlas, rect: k.rect(0) }));
  picture.add(bars);
  // the picture lies on the floor in front of the cone's far wall: drawn over the light that falls round it
  for (const m of [bars]) { (m.material as ShaderMaterial).depthTest = false; m.renderOrder = 5; }
  const edge = k.beam(boxG(16.6, 0.2, 11.6), '#EDEDE6', 0.6);
  edge.position.y = -0.2;
  picture.add(edge);
  r.group.add(picture);
  return r;
}

interface Hover { bob: number; tilt: number; chase: number; spin: number; keep: number; wide: number; reach: Vector3 }
function hover(h: Hover): void {
  if (!hull || !cone || !core || !picture) return;
  hull.position.y = h.bob * PX;
  hull.rotation.x = h.tilt;
  reels.forEach((m, j) => { m.rotation.x = h.spin * (j ? 1 : 2); });
  lights.forEach((l, j) => setTones(l.material as ShaderMaterial, (j + h.chase) % 4 === 0 ? RAMPS[j % 2 ? 'alt' : 'sgn'] : RAMPS.deep));
  // the lens, wherever the hull carries it, to the ground under it
  const lens = LENS.clone().applyEuler(hull.rotation).add(hull.position);
  const ground = new Vector3(0, -HOVER, 0).add(h.reach);
  stretch(cone, lens, ground);
  cone.scale.x = cone.scale.z = h.wide;
  stretch(core, lens, ground);
  (cone.material as ShaderMaterial).uniforms.uKeep.value = h.keep;
  picture.position.copy(ground);
  picture.scale.set(h.wide, 1, h.wide);
}

const idle: ClipDef = {
  frames: 24,
  pose: () => ({ open: 0.2 }),
  apply: (i, n) => hover({
    bob: Math.round(2 - 2 * Math.cos((i / n) * TAU)), tilt: 0, chase: i % 4, spin: (i / n) * TAU,
    keep: [0.28, 0.28, 0.34, 0.28, 0.22, 0.28][i % 6], wide: 1, reach: new Vector3(0, 0, 0),
  }),
};
const fly = (turn: number): ClipDef => ({
  frames: 8,
  pose: () => ({ open: 0.24, turn }),
  apply: (i, n) => hover({
    bob: Math.round(1 - Math.cos((i / n) * TAU)), tilt: 0.28, chase: i % 4, spin: (i / n) * TAU,
    keep: i % 4 === 2 ? 0.34 : 0.28, wide: 1, reach: new Vector3(0, 0, -7),
  }),
});
const act: ClipDef = {
  frames: 16,
  pose: (i, n) => ({ open: 0.2 + 0.2 * Math.sin((i / n) * Math.PI), turn: (i / n) * TAU }),
  apply: (i, n) => {
    const b = Math.sin((i / n) * Math.PI);
    hover({
      bob: Math.round(2 * b), tilt: 0.18 * b, chase: i % 4, spin: (i / n) * TAU * 2,
      keep: 0.28 + 0.12 * b, wide: 1 + 0.7 * b, reach: new Vector3(0, 0, 8 * b),
    });
  },
};

export const figure: FigureDef = {
  name: 'saucer', scale: SCALE, ground: -HOVER, build,
  rest: () => {
    if (hull) hull.rotation.set(0, 0, 0);
    reels.forEach((m) => { m.rotation.x = 0; });
  },
  clips: { idle, 'move.sw': fly(0), 'move.se': fly(Math.PI / 2), 'move.ne': fly(Math.PI), 'move.nw': fly(-Math.PI / 2), act },
};
