/** EVERYTHING SOLID IN THE FILM, as the engine draws it (stage.ts), for the check that the camera never goes through a thing. */
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { MOMENTS, partAt } from '../src/works/overseer/city-plan';
import { blocksOf, faceBoxes, openRig, swell } from '../src/about/film/rig';
import { rideAt, ridersOf } from '../src/about/film/traffic';
import { read, UNIT, type Head } from '../src/about/film/world';

export type P3 = [number, number, number];
const bytes = gunzipSync(readFileSync('public/content/film/world.bin'));
export const { head, data } = read(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer) as { head: Head; data: ArrayBuffer };
const { ring, fr, base } = head;
export const dot = (a: ArrayLike<number>, b: ArrayLike<number>): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: ArrayLike<number>, b: ArrayLike<number>): P3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const FORTH = dot(cross(ring.up, [0, 1, 2].map((i) => base[i] - ring.c[i])), fr.ahead) > 0 ? 1 : -1;
/** a place of the world, seen from the train when it has ridden `lap` degrees: along, up, out from the building's foot */
export function fromTrain(p: ArrayLike<number>, lap: number): P3 {
  const a = (-lap * FORTH * Math.PI) / 180, u = ring.up, v = [p[0] - ring.c[0], p[1] - ring.c[1], p[2] - ring.c[2]], c = Math.cos(a), s = Math.sin(a), k = dot(u, v) * (1 - c), w = cross(u, v);
  const q = [0, 1, 2].map((i) => v[i] * c + w[i] * s + u[i] * k + ring.c[i] - base[i]);
  return [dot(q, fr.ahead), dot(q, fr.up), dot(q, fr.out)];
}
/** triangles, nine numbers each, and whose they are */
export interface Solid { name: string; T: Float32Array; who: string[] }
function triangles(name: keyof Head['meshes'], place: (p: P3, bone: number) => P3, whose: (bone: number) => string): Solid {
  const m = head.meshes[name], P = new Float32Array(data, m.P, m.vertices * 3), B = new Uint16Array(data, m.B, m.vertices * 2), I = m.I === undefined ? Array.from({ length: m.quads * 6 }, (_, i) => Math.floor(i / 6) * 4 + [0, 1, 2, 0, 2, 3][i % 6]) : [...new Uint16Array(data, m.I, m.indices!)];
  const T = new Float32Array(I.length * 3), who: string[] = [];
  I.forEach((v, i) => { T.set(place([P[v * 3], P[v * 3 + 1], P[v * 3 + 2]], B[v * 2]), i * 3); if (i % 3 === 0) who.push(whose(B[v * 2])); });
  return { name, T, who };
}
/** what rides with the train, in the train's own dots: the building and the city's still parts */
export const house = triangles('tower', (p) => fromTrain(p, 0), () => 'the building');
const plates = head.plates.length, poses = new Int16Array(data.slice(head.poses, head.poses + (head.bones.length - plates) * MOMENTS * 24)), part = new Float32Array(12), ride = new Float64Array(12);
export const riders = ridersOf(poses, UNIT);
const onPlate = (p: ArrayLike<number>, n: number): P3 => { const q = head.plates[n]; return [0, 1, 2].map((r) => q[r] * p[0] + q[3 + r] * p[1] + q[6 + r] * p[2] + q[9 + r]) as P3; };
export const city = (t: number): Solid => triangles('city', (p, b) => {
  if (b < plates) return fromTrain(onPlate(p, b), 0);
  const rider = riders[b - plates];
  if (rider) { rideAt(rider, t, head.plates, ride); return fromTrain([0, 1, 2].map((r) => ride[r * 4] * p[0] + ride[r * 4 + 1] * p[1] + ride[r * 4 + 2] * p[2] + ride[r * 4 + 3]), 0); }
  partAt(poses, b - plates, t, part, 0);
  return fromTrain(onPlate([0, 1, 2].map((r) => part[r * 4] * p[0] + part[r * 4 + 1] * p[1] + part[r * 4 + 2] * p[2] + part[r * 4 + 3] / 0.4), head.bones[b]), 0).map((v, i) => (i === 1 ? v - head.low[b] : v)) as P3;
}, (b) => `the city, plate ${b < plates ? b : head.bones[b]}${b < plates ? '' : ', a moving part'}`);
/** what stands round the ring, in the world's dots */
export const god = triangles('god', (p) => p, (b) => `him, ${head.god.names[b]}`);
/** him as he stands at `t` (rig.ts), looking where he is told */
const shape = head.meshes.god, body = blocksOf(new Float32Array(data, shape.P, shape.vertices * 3), new Uint16Array(data, shape.B, shape.vertices * 2), head.god.names.length);
export const blocks = body.blocks, mids = body.mids;
export function himAt(t: number, look: (t: number) => ArrayLike<number>): Solid {
  const rig = openRig(head.god.names, mids), P = new Float32Array(data, shape.P, shape.vertices * 3), T = new Float32Array(shape.quads * 18), who: string[] = [], at = new Float32Array(shape.vertices * 3);
  rig.pose(t, look, false);
  blocks.forEach((q, b) => { const k = 1 + swell(q, rig.fronts), m = rig.moves[q.bone]; for (let v = b * 24; v < b * 24 + 24; v++) { const p = [0, 1, 2].map((r) => q.mid[r] + (P[v * 3 + r] - q.mid[r]) * k); for (let r = 0; r < 3; r++) at[v * 3 + r] = m[r * 4] * p[0] + m[r * 4 + 1] * p[1] + m[r * 4 + 2] * p[2] + m[r * 4 + 3]; } });
  for (let f = 0; f < shape.quads; f++) [0, 1, 2, 0, 2, 3].forEach((c, i) => { for (let r = 0; r < 3; r++) T[f * 18 + i * 3 + r] = at[(f * 4 + c) * 3 + r]; if (i % 3 === 0) who.push(`him, ${head.god.names[blocks[Math.floor(f / 6)].bone]}`); });
  return { name: 'him', T, who };
}
/** the corners of his face's two boxes at `t`, in the world */
const boxes = faceBoxes(head.god.names, blocks, new Float32Array(data, shape.P, shape.vertices * 3)), faces = openRig(head.god.names, mids);
export function faceAt(t: number, look: (t: number) => ArrayLike<number>): Float32Array {
  const out = new Float32Array(48);
  faces.pose(t, look, false);
  for (let i = 0; i < 16; i++) { const m = faces.moves[boxes.bones[i >> 3]]; for (let r = 0; r < 3; r++) out[i * 3 + r] = m[r * 4] * boxes.at[i * 3] + m[r * 4 + 1] * boxes.at[i * 3 + 1] + m[r * 4 + 2] * boxes.at[i * 3 + 2] + m[r * 4 + 3]; }
  return out;
}
export const rails = triangles('track', (p) => p, () => 'the rails');

/** the distance from a point to a triangle at T[o..o+8] */
function gap(p: ArrayLike<number>, T: Float32Array, o: number): number {
  const ax = T[o], ay = T[o + 1], az = T[o + 2], abx = T[o + 3] - ax, aby = T[o + 4] - ay, abz = T[o + 5] - az, acx = T[o + 6] - ax, acy = T[o + 7] - ay, acz = T[o + 8] - az;
  const apx = p[0] - ax, apy = p[1] - ay, apz = p[2] - az, d1 = abx * apx + aby * apy + abz * apz, d2 = acx * apx + acy * apy + acz * apz;
  const at = (v: number, w: number): number => Math.hypot(apx - abx * v - acx * w, apy - aby * v - acy * w, apz - abz * v - acz * w);
  if (d1 <= 0 && d2 <= 0) return at(0, 0);
  const bpx = apx - abx, bpy = apy - aby, bpz = apz - abz, d3 = abx * bpx + aby * bpy + abz * bpz, d4 = acx * bpx + acy * bpy + acz * bpz;
  if (d3 >= 0 && d4 <= d3) return at(1, 0);
  const vc = d1 * d4 - d3 * d2;
  if (vc <= 0 && d1 >= 0 && d3 <= 0) return at(d1 / (d1 - d3), 0);
  const cpx = apx - acx, cpy = apy - acy, cpz = apz - acz, d5 = abx * cpx + aby * cpy + abz * cpz, d6 = acx * cpx + acy * cpy + acz * cpz;
  if (d6 >= 0 && d5 <= d6) return at(0, 1);
  const vb = d5 * d2 - d1 * d6;
  if (vb <= 0 && d2 >= 0 && d6 <= 0) return at(0, d2 / (d2 - d6));
  const va = d3 * d6 - d5 * d4;
  if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) { const w = (d4 - d3) / (d4 - d3 + d5 - d6); return at(1 - w, w); }
  const n = va + vb + vc || 1;
  return at(vb / n, vc / n);
}
export interface Near { d: number; who: string }
/** the nearest of it to a point, and whose it is; `far` is as far as is looked */
export function nearest(p: ArrayLike<number>, s: Solid, far = 60): Near {
  let d = far, who = '';
  const T = s.T;
  for (let o = 0, i = 0; o < T.length; o += 9, i++) {
    if (Math.min(T[o], T[o + 3], T[o + 6]) > p[0] + d || Math.max(T[o], T[o + 3], T[o + 6]) < p[0] - d || Math.min(T[o + 1], T[o + 4], T[o + 7]) > p[1] + d || Math.max(T[o + 1], T[o + 4], T[o + 7]) < p[1] - d || Math.min(T[o + 2], T[o + 5], T[o + 8]) > p[2] + d || Math.max(T[o + 2], T[o + 5], T[o + 8]) < p[2] - d) continue;
    const q = gap(p, T, o);
    if (q < d) { d = q; who = s.who[i]; }
  }
  return { d, who };
}
/** a point of the train's, in the world, when it has ridden so far */
export function inWorld(p: ArrayLike<number>, lap: number): P3 {
  const q = [0, 1, 2].map((i) => base[i] + fr.ahead[i] * p[0] + fr.up[i] * p[1] + fr.out[i] * p[2]), a = (lap * FORTH * Math.PI) / 180, u = ring.up, v = [q[0] - ring.c[0], q[1] - ring.c[1], q[2] - ring.c[2]], c = Math.cos(a), s = Math.sin(a), k = dot(u, v) * (1 - c), w = cross(u, v);
  return [0, 1, 2].map((i) => v[i] * c + w[i] * s + u[i] * k + ring.c[i]) as P3;
}
