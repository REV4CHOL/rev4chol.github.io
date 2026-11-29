/** THE CAST'S GRAMMAR: what a figure is to the bake. Each figure is one file in scripts/figures/rigs/ that exports
 *  `figure` (or `figures`): a rig built from THE LIST's own kit (src/works/list-machines.ts) and its clips. A clip
 *  closes on itself (its last frame leads back into its first), so it can run for ever on the site's 12-step clock;
 *  every clip of a figure is cut to the same box, so its frames swap in place round one ground point. */
import type { Kit, Rig } from '../../src/works/list-machines';

/** One frame of a clip: how far the rig stands open (0 whole, 1 flung apart), turned about its upright axis (radians;
 *  0 faces the lower left of the screen, a quarter turn the lower right), risen off the ground by whole picture
 *  pixels, and the clock its own `motion` reads (seconds and 12-step frames; frame i of the clip by default). */
export interface Pose { open: number; turn?: number; rise?: number; t?: number; f?: number }
export interface ClipDef {
  frames: number;
  pose(i: number, n: number): Pose;
  /** the clip's own acting, after the rig has placed its parts for the pose: turn a beak, swing a leg, blink */
  apply?(i: number, n: number): void;
}
export interface FigureDef {
  name: string;
  /** picture pixels a rig unit */
  scale: number;
  /** where the rig meets the ground, rig units up from its pivot (negative: below it). A flier's is where its shadow
   *  would fall: under it. */
  ground: number;
  build(k: Kit): Rig;
  /** every part back as it rests, before each frame: whatever any clip's `apply` hides, turns or recolours is undone
   *  here, so no clip leaves its acting in the next one (the rig's own placing only puts positions back) */
  rest?(): void;
  clips: Record<string, ClipDef>;
  /** a figure of the loading screen's own sheet (scripts/figures/loader/, `npm run figures:loader`): never baked into
   *  the floor's cast */
  loader?: boolean;
  /** the loader's figures: the name of the link card's still of it (scripts/og/art/<card>.png), to stand it where the
   *  card has it */
  card?: string;
}

export const TAU = Math.PI * 2;
/** lo to hi and back over a clip, eased: a breath */
export const breathe = (i: number, n: number, lo: number, hi: number): number => lo + (hi - lo) * (0.5 - 0.5 * Math.cos((i / n) * TAU));
/** a whole number of pixels up and down, `beats` times a clip: a hop (0 at the clip's ends) */
export const hop = (i: number, n: number, px: number, beats = 1): number => Math.round(Math.abs(Math.sin((i / n) * Math.PI * beats)) * px);
/** -1 to 1 and back, `beats` times a clip: a swing */
export const swing = (i: number, n: number, beats = 1): number => Math.sin((i / n) * TAU * beats);
