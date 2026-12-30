/** THE BUFFERS PIXI KEEPS FOR LATER. Every filter draws into buffers from one pool for the whole page (TexturePool), as large
 *  as what it filters, rounded up to powers of two; Pixi keeps each for the next filter of that size and never lets one go.
 *  A blur that has gone from the screen's whole resolution to half of it left three of 4096 x 2048 behind (96 MB, 2026-12-29).
 *
 *  Only what lies idle is given back. NEVER `TexturePool.clear()`: it forgets the buffers that are out on loan too (every
 *  text on the floor holds one), and the next of them to come home throws. Never call this from inside a render.
 *
 *  Pixi's filters still point at the last buffers they used: they are told to forget them first (`minds`). Untold, they warn
 *  of a picture destroyed while a shader held it, and one filter inside another's (the overseer's blur inside a flip's) reads
 *  the size of a buffer that is no more, and that frame is lost. */
import { Texture, TexturePool, type FilterSystem } from 'pixi.js';

/** What Pixi's filters remember (private fields, as the pool's: tests/spare.test.ts). */
interface Memory {
  renderer?: { screen?: { width: number; height: number } };
  _filterStack: { inputTexture: Texture | null; backTexture: Texture | null; filters: unknown; container: unknown }[];
  /** none on Pixi's canvas renderer, which draws where the browser gives no WebGL */
  _globalFilterBindGroup?: { resources: Record<number, unknown>; setResource(r: unknown, i: number): void };
}
let filters: Memory | null = null;
/** This long without use is idle, ms. */
const SETTLED = 200;

/** ...AND ONE AS LARGE AS THE WINDOW IS NO LARGER. Rounded up to powers of two, what a tablet's window of 2097 x 1457 is blurred in took
 *  4096 x 2048, and a card that draws in tiles (every Apple one) clears and keeps all of a buffer, not the part in use: more than
 *  twice the memory and the traffic. What covers the whole window is rounded up to a tile instead. What covers a part of it changes
 *  its size with every step of a drag, and stays with the powers of two: it would ask for a new buffer each time. */
const LARGE = 1 << 18, TILE = 64;
interface Pool { _texturePool: Record<string, Texture[]>; _poolKeyHash: Record<number, string | number> }
const pow2 = TexturePool.getOptimalTexture;
TexturePool.getOptimalTexture = function (frameWidth, frameHeight, resolution = 1, antialias = false, mipmaps = false) {
  const wide = Math.ceil(frameWidth * resolution - 1e-6), high = Math.ceil(frameHeight * resolution - 1e-6), window = filters?.renderer?.screen;
  if (!window || mipmaps || wide * high < LARGE || frameWidth < window.width || frameHeight < window.height) return pow2.call(this, frameWidth, frameHeight, resolution, antialias, mipmaps);
  const w = Math.ceil(wide / TILE) * TILE, h = Math.ceil(high / TILE) * TILE, key = `${w}x${h}${antialias ? ' smooth' : ''}`, pool = this as unknown as Pool;
  let t = (pool._texturePool[key] ??= []).pop();
  if (!t) {
    t = this.createTexture(w, h, antialias, false);
    setTimeout(() => dropSpare(SETTLED), 2 * SETTLED); // (the window has another size: what it was drawn in before goes)
  }
  const { source, frame } = t;
  source._resolution = resolution;
  source.width = w / resolution; source.height = h / resolution;
  source.pixelWidth = w; source.pixelHeight = h;
  frame.x = frame.y = 0;
  frame.width = frameWidth; frame.height = frameHeight;
  t.updateUvs();
  pool._poolKeyHash[t.uid] = key;
  return t;
};

/** The filters of the renderer that draws the floors now; null when it goes. */
export function minds(system: FilterSystem | null): void { filters = system as unknown as Memory | null; }

function forget({ _filterStack: stack, _globalFilterBindGroup: held }: Memory): void {
  if (!held) return; // (it holds no buffer over. A throw in here stopped the floor's ticker for good)
  for (const f of stack) f.inputTexture = f.backTexture = f.filters = f.container = null;
  const none = Texture.EMPTY.source;
  if (held.resources[1]) { held.setResource(none, 1); held.setResource(none.style, 2); }
  if (held.resources[3]) held.setResource(none, 3);
}

/** Gives every idle buffer back to the card; how many there were. `unused`: only those nothing has drawn with for so long,
 *  ms: a blur that is drawn at every frame takes its own back at the next one, and must not find them gone. */
export function dropSpare(unused = 0): number {
  // (a private field: tests/spare.test.ts holds its shape, so a new Pixi that keeps them elsewhere fails there)
  if (filters) forget(filters);
  const lists = Object.values((TexturePool as unknown as { _texturePool: Record<string, Texture[]> })._texturePool);
  const before = performance.now() - unused;
  let n = 0;
  for (const list of lists) for (const t of list.splice(0)) {
    if (unused && t.source._gcLastUsed > before) list.push(t);
    else { t.destroy(true); n++; }
  }
  return n;
}

let soon: ReturnType<typeof setTimeout> | undefined;

/** An effect has ended: what it alone drew into goes a moment later, once it has lain idle (after the frame, too: an effect
 *  may end in the middle of one). */
export function dropSpareSoon(): void {
  clearTimeout(soon);
  soon = setTimeout(() => dropSpare(SETTLED), 2 * SETTLED);
}
