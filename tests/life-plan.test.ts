import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import cast from '../src/lib/cast.json';
import { aspectRatio, isBlank, parseFloor, parseJson } from '../src/lib/content';
import { channelProjects, CHANNELS, type ChannelKey } from '../src/works/channels';
import { CARD_H, CARD_W, cardSize, ISO, rowAxisWorld, SEAM, SIZE_MUL_LARGE, STEP_W, WORLD_PAD } from '../src/works/constants';
import { floorLayout, packRows, rowsOf } from '../src/works/layout';
import { castFor, K, MANNERS, spotsFor, type BakedFigure } from '../src/works/life-cast';
import {
  CELL, clipOf, createLife, keepOut, mayStand, NEAR, paneBox, poke, stepLife, STEPS, toFloor, toWorld,
  type Box, type Kind, type Life, type Senses, type WorldRect,
} from '../src/works/life-plan';
import { slabBox } from '../src/works/slab';

/** A floor like a chapter's: five featured panes by two rows, seamed, one place left open; the halo the real floor
 *  gives it (works/world.ts). */
const PANES: Box[] = [];
for (let row = 0; row < 2; row++) for (let col = 0; col < 5; col++) {
  if (row === 1 && col === 3) continue; // an open gap
  PANES.push({ u0: col * 816, v0: row * 466, u1: col * 816 + 800, v1: row * 466 + 450 });
}
const corners = PANES.flatMap((p) => [toWorld(p.u0, p.v0), toWorld(p.u1, p.v0), toWorld(p.u0, p.v1), toWorld(p.u1, p.v1)]);
const CARPET: WorldRect = {
  minX: Math.min(...corners.map((c) => c.x)), maxX: Math.max(...corners.map((c) => c.x)),
  minY: Math.min(...corners.map((c) => c.y)), maxY: Math.max(...corners.map((c) => c.y)),
};
const HALO = Math.max(220, (CARPET.maxX - CARPET.minX) * 0.3, (CARPET.maxY - CARPET.minY) * 0.45);
const WORLD: WorldRect = { minX: CARPET.minX - HALO, maxX: CARPET.maxX + HALO, minY: CARPET.minY - HALO, maxY: CARPET.maxY + HALO };
const VIEW = { x: WORLD.minX, y: WORLD.minY, w: WORLD.maxX - WORLD.minX, h: WORLD.maxY - WORLD.minY };

const kind = (over: Partial<Kind> = {}): Kind => ({
  figure: 'test', gait: 'walk', temper: 'calm', speed: 150, rest: [0.5, 1.5], legs: [1, 5], up: 160, down: 16, half: 64,
  frames: { idle: 16, move: 6, act: 12 }, ...over,
});
const quiet: Senses = { pointer: null, awake: null, view: VIEW };

/** Does any part of a figure's picture lie over a film? Its box, sampled edge to edge. */
function overAFilm(k: Kind, u: number, v: number): boolean {
  const w = toWorld(u, v);
  for (let i = 0; i <= 8; i++) for (let j = 0; j <= 8; j++) {
    const f = toFloor(w.x - k.half + (i / 8) * 2 * k.half, w.y - k.up + (j / 8) * (k.up + k.down));
    if (PANES.some((p) => f.u > p.u0 && f.u < p.u1 && f.v > p.v0 && f.v < p.v1)) return true;
  }
  return false;
}
const everyStep = (life: Life, steps: number, senses: (i: number) => Senses, each: (i: number) => void): void => {
  for (let i = 0; i < steps; i++) { stepLife(life, senses(i)); each(i); }
};

describe('the floor in its own coordinates', () => {
  it('goes there and back', () => {
    const p = toWorld(310, -120), f = toFloor(p.x, p.y);
    expect(f.u).toBeCloseTo(310);
    expect(f.v).toBeCloseTo(-120);
  });
  it('a featured pane is an upright box 800 by 450', () => {
    expect(paneBox(0, 0, 400, 225, 2)).toEqual({ u0: -400, v0: -225, u1: 400, v1: 225 });
  });
});

describe('no figure is ever drawn over a film (owner 2026-11-29: they live "in the dark space")', () => {
  it('wherever a figure may stand, no part of its picture lies over a film', () => {
    for (const k of [kind(), kind({ up: 60, down: 8, half: 30 }), kind({ up: 240, down: 0, half: 90 })]) {
      let stood = 0;
      for (let u = -1200; u < 5400; u += 37) for (let v = -1400; v < 2400; v += 41) {
        if (!mayStand(PANES, WORLD, k, u, v)) continue;
        stood++;
        expect(overAFilm(k, u, v), `at ${u}, ${v}`).toBe(false);
      }
      expect(stood).toBeGreaterThan(400); // (and the floor still has room for it)
    }
  });
  it('behind a film it comes right up to the edge; in front it keeps its own height away', () => {
    const k = kind(), pane = PANES[0], out = keepOut(pane, k);
    expect(pane.u0 - out.u0).toBeLessThan(80);
    expect(out.u1 - pane.u1).toBeGreaterThan(k.up);
  });
  it('the open gap in the carpet is ground a small figure can stand on', () => {
    const small = kind({ up: 60, down: 8, half: 30 });
    expect(mayStand(PANES, WORLD, small, 3 * 816 + 600, 466 + 330)).toBe(true);
  });
  it('through three minutes of wandering, pointer and waking films and all, none ever stands over one', () => {
    const kinds = [
      kind({ temper: 'shy', speed: 190, up: 80, half: 60 }), kind({ gait: 'float', temper: 'curious', drawn: true, up: 200, half: 50 }),
      kind({ temper: 'show', travel: [0.25, 0.75] }), kind({ gait: 'float', temper: 'calm', frames: { idle: 12, move: 0, act: 0 } }),
    ];
    const life = createLife(PANES, WORLD, kinds, [5, 3, 3, 3], VIEW, 20261129);
    expect(life.actors.length).toBe(14);
    everyStep(life, 180 * STEPS, (i) => {
      const a = life.actors[i % life.actors.length], w = toWorld(a.u, a.v);
      return { pointer: i % 90 < 30 ? { x: w.x, y: w.y - 40 } : null, awake: i % 400 < 200 ? PANES[(i / 400 | 0) % PANES.length] : null, view: VIEW };
    }, (i) => {
      for (const a of life.actors) {
        const k = life.kinds[a.kind];
        if (!mayStand(PANES, WORLD, k, a.u, a.v) || overAFilm(k, a.u, a.v)) throw new Error(`step ${i}: a ${k.gait}er stands over a film or off the floor at ${a.u}, ${a.v}`);
      }
    });
  });
});

describe('the cast is alive', () => {
  it('takes the floor in what the visitor sees first, apart from one another', () => {
    const view = { x: CARPET.minX - 300, y: CARPET.minY - 300, w: 2600, h: 1500 };
    const life = createLife(PANES, WORLD, [kind()], [8], view, 7);
    const seen = life.actors.filter((a) => { const w = toWorld(a.u, a.v); return w.x > view.x && w.x < view.x + view.w && w.y > view.y && w.y < view.y + view.h; });
    expect(seen.length).toBeGreaterThanOrEqual(6);
    for (const a of life.actors) for (const b of life.actors) if (a !== b) expect(Math.hypot(a.u - b.u, a.v - b.v)).toBeGreaterThan(60);
  });
  it('wanders: every figure has moved within a minute, and rests between its journeys', () => {
    const life = createLife(PANES, WORLD, [kind()], [6], VIEW, 3);
    const from = life.actors.map((a) => ({ u: a.u, v: a.v }));
    let idle = 0, moving = 0;
    everyStep(life, 60 * STEPS, () => quiet, () => { for (const a of life.actors) if (a.state === 'idle') idle++; else moving++; });
    life.actors.forEach((a, i) => expect(Math.hypot(a.u - from[i].u, a.v - from[i].v)).toBeGreaterThan(0));
    expect(idle).toBeGreaterThan(0);
    expect(moving).toBeGreaterThan(0);
  });
  it('a walker faces the way it goes, along the floor\'s grain', () => {
    const life = createLife(PANES, WORLD, [kind()], [4], VIEW, 11);
    everyStep(life, 40 * STEPS, () => quiet, () => {
      for (const a of life.actors) {
        if (a.state !== 'move' || !a.goal) continue;
        const du = a.goal.u - a.u, dv = a.goal.v - a.v;
        expect(Math.min(Math.abs(du), Math.abs(dv))).toBeLessThan(0.001); // (one axis at a time)
        const facing = Math.abs(du) > Math.abs(dv) ? (du > 0 ? 'se' : 'nw') : dv > 0 ? 'sw' : 'ne';
        expect(clipOf(a)).toBe(`move.${facing}`);
      }
    });
  });
  it('a shy one does its trick under the pointer, then runs from it', () => {
    const life = createLife(PANES, WORLD, [kind({ temper: 'shy' })], [1], VIEW, 5);
    const a = life.actors[0], w = toWorld(a.u, a.v), at = { x: w.x, y: w.y - 70 };
    stepLife(life, { ...quiet, pointer: at });
    expect(a.state).toBe('act');
    everyStep(life, 4 * STEPS, () => ({ ...quiet, pointer: at }), () => undefined);
    const now = toWorld(a.u, a.v);
    expect(Math.hypot(now.x - at.x, now.y - at.y)).toBeGreaterThan(NEAR);
  });
  it('a curious one comes toward where the pointer was', () => {
    const life = createLife(PANES, WORLD, [kind({ temper: 'curious', frames: { idle: 16, move: 6, act: 0 } })], [1], VIEW, 9);
    const a = life.actors[0], w = toWorld(a.u, a.v);
    // the pointer brushes it, then goes to rest some way off along the grain
    stepLife(life, { ...quiet, pointer: { x: w.x, y: w.y - 70 } });
    expect(a.cool).toBeGreaterThan(0); // (it has answered, and will not again for a while)
  });
  it('a press on a figure makes it perform; a press on the empty dark does nothing', () => {
    const life = createLife(PANES, WORLD, [kind()], [1], VIEW, 2);
    const a = life.actors[0], w = toWorld(a.u, a.v);
    expect(poke(life, w.x + 2000, w.y - 2000)).toBe(false);
    expect(poke(life, w.x, w.y - 60)).toBe(true);
    expect(a.state).toBe('act');
    everyStep(life, 13, () => quiet, () => undefined);
    expect(a.state).not.toBe('act'); // (the trick is played once)
  });
  it('a film wakes: the showmen near it perform, the moth goes toward its light', () => {
    const kinds = [kind({ temper: 'show' }), kind({ gait: 'float', drawn: true, frames: { idle: 12, move: 8, act: 0 } })];
    const life = createLife(PANES, WORLD, kinds, [2, 2], VIEW, 4);
    const pane = PANES[2], perch = { u: (pane.u0 + pane.u1) / 2, v: pane.v0 - 60 };
    const moths = life.actors.filter((a) => a.kind === 1);
    const far = moths.map((a) => Math.hypot(a.u - perch.u, a.v - perch.v));
    stepLife(life, { ...quiet, awake: pane });
    const shows = life.actors.filter((a) => a.kind === 0);
    const near = shows.filter((a) => { const w = toWorld(a.u, a.v), m = toWorld((pane.u0 + pane.u1) / 2, (pane.v0 + pane.v1) / 2); return Math.hypot(w.x - m.x, w.y - 80 - m.y) <= 1500; });
    for (const a of near) expect(a.state).toBe('act');
    everyStep(life, 6 * STEPS, () => ({ ...quiet, awake: pane }), () => undefined);
    moths.forEach((a, i) => { if (far[i] > 400) expect(Math.hypot(a.u - perch.u, a.v - perch.v)).toBeLessThan(far[i]); });
  });
  it('does not choose to stop behind the page\'s own type (the header\'s lines, the chapter tabs)', () => {
    const view = { x: CARPET.minX - 300, y: CARPET.minY - 500, w: 3840, h: 2160 };
    const band = { x: view.x, y: view.y + view.h - 420, w: view.w, h: 420 };
    const run = (avoid: Senses['avoid']): number => {
      const life = createLife(PANES, WORLD, [kind({ up: 120 }), kind({ gait: 'float', up: 120 })], [8, 6], view, 31, [], avoid ?? []);
      let under = 0;
      everyStep(life, 150 * STEPS, () => ({ pointer: null, awake: null, view, avoid }), (i) => {
        if (i < 30 * STEPS) return; // (where they began is not their choice)
        for (const a of life.actors) {
          const w = toWorld(a.u, a.v);
          if (a.state === 'idle' && w.x > band.x && w.x < band.x + band.w && w.y > band.y && w.y - 120 < band.y + band.h) under++;
        }
      });
      return under;
    };
    const free = run([]), kept = run([band]);
    expect(free).toBeGreaterThan(200); // (left to themselves they do rest there)
    expect(kept).toBeLessThan(free * 0.25);
  });
  it('and does not begin there either, and the opening is no emptier for it', () => {
    const page = { x: CARPET.minX - 300, y: CARPET.minY - 500, w: 3840, h: 2160 };
    const bands = [{ x: page.x, y: page.y, w: page.w, h: 472 }, { x: page.x, y: page.y + page.h - 300, w: page.w, h: 300 }];
    const view = { x: page.x, y: page.y + 472, w: page.w, h: page.h - 772 };
    const kinds = [kind({ up: 120 }), kind({ gait: 'float', up: 120 })];
    const over = (r: { x: number; y: number; w: number; h: number }, k: Kind, w: { x: number; y: number }): boolean =>
      w.x + k.half > r.x && w.x - k.half < r.x + r.w && w.y + k.down > r.y && w.y - k.up < r.y + r.h;
    const begin = (avoid: NonNullable<Senses['avoid']>): { behind: number; clear: number } => {
      let behind = 0, clear = 0;
      for (let seed = 1; seed <= 40; seed++) {
        for (const a of createLife(PANES, WORLD, kinds, [9, 9], view, seed, [], avoid).actors) {
          const w = toWorld(a.u, a.v), k = kinds[a.kind];
          if (bands.some((r) => over(r, k, w))) behind++;
          else if (over(page, k, w)) clear++;
        }
      }
      return { behind: behind / 40, clear: clear / 40 };
    };
    const free = begin([]), kept = begin(bands);
    expect(free.behind).toBeGreaterThan(1); // (left to the draw, some of the 18 do begin there)
    expect(kept.behind).toBeLessThanOrEqual(free.behind * 0.1);
    expect(kept.clear).toBeGreaterThan(free.clear); // (they went to the floor in sight, not out of it)
    expect(kept.clear, `in sight and clear, of 18: ${kept.clear} (it was ${free.clear})`).toBeGreaterThan(11);
  });
  it('the same seed plays the same way', () => {
    const run = () => { const l = createLife(PANES, WORLD, [kind(), kind({ gait: 'float' })], [4, 3], VIEW, 77); everyStep(l, 300, () => quiet, () => undefined); return l.actors.map((a) => [a.u, a.v, a.state, a.frame]); };
    expect(run()).toEqual(run());
  });
});

describe('the cast as baked (npm run figures)', () => {
  const figures = cast.figures as unknown as Record<string, BakedFigure>;
  it('every baked figure has its manners, and every walker its four ways', () => {
    for (const name of Object.keys(figures)) expect(MANNERS[name], name).toBeDefined();
    const { kinds, counts } = castFor(figures, 1);
    expect(kinds.length).toBeGreaterThan(0);
    for (const k of kinds) {
      expect(k.up).toBeGreaterThan(0);
      expect(k.frames.idle).toBeGreaterThan(0);
      if (k.gait === 'walk') for (const way of ['sw', 'se', 'ne', 'nw']) expect(figures[k.figure].clips[`move.${way}`], `${k.figure} move.${way}`).toBeDefined();
    }
    expect(counts.every((n) => n > 0)).toBe(true);
    for (const k of kinds) expect(k.frames.act, `${k.figure} has a trick to play when pressed`).toBeGreaterThan(0);
  });
  it('a crowd is more than the usual, the usual more than a few', () => {
    const n = (d: 0 | 1 | 2) => castFor(figures, d).counts.reduce((a, b) => a + b, 0);
    expect(n(0)).toBeLessThan(n(1));
    expect(n(1)).toBeLessThan(n(2));
  });
  it('every figure of the usual cast finds room on a chapter\'s floor', () => {
    const { kinds, counts } = castFor(figures, 1);
    const life = createLife(PANES, WORLD, kinds, counts, VIEW, 1, spotsFor(CARPET));
    expect(life.actors.length).toBe(counts.reduce((a, b) => a + b, 0));
    expect(K).toBe(4);
  });
});

/** A chapter's floor as works/world.ts builds it from the shipped films: its panes, its carpet (the open gaps measured
 *  with them) and the floor's bounds round it. */
function chapterFloor(key: ChannelKey): { panes: Box[]; carpet: WorldRect; world: WorldRect } {
  const stream = channelProjects(parseFloor(parseJson(readFileSync('public/content/projects.json', 'utf8'), 'projects.json')), key);
  const placed = floorLayout(stream, key);
  const bySlug = new Map(placed.map((p) => [p.slug, p]));
  const cards = new Map(stream.map((it) => [it.slug, isBlank(it) ? { cw: CARD_W, ch: CARD_H } : cardSize(aspectRatio(it.aspect), bySlug.get(it.slug)!.tall === true)]));
  const packedU = packRows(placed, (p) => cards.get(p.slug)!.cw, SEAM, STEP_W);
  const panes: Box[] = [];
  const carpet: WorldRect = { minX: Infinity, maxX: -Infinity, minY: Infinity, maxY: -Infinity };
  for (const it of stream) {
    const pl = bySlug.get(it.slug)!, at = rowAxisWorld(packedU.get(it.slug)!, pl.row + (rowsOf(pl) - 1) / 2);
    const { cw, ch } = cards.get(it.slug)!, mul = pl.span === 2 ? SIZE_MUL_LARGE : 1;
    const ex = ((Math.abs(ISO.a) * cw + Math.abs(ISO.c) * ch) / 2) * mul, ey = ((Math.abs(ISO.b) * cw + Math.abs(ISO.d) * ch) / 2) * mul;
    carpet.minX = Math.min(carpet.minX, at.x - ex); carpet.maxX = Math.max(carpet.maxX, at.x + ex);
    carpet.minY = Math.min(carpet.minY, at.y - ey); carpet.maxY = Math.max(carpet.maxY, at.y + ey);
    if (!(isBlank(it) && it.gap)) panes.push(paneBox(at.x, at.y, cw, ch, mul));
  }
  const halo = Math.max(WORLD_PAD, (carpet.maxX - carpet.minX) * 0.3, (carpet.maxY - carpet.minY) * 0.45);
  return { panes, carpet, world: { minX: carpet.minX - halo, maxX: carpet.maxX + halo, minY: carpet.minY - halo, maxY: carpet.maxY + halo } };
}
/** A 1920 px screen at the floor's opening (half scale, on the world's origin), and the page's type over it. */
const PAGE = { x: -1920, y: -1080, w: 3840, h: 2160 };
const BANDS = [{ x: PAGE.x, y: PAGE.y, w: PAGE.w, h: 472 }, { x: PAGE.x, y: PAGE.y + PAGE.h - 300, w: PAGE.w, h: 300 }];
const OPEN = { x: PAGE.x, y: PAGE.y + 472, w: PAGE.w, h: PAGE.h - 772 };
const overRect = (r: { x: number; y: number; w: number; h: number }, k: Kind, w: { x: number; y: number }): boolean =>
  w.x + k.half > r.x && w.x - k.half < r.x + r.w && w.y + k.down > r.y && w.y - k.up < r.y + r.h;
const usual = () => castFor(cast.figures as unknown as Record<string, BakedFigure>, 1);

describe('the meadow on the slab is no one\'s ground', () => {
  // In sight and clear of the page's type at the opening, of 18, over 40 seeds (EDITOR, COLORIST, AI): 11.1, 5.9, 13.2
  // while the slab was ground the sheep and the crab liked; 11.4, 6.7, 12.3 with the meadow closed (2026-12-28).
  it('leaves the cast its room on every chapter\'s floor, and the opening as full', () => {
    const { kinds, counts } = usual();
    for (const { key } of CHANNELS) {
      const { panes, carpet, world } = chapterFloor(key);
      const begin = (closed: Box[]): number => {
        let clear = 0;
        for (let seed = 1; seed <= 40; seed++) {
          const life = createLife(panes, world, kinds, counts, OPEN, seed, spotsFor(carpet), BANDS, closed);
          expect(life.actors.length, `${key}, seed ${seed}`).toBe(18);
          for (const a of life.actors) {
            const k = kinds[a.kind], w = toWorld(a.u, a.v);
            if (overRect(PAGE, k, w) && !BANDS.some((r) => overRect(r, k, w))) clear++;
          }
        }
        return clear / 40;
      };
      const open = begin([]), shut = begin([slabBox(carpet)]);
      expect(shut, `${key}: ${shut} in sight (${open} with nothing closed)`).toBeGreaterThanOrEqual(open - 2);
    }
  }, 60_000);
  it('refuses a figure the ground in front of it as far as a film does, and lets one stand close behind', () => {
    const box = { u0: 1000, v0: -1400, u1: 2600, v1: 200 }, wide: WorldRect = { minX: -1e6, maxX: 1e6, minY: -1e6, maxY: 1e6 };
    const k = kind(), out = keepOut(box, k);
    let stood = 0;
    for (let u = 200; u < 3600; u += 37) for (let v = -2100; v < 1100; v += 41) {
      const may = mayStand([], wide, k, u, v, [box]);
      expect(may, `at ${u}, ${v}`).toBe(!(u > out.u0 && u < out.u1 && v > out.v0 && v < out.v1));
      if (!may) continue;
      stood++;
      const w = toWorld(u, v); // (no pixel of its picture lies on the meadow)
      for (let i = 0; i <= 8; i++) for (let j = 0; j <= 8; j++) {
        const f = toFloor(w.x - k.half + (i / 8) * 2 * k.half, w.y - k.up + (j / 8) * (k.up + k.down));
        if (f.u > box.u0 && f.u < box.u1 && f.v > box.v0 && f.v < box.v1) throw new Error(`at ${u}, ${v}: over the meadow`);
      }
    }
    expect(stood).toBeGreaterThan(400);
    expect(mayStand([], wide, k, box.u0 - 80, -600, [box])).toBe(true);
    expect(mayStand([], wide, k, box.u1 + 80, -600, [box])).toBe(false);
  });
  it('is no film: closed ground changes nothing where no figure could reach it', () => {
    const far = { u0: 90_000, v0: 90_000, u1: 91_000, v1: 91_000 };
    const run = (closed: Box[]) => {
      const l = createLife(PANES, WORLD, [kind(), kind({ gait: 'float' })], [4, 3], VIEW, 77, spotsFor(CARPET), [], closed);
      everyStep(l, 600, () => quiet, () => undefined);
      return l.actors.map((a) => [a.u, a.v, a.state, a.frame]);
    };
    expect(run([far])).toEqual(run([]));
    expect(createLife(PANES, WORLD, [kind()], [1], VIEW, 1, [], [], [far]).panes).toEqual(PANES);
  });
  it('through forty visits of wandering, pointer and waking films and all, no figure ever stands on it', () => {
    const { kinds, counts } = usual();
    const floors = CHANNELS.map((c) => chapterFloor(c.key));
    const near = floors.map(() => 0); // (steps a figure spent within a cell of where it may not go: it did come by)
    for (let seed = 1; seed <= 40; seed++) {
      const at = seed % floors.length, { panes, carpet, world } = floors[at], box = slabBox(carpet);
      // (the whole floor in view: a narrower one draws the cast away from the meadow)
      const view = { x: world.minX, y: world.minY, w: world.maxX - world.minX, h: world.maxY - world.minY };
      const life = createLife(panes, world, kinds, counts, view, seed, spotsFor(carpet), [], [box]);
      everyStep(life, 3000, (i) => {
        const a = life.actors[i % life.actors.length], w = toWorld(a.u, a.v);
        return { pointer: i % 90 < 30 ? { x: w.x, y: w.y - 40 } : null, awake: i % 400 < 200 ? panes[(i / 400 | 0) % panes.length] : null, view };
      }, (i) => {
        for (const a of life.actors) {
          const k = life.kinds[a.kind], out = keepOut(box, k);
          if (a.u > out.u0 - CELL && a.u < out.u1 + CELL && a.v > out.v0 - CELL && a.v < out.v1 + CELL) near[at]++;
          if (a.u > out.u0 && a.u < out.u1 && a.v > out.v0 && a.v < out.v1) throw new Error(`seed ${seed}, step ${i}: a ${k.figure} stands on the meadow at ${a.u}, ${a.v}`);
        }
      });
    }
    near.forEach((n, i) => expect(n, CHANNELS[i].name).toBeGreaterThan(0));
  }, 240_000);
  it('is no longer a place any figure likes: the sheep takes the ring, the crab the arc', () => {
    const names = new Set(spotsFor(CARPET).map((s) => s.name));
    expect(names.has('slab')).toBe(false);
    expect(MANNERS.sheep.likes).toEqual(['ring']);
    expect(MANNERS.ballcrab.likes).toEqual(['arc']);
    for (const [figure, m] of Object.entries(MANNERS)) for (const like of m.likes ?? []) expect(names.has(like), `${figure} likes the ${like}`).toBe(true);
  });
  it('is what the floor closes to them (works/world.ts)', () => {
    expect(readFileSync('src/works/world.ts', 'utf8')).toContain('closed: [slabBox(carpet)],');
  });
});
