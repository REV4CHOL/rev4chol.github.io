/** THE BUFFERS PIXI KEEPS FOR LATER. Every filter draws into buffers from one pool for the whole page (TexturePool), as large
 *  as what it filters, rounded up to powers of two; Pixi keeps each for the next filter of that size and never lets one go.
 *  A blur that has gone from the screen's whole resolution to half of it left three of 4096 x 2048 behind (96 MB, 2026-12-29).
 *
 *  Only what lies idle is given back. NEVER `TexturePool.clear()`: it forgets the buffers that are out on loan too (every
 *  text on the floor holds one), and the next of them to come home throws. Never call this from inside a render. */
import { TexturePool, type Texture } from 'pixi.js';

/** Gives every idle buffer back to the card; how many there were. */
export function dropSpare(): number {
  // (a private field: tests/spare.test.ts holds its shape, so a new Pixi that keeps them elsewhere fails there)
  const lists = Object.values((TexturePool as unknown as { _texturePool: Record<string, Texture[]> })._texturePool);
  let n = 0;
  for (const list of lists) for (const t of list.splice(0)) { t.destroy(true); n++; }
  return n;
}
