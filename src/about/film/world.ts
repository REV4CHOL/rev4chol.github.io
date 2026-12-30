/** THE FILM'S WORLD, unpacked (public/content/film; the design folder's own tools bake it from WORK's city, god and rails and from the building's drawings): the building, his eyes, him, the rails and the shifting city as one mesh each, the city's moving
 *  parts, his shadow on the rails; and the sheets they are painted from. */
import city from '../../works/overseer/city.json';
import type { Ring } from './clouds';

export const UNIT = city.unit;

interface Baked { quads: number; vertices: number; solid?: number; indices?: number; P: number; N: number; T: number; B: number; A?: number; I?: number }
export interface Head {
  meshes: Record<'tower' | 'eyes' | 'god' | 'track' | 'city', Baked>;
  /** the building's foot, and the train's own three ways there */
  base: number[]; fr: { ahead: number[]; up: number[]; out: number[] };
  ring: Ring;
  /** the tones of the hole's light and where each begins */
  tone: number[]; at: number[];
  plates: number[][]; /** the plate each bone of the city rides on, the plates' own first */ bones: number[]; poses: number;
  /** how much lower each bone of the city stands here */ low: number[]; /** half the length of each, dots of the city */ half: number[];
  god: { names: string[]; mids: number[][]; ring: number };
  vis: { size: [number, number]; at: number }; cells: { size: [number, number]; at: number };
  clouds: { size: [number, number]; pics: [number, number, number, number][] };
}
export interface World { head: Head; data: ArrayBuffer; pictures: Record<Picture, ImageBitmap> }
const PICTURES = ['tower', 'god', 'track', 'city', 'hole', 'turn', 'clouds', 'life'] as const;
export type Picture = (typeof PICTURES)[number];

const FROM = '/content/film/', VERSION = '2';
async function ask(name: string): Promise<Response> {
  const r = await fetch(`${FROM}${name}?v=${VERSION}`);
  if (!r.ok) throw new Error(`the film's ${name}: ${r.status}`);
  return r;
}
/** its file: how long the head is, the head, then the numbers */
export function read(data: ArrayBuffer): { head: Head; data: ArrayBuffer } {
  const n = new DataView(data).getUint32(0, true);
  const made = { head: JSON.parse(new TextDecoder().decode(new Uint8Array(data, 4, n))) as Head, data: data.slice(4 + n) };
  sink(made.head, made.data);
  aside(made.head, made.data);
  return made;
}
/** TWO OF HIS LOOSE CUBES STAND A LITTLE ASIDE HERE: the train runs round him for ever, and on every lap a camera went through them. One floated beside
 *  the rails: it floats higher. One of the ring over him came lower than the cameras that keep to the hole: it is drawn in towards him. */
const ASIDE = [{ of: 'stray6', near: null, by: [-40, 168, -40] }, { of: 'ring', near: [256, 297, 273], by: [-43, -11, -33] }] as const;
function aside(head: Head, data: ArrayBuffer): void {
  const m = head.meshes.god, P = new Float32Array(data, m.P, m.vertices * 3), B = new Uint16Array(data, m.B, m.vertices * 2);
  for (const { of, near, by } of ASIDE) {
    const bone = head.god.names.indexOf(of);
    for (let v = 0; v < m.vertices; v++) if (B[v * 2] === bone && (!near || Math.hypot(P[v * 3] - near[0], P[v * 3 + 1] - near[1], P[v * 3 + 2] - near[2]) < 42)) for (let r = 0; r < 3; r++) P[v * 3 + r] += by[r];
  }
}
/** THE HOUSES BEHIND THE BUILDING STAND LOWER HERE, down through their plate, so that the lens looks into the CREATIVE rooms over their roofs and
 *  nothing is cut away before it (owner, 2026-12-30: "camerawork must not clip through objects"). WORK's own city keeps them. */
const LOW = [{ from: -31.5, to: -21, by: 25 }, { from: -50, to: -31.5, by: 21 }] as const, LOW_OUT = [-20, 1.8] as const;
function sink(head: Head, data: ArrayBuffer): void {
  const m = head.meshes.city, P = new Float32Array(data, m.P, m.vertices * 3), B = new Uint16Array(data, m.B, m.vertices * 2), { base, fr } = head, still = head.plates.length;
  const at = (p: number[], w: number[]): number => (p[0] - base[0]) * w[0] + (p[1] - base[1]) * w[1] + (p[2] - base[2]) * w[2];
  const on = (n: number, x: number, y: number, z: number): number[] => { const q = head.plates[n]; return [0, 1, 2].map((r) => q[r] * x + q[3 + r] * y + q[6 + r] * z + q[9 + r]); };
  const how = (p: number[]): number => { const a = at(p, fr.ahead), o = at(p, fr.out); return o < LOW_OUT[0] || o > LOW_OUT[1] ? 0 : (LOW.find((l) => a > l.from && a < l.to)?.by ?? 0); };
  // (each thing goes down as a whole, or not at all: a deck that lies half in there stays, and what stands on it goes down through it)
  const key = (v: number): number => B[v * 2] * 65536 + B[v * 2 + 1], asks = new Map<number, Map<number, number>>(), all = new Map<number, number>(), goes = new Map<number, number>();
  for (let v = 0; v < m.vertices; v++) if (B[v * 2] < still) {
    const k = key(v), by = how(on(B[v * 2], P[v * 3], P[v * 3 + 1], P[v * 3 + 2])), q = asks.get(k) ?? new Map<number, number>();
    all.set(k, (all.get(k) ?? 0) + 1); q.set(by, (q.get(by) ?? 0) + 1); asks.set(k, q);
  }
  for (const [k, q] of asks) if ((q.get(0) ?? 0) < all.get(k)! * 0.25) goes.set(k, [...q].filter(([by]) => by).sort((a, b) => b[1] - a[1])[0][0]);
  const down = new Float32Array(m.vertices).map((_, v) => (B[v * 2] < still ? goes.get(key(v)) ?? 0 : 0));
  for (let v = 0; v < m.vertices; v++) if (down[v]) { const q = head.plates[B[v * 2]], u = fr.up, own = q[0] * q[0] + q[1] * q[1] + q[2] * q[2]; for (let r = 0; r < 3; r++) P[v * 3 + r] -= (q[r * 3] * u[0] + q[r * 3 + 1] * u[1] + q[r * 3 + 2] * u[2]) * (down[v] / own); }
  // (what moves goes down with the house it is a part of: by where the middle of it is at the first moment)
  const poses = new Int16Array(data, head.poses, (head.bones.length - still) * 64 * 12), mid = head.bones.map(() => [0, 0, 0, 0]);
  for (let v = 0; v < m.vertices; v++) { const q = mid[B[v * 2]]; for (let r = 0; r < 3; r++) q[r] += P[v * 3 + r]; q[3]++; }
  // (and half its length, in the city's own dots: traffic.ts)
  const span = head.bones.map(() => [Infinity, -Infinity]);
  for (let v = 0; v < m.vertices; v++) { const q = span[B[v * 2]], x = P[v * 3]; if (x < q[0]) q[0] = x; if (x > q[1]) q[1] = x; }
  head.half = span.map(([a, b]) => (b > a ? ((b - a) / 2) * 0.4 : 0));
  head.low = head.bones.map((plate, b) => {
    if (b < still || !mid[b][3]) return 0;
    const o = (b - still) * 64 * 12, c = mid[b].map((v) => v / mid[b][3]), [x, y, z] = [0, 1, 2].map((r) => (poses[o + r * 3] * c[0] + poses[o + r * 3 + 1] * c[1] + poses[o + r * 3 + 2] * c[2]) / 16384 + poses[o + 9 + r] / UNIT / 0.4);
    return how(on(plate, x, y, z));
  });
}
export async function loadWorld(): Promise<World> {
  const [whole, ...sheets] = await Promise.all([
    ask('world.bin').then((r) => new Response(r.body!.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()),
    ...PICTURES.map((n) => ask(`${n}.webp`).then((r) => r.blob()).then((b) => createImageBitmap(b, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }))),
  ]);
  return { ...read(whole as ArrayBuffer), pictures: Object.fromEntries(PICTURES.map((n, i) => [n, sheets[i]])) as World['pictures'] };
}
