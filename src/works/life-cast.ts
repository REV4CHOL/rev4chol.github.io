/** THE FLOOR'S CAST: who is on the floor, how many of each, and what each one is like. The pictures come baked
 *  (scripts/figures/, `npm run figures`); this table is their manners, and works/life-plan.ts moves them by it.
 *  A figure the atlas does not hold is left out, so a name can stand here before its rig is baked. */
import { toFloor, type Kind, type Spot, type Temper, type WorldRect } from './life-plan';

/** World units an art pixel, where the floor opens as far out as it did when the cast was drawn: a tablet's. */
export const K = 4;
/** ...and where this window opens it at the scale `opened`. A PC's wall opens nearer since 2026-12-29 (1.1 to 1.5 times,
 *  works/opening.ts), and the robots would have grown with it, to three times the teddy's own dots on a wide screen; the
 *  owner had them left as large on the screen as they were ("Leave them as they are"). Never under a pixel there. */
export const castDot = (opened: number, fine: boolean): number => (fine ? Math.min(K, Math.max(K * 0.75, 1 / opened)) : K);
/** At rest every art pixel is a whole number of the screen's own (works/life.ts), so a figure may be drawn up to a
 *  third larger than that says (2 screen pixels where 1.5 were meant). The plan keeps it clear of the films at that size. */
export const DRAWN = 4 / 3;

interface Manner {
  gait: 'walk' | 'float';
  temper: Temper;
  /** floor units a second */
  speed: number;
  rest: [number, number];
  legs: [number, number];
  /** how many of it take the floor at each density: a few, the usual, a crowd */
  count: [number, number, number];
  drawn?: boolean;
  likes?: string[];
  travel?: [number, number];
}

/** In the order they are drawn into the plan (no meaning beyond that). */
export const MANNERS: Record<string, Manner> = {
  // the electric sheep: it trots a long way, stops to graze, comes to see what the pointer is
  sheep: { gait: 'walk', temper: 'curious', speed: 150, rest: [2.5, 6], legs: [2, 6], count: [1, 2, 3], likes: ['ring'] },
  // the chip beetles: the smallest, in numbers, along the tick rail and the chevrons; they scatter
  beetle: { gait: 'walk', temper: 'shy', speed: 110, rest: [0.8, 3], legs: [1, 5], count: [2, 3, 5], likes: ['rail'] },
  // the fliers
  slatebird: { gait: 'float', temper: 'show', speed: 210, rest: [2, 5], legs: [3, 7], count: [1, 1, 2] },
  chartmoth: { gait: 'float', temper: 'curious', speed: 170, rest: [1.5, 4], legs: [2, 5], count: [1, 2, 3], drawn: true },
  dronefly: { gait: 'float', temper: 'curious', speed: 260, rest: [1, 3], legs: [3, 8], count: [1, 1, 2], likes: ['ring'] },
  // the walkers (their speeds are their strides: a rig's px a frame along the floor is 42.4 floor units a second)
  camheron: { gait: 'walk', temper: 'calm', speed: 89, rest: [3, 8], legs: [2, 5], count: [1, 1, 1] },
  ballcrab: { gait: 'walk', temper: 'shy', speed: 83, rest: [1.5, 4], legs: [1, 4], count: [1, 1, 2], likes: ['arc'] },
  scopeturtle: { gait: 'walk', temper: 'calm', speed: 38, rest: [3, 7], legs: [1, 3], count: [0, 1, 1], likes: ['arc'] },
  // the crawlers (the frog covers ground only while it is in the air: frames 2 to 6 of its ten)
  reelsnail: { gait: 'walk', temper: 'calm', speed: 45, rest: [2, 6], legs: [1, 3], count: [1, 1, 2], likes: ['arc'] },
  cutworm: { gait: 'walk', temper: 'shy', speed: 60, rest: [1.5, 4], legs: [1, 4], count: [0, 1, 2], likes: ['rail'] },
  faderfrog: { gait: 'walk', temper: 'show', speed: 200, rest: [2.5, 6], legs: [1, 3], count: [1, 1, 2], travel: [0.2, 0.7] },
  // the floaters
  lensjelly: { gait: 'float', temper: 'calm', speed: 70, rest: [1, 3], legs: [2, 5], count: [1, 1, 2] },
  micfish: { gait: 'float', temper: 'curious', speed: 140, rest: [1, 3], legs: [2, 6], count: [0, 1, 2] },
  saucer: { gait: 'float', temper: 'show', speed: 230, rest: [2, 5], legs: [3, 8], count: [0, 1, 1], likes: ['ring'] },
};

export interface BakedFigure { w: number; h: number; anchor: number[]; clips: Record<string, { x: number; y: number }[]> }
export type Density = 0 | 1 | 2;
/** How many take the floor: the few (11), the usual (18: the owner's pick of the three shown, 2026-11-29), a crowd (30). */
export const FEW: Density = 0, USUAL: Density = 1;
/** How bright the cast stands against the films: the films lead (and the cast dims with the carpet when one wakes). `near`:
 *  where all of the black hole's light comes; `far`: where none does. Between them, by how much of it does (overseer/light.ts). */
export const CAST_LIGHT = { near: 1, far: 0.45 } as const;
export const castLight = (comes: number): number => CAST_LIGHT.far + (CAST_LIGHT.near - CAST_LIGHT.far) * comes;

/** The kinds the plan moves, and how many of each: the manners above, sized from the baked pictures at `dot` world units a
 *  pixel (their speeds are their strides, so those go with it). */
export function castFor(figures: Record<string, BakedFigure>, density: Density, dot = K): { kinds: Kind[]; counts: number[] } {
  const kinds: Kind[] = [], counts: number[] = [];
  for (const [figure, m] of Object.entries(MANNERS)) {
    const f = figures[figure];
    if (!f || !f.clips.idle || m.count[density] === 0) continue;
    const [ax, ay] = f.anchor;
    kinds.push({
      figure, gait: m.gait, temper: m.temper, speed: (m.speed * dot) / K, rest: m.rest, legs: m.legs, drawn: m.drawn, likes: m.likes, travel: m.travel,
      up: ay * dot * DRAWN, down: (f.h - ay) * dot * (f.h > ay ? DRAWN : 1), half: Math.max(ax, f.w - ax) * dot * DRAWN,
      body: Math.max(ax, f.w - ax) * K,
      frames: { idle: f.clips.idle.length, move: (f.clips['move.sw'] ?? f.clips.move ?? []).length, act: (f.clips.act ?? f.clips.turn ?? []).length },
    });
    counts.push(m.count[density]);
  }
  return { kinds, counts };
}

/** The furniture as places (works/fields.ts draws it ringing the carpet, in a basis 0.8 of the floor's): the lime
 *  ring, the two arcs, the chevron track and the tick rail. The ultramarine slab is not one: the meadow lies on it
 *  (works/slab.ts), and it is closed to the cast. */
export function spotsFor(carpet: WorldRect): Spot[] {
  const mid = toFloor((carpet.minX + carpet.maxX) / 2, (carpet.minY + carpet.maxY) / 2);
  const R = Math.max((carpet.maxX - carpet.minX) / 4, (carpet.maxY - carpet.minY) / 2);
  const at = (name: string, p: number, q: number, r: number): Spot => ({ name, p: { u: mid.u + (p * R) / 0.8, v: mid.v + (q * R) / 0.8 }, r: (r * R) / 0.8 });
  const round = (name: string, radius: number, from: number, to: number, n: number, r: number): Spot[] =>
    Array.from({ length: n }, (_, i) => { const a = (from + ((to - from) * i) / Math.max(1, n - 1)) * Math.PI; return at(name, Math.cos(a) * radius, Math.sin(a) * radius, r); });
  return [
    ...round('ring', 1.62, 0, 1.8, 10, 0.2),
    ...round('arc', 1.3, 0.62, 1.18, 3, 0.22),
    ...round('arc', 2.05, 1.22, 1.86, 3, 0.22),
    ...Array.from({ length: 5 }, (_, i) => at('rail', -2 + i * 0.4, 1.0, 0.22)),
    ...Array.from({ length: 9 }, (_, i) => at('rail', -2 + i * 0.5, -1.62, 0.22)),
  ];
}
