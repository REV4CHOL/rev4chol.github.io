import { existsSync, readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { CHANNELS } from '../src/works/channels';
import { K } from '../src/works/life-cast';
import { createLife, keep, startle, stepLife, stream, toFloor, toWorld, type Kind } from '../src/works/life-plan';
import { radiusOf, slabBox } from '../src/works/slab';
import {
  ACTS, calm, chase, clearOf, createDen, dotFor, FACING, GAITS, nearestToy, NEEDS, OPENINGS, perform, poke, pull, REACH, relight, route, SHELVED, shown, sized, stepBear,
  type Act, type BearSenses, type Den, type Toy,
} from '../src/works/teddy/plan';
import sheet from '../src/works/teddy/sheet.json';
// @ts-expect-error (the baker's own reader: plain JavaScript)
import { readPng } from '../scripts/meadow/png.mjs';
import { chapterFloor } from './chapter-floor';
import { opened as openedAt } from './floor-view';
import { EDGE, LIFTED, needs, overFilm } from './teddy-outline';

const clips = sheet.clips as Record<string, number[]>, frames = sheet.frames as number[][];
const len = (clip: string): number => { if (!clips[clip]) throw new Error(`no clip ${clip}`); return clips[clip].length; };
const TOYS: Toy[] = [{ figure: 'sheep', u: 900, v: 2100, walks: true }, { figure: 'crab', u: 1500, v: 2300, walks: true }, { figure: 'moth', u: 0, v: 2000, walks: false }];
const look = (over: Partial<BearSenses> = {}): BearSenses => ({ pointer: null, awake: null, view: VIEW, avoid: [], toys: TOYS, ...over });
const floors = CHANNELS.map(({ key }) => ({ key, ...chapterFloor(key) }));
type Floor = (typeof floors)[number];
/** A chapter's floor with some air round the wall, as a window sees it that is small enough for a dot of his to be K. */
const viewOf = ({ carpet: c }: Floor): BearSenses['view'] => ({ x: c.minX - 0.25 * (c.maxX - c.minX), y: c.minY - 0.1 * (c.maxY - c.minY), w: 1.5 * (c.maxX - c.minX), h: 1.25 * (c.maxY - c.minY) });
const VIEW = viewOf(floors[0]);
function den(f: Floor, seed: number, over: Partial<Parameters<typeof createDen>[0]> & { dot?: number } = {}): Den {
  const c = f.carpet, m = toFloor((c.minX + c.maxX) / 2, (c.minY + c.maxY) / 2);
  return createDen({ panes: f.panes, films: f.films, closed: [slabBox(c)], world: f.world, ring: { ...m, r: (1.58 * radiusOf(c)) / 0.8 }, len, rand: stream(seed), senses: look({ view: viewOf(f), dot: over.dot }), ...over })!;
}
/** The sizes he is drawn at: as large as a dot of K, as on a wall that opens at 0.38, and as on the widest screens (0.7), where the owner's PC has him. */
const SIZES = [1, dotFor(0.38) / K, dotFor(0.7) / K];
/** The toys stand on ground a robot could stand on, near where he is. */
function near(d: Den): Toy[] {
  const at = (du: number, dv: number, figure: string): Toy => {
    let best = { u: 0, v: 0 }, far = Infinity;
    const c = Math.floor((d.bear.u + du - d.grid.u0) / 80), r = Math.floor((d.bear.v + dv - d.grid.v0) / 80);
    for (let y = Math.max(0, r - 14); y <= Math.min(d.grid.rows - 1, r + 14); y++) for (let x = Math.max(0, c - 14); x <= Math.min(d.grid.cols - 1, c + 14); x++) {
      const i = y * d.grid.cols + x, f = Math.hypot(x - c, y - r), p = cellOf(d, i);
      if (!d.blocked[i] && f < far && Math.hypot(p.u - d.bear.u, p.v - d.bear.v) > 450) { far = f; best = p; }
    }
    return { figure, ...best, walks: true };
  };
  return [at(700, -200, 'sheep'), at(-900, 300, 'crab'), at(400, 900, 'spider')];
}
const cellOf = (d: Den, i: number): { u: number; v: number } => ({ u: d.grid.u0 + ((i % d.grid.cols) + 0.5) * 80, v: d.grid.v0 + (Math.floor(i / d.grid.cols) + 0.5) * 80 });
/** Is any part of him where `test` says, on the side of the mask he is drawn on? */
const part = (d: Den, test: (p: { u: number; v: number }) => boolean): boolean => {
  const b = d.bear, m = b.fx.mask, dot = K * d.z, w = toWorld(b.u, b.v), [, , , pw, ph, ax, ay] = frames[clips[b.clip][b.frame % clips[b.clip].length]];
  const x0 = b.flip ? ax - pw : -ax;
  for (let i = 0; i <= 10; i++) for (let j = 0; j <= 10; j++) {
    const y = -ay + (j / 10) * ph + b.sunk, p = toFloor(w.x + (x0 + (i / 10) * pw) * dot, w.y + y * dot);
    if (m && (p[m.axis] - m.at) * m.sign < 0) continue; // (cut away)
    if (test(p)) return true;
  }
  return false;
};
const over = (d: Den, by: number) => (p: { u: number; v: number }): boolean => d.panes.some((q) => p.u > q.u0 + by && p.u < q.u1 - by && p.v > q.v0 + by && p.v < q.v1 - by);
/** What the visitor sees of him. */
const showing = (d: Den): boolean => { const o = over(d, -9); return part(d, (p) => !o(p)); };

describe('the teddy keeps off the films (owner 2026-12-28: "make sure the panes are not being visually obstructed")', () => {
  it('walks, plays and rests for an hour on every chapter\'s floor with no part of him over a film', () => {
    const seen = new Set<string>();
    for (const f of floors) for (const seed of [1, 2, 3]) { // (each seed another of his sizes)
      const dot = K * SIZES[seed - 1], d = den(f, seed, { dot });
      let toys = near(d);
      for (let i = 0; i < 14_400; i++) {
        if (i % 600 === 0) toys = near(d);
        stepBear(d, look({ toys, view: viewOf(f), dot, toyDot: dot }));
        const b = d.bear;
        // (as he is drawn, to the dot. At a film's far edge he has it in his paws or its light on him, and it lies over him; so it does over
        // the box, that flies up over his head: his place under it is free ground, tests/teddy-pets.test.ts)
        if (!EDGE.has(b.act) && !LIFTED.test(b.clip) && b.queue[0]?.k !== 'hop' && overFilm(d, 0)) throw new Error(`${f.key} ${seed} step ${i}: ${b.act} ${b.clip} ${b.frame} over a film`);
        if (b.startle) b.startle = null;
      }
      for (const x of d.bear.done) seen.add(x);
    }
    for (const a of [...ACTS.filter((q) => !SHELVED.has(q)), 'chase', 'trip']) expect(seen.has(a), `never seen: ${a}`).toBe(true);
  }, 120_000);
  it('goes from one film\'s edge to another only while nothing of him shows', () => {
    let gone = 0;
    for (const f of floors) for (let seed = 1; seed <= 6; seed++) for (const act of ['under', 'pop'] as Act[]) {
      const dot = K * SIZES[seed % 3], d = den(f, seed, { dot }), s = look({ view: viewOf(f), dot });
      if (!perform(d, s, act)) continue;
      let was = { u: d.bear.u, v: d.bear.v }, hid = false;
      for (let i = 0; i < 1500 && d.bear.act === act; i++) {
        stepBear(d, s);
        const now = showing(d);
        if (Math.hypot(d.bear.u - was.u, d.bear.v - was.v) > 120) { gone++; expect([hid, !now], `${f.key} ${act} ${seed}`).toEqual([true, true]); }
        was = { u: d.bear.u, v: d.bear.v }; hid = !now;
      }
    }
    expect(gone).toBeGreaterThan(20);
  });
});

/** The windows he is held to: the owner's PC, laptops with a browser's bars, large and wide screens, half a screen, tablets both ways up. */
const SCREENS = [['the owner\'s PC', 2560, 1300, true], ['1920 x 1080', 1920, 950, true], ['MacBook Pro 16', 1728, 985, true], ['MacBook Pro 14', 1512, 850, true], ['MacBook Air 13', 1470, 824, true], ['MacBook Air 13, older', 1440, 789, true],
  ['1600 x 900', 1600, 789, true], ['a laptop at 125 %', 1536, 730, true], ['1366 x 768', 1366, 657, true], ['a small laptop', 1280, 680, true], ['half a screen', 1280, 1300, true], ['an ultrawide', 3440, 1300, true], ['4K at 100 %', 3840, 2000, true],
  ['iPad Pro 12.9', 1366, 939, false], ['the same, upright', 1024, 1281, false], ['iPad 11', 1194, 749, false], ['the same, upright', 834, 1108, false], ['iPad mini', 1133, 660, false]] as const;
describe('he is measured beside the films on the owner\'s PC, on every screen, and a quarter less on a laptop or a tablet (2026-12-30: "bear 50% bigger is enough"; 2026-12-31, of a MacBook: "the bear was too large too, same problem as tablet. We need to develop some ways to ensure all bear\'s size, taking my PC as benchmark, to look the same", then: "still have the bear looking too large for my taste. Maybe shrink the size about 25%", "even Tablet too")', () => {
  const tall = (key: Floor['key'], w: number, h: number, fine: boolean): number => { const o = openedAt(chapterFloor(key), w, h, fine); return 157 * o.dot * o.scale; };
  it('on that PC he sits 283 px tall in every chapter', () => {
    for (const { key } of floors) expect(Math.round(tall(key, 2560, 1300, true)), key).toBe(283);
    for (const { key } of floors) for (const h of [1250, 1329, 1440]) expect(tall(key, 2560, h, true) / 282.6, `${key}, ${h} high`).toBeGreaterThan(0.93);
  });
  it('and everywhere else a film and he shrink and grow as one: the same share of a film\'s width on a larger screen, three quarters of it on every laptop and tablet, to a hundredth', () => {
    for (const { key } of floors) {
      const film = Math.max(...chapterFloor(key).panes.map((p) => p.u1 - p.u0)), share = (w: number, h: number, fine: boolean): number => tall(key, w, h, fine) / (film * openedAt(chapterFloor(key), w, h, fine).scale), pc = share(2560, 1300, true);
      for (const [name, w, h, fine] of SCREENS) expect(share(w, h, fine) / pc, `${key}, ${name}`).toBeCloseTo(w < 2000 ? 0.75 : 1, 2);
    }
  });
  it('which is so many px, never too few to pet', () => {
    const px = Object.fromEntries(SCREENS.map(([name, w, h, fine]) => [name + (fine || w > h ? '' : ` ${w}`), Math.round(tall('human', w, h, fine))]));
    expect([px['1920 x 1080'], px['MacBook Pro 16'], px['MacBook Pro 14'], px['MacBook Air 13'], px['1366 x 768'], px['iPad Pro 12.9']]).toEqual([154, 142, 124, 121, 105, 112]);
    for (const [name, v] of Object.entries(px)) expect(v, name).toBeGreaterThan(60);
  });
  it('a window drawn larger or smaller never makes him jump', () => {
    let was = 0;
    for (let r = 0.3; r < 1.4; r += 0.005) { const px = dotFor(0.64, 0.64 * r) * 0.64 * r * 157; if (was) { expect(px).toBeGreaterThan(was); expect(px - was).toBeLessThan(5); } was = px; }
  });
  it('no zoom and no kind of hand has a say in it: his size is a part of the floor', () => {
    const world = readFileSync('src/works/world.ts', 'utf8');
    expect(world).toContain('const home = atHome(rests);'); expect(world).not.toMatch(/shareOf/);
    expect(world).toContain('opened: () => opensAt ||'); expect(dotFor(0.1)).toBeCloseTo(K * 2.4, 9); // (and never larger to the films than his plan allows for)
  });
  it('a tablet, and a laptop whose films are smaller, draw his outlines finer, and the owner\'s PC as it did (owner 2026-12-31: "the teddy bear on Tablet also looks not HD enough")', () => {
    const view = readFileSync('src/works/teddy/view.ts', 'utf8'), pen = readFileSync('src/works/teddy/fine.ts', 'utf8');
    expect(readFileSync('src/works/world.ts', 'utf8')).toContain('fine: !finePointer() || opensAt < 0.9 * home,');
    expect(view).toContain('n = fine ? (px > 1.05 ? 4 : 2) : drawnAt(px);');
    expect(view).toContain('fine && !toy ? new FinePen() : new PlainPen()');
    // his own colours and no others: every px of it is one of his dots', never a mix
    expect(pen).not.toMatch(/mix\(|texture\(/);
  });
  it('nothing of the canvas, its fineness or the tier, has a say in it', () => {
    const view = readFileSync('src/works/teddy/view.ts', 'utf8');
    expect(view).toMatch(/dot: dotFor\(o\.home, o\.opened\(\)\)/);
    expect(view).toMatch(/dot = den\.z \* K/);
  });
  it('should his size ever change under him, he sits down on ground that is free at it', () => {
    for (const f of floors) for (let seed = 1; seed <= 6; seed++) {
      const d = den(f, seed, { dot: K * 0.6 });
      for (let i = 0; i < 200 * seed; i++) stepBear(d, look({ toys: near(d), view: viewOf(f), dot: K * 0.6 }));
      stepBear(d, look({ toys: [], view: viewOf(f), dot: K }));
      expect(d.z).toBe(1);
      expect([sized(d, K), sized(d, K * 0.7), d.z]).toEqual([false, true, 0.7]); // (the motion off: the view asks by itself)
      sized(d, K);
      expect(clearOf(d.panes, { up: REACH.up - 90, down: 0, half: REACH.half - 90 }, d.bear), `${f.key} ${seed}`).toBe(true);
    }
  });
  it('his step is as long as he is large', () => {
    const gone = SIZES.map((z) => {
      const d = den(floors[0], 4, { dot: K * z }), s = look({ toys: [], dot: K * z });
      d.bear.queue = [{ k: 'go', gait: 'run', to: { u: d.bear.u + 9000, v: d.bear.v } }];
      const from = d.bear.u;
      for (let i = 0; i < 10; i++) stepBear(d, s);
      return (d.bear.u - from) / z;
    });
    for (const g of gone) expect(g).toBeCloseTo(gone[0], 6);
  });
});

describe('he is never the same twice', () => {
  it('opens with another act and another way of walking at every load', () => {
    for (const [n, opening] of OPENINGS.entries()) {
      const d = den(floors[0], 5, { opening, gait: GAITS[n % GAITS.length] });
      stepBear(d, look());
      expect(d.bear.act).toBe(opening);
      for (let i = 0; i < 2500 && !d.bear.queue.some((q) => q.k === 'go'); i++) stepBear(d, look({ toys: [] }));
      for (let i = 0; i < 400 && d.gait; i++) stepBear(d, look({ toys: [] }));
      expect(d.gait).toBe(null);
    }
  });
  it('never does the same act twice running, and goes round all of them before one comes again', () => {
    const d = den(floors[0], 9);
    let toys = near(d);
    for (let i = 0; i < 20_000; i++) { if (i % 300 === 0) toys = near(d); stepBear(d, look({ toys })); }
    const acts = d.bear.done.filter((a) => (ACTS as readonly string[]).includes(a));
    expect(acts.length).toBeGreaterThan(40);
    acts.forEach((a, i) => { if (i) expect(a, `at ${i}`).not.toBe(acts[i - 1]); });
  });
  it('opens with his act the moment its sheet is in', () => {
    let here = false;
    const d = den(floors[0], 2, { opening: 'wave', ready: () => here });
    for (let i = 0; i < 20; i++) stepBear(d, look());
    expect(d.bear.clip).toBe('rest');
    here = true;
    stepBear(d, look());
    expect([d.bear.act, d.bear.clip, d.bear.frame]).toEqual(['wave', 'wave', 0]);
  });
  it('waits for a sheet still on its way, and goes on without one that never comes', () => {
    const d = den(floors[0], 2, { opening: 'wave', ready: (c) => !['wave', 'roll', 'doze', 'film'].includes(c) });
    const breaths = new Set<number>();
    for (let i = 0; i < 40; i++) { stepBear(d, look()); expect(d.bear.clip).toBe('rest'); breaths.add(clips.rest[d.bear.frame]); }
    expect(breaths.size, 'he breathes while he waits').toBeGreaterThan(2);
    for (let i = 0; i < 3000; i++) stepBear(d, look({ toys: [] }));
    expect(d.opening).toBe(null);
    expect(d.bear.done.length).toBeGreaterThan(3);
    for (const a of ['wave', 'under', 'roll', 'doze']) expect(d.bear.done).not.toContain(a);
  });
});

describe('each mischief', () => {
  it.each(SIZES)('has a place on every chapter\'s floor, before the films or behind them, at size %f', (z) => {
    const none: string[] = [], dot = K * z;
    for (const f of floors) {
      const dens = Array.from({ length: 24 }, (_, i) => den(f, i + 1, { dot }));
      for (const act of ACTS) {
      let ok = 0;
      for (let seed = 1; seed <= 24; seed++) {
        const d = dens[seed - 1], spots: number[] = [];
        calm(d);
        // (from anywhere he may have got to by then, the visitor looking on: from the opening, or moved to where he is)
        const back = seed % 2 === 0, m = f.carpet;
        d.blocked.forEach((x, i) => { const w = toWorld(cellOf(d, i).u, cellOf(d, i).v); if (!x && (act === 'lake' ? Math.hypot(cellOf(d, i).u - slabBox(m).u1, cellOf(d, i).v - slabBox(m).v1) < 3200 : back ? w.x > m.minX && w.x < m.maxX && w.y > m.minY - 300 && w.y < m.minY + 700 : shown({ view: viewOf(f) }, cellOf(d, i)) > 0.5)) spots.push(i); });
        Object.assign(d.bear, cellOf(d, spots[(seed * 7919) % spots.length]));
        const water = slabBox(f.carpet), w = act === 'lake' ? toWorld(water.u1, water.v1) : toWorld(d.bear.u, d.bear.v), view = back || act === 'lake' ? { ...VIEW, x: w.x - VIEW.w / 2, y: w.y - VIEW.h / 2 } : viewOf(f);
        if (perform(d, look({ toys: near(d), view, dot, toyDot: dot }), act)) ok++;
      }
      if (ok < 4) none.push(`${f.key} ${act}: ${ok} of 24`);
      }
    }
    expect(none).toEqual([]);
  }, 60_000);
  it('gives back what it took: the film to its place, the lights, the robot', () => {
    for (const act of ['tug', 'light', 'hug'] as Act[]) {
      let used = 0;
      for (let seed = 1; seed < 20 && used < 3; seed++) {
        const d = den(floors[0], seed), s = look({ toys: act === 'hug' ? near(d) : [] }); // (these never make way: only where he needs one)
        if (!perform(d, s, act)) continue;
        let did = false;
        for (let i = 0; i < 2500 && d.bear.act === act; i++) { stepBear(d, s); if (d.bear.fx.pane || d.bear.fx.dark || d.bear.fx.lent >= 0) did = true; }
        if (did) used++;
        expect({ ...d.bear.fx, hold: d.bear.act === 'chase' ? -1 : d.bear.fx.hold }, act).toEqual({ mask: null, cord: 0, dark: false, pane: null, hold: -1, lent: -1 });
      }
      expect(used, act).toBe(3);
    }
  });
  it('a robot kept waiting walks on when he is called away on the way to it', () => {
    let called = 0;
    for (const f of floors) for (let seed = 1; seed <= 24; seed++) {
      const d = den(f, seed), s = look({ toys: near(d), view: viewOf(f) });
      if (!perform(d, s, 'hug')) continue;
      for (let i = 0; i < 12; i++) stepBear(d, s);
      const w = toWorld(d.bear.u, d.bear.v);
      if (d.bear.act !== 'hug' || d.bear.fx.hold < 0 || d.bear.queue[0]?.k !== 'go') continue;
      poke(d, w.x, w.y - 60 * K);
      if ((d.bear.act as string) !== 'poke') continue;
      called++;
      expect(d.bear.fx.hold).toBe(-1);
    }
    expect(called).toBeGreaterThan(3);
  });
  it('takes a robot in his arms as large as it stands on the floor: never one that would hide his face, nor one lost under his paws', () => {
    // (a dot of its against one of his: 0.48 and 0.63 on a PC of a pixel ratio of 1 and 1.5, 0.95 on the widest screens)
    for (const [toyDot, held] of [[1, true], [1.33, true], [0.63, true], [0.48, true], [2, false], [0.3, false]] as const) {
      let ok = 0;
      for (let seed = 1; seed <= 24; seed++) { const dot = K * 0.6, d = den(floors[0], seed, { dot }); if (perform(d, look({ toys: near(d), view: viewOf(floors[0]), dot, toyDot: dot * toyDot }), 'hug')) ok++; }
      expect(ok > 0, `${toyDot}`).toBe(held);
    }
  });
  it('the film gives a little and comes back to where it was', () => {
    expect(pull(0)).toBe(0); expect(pull(12)).toBe(0); expect(pull(48)).toBe(0); expect(pull(70)).toBe(0);
    for (let n = 0; n < 84; n++) expect(Math.abs(pull(n))).toBeLessThanOrEqual(1.2);
  });
  it('leaves the lights alone: the trick is put away, not taken out', () => {
    // (owner 2026-12-29: "remove and shelf the bear turning off light feature for now")
    expect([...SHELVED]).toEqual(['light']); expect(OPENINGS).not.toContain('light');
    for (let seed = 1; seed <= 6; seed++) {
      const d = den(floors[seed % floors.length], seed), s = look({ toys: near(d) }), did = new Set<string>();
      for (let i = 0; i < 12000; i++) { stepBear(d, s); did.add(d.bear.act); expect(d.bear.fx.dark || d.bear.fx.cord > 0).toBe(false); }
      expect(did.size, `${seed}`).toBeGreaterThan(8);
    }
  }, 60_000);
  it('the lights come on the moment a film wakes', () => {
    const d = den(floors[0], 3);
    expect(perform(d, look(), 'light', true)).toBe(true);
    for (let i = 0; i < 200 && !d.bear.fx.dark; i++) stepBear(d, look());
    expect(d.bear.fx.dark).toBe(true);
    stepBear(d, look({ awake: d.panes[0] }));
    expect(d.bear.fx.dark).toBe(false); expect(d.bear.fx.cord).toBe(0);
    expect(relight(d)).toBe(false);
  });
});

describe('he plays with what is there', () => {
  it('stalks a robot, pounces short of it, and it runs', () => {
    let caught = 0;
    for (const f of floors) for (let seed = 1; seed <= 12; seed++) {
      const dot = K * SIZES[seed % 3], d = den(f, seed, { dot }), toys = near(d);
      if (!chase(d, look({ toys, view: viewOf(f), dot }))) continue;
      let run = null;
      for (let i = 0; i < 900 && !run; i++) { stepBear(d, look({ toys, dot })); run = d.bear.startle; }
      const t = toys.find((x) => Math.hypot(x.u - run!.u, x.v - run!.v) < 1)!;
      expect(Math.hypot(t.u - d.bear.u, t.v - d.bear.v)).toBeGreaterThan(100);
      const { air } = nearestToy({ ...d, toys: [t], bear: { ...d.bear, fx: { ...d.bear.fx, hold: -1 } } }); // (his paws at it, never in it)
      expect(air).toBeGreaterThan(-1); expect(air).toBeLessThan(60);
      caught++;
    }
    expect(caught).toBeGreaterThan(5);
  });
  it('a startled robot runs from him, one kept for him waits', () => {
    const f = floors[0], k: Kind = { figure: 't', gait: 'walk', temper: 'curious', speed: 150, rest: [0.5, 1.5], legs: [1, 5], up: 160, down: 16, half: 64, frames: { idle: 16, move: 6, act: 12 } };
    const life = createLife(f.panes, f.world, [k], [6], VIEW, 4), a = life.actors[0], from = { u: a.u - 200, v: a.v };
    keep(a);
    const was = { u: a.u, v: a.v };
    for (let i = 0; i < 60; i++) { keep(a); stepLife(life, look()); }
    expect({ u: a.u, v: a.v }).toEqual(was);
    startle(life, a, from);
    expect(a.state).toBe('move');
    for (let i = 0; i < 24; i++) stepLife(life, look());
    expect(Math.hypot(a.u - from.u, a.v - from.v)).toBeGreaterThan(200);
  });
  it('goes to watch a film that wakes near him, and springs at a pointer that lies still', () => {
    let watched = 0, sprang = 0;
    for (const f of floors) for (let seed = 1; seed <= 8; seed++) {
      const d = den(f, seed);
      for (const p of f.panes.slice(0, f.films)) {
        const e = den(f, seed);
        for (let i = 0; i < 30; i++) stepBear(e, look({ awake: p }));
        if (e.bear.act === 'film') { watched++; break; }
      }
      const w = toWorld(d.bear.u, d.bear.v), s = look({ pointer: { x: w.x + 90 * K, y: w.y - 30 * K } });
      for (let i = 0; i < 110; i++) stepBear(d, s);
      if (d.bear.done.includes('pounce')) sprang++;
    }
    for (const f of floors) for (let seed = 9; seed <= 32; seed++) { // (as large as he is there on a laptop's window)
      const dot = openedAt(chapterFloor(f.key), 1707, 830).dot, d = den(f, seed, { dot }), w = toWorld(d.bear.u, d.bear.v), s = look({ toys: [], view: viewOf(f), dot, toyDot: dot, pointer: { x: w.x + 90 * dot, y: w.y - 30 * dot } });
      for (let i = 0; i < 160; i++) stepBear(d, s);
      if (d.bear.done.includes('pounce')) sprang++;
    }
    expect(watched).toBeGreaterThan(5);
    expect(sprang).toBeGreaterThan(1); // (rare since he stays close round the wall: mostly there is a film where he would land, and he looks at it and waves)
  });
  it('answers a press on him and no other', () => {
    const d = den(floors[0], 1), w = toWorld(d.bear.u, d.bear.v);
    expect(poke(d, w.x + 90 * K, w.y)).toBe(false);
    expect(poke(d, w.x, w.y - 60 * K)).toBe(true);
    expect(d.bear.act).toBe('poke');
  });
  it('takes the straight way with few turns, and none through a film', () => {
    const d = den(floors[0], 1);
    let ways = 0;
    for (let i = 0; i < d.blocked.length; i += 37) {
      if (d.blocked[i]) continue;
      const p = { u: d.grid.u0 + ((i % d.grid.cols) + 0.5) * 80, v: d.grid.v0 + (Math.floor(i / d.grid.cols) + 0.5) * 80 }, legs = route(d, d.bear, p);
      if (!legs) continue;
      ways++;
      let a = { u: d.bear.u, v: d.bear.v };
      expect(legs.length).toBeLessThan(16);
      for (const b of legs) {
        expect(Math.min(Math.abs(a.u - b.u), Math.abs(a.v - b.v))).toBeLessThan(1);
        for (let t = 0; t <= 1; t += 0.05) expect(clearOf(d.panes, { up: REACH.up - 60, down: 0, half: REACH.half - 60 }, { u: a.u + (b.u - a.u) * t, v: a.v + (b.v - a.v) * t })).toBe(true);
        a = b;
      }
    }
    expect(ways).toBeGreaterThan(10);
  });
  it('put to rest anywhere, he sits on free ground with nothing in his paws', () => {
    for (let seed = 1; seed <= 8; seed++) for (const act of ['under', 'pop', 'tug', 'lake', 'hug'] as Act[]) {
      const d = den(floors[0], seed);
      if (!perform(d, look({ toys: near(d) }), act)) continue;
      for (let i = 0; i < 40 * seed; i++) stepBear(d, look({ toys: near(d) }));
      calm(d);
      expect(clearOf(d.panes, { up: REACH.up - 90, down: 0, half: REACH.half - 90 }, d.bear), `${act} ${seed}`).toBe(true);
      expect([d.bear.sunk, d.bear.fx.lent, d.bear.fx.pane]).toEqual([0, -1, null]);
    }
  });
  it('does his turns in full view, wherever he was when he thought of them', () => {
    for (const f of floors) for (let seed = 1; seed <= 10; seed++) for (const act of ['wave', 'peek', 'light', 'roll'] as Act[]) {
      const d = den(f, seed), s = look({ toys: [], view: viewOf(f) }), v = s.view;
      const edge = toFloor(v.x + 10, v.y + v.h * 0.8); // (half out of the picture on the left)
      Object.assign(d.bear, edge);
      if (!perform(d, s, act)) continue;
      for (let i = 0; i < 1500 && d.bear.clip !== (NEEDS[act] ?? act); i++) stepBear(d, s);
      expect(shown(s, d.bear), `${f.key} ${act} ${seed}`).toBeGreaterThan(0.69);
    }
  });
  it('never shows the visitor his face mirrored, whichever way he walked last', () => {
    const facing = ['rest', 'look', 'wave', 'peek', 'butterfly', 'roll', 'doze', 'pop', 'hug', 'giggle', 'reach', 'gaze.l', 'gaze.m', 'gaze.r'];
    expect(facing.filter((c) => FACING[c] !== 0)).toEqual([]);
    const seen = new Set<string>(); let left = 0;
    for (const f of floors) for (const seed of [1, 2]) {
      const d = den(f, seed); let toys = near(d);
      for (let i = 0; i < 9000; i++) {
        if (i % 600 === 0) toys = near(d);
        stepBear(d, look({ toys, view: viewOf(f) }));
        const { clip, frame, flip } = d.bear;
        if (flip) left++;
        if (facing.includes(clip) || (clip === 'tug' && frame >= 44)) { seen.add(clip); if (flip) throw new Error(`${f.key} ${seed} step ${i}: ${clip} ${frame} mirrored`); }
      }
    }
    expect(left, 'he does walk to the left').toBeGreaterThan(500);
    expect(seen.size).toBeGreaterThan(facing.length - 3);
  }, 60_000);
  it('is first seen whole, in front of the visitor', () => {
    for (const f of floors) for (let seed = 1; seed <= 20; seed++) { const d = den(f, seed); expect(shown({ view: viewOf(f) }, d.bear), `${f.key} ${seed}`).toBeGreaterThan(0.6); }
  });
});

describe('his pictures (npm run teddy)', () => {
  it('every clip the plan asks for is baked, and every sheet is there under the address its bytes give it', () => {
    for (const a of ACTS) len(NEEDS[a] ?? a);
    for (const g of GAITS) { len(g); len(`${g}.b`); }
    sheet.files.forEach((file, i) => {
      const [name, v] = file.split('?v='), path = `public/content/teddy/${name}`;
      expect(existsSync(path)).toBe(true);
      const bytes = readFileSync(path);
      expect(createHash('sha1').update(bytes).digest('hex').slice(0, 8)).toBe(v);
      expect(bytes.length).toBeLessThan(260_000);
      const w = bytes.readUInt32BE(16), h = bytes.readUInt32BE(20);
      expect(Math.max(w, h)).toBeLessThanOrEqual(2048);
      for (const f of frames) if (f[0] === i) expect(f[1] + f[3] <= w && f[2] + f[4] <= h).toBe(true);
    });
  });
  it('no picture reaches further than the plan allows for', () => {
    // (by his outline against a film's slanting edge. What flies off him may rise past it, never himself; the box has a rule of its own:
    // tests/teddy-pets.test.ts; at a film's far edge it lies over him)
    const most = { front: (REACH.up + REACH.half / 2) / K, back: (REACH.side / 2 - REACH.down) / K }, far: string[] = [];
    for (const clip of Object.keys(clips)) if (!/^box|^hug\.|^dark$/.test(clip)) for (let n = 0; n < len(clip); n++) { const { front, back } = needs(clip, n); if (front > most.front || back > most.back) far.push(`${clip} ${n}: ${front}, ${back}`); }
    expect(far).toEqual([]);
    for (const [, , , w, , ax] of frames) expect(Math.max(ax, w - ax)).toBeLessThanOrEqual(150);
  });
  it('the sheep in his arms is a picture of its own, between him and his paws: it is drawn as large as it stands on the floor', () => {
    expect([len('hug.toy'), len('hug.arms'), sheet.lift.length]).toEqual([len('hug'), len('hug'), len('hug')]);
    for (let n = 0; n < len('hug'); n++) {
      const [, , , w, h] = frames[clips['hug.toy'][n]], [, , , aw, ah] = frames[clips['hug.arms'][n]], held = w > 1 && h > 1;
      expect(held, `${n}: its arms are there while it is`).toBe(aw > 1 && ah > 1);
      if (held) expect(sheet.lift[n], `${n}: it hangs over his feet and under his chin`).toBeGreaterThan(20);
    }
    const view = readFileSync('src/works/teddy/view.ts', 'utf8');
    expect(view).toMatch(/o\.life\.dot\(\) \/ dot/);
  });

  // ---- what the pictures show, read back dot by dot
  const sheets = sheet.files.map((file) => readPng(readFileSync(`public/content/teddy/${file.split('?')[0]}`)));
  const dots = (clip: string, n: number): { w: number; h: number; ax: number; ay: number; at: (x: number, y: number) => number } => {
    const [s, x0, y0, w, h, ax, ay] = frames[clips[clip][n]], { data, w: W } = sheets[s];
    return { w, h, ax, ay, at: (x, y) => { if (x < 0 || y < 0 || x >= w || y >= h) return -1; const i = ((y0 + y) * W + x0 + x) * 4; return data[i + 3] ? (data[i] << 16) | (data[i + 1] << 8) | data[i + 2] : -1; } };
  };
  /** The pieces of a picture whose dots pass: each a list of [x, y], parted by more than `gap` dots. */
  const pieces = ({ w, h, at }: ReturnType<typeof dots>, on: (c: number) => boolean, gap = 1): number[][][] => {
    const seen = new Uint8Array(w * h), out: number[][][] = [];
    for (let i = 0; i < w * h; i++) {
      if (seen[i] || !on(at(i % w, Math.floor(i / w)))) continue;
      const piece: number[][] = [], todo = [i]; seen[i] = 1;
      while (todo.length) {
        const j = todo.pop()!, x = j % w, y = Math.floor(j / w); piece.push([x, y]);
        for (let b = -gap; b <= gap; b++) for (let a = -gap; a <= gap; a++) {
          const X = x + a, Y = y + b, k = Y * w + X;
          if (X >= 0 && Y >= 0 && X < w && Y < h && !seen[k] && on(at(X, Y))) { seen[k] = 1; todo.push(k); }
        }
      }
      out.push(piece);
    }
    return out;
  };
  const EYE = new Set([0x15161f, 0x2b2d3b, 0x565a72, 0xffffff]), left = (p: number[][]): number => Math.min(...p.map(([x]) => x)), foot = (p: number[][]): number => Math.max(...p.map(([, y]) => y));
  const eyesOf = (clip: string, n: number): number[][][] => pieces(dots(clip, n), (c) => EYE.has(c), 2).filter((p) => Math.max(...p.map(([x]) => x)) - left(p) > 3).sort((a, b) => left(a) - left(b));
  it('his eyes never slant: in every picture the right one stands as high over the left as in the sitting one (owner 2026-12-29)', () => {
    const own = (clip: string, n: number): string => eyesOf(clip, n).map((p) => p.map(([x, y]) => `${x - left(p)},${y - foot(p)}`).sort().join(' ')).join('|');
    let read = 0;
    for (const clip of Object.keys(clips)) if (!/\.(b|toy|arms)$|^(roll|dark|lake|tickle)$|^box/.test(clip)) for (let n = 0; n < len(clip); n++) { // (rolled over he lies; at the lake he shows his back; the box: tests/teddy-pets.test.ts)
      if (clip === 'peek' && ((n > 7 && n < 36) || (n > 50 && n < 73))) continue; // (behind his paws)
      if (clip === 'butterfly' && n > 20 && n < 58) continue; // (behind the butterfly)
      const e = eyesOf(clip, n);
      expect(e.length, `${clip} ${n}`).toBe(2);
      expect(Math.abs(foot(e[0]) - foot(e[1])), `${clip} ${n}: how far the eyes' line rises`).toBe(3);
      read++;
    }
    expect(read).toBeGreaterThan(900);
    for (let n = 0; n < len('rest'); n++) if (![20, 21, 47, 48].includes(n)) expect(own('rest', n), `rest ${n}: the sitting picture's own eyes`).toBe(own('rest', 0));
    for (let n = 0; n < len('gaze.m'); n++) if (n !== 6) expect(own('gaze.m', n), `gaze.m ${n}`).toBe(own('rest', 0));
  });
  it('he is of one piece, and his arms grow out of his shoulders: no floor shows through at the joint (owner 2026-12-29)', () => {
    for (const clip of Object.keys(clips)) if (!/^dark$|^box|\.(toy|arms)$/.test(clip)) for (const n of new Map(clips[clip].map((f, i) => [f, i])).values()) {
      // (two dots off all round: what still hangs together is joined by more than its black line)
      const { w, h, at } = dots(clip, n), solid = new Uint8Array(w * h);
      for (let y = 2; y < h - 2; y++) for (let x = 2; x < w - 2; x++) { let all = 1; for (let b = -2; all && b <= 2; b++) for (let a = -2; a <= 2; a++) if (at(x + a, y + b) === -1) { all = 0; break; } solid[y * w + x] = all; }
      const p = { w, h, ax: 0, ay: 0, at: (x: number, y: number): number => (solid[y * w + x] ? 1 : -1) };
      expect(pieces(p, (c) => c !== -1).filter((q) => q.length > 90).length, `${clip} ${n}: pieces`).toBe(1); // (what is smaller: stars, hearts, a butterfly, drops, a trail)
    }
    // sitting with his front to the visitor, the dots round each shoulder: fur, strap or their black line, never the floor
    for (const clip of ['rest', 'look', 'wave', 'doze', 'pop', 'gaze.m']) for (let n = 0; n < len(clip); n++) {
      const { ax, ay, at } = dots(clip, n);
      for (const [x, y] of [[-24, -85], [25, -87]]) for (let b = -4; b <= 4; b++) for (let a = -4; a <= 4; a++) expect(at(ax + x + a, ay + y + b), `${clip} ${n} at ${x + a}, ${y + b}`).not.toBe(-1);
    }
  });
});

it("nothing that listens on his desk, which outlives the floors, is made inside a floor's teddy: it would keep that whole floor", () => {
  const view = readFileSync('src/works/teddy/view.ts', 'utf8').replace(/\r\n/g, '\n'), mount = view.indexOf('export function mountTeddy(');
  expect(view.indexOf("source.once('unload'")).toBeGreaterThan(0);
  expect(view.indexOf("source.once('unload'")).toBeLessThan(mount);
  expect(view.slice(mount)).not.toMatch(/desk\.[\w.]*(\.on|\.once|addEventListener)\(/);
  expect(view.slice(mount)).toContain('for (const c of [hole, cord]) if (!c.destroyed) c.destroy();');
});
