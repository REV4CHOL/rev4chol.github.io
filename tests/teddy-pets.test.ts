import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CHANNELS } from '../src/works/channels';
import { K } from '../src/works/life-cast';
import { stream, toFloor, toWorld } from '../src/works/life-plan';
import { radiusOf, slabBox } from '../src/works/slab';
import { calm, clearOf, createDen, dotFor, homeOf, perform, poke, shown, sideOf, stepBear, touches, type BearSenses, type Den } from '../src/works/teddy/plan';
import sheet from '../src/works/teddy/sheet.json';
// @ts-expect-error (the baker's own reader: plain JavaScript)
import { readPng } from '../scripts/meadow/png.mjs';
import { chapterFloor } from './chapter-floor';
import { opened } from './floor-view';

/** PETTED, AT HOME, AND IN HIS BOX (owner, 2026-12-29: "they can pet the bear and it will react in cute ways, before playing the
 *  acompanying animation whenever user click on it"; "Dont let the bear go too far from the center. Keep him around in a prefix
 *  vicinity"; "a cardboard box over his head and his body ... before teleporting"). */
const clips = sheet.clips as Record<string, number[]>, frames = sheet.frames as number[][];
const floors = CHANNELS.map(({ key }) => ({ key, ...chapterFloor(key) }));
type Room = { d: Den; s: BearSenses };
function room(n: number, seed: number, w = 1440, h = 790, fine = true, over: Partial<Parameters<typeof createDen>[0]> = {}): Room {
  const f = floors[n], c = f.carpet, m = toFloor((c.minX + c.maxX) / 2, (c.minY + c.maxY) / 2), o = opened(chapterFloor(f.key), w, h, fine);
  const s: BearSenses = { pointer: null, hand: null, awake: null, view: o.view, avoid: o.avoid, toys: [], dot: o.dot, toyDot: o.toyDot };
  return { d: createDen({ panes: f.panes, films: f.films, closed: [slabBox(c)], world: f.world, ring: { ...m, r: (1.58 * radiusOf(c)) / 0.8 }, len: (k) => clips[k].length, rand: stream(seed), senses: s, ...over })!, s };
}
/** A place on him, dots from his foot. */
const on = (d: Den, dx: number, up: number): { x: number; y: number } => { const w = toWorld(d.bear.u, d.bear.v), dot = K * d.z; return { x: w.x + dx * dot, y: w.y - up * dot }; };
/** The hand strokes him to and fro there for `n` steps; the clips he showed. */
function stroke({ d, s }: Room, dx: number, up: number, n: number): string[] {
  const seen: string[] = [];
  for (let i = 0; i < n; i++) { stepBear(d, { ...s, hand: on(d, dx + (i % 2 ? 8 : -8), up) }); if (seen.at(-1) !== d.bear.clip) seen.push(d.bear.clip); }
  return seen;
}
/** He sits and breathes, wherever he has got to. */
const sit = (r: Room): Room => { calm(r.d); r.d.bear.queue = [{ k: 'play', clip: 'rest', n: 40, calm: true }]; stepBear(r.d, r.s); return r; };

describe('petting him', () => {
  it('knows his head, his nose and his tummy, and that a hand beside him is not on him', () => {
    const { d } = sit(room(0, 1));
    expect([touches(d, ...at(d, 0, 140)), touches(d, ...at(d, 0, 112)), touches(d, ...at(d, 0, 50)), touches(d, ...at(d, 80, 60)), touches(d, ...at(d, 0, 190)), touches(d, ...at(d, 0, -20))]).toEqual(['head', 'nose', 'tum', null, null, null]);
  });
  const at = (d: Den, dx: number, up: number): [number, number] => { const p = on(d, dx, up); return [p.x, p.y]; };
  it('his head in the hand; kept up he takes it in both paws, then sleeps under it, and wakes when it is gone', () => {
    const r = sit(room(0, 2)), seen = stroke(r, 20, 145, 260);
    expect(seen).toEqual(['rest', 'nuzzle', 'hold', 'melt']);
    const after: string[] = [];
    for (let i = 0; i < 40; i++) { stepBear(r.d, r.s); if (after.at(-1) !== r.d.bear.clip) after.push(r.d.bear.clip); }
    expect(after.slice(0, 3)).toEqual(['melt', 'doze', 'rest']); // (he starts, yawns, and sits)
  });
  it('a short stroke, and he is himself again within two seconds', () => {
    const r = sit(room(1, 3));
    expect(stroke(r, 20, 145, 12)).toEqual(['rest', 'nuzzle']);
    for (let i = 0; i < 24; i++) stepBear(r.d, r.s);
    expect(['nuzzle', 'hold', 'melt']).not.toContain(r.d.bear.clip);
  });
  it('tickled on his tummy he rolls over laughing for as long as it goes on, then sits up', () => {
    const r = sit(room(0, 4)), seen = stroke(r, 0, 50, 70);
    expect(seen).toEqual(['rest', 'roll', 'tickle']);
    let up = false;
    for (let i = 0; i < 40; i++) { stepBear(r.d, r.s); if (r.d.bear.clip === 'roll') up ||= r.d.bear.frame >= 54; }
    expect([up, r.d.bear.pose]).toEqual([true, 'sit']);
  });
  it('a hand that strokes his whole face crosses his nose: that is his head', () => {
    const r = sit(room(0, 5)); let clip = '';
    for (let i = 0; i < 12 && clip !== 'nuzzle' && clip !== 'boop'; i++) { stepBear(r.d, { ...r.s, hand: on(r.d, 0, [150, 131, 112, 93][i % 4]) }); clip = r.d.bear.clip; }
    expect(clip).toBe('nuzzle');
  });
  it('a hand on his nose: he sneezes, once', () => {
    const r = sit(room(0, 5)), seen = stroke(r, 0, 112, 90);
    expect(seen.slice(0, 2)).toEqual(['rest', 'boop']);
    expect(seen.filter((c) => c === 'boop').length).toBe(1);
  });
  it('a hand that only crosses him, lies still, or is under a film is no petting', () => {
    const r = sit(room(0, 6));
    const way = [-150, -40, 45, 150].map((dx) => on(r.d, dx, 100)), still = on(r.d, 10, 140);
    for (const hand of way) stepBear(r.d, { ...r.s, hand });
    for (let i = 0; i < 40; i++) stepBear(r.d, { ...r.s, hand: still });
    expect(r.d.bear.done.filter((x) => x.startsWith('pet'))).toEqual([]);
    expect(readFileSync('src/works/world.ts', 'utf8')).toMatch(/w\.handAt = over && e\.target === app\.stage \? w\.pointerAt : null;/);
  });
  it('stops for a hand within two seconds, whatever he was about, when he walks or sits in plain sight', () => {
    // (the first release left one try in eight unanswered: the wave after a mischief, a pause before one)
    const deaf: string[] = []; let busy = 0;
    for (const n of [0, 1, 2]) for (let seed = 1; seed <= 60; seed++) {
      const r = room(n, seed, 1180, 820, false), { d, s } = r;
      for (let i = 0; i < 72 + seed * 7; i++) stepBear(d, s);
      for (let i = 0; i < 2000 && (!/^(rest|look|wave|waddle|cub|tight)$/.test(d.bear.clip) || d.bear.fx.mask); i++) stepBear(d, s);
      const was = `${floors[n].key} ${seed}: ${d.bear.act} ${d.bear.queue[0]?.k} ${d.bear.clip}`; let got = false, own = false;
      for (let i = 0; i < 26 && !got; i++) { stepBear(d, { ...s, hand: on(d, i % 2 ? 8 : -8, d.bear.pose === 'four' ? 80 : 145) }); got = d.bear.act === 'pet'; own ||= d.blocked[Math.floor((d.bear.v - d.grid.v0) / 80) * d.grid.cols + Math.floor((d.bear.u - d.grid.u0) / 80)] === 1 || /^(trip|box)/.test(d.bear.clip); }
      if (!got && own) busy++; else if (!got) deaf.push(was); // (at a film's very edge, falling, or already pulling out his box)
    }
    expect(deaf).toEqual([]);
    expect(busy).toBeLessThan(9); // (one in twenty)
  });
  it('keeps hold of what he has in his paws, and of his hiding place', () => {
    let held = 0;
    for (let seed = 1; seed < 40; seed++) {
      const { d, s } = room(seed % 3, seed);
      if (!perform(d, s, seed % 2 ? 'tug' : 'light')) continue;
      for (let i = 0; i < 1500 && !d.bear.fx.pane && !d.bear.fx.dark && !d.bear.fx.cord; i++) stepBear(d, s);
      if (!d.bear.fx.pane && !d.bear.fx.dark && !d.bear.fx.cord) continue;
      const act = d.bear.act;
      for (let i = 0; i < 5; i++) stepBear(d, { ...s, hand: on(d, i % 2 ? 8 : -8, 90) });
      held++; expect(d.bear.act).toBe(act);
    }
    expect(held).toBeGreaterThan(5);
  });
  it('a press: a quick cuddle, then his trick', () => {
    for (let seed = 1; seed <= 6; seed++) {
      const r = sit(room(seed % 3, seed)), p = on(r.d, 0, seed % 2 ? 50 : 112), seen: string[] = [];
      expect(poke(r.d, p.x, p.y)).toBe(true);
      for (let i = 0; i < 60; i++) { stepBear(r.d, r.s); if (seen.at(-1) !== r.d.bear.clip) seen.push(r.d.bear.clip); }
      expect(seen[0]).toBe(seed % 2 ? 'squish' : 'boop');
      expect(['wave', 'peek', 'roll']).toContain(seen[1]);
    }
  });
  it('the phone waits for the owner\'s word: its WORK is the strip, which has no teddy', () => {
    expect(readFileSync('src/works/reel-view.ts', 'utf8')).not.toMatch(/teddy/i);
  });
});

describe('his home', () => {
  it('is the wall and a band round it, a little over his own width', () => {
    const { d } = room(0, 1), f = floors[0], h = d.home, z = d.z;
    expect(h).toEqual(homeOf(f.panes, z));
    const wall = { u0: Math.min(...f.panes.map((p) => p.u0)), v1: Math.max(...f.panes.map((p) => p.v1)) };
    expect(wall.u0 - h.u0).toBeGreaterThan(160 * K * z); expect(wall.u0 - h.u0).toBeLessThan(260 * K * z);
    expect(h.v1 - wall.v1).toBeLessThan(460 * K * z); // (before the films he stands lower by his height, or he would cover one)
  });
  it('holds him for an hour on every chapter, whatever he does', () => {
    for (const n of [0, 1, 2]) for (const [w, h, fine] of [[1440, 790, true], [1180, 820, false]] as const) {
      const { d, s } = room(n, 11 + n, w, h, fine), z = d.z;
      for (let i = 0; i < 20_000; i++) {
        stepBear(d, s);
        const b = d.bear, a = d.home, out = Math.max(a.u0 - b.u, b.u - a.u1, a.v0 - b.v, b.v - a.v1);
        if (out > (b.act === 'chase' || b.act === 'pounce' || d.bear.clip === 'land' ? 240 * z + 1 : 90)) throw new Error(`${floors[n].key} step ${i}: ${b.act} ${b.clip} ${Math.round(out)} floor units out`);
      }
    }
  }, 60_000);
});

describe('the cardboard box', () => {
  const small = (d: Den): boolean => { const f = frames[clips[d.bear.clip][d.bear.frame]]; return f[3] <= 1 && f[4] <= 1; };
  it('takes him to every side of the wall, and he changes place only while nothing of him shows', () => {
    for (const n of [0, 1, 2]) {
      const { d, s } = room(n, 21 + n, 1920, 950), sides = new Set<string>(); let was = { u: d.bear.u, v: d.bear.v }, gone = 0, hid = false;
      for (let i = 0; i < 43_200; i++) {
        stepBear(d, s);
        const b = d.bear;
        if (Math.hypot(b.u - was.u, b.v - was.v) > 400 && !b.fx.mask && b.act === 'box') { gone++; sides.add(sideOf(d, b)); expect(hid, `${floors[n].key} step ${i}`).toBe(true); expect(b.clip === 'box.in' || small(d)).toBe(true); }
        was = { u: b.u, v: b.v }; hid = small(d) && b.sunk === 0;
      }
      expect(gone, floors[n].key).toBeGreaterThan(25); // (an hour: about once every one or two minutes)
      expect(gone).toBeLessThan(90);
      expect(sides.size, `${floors[n].key}: ${[...sides]}`).toBeGreaterThanOrEqual(3);
    }
  }, 60_000);
  it('vanishes both ways by turns, and is found again on the other side, whole', () => {
    const { d, s } = sit(room(0, 31)), ways: string[] = [];
    for (let k = 0; k < 6; k++) {
      if (!perform(d, s, 'box')) continue;
      const from = { u: d.bear.u, v: d.bear.v };
      for (let i = 0; i < 1200 && d.bear.act === 'box'; i++) { stepBear(d, s); if (/^box\.(poof|none)$/.test(d.bear.clip) && ways.at(-1) !== d.bear.clip) ways.push(d.bear.clip); }
      expect(Math.hypot(d.bear.u - from.u, d.bear.v - from.v)).toBeGreaterThan(600);
      expect(shown(s, d.bear)).toBeGreaterThan(0.6);
    }
    expect(ways.length).toBeGreaterThan(3);
    ways.forEach((w, i) => { if (i) expect(w).not.toBe(ways[i - 1]); });
  });
  it('stands with it on free ground, and as it stands there no film is over it', () => {
    for (const n of [0, 1, 2]) for (let seed = 1; seed <= 8; seed++) {
      const { d, s } = sit(room(n, seed));
      if (!perform(d, s, 'box')) continue;
      for (let i = 0; i < 900 && d.bear.act === 'box'; i++) {
        stepBear(d, s);
        const { clip, frame } = d.bear, stands = (clip === 'box.on' && frame >= 28) || (clip === 'box.in' && frame >= 7 && frame < 30);
        if (stands) expect(clearOf(d.panes, { up: 160 * K * d.z, down: 4 * K, half: 70 * K * d.z }, d.bear), `${n} ${seed} ${clip}`).toBe(true);
      }
    }
    // (and he is drawn under every film: what it covers of the box, no film gives way to)
    expect(readFileSync('src/works/world.ts', 'utf8')).toMatch(/w\.worldC\.addChildAt\(w\.teddy\.front, 4\);/);
  });
  it('touched while he hides in it: it jumps, and he is off', () => {
    let r = sit(room(0, 41));
    for (let seed = 42; !perform(r.d, r.s, 'box'); seed++) r = sit(room(0, seed));
    const { d, s } = r;
    for (let i = 0; i < 900 && !(d.bear.clip === 'box.on' && d.bear.frame > 40); i++) stepBear(d, s);
    const p = on(d, 60, 60), seen: string[] = [];
    expect([touches(d, p.x, p.y), poke(d, p.x, p.y)]).toEqual(['box', true]);
    for (let i = 0; i < 60; i++) { stepBear(d, s); if (seen.at(-1) !== d.bear.clip) seen.push(d.bear.clip); }
    expect(seen[0]).toBe('box.bang');
    expect(seen[1]).toMatch(/^box\.(poof|none)$/);
  });
  it('out of the visitor\'s sight he comes to where they are', () => {
    let came = 0;
    for (let seed = 1; seed <= 12; seed++) {
      const { d, s } = sit(room(seed % 3, seed)), a = toWorld(d.bear.u, d.bear.v), c = { x: s.view.x + s.view.w / 2, y: s.view.y + s.view.h / 2 };
      const view = { ...s.view, x: s.view.x + (a.x < c.x ? 0.62 : -0.62) * s.view.w }; // (dragged on, he is left behind)
      if (shown({ ...s, view, avoid: [] }, d.bear) > 0.1) continue;
      for (let i = 0; i < 500; i++) stepBear(d, { ...s, view, avoid: [] });
      if (shown({ ...s, view, avoid: [] }, d.bear) > 0.5) came++;
    }
    expect(came).toBeGreaterThan(3);
  });
  it('is one of his openings: the page opens, it lands, and he looks out', () => {
    const { d, s } = room(0, 51, 1440, 790, true, { opening: 'box' });
    stepBear(d, s);
    expect([d.bear.act, d.bear.clip, d.bear.frame]).toEqual(['box', 'box.in', 0]);
  });
  it('his eyes in the hand hole are his own, both of them, level', () => {
    const EYE = new Set([0x15161f, 0x2b2d3b, 0x565a72, 0xffffff]), sheets = sheet.files.map((file) => readPng(readFileSync(`public/content/teddy/${file.split('?')[0]}`)));
    let read = 0;
    for (const clip of ['box.on', 'box.bang', 'box.in']) for (const [n, i] of clips[clip].entries()) {
      const [k, x0, y0, w, h] = frames[i], { data, w: W } = sheets[k], dots: number[][] = [];
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const o = ((y0 + y) * W + x0 + x) * 4; if (data[o + 3] && EYE.has((data[o] << 16) | (data[o + 1] << 8) | data[o + 2])) dots.push([x, y]); }
      if (dots.length < 60) continue; // (shut, glad or unseen)
      const xs = dots.map(([x]) => x), mid = (Math.min(...xs) + Math.max(...xs)) / 2, foot = (side: number[][]): number => Math.max(...side.map(([, y]) => y));
      expect(Math.abs(foot(dots.filter(([x]) => x < mid)) - foot(dots.filter(([x]) => x > mid))), `${clip} ${n}`).toBe(3);
      read++;
    }
    expect(read).toBeGreaterThan(60);
  });
  it('and it is the size the floor opened at, like him', () => { expect(dotFor(0.355) * 0.355).toBeCloseTo(1.2, 9); });
});
