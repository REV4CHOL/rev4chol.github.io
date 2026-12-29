import { describe, expect, it } from 'vitest';
import cast from '../src/lib/cast.json';
import { CHANNELS } from '../src/works/channels';
import { castFor, spotsFor, type BakedFigure } from '../src/works/life-cast';
import {
  airTo, CELL, createLife, gridFor, mayStand, SPARE, stepLife, STEPS, stream, toWorld, type Actor, type Box, type Giant, type Grid, type Kind, type Life,
  type P, type Senses, type Spot, type WorldRect,
} from '../src/works/life-plan';
import { slabBox } from '../src/works/slab';
import { chapterFloor } from './chapter-floor';
import { opened } from './floor-view';

// THE CAST TAKES THE FLOOR IN A FRACTION OF THE TIME, AND STANDS WHERE IT STOOD (the round of 2026-12-29). Placing 18
// figures cost a slowed laptop 250 ms of every tab change: each cell of the floor was measured against every figure placed so
// far, again for each new figure, and against every film again for each kind. `before` is that way of placing them, as it
// was; the new one must make the same draws and come to the same places to the last bit.

function before(
  panes: Box[], world: WorldRect, kinds: Kind[], counts: number[], view: Senses['view'], seed: number, spots: Spot[] = [], avoid: NonNullable<Senses['avoid']> = [],
  closed: Box[] = [], giant: Giant | null = null,
): { grid: Grid; blocked: Uint8Array[]; actors: Actor[]; rand: () => number } {
  const grid = gridFor(world), rand = stream(seed), actors: Actor[] = [];
  const centre = (col: number, row: number): P => ({ u: grid.u0 + (col + 0.5) * CELL, v: grid.v0 + (row + 0.5) * CELL });
  const blocked = kinds.map((k) => {
    const out = new Uint8Array(grid.cols * grid.rows);
    for (let r = 0; r < grid.rows; r++) for (let c = 0; c < grid.cols; c++) { const p = centre(c, r); if (!mayStand(panes, world, k, p.u, p.v, closed)) out[r * grid.cols + c] = 1; }
    return out;
  });
  const inView = (u: number, v: number, margin: number): boolean => { const { x, y } = toWorld(u, v); return x > view.x + margin && x < view.x + view.w - margin && y > view.y + margin && y < view.y + view.h - margin; };
  const toFilms = (u: number, v: number): number => { let best = Infinity; for (const p of panes) { const du = Math.max(p.u0 - u, 0, u - p.u1), dv = Math.max(p.v0 - v, 0, v - p.v1); best = Math.min(best, Math.hypot(du, dv)); } return best; };
  const liking = (k: Kind, p: P): number => { if (!k.likes) return 1; for (const s of spots) if (k.likes.includes(s.name) && Math.hypot(p.u - s.p.u, p.v - s.p.v) < s.r) return 2.5; return 1; };
  const behindType = (k: Kind, p: P): boolean => { if (!avoid.length) return false; const w = toWorld(p.u, p.v); return avoid.some((r) => w.x + k.half > r.x && w.x - k.half < r.x + r.w && w.y + k.down > r.y && w.y - k.up < r.y + r.h); };
  const secs = ([lo, hi]: [number, number]): number => Math.round((lo + (hi - lo) * rand()) * STEPS);
  kinds.forEach((k, kind) => {
    const cells: { p: P; score: number }[] = [];
    for (let r = 0; r < grid.rows; r++) for (let c = 0; c < grid.cols; c++) {
      if (blocked[kind][r * grid.cols + c] !== 0) continue;
      const p = centre(c, r);
      if (giant && airTo(giant, k, p) < SPARE) continue;
      const near = toFilms(p.u, p.v);
      const seen = (inView(p.u, p.v, 60) ? 12 : 1) * (behindType(k, p) ? 0.04 : 1);
      cells.push({ p, score: seen * (near < 500 ? 3 : near < 1100 ? 1.5 : 0.4) * liking(k, p) });
    }
    for (let i = 0; i < counts[kind] && cells.length; i++) {
      let total = 0;
      const w = cells.map((s) => {
        const apart = Math.min(1, ...actors.map((a) => Math.hypot(a.u - s.p.u, a.v - s.p.v) / 520));
        const x = s.score * apart * apart;
        total += x;
        return x;
      });
      let pick = rand() * total, at = 0;
      for (; at < w.length - 1; at++) { pick -= w[at]; if (pick <= 0) break; }
      const { p } = cells.splice(at, 1)[0];
      actors.push({
        kind, u: p.u, v: p.v, state: 'idle', facing: rand() < 0.5 ? 'sw' : 'se', frame: Math.floor(rand() * Math.max(1, k.frames.idle)),
        goal: null, more: 0, wait: secs([0.5, k.rest[1]]), cool: 0, hurry: 0, after: null, mind: null, kept: 0,
      });
    }
  });
  return { grid, blocked, actors, rand };
}

const figures = cast.figures as unknown as Record<string, BakedFigure>;
/** The same cast, on the same ground, for the same visitor: and the stream is left where it was left. */
const same = (now: Life, was: ReturnType<typeof before>): void => {
  expect(now.grid).toStrictEqual(was.grid);
  expect(now.blocked.map((b, i) => Buffer.compare(b, was.blocked[i]))).toStrictEqual(was.blocked.map(() => 0));
  expect(now.actors).toStrictEqual(was.actors); // (every float by its bits: Object.is)
  expect([now.rand(), now.rand()]).toStrictEqual([was.rand(), was.rand()]);
};

describe('the cast takes the floor', () => {
  it('on all three real floors, forty visits each, exactly where it stood, and the time it takes is a fraction', () => {
    let old = 0, fresh = 0, placed = 0;
    for (const { key } of CHANNELS) {
      const f = chapterFloor(key), closed: Box[] = [slabBox(f.carpet)], spots = spotsFor(f.carpet);
      for (let seed = 0; seed < 40; seed++) {
        // (a wide screen, a laptop and a tablet by turns, the usual cast and the few)
        const o = seed % 3 === 0 ? opened(f) : seed % 3 === 1 ? opened(f, 1366, 640) : opened(f, 1280, 672, false);
        const { kinds, counts } = castFor(figures, seed % 5 === 4 ? 0 : 1, o.castDot);
        const args = [f.panes, f.world, kinds, counts, o.view, 7919 * seed + 3, spots, o.avoid, closed] satisfies Parameters<typeof createLife>;
        const a = performance.now(), was = before(...args), b = performance.now(), now = createLife(...args), c = performance.now();
        old += b - a; fresh += c - b; placed += now.actors.length;
        same(now, was);
      }
    }
    expect(placed).toBeGreaterThan(40 * 3 * 10);
    console.log(`  placing the cast: ${(old / 120).toFixed(1)} ms before, ${(fresh / 120).toFixed(1)} now (${(old / fresh).toFixed(1)} times faster)`);
    expect(old / fresh).toBeGreaterThan(3);
  }, 120000);

  it('with the teddy on the floor, and with nothing to like, to avoid or to keep off', () => {
    const f = chapterFloor(CHANNELS[1].key), o = opened(f), { kinds, counts } = castFor(figures, 2, o.castDot);
    const mid: P = { u: (f.panes[0].u0 + f.panes[0].u1) / 2, v: f.panes[0].v0 - 400 };
    const giant: Giant = { r: 90, at: [[mid, mid], [mid, { u: mid.u + 700, v: mid.v }]], toy: 1, held: -1 };
    for (let seed = 1; seed <= 6; seed++) {
      const all = [f.panes, f.world, kinds, counts, o.view, seed, spotsFor(f.carpet), o.avoid, [slabBox(f.carpet)], giant] satisfies Parameters<typeof createLife>;
      same(createLife(...all), before(...all));
      const bare = [f.panes, f.world, kinds, counts, o.view, seed] satisfies Parameters<typeof createLife>;
      same(createLife(...bare), before(...bare));
    }
  }, 60000);

  it('on a floor with less room than figures: as many as fit, and the draws stop where they stopped', () => {
    const f = chapterFloor(CHANNELS[0].key), { kinds } = castFor(figures, 1), p = f.panes[0];
    const world: WorldRect = { minX: toWorld(p.u0, p.v0).x - 500, maxX: toWorld(p.u0, p.v0).x + 500, minY: toWorld(p.u0, p.v0).y - 700, maxY: toWorld(p.u0, p.v0).y + 60 };
    const view = { x: world.minX, y: world.minY, w: 1000, h: 760 }, counts = kinds.map(() => 40);
    const now = createLife(f.panes, world, kinds, counts, view, 5);
    expect(now.actors.length).toBeLessThan(40 * kinds.length);
    same(now, before(f.panes, world, kinds, counts, view, 5));
    // (and it lives on from there)
    for (let i = 0; i < 24; i++) stepLife(now, { pointer: null, awake: null, view });
  }, 60000);
});
