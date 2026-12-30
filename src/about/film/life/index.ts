/** LIFE: everybody in the house at work, twelve pictures a second. The stage gives a moment and says which rooms have light; back come the pieces to be
 *  drawn over the still building, first the solid ones, then what is seen through (light on a floor, glass, steam). */
import type { Head } from '../world';
import { ATLAS } from './atlas';
import { Live, type Atlas } from './live';
import { makePieces, Writer, type Pieces } from './pieces';
import { crewFor, onTheRoof, theFilm, theLift, type Top } from './roof';
import { ROOMS } from './rooms';

/** no more pieces than this, whatever is lit; no more of them see-through than that */
export const MOST = 1900, SEE = 300;
/** pictures a second; a room darker than this has nobody to be seen in it; the one moment of a house without motion */
const RATE = 12, DARK = 0.1, STILL = 31.4;

export interface Life {
  sheet: HTMLCanvasElement | ImageBitmap;
  pieces: Pieces;
  /** how many of them, from the first, are solid; the rest are seen through and belong in the see-through pass */
  solid: number;
  /** fills the pieces for the moment `t`: 0 when nothing changed since the last call, else how many there are */
  tick(t: number, lit: readonly number[], calm: boolean): number;
}
/** `tops`: the painted sign's letters (painted.ts), for those who stand on them. */
export function openLife(head: Pick<Head, 'base' | 'fr'>, sheet: ImageBitmap, tops?: readonly Top[], atlas: Atlas = ATLAS): Life & { live: Live } {
  const pieces = makePieces(MOST), glass = makePieces(SEE), solid = new Writer(pieces, head), see = new Writer(glass, head), live = new Live(solid, see, atlas);
  const crew = crewFor(tops);
  let moment = -1, lights = -1;
  const life = {
    sheet, pieces, live, solid: 0,
    tick(t: number, lit: readonly number[], calm: boolean): number {
      let on = 0;
      for (let n = 0; n < ROOMS.length; n++) if (lit[n] > DARK) on |= 1 << n;
      const now = calm ? STILL * RATE : Math.floor(t * RATE + 1e-6);
      if (now === moment && on === lights) return 0;
      moment = now; lights = on;
      live.t = now / RATE; pieces.quads = glass.quads = 0;
      theFilm(live); theLift(live); onTheRoof(live, crew);
      for (let n = 0; n < ROOMS.length; n++) {
        if (!(on & (1 << n))) continue;
        const r = ROOMS[n];
        live.enter(r, 5010 + n); r.life.live(live);
        if (r.life.glow) { live.shines(true); r.life.glow(live); }
      }
      // what is seen through comes after all that is solid
      const from = (life.solid = pieces.quads), n = Math.min(glass.quads, MOST - from);
      pieces.P.set(glass.P.subarray(0, n * 12), from * 12); pieces.N.set(glass.N.subarray(0, n * 16), from * 16); pieces.T.set(glass.T.subarray(0, n * 8), from * 8);
      pieces.A.set(glass.A.subarray(0, n * 12), from * 12); pieces.B.set(glass.B.subarray(0, n * 8), from * 8);
      return (pieces.quads = from + n);
    },
  };
  return life;
}
