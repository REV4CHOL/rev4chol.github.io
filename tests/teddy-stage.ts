import cast from '../src/lib/cast.json';
import type { CHANNELS } from '../src/works/channels';
import { castFor, spotsFor, USUAL, type BakedFigure } from '../src/works/life-cast';
import { createLife, keep, startle, stepLife, stream, toFloor, type Life } from '../src/works/life-plan';
import { radiusOf, slabBox } from '../src/works/slab';
import { createDen, giant, stepBear, type BearSenses, type Den, type Toy } from '../src/works/teddy/plan';
import sheet from '../src/works/teddy/sheet.json';
import { chapterFloor } from './chapter-floor';
import { opened } from './floor-view';

/** One floor with the cast and the teddy on it, both plans stepped as the page steps them. */
const clips = sheet.clips as Record<string, number[]>;
export interface Stage { life: Life; bear: Den; step(): void; toys(): Toy[]; senses(): BearSenses }
export function stage(key: (typeof CHANNELS)[number]['key'], w: number, h: number, fine: boolean, seed: number, over: Partial<Parameters<typeof createDen>[0]> = {}): Stage {
  const f = chapterFloor(key), c = f.carpet, m = toFloor((c.minX + c.maxX) / 2, (c.minY + c.maxY) / 2), o = opened(f, w, h, fine);
  const { kinds, counts } = castFor(cast.figures as unknown as Record<string, BakedFigure>, USUAL, o.castDot), closed = [slabBox(c)];
  const life = createLife(f.panes, f.world, kinds, counts, o.view, seed, spotsFor(c), o.avoid, closed);
  const toys = (): Toy[] => life.actors.map((a) => { const k = kinds[a.kind]; return { figure: k.figure, u: a.u, v: a.v, walks: k.gait === 'walk', body: k.body }; });
  const senses = (): BearSenses => ({ pointer: null, awake: null, ...o.his, toys: toys(), dot: o.dot, toyDot: o.toyDot }); // (he has the whole window, the cast the clear strip of it)
  const bear = createDen({ panes: f.panes, round: f.round, films: f.films, closed, world: f.world, ring: { ...m, r: (1.58 * radiusOf(c)) / 0.8 }, len: (k) => clips[k].length, rand: stream(seed), senses: senses(), ...over })!;
  return {
    life, bear, toys, senses,
    step() { // (the order of a frame: works/world.ts ticks the cast, then him)
      stepLife(life, { pointer: null, awake: null, view: o.view, avoid: o.avoid, giant: giant(bear) });
      stepBear(bear, senses());
      const b = bear.bear;
      if (b.startle) { startle(life, b.startle, b); b.startle = null; }
      if (b.fx.hold >= 0) keep(life.actors[b.fx.hold]);
      bear.toys = toys();
    },
  };
}
