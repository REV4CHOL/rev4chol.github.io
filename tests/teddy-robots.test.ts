import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import cast from '../src/lib/cast.json';
import { CHANNELS } from '../src/works/channels';
import { castFor, spotsFor, USUAL, type BakedFigure } from '../src/works/life-cast';
import { airTo, createLife, girth, keep, startle, stepLife, stream, toFloor, type Giant, type Life } from '../src/works/life-plan';
import { radiusOf, slabBox } from '../src/works/slab';
import { ACTS, chase, createDen, giant, nearestToy, perform, SHELVED, stepBear, type Act, type BearSenses, type Den, type Toy } from '../src/works/teddy/plan';
import sheet from '../src/works/teddy/sheet.json';
import { chapterFloor } from './chapter-floor';
import { opened } from './floor-view';

/** THE TEDDY AND THE ROBOTS, one floor, both plans as the page runs them (owner, 2026-12-29: "make the bear have a hitbox
 *  detection, so he would automatically avoid colliding and phasing through the robots"). Before it he walked into one
 *  of them about 400 to 700 times an hour and stood in one for a quarter of it and more. */
const clips = sheet.clips as Record<string, number[]>;
interface Stage { life: Life; bear: Den; step(): void; toys(): Toy[]; senses(): BearSenses }
function stage(key: (typeof CHANNELS)[number]['key'], w: number, h: number, fine: boolean, seed: number): Stage {
  const f = chapterFloor(key), c = f.carpet, m = toFloor((c.minX + c.maxX) / 2, (c.minY + c.maxY) / 2), o = opened(f, w, h, fine);
  const { kinds, counts } = castFor(cast.figures as unknown as Record<string, BakedFigure>, USUAL, o.castDot), closed = [slabBox(c)];
  const life = createLife(f.panes, f.world, kinds, counts, o.view, seed, spotsFor(c), o.avoid, closed);
  const toys = (): Toy[] => life.actors.map((a) => { const k = kinds[a.kind]; return { figure: k.figure, u: a.u, v: a.v, walks: k.gait === 'walk', body: k.body }; });
  const senses = (): BearSenses => ({ pointer: null, awake: null, view: o.view, avoid: o.avoid, toys: toys(), dot: o.dot, toyDot: o.toyDot });
  const bear = createDen({ panes: f.panes, films: f.films, closed, world: f.world, ring: { ...m, r: (1.58 * radiusOf(c)) / 0.8 }, len: (k) => clips[k].length, rand: stream(seed), senses: senses() })!;
  return {
    life, bear, toys, senses,
    step() { // (the order of a frame: works/world.ts ticks the cast, then him)
      stepLife(life, { ...senses(), giant: giant(bear) });
      stepBear(bear, senses());
      const b = bear.bear;
      if (b.startle) { startle(life, b.startle, b); b.startle = null; }
      if (b.fx.hold >= 0) keep(life.actors[b.fx.hold]);
      bear.toys = toys();
    },
  };
}

describe('he and the robots are solid to each other', () => {
  const seen = new Set<string>();
  const rooms = [...CHANNELS.flatMap(({ key }) => [[key, 1920, 950, true, 1], [key, 1440, 790, true, 2], [key, 1366, 939, false, 3]] as const), ['human', 1024, 1270, false, 5], ['human', 1024, 1270, false, 7]] as const; // (the last two: where the sheep he had hugged stood between him and his way out)
  it.concurrent.each(rooms)('%s in a window of %i x %i: forty minutes, and neither is ever inside the other', async (key, w, h, fine, seed) => {
    const s = stage(key, w, h, fine, seed), d = s.bear;
    let went = 0, waited = 0, freed = -1, was = -Infinity;
    for (let i = 0; i < 28_800; i++) {
      s.step();
      const { bear: b } = d;
      seen.add(b.act);
      if (b.queue[0]?.k === 'go') went++;
      if (d.wait) waited++;
      const hugs = b.act === 'hug' ? b.fx.hold : -1;
      if (hugs >= 0) { freed = hugs; was = -Infinity; } else if (b.act !== 'hug') freed = -1;
      if (b.sunk || b.fx.mask) continue; // (behind a film's edge, where no robot goes)
      for (const [k, t] of d.toys.entries()) {
        if (k === hugs || k === b.fx.lent) continue;
        const { air } = nearestToy({ ...d, toys: [t], bear: { ...b, fx: { ...b.fx, hold: -1, lent: -1 } } });
        // (the one he has just let out of his arms stands at his side till one of them goes, and never nearer)
        if (k === freed && air >= Math.max(-22, was - 0.01)) { was = air; continue; }
        if (air < -2) throw new Error(`step ${i}: ${b.act} ${b.clip}, ${t.figure} ${Math.round(air)} floor units inside him`);
      }
    }
    expect(went / 28_800, 'he still gets about').toBeGreaterThan(0.25); // (0.35 until he had a home, and the box to go to its other sides in)
    expect(waited / 28_800, 'he hardly ever stands waiting').toBeLessThan(0.08);
  }, 60_000);
  it('and he still does all he did', () => {
    expect([...ACTS, 'chase'].filter((a) => a !== 'lake' && !SHELVED.has(a as Act) && !seen.has(a))).toEqual([]); // (the lake lies past the screen's edge at the opening: tests/teddy.test.ts)
  });
  it('goes round the sheep he is about to hug, not through it', () => {
    // (it stands and waits for him, so nothing told his way of it: one hug in five began with him walking through it)
    let hugs = 0;
    for (const { key } of CHANNELS) for (let seed = 1; seed <= 12; seed++) {
      const s = stage(key, 1600, 900, true, seed), d = s.bear;
      for (let i = 0; i < 40 && d.bear.act !== 'hug'; i++) { for (let n = 0; n < 60; n++) s.step(); if (!d.bear.sunk && !d.bear.fx.mask && !d.bear.fx.pane) perform(d, s.senses(), 'hug'); }
      if (d.bear.act !== 'hug') continue;
      hugs++;
      let least = Infinity, there = Infinity;
      for (let n = 0; n < 1200 && d.bear.act === 'hug' && d.bear.fx.lent < 0; n++) {
        s.step();
        const { bear: b } = d, t = b.fx.hold >= 0 ? d.toys[b.fx.hold] : null;
        if (!t) continue;
        const { air } = nearestToy({ ...d, toys: [t], bear: { ...b, fx: { ...b.fx, hold: -1, lent: -1 } } });
        there = air; least = Math.min(least, air);
      }
      if (d.bear.fx.lent >= 0) expect(least, `${key} ${seed}: nowhere nearer to it than at its side`).toBeGreaterThan(there - 3); // (there they touch: it is about to be in his arms)
    }
    expect(hugs).toBeGreaterThan(8);
  }, 60_000);
  it('one that stands where he sits down leaves, and not through him', () => {
    const slow: string[] = [];
    let met = 0, penned = 0;
    for (const { key } of CHANNELS) for (let seed = 1; seed <= 4; seed++) {
      const { life, bear: d } = stage(key, 1920, 950, true, seed);
      for (const [n, a] of life.actors.entries()) { // (he takes the free ground nearest to it)
        const k = life.kinds[a.kind], g0 = giant(d), back = { u: d.bear.u - g0.at[0][0].u, v: d.bear.v - g0.at[0][0].v };
        let at = null, far = Infinity;
        for (let i = 0; i < d.blocked.length; i++) {
          if (d.blocked[i]) continue;
          const p = { u: d.grid.u0 + ((i % d.grid.cols) + 0.5) * 80 - back.u, v: d.grid.v0 + (Math.floor(i / d.grid.cols) + 0.5) * 80 - back.v }, f = Math.hypot(p.u - a.u, p.v - a.v);
          if (f > 60 && f < far) { far = f; at = p; }
        }
        const g: Giant = { ...g0, at: [[at!, at!]], held: -1 };
        let air = airTo(g, k, a), steps = 0;
        if (air > -10) continue;
        met++;
        Object.assign(a, { state: 'idle', goal: null, wait: 50, more: 0, hurry: 0 });
        for (; steps < 120 && air < -1; steps++) {
          stepLife(life, { pointer: null, awake: null, view: life.view, giant: g });
          const now = airTo(g, k, a);
          expect(now, `${key} ${seed} ${k.figure} ${n} step ${steps}`).toBeGreaterThan(air - 12);
          air = now;
        }
        if (steps < 72) continue;
        // (shut in between him and the films, with no free cell beside it further off, it has to wait for him to go)
        const { grid } = life, c = Math.floor((a.u - grid.u0) / 80), r = Math.floor((a.v - grid.v0) / 80);
        const out = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([x, y]) => !life.blocked[a.kind][(r + y) * grid.cols + c + x] && airTo(g, k, { u: grid.u0 + (c + x + 0.5) * 80, v: grid.v0 + (r + y + 0.5) * 80 }) > air + 5);
        if (out) slow.push(`${key} ${seed} ${k.figure} ${n}: ${Math.round(air)} after ${steps}`); else penned++;
      }
    }
    expect(met).toBeGreaterThan(80);
    expect(slow).toEqual([]);
    expect(penned).toBeLessThan(met / 25);
  });
  it('the page tells the robots where he is at every step of his, moving or not', () => {
    const view = readFileSync('src/works/teddy/view.ts', 'utf8');
    expect(view).toMatch(/const mind = \(\): void => \{ if \(den\) o\.life\.mind\(/);
    expect(view.match(/\bmind\(\);/g)!.length).toBe(2);
  });
});

/** NEITHER HOLDS THE OTHER UP (owner, 2026-12-29, of him on all fours against a sheep: "These two just keep pushing at each other hit
 *  boxes, and they cant move for around 6-7 seconds of just pushing each other"). A hold-up is told by what is seen: on his way he
 *  stands where he is, and two of them with neither two seconds nor half his width between them are one. Before: 5 an hour of over
 *  three seconds, the longest 35, and 128 times an hour he set out and was stopped again at once. */
const WAY = ['go', 'ring', 'leap'], GAIT = /^(waddle|cub|bounce|run|tight|creep|leap)/;
interface Held { from: number; steps: number; stood: number; again: number; what: string; toy: number; u: number; v: number }
function heldUp(s: Stage, steps: number): Held[] {
  const d = s.bear, half = girth(54 * 4 * d.z), out: Held[] = [];
  let e: Held | null = null, last = 0, stood = 0;
  for (let i = 0; i < steps; i++) {
    const { u, v, act, queue } = d.bear, k = queue[0]?.k;
    s.step();
    const b = d.bear, on = WAY.includes(b.queue[0]?.k), held = on && WAY.includes(k) && b.u === u && b.v === v && !GAIT.test(b.clip);
    if (e && (!on || b.act !== act || i - last > 24 || Math.hypot(b.u - e.u, b.v - e.v) > half)) e = null;
    if (held) {
      if (!e) out.push(e = { from: i, steps: 0, stood: 0, again: 0, what: `${b.act} ${b.clip}`, toy: nearestToy(d).i, u, v }); else if (!stood) e.again++;
      e.steps = i - e.from + 1; e.u = u; e.v = v; last = i;
    }
    stood = held ? stood + 1 : 0;
    if (e) e.stood = Math.max(e.stood, stood);
  }
  return out;
}
describe('neither holds the other up', () => {
  const all: { room: string; held: Held[] }[] = [], hours = (CHANNELS.length * 3 * 2 * 28_800) / 43_200;
  it.concurrent.each(CHANNELS.flatMap(({ key }) => [[key, 1920, 950, true, 1], [key, 1440, 790, true, 2], [key, 1366, 939, false, 3], [key, 1920, 950, true, 4], [key, 1440, 790, true, 5], [key, 1366, 939, false, 6]] as const))('%s in a window of %i x %i: he stands before a robot a second at the most', async (key, w, h, fine, seed) => {
    const held = heldUp(stage(key, w, h, fine, seed), 28_800);
    all.push({ room: `${key} ${w} ${seed}`, held });
    expect(held.filter((e) => e.stood > 13 || e.steps > 36).map((e) => `${e.what} at ${e.from}: ${(e.steps / 12).toFixed(1)} s`)).toEqual([]);
  }, 60_000);
  it('robots do come in his way, and he does not set out only to be stopped again', () => {
    const held = all.flatMap((r) => r.held);
    expect(held.length / hours, 'met').toBeGreaterThan(8);
    expect(held.filter((e) => e.steps > 18).length / hours, 'over a second and a half with the starts between, an hour').toBeLessThan(0.7);
    expect(held.reduce((n, e) => n + e.again, 0) / hours, 'stopped again at once, an hour').toBeLessThan(6);
  });
  it('nor does he come back to the same robot at the same spot', () => {
    const twice = all.flatMap(({ room, held }) => held.filter((e, i) => { const p = held[i - 1]; return p && p.toy === e.toy && e.from - p.from - p.steps < 120 && Math.hypot(e.u - p.u, e.v - p.v) < 120; }).map((e) => `${room} at ${e.from}: ${e.what}`));
    expect(twice.length / hours).toBeLessThan(1);
  });
  it('with every way shut he plays where he is only when he is on free ground: never over a film\'s edge', () => {
    let sat = 0;
    for (const { key } of CHANNELS) for (let seed = 1; seed <= 6; seed++) {
      const { bear: d, senses } = stage(key, 1920, 950, true, seed), s = { ...senses(), view: { x: -1e5, y: -1e5, w: 2e5, h: 2e5 }, avoid: [] }, { grid: g } = d;
      const cell = (i: number): { u: number; v: number } => ({ u: g.u0 + ((i % g.cols) + 0.5) * 80, v: g.v0 + (Math.floor(i / g.cols) + 0.5) * 80 });
      const edge = d.ground.map((i) => i + 1).find((i) => d.blocked[i] === 1 && (i % g.cols) > 0)!;
      for (const [at, plays] of [[d.ground[0], true], [edge, false]] as const) {
        Object.assign(d.bear, cell(at), { queue: [], pose: 'sit' });
        const kept = d.area.slice();
        d.area.forEach((_, i) => { d.area[i] = i; }); // (no cell he could walk to from another)
        expect(perform(d, s, 'butterfly'), `${key} ${seed} ${plays}`).toBe(plays);
        d.area.set(kept); d.flood = null;
        if (plays) sat++;
      }
    }
    expect(sat).toBe(CHANNELS.length * 6);
  });
  it('a robot that will not go: within a second he sits down and looks at it, and lets that way be', () => {
    let met = 0;
    for (const { key } of CHANNELS) for (let seed = 1; seed <= 8; seed++) {
      const { bear: d, senses } = stage(key, 1920, 950, true, seed);
      let stood = 0, most = 0, toys: Toy[] = [], sat = false;
      for (let i = 0; i < 4000 && !sat; i++) {
        const b = d.bear, n = b.queue[0], was = { u: b.u, v: b.v };
        // (once he is well on his way one is put down before him, and stays there whatever he does)
        if (!toys.length && n?.k === 'go' && n.way && n.gait !== 'bounce' && Math.hypot(n.to.u - b.u, n.to.v - b.v) > 900) { const f = Math.hypot(n.to.u - b.u, n.to.v - b.v); toys = [{ figure: 'sheep', u: b.u + ((n.to.u - b.u) / f) * 520, v: b.v + ((n.to.v - b.v) / f) * 520, walks: true, body: 80 }]; }
        stepBear(d, { ...senses(), toys });
        b.startle = null;
        if (!toys.length) continue;
        stood = b.u === was.u && b.v === was.v && WAY.includes(b.queue[0]?.k) && !GAIT.test(b.clip) ? stood + 1 : 0;
        most = Math.max(most, stood);
        if (b.done.includes('gave way')) sat = true;
      }
      expect(most, `${key} ${seed}`).toBeLessThanOrEqual(13);
      if (!sat) continue;
      met++;
      for (let i = 0; i < 12; i++) stepBear(d, { ...senses(), toys });
      expect(d.bear.pose, `${key} ${seed}`).toBe('sit');
      expect(d.bear.clip, `${key} ${seed}`).toMatch(/^(gaze|down|plop)/);
      // (ten seconds on, if he set out again it was not up against it)
      for (let i = 0, k = 0; i < 120; i++) { const { u, v } = d.bear; stepBear(d, { ...senses(), toys }); k = d.bear.u === u && d.bear.v === v && WAY.includes(d.bear.queue[0]?.k) && !GAIT.test(d.bear.clip) ? k + 1 : 0; expect(k, `${key} ${seed}: again`).toBeLessThan(4); }
    }
    expect(met).toBeGreaterThan(5);
  });
  it('the one he stalks is never in his own way: he goes round it, or lets it be', () => {
    let stalked = 0;
    const through: string[] = [];
    for (const { key } of CHANNELS) for (let seed = 1; seed <= 6; seed++) {
      const s = stage(key, 1920, 950, true, seed), d = s.bear;
      for (let i = 0; i < 12_000; i++) {
        s.step();
        if (i % 40 || d.bear.queue[0]?.k === 'hop' || d.bear.sunk || d.bear.fx.mask) continue;
        const e = { ...d, bear: { ...d.bear, fx: { ...d.bear.fx }, queue: [], done: [] } } as Den;
        if (!chase(e, s.senses())) continue;
        stalked++;
        const i0 = e.bear.fx.hold >= 0 ? e.bear.fx.hold : -1, set = e.bear.queue.find((q) => q.k === 'set') as { run: (b: Den['bear'], s: BearSenses) => void };
        set.run(e.bear, s.senses());
        const prey = d.toys[e.bear.fx.hold];
        expect([i0, !!prey]).toEqual([-1, true]);
        let at = { u: d.bear.u, v: d.bear.v }, near = Infinity;
        for (const q of e.bear.queue) if (q.k === 'go') {
          for (let t = 0; t <= 1; t += 0.05) near = Math.min(near, nearestToy({ ...d, toys: [prey], bear: { ...d.bear, u: at.u + (q.to.u - at.u) * t, v: at.v + (q.to.v - at.v) * t, fx: { ...d.bear.fx, hold: -1, lent: -1 } } } as Den).air);
          at = q.to;
        }
        if (near < 0) through.push(`${key} ${seed} at ${i}: ${Math.round(near)}`);
      }
    }
    expect(stalked).toBeGreaterThan(40);
    expect(through).toEqual([]);
  }, 60_000);
});

describe('a robot in his way', () => {
  const one = (): { life: Life; a: Life['actors'][number]; g: Giant } => {
    const { life, bear: d } = stage('human', 1920, 950, true, 3), a = life.actors.find((o) => life.kinds[o.kind].figure === 'sheep')!;
    const far = { u: a.u - 230, v: a.v }, g = { ...giant(d), at: [[far, far], [far, { u: a.u + 200, v: a.v }]] as Giant['at'], held: -1 };
    return { life, a, g };
  };
  const step = (life: Life, g: Giant): void => stepLife(life, { pointer: null, awake: null, view: life.view, giant: g });
  it('kept for him it stands quite still, though his way lies over it', () => {
    const { life, a, g } = one();
    keep(a);
    for (let i = 0; i < 40; i++) { step(life, g); expect([a.state, a.goal], `step ${i}`).toEqual(['idle', null]); keep(a); }
  });
  it('is told to go once: one already on its way out is not begun again', () => {
    const { life, a, g } = one();
    startle(life, a, g.at[0][0]);
    expect(a.state).toBe('move');
    for (let i = 0; i < 3; i++) step(life, g);
    const was = { goal: a.goal, frame: a.frame };
    startle(life, a, g.at[0][0]);
    expect({ goal: a.goal, frame: a.frame }).toEqual(was);
    expect(a.hurry).toBeGreaterThan(30);
  });
  it('gets on when it walks, and does not turn on the spot: three ways begun within a second, each stopped before its end', () => {
    let hours = 0, spun = 0;
    const stuck: string[] = [];
    for (const { key } of CHANNELS) for (let seed = 1; seed <= 4; seed++) {
      const s = stage(key, 1920, 950, true, seed), at = s.life.actors.map((a) => ({ goal: a.goal, turns: [] as number[], u: a.u, v: a.v, still: 0 }));
      for (let i = 0; i < 14_400; i++) {
        s.step();
        s.life.actors.forEach((a, n) => {
          const o = at[n];
          if (a.goal && o.goal && a.goal !== o.goal && Math.hypot(a.u - o.goal.u, a.v - o.goal.v) > 30) { o.turns.push(i); if (i - (o.turns.at(-3) ?? -99) < 12) spun++; }
          o.still = a.state === 'move' && !s.life.kinds[a.kind].travel && a.u === o.u && a.v === o.v ? o.still + 1 : 0; // (a hopper stands between its hops)
          if (o.still === 6) stuck.push(`${key} ${seed} ${s.life.kinds[a.kind].figure} at ${i}`);
          Object.assign(o, { goal: a.goal, u: a.u, v: a.v });
        });
      }
      hours += 14_400 / 43_200;
    }
    expect(stuck).toEqual([]);
    expect(spun / hours, 'an hour, all the robots of a floor').toBeLessThan(8); // (80 before)
  }, 60_000);
});
