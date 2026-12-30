/** THE FILM'S WORLD, unpacked (public/content/film; the design folder's own tools bake it from WORK's city, god and rails and from the building's drawings): the building, his eyes, him, the rails and the shifting city as one mesh each, the city's moving
 *  parts, his shadow on the rails; and the sheets they are painted from. */
import type { Ring } from './clouds';

interface Baked { quads: number; vertices: number; solid?: number; indices?: number; P: number; N: number; T: number; B: number; A?: number; I?: number }
export interface Head {
  meshes: Record<'tower' | 'eyes' | 'god' | 'track' | 'city', Baked>;
  /** the building's foot, and the train's own three ways there */
  base: number[]; fr: { ahead: number[]; up: number[]; out: number[] };
  ring: Ring;
  /** the tones of the hole's light and where each begins */
  tone: number[]; at: number[];
  plates: number[][]; /** the plate each bone of the city rides on, the plates' own first */ bones: number[]; poses: number;
  god: { names: string[]; mids: number[][]; ring: number };
  vis: { size: [number, number]; at: number }; cells: { size: [number, number]; at: number };
  clouds: { size: [number, number]; pics: [number, number, number, number][] };
}
export interface World { head: Head; data: ArrayBuffer; pictures: Record<Picture, ImageBitmap> }
const PICTURES = ['tower', 'eyes', 'god', 'track', 'city', 'hole', 'turn', 'clouds'] as const;
export type Picture = (typeof PICTURES)[number];

const FROM = '/content/film/', VERSION = '1';
async function ask(name: string): Promise<Response> {
  const r = await fetch(`${FROM}${name}?v=${VERSION}`);
  if (!r.ok) throw new Error(`the film's ${name}: ${r.status}`);
  return r;
}
/** its file: how long the head is, the head, then the numbers */
export function read(data: ArrayBuffer): { head: Head; data: ArrayBuffer } {
  const n = new DataView(data).getUint32(0, true);
  return { head: JSON.parse(new TextDecoder().decode(new Uint8Array(data, 4, n))) as Head, data: data.slice(4 + n) };
}
export async function loadWorld(): Promise<World> {
  const [whole, ...sheets] = await Promise.all([
    ask('world.bin').then((r) => new Response(r.body!.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()),
    ...PICTURES.map((n) => ask(`${n}.webp`).then((r) => r.blob()).then((b) => createImageBitmap(b, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }))),
  ]);
  return { ...read(whole as ArrayBuffer), pictures: Object.fromEntries(PICTURES.map((n, i) => [n, sheets[i]])) as World['pictures'] };
}
