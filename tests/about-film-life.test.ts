import { describe, expect, it } from 'vitest';
import { ATLAS } from '../src/about/film/life/atlas';
import { HOUSE, SLAB } from '../src/about/film/life/live';
import { MOST, openLife, SEE } from '../src/about/film/life/index';
import { FLAT, PX } from '../src/about/film/life/pieces';
import { crewFor } from '../src/about/film/life/roof';
import { ROOMS } from '../src/about/film/life/rooms';
import { SIZE } from '../src/about/film/story';

/** the house where it is easy to read: x out, y back, z up are the world's own three ways, so a place in the world is a place in the house */
const head = { base: [130 * SIZE, 130 * SIZE, 0], fr: { out: [1, 0, 0], ahead: [0, -1, 0], up: [0, 0, 1] } };
const HIGH = 40; // (its foot is 40 under its own zero)
const open = () => openLife(head, null as unknown as ImageBitmap);
const all = ROOMS.map(() => 1.2), none = ROOMS.map(() => 0.05), only = (n: number, rest: number) => ROOMS.map((_, i) => (i === n ? 1.2 : rest));
const body = (life: ReturnType<typeof open>, q: number) => life.pieces.B[q * 8 + 1];
/** a room's pieces of now, as one number: any of them moved, changed its picture or was gone, and it is another */
const print = (life: ReturnType<typeof open>, n: number): number => {
  const { P, T, A } = life.pieces;
  let h = 7;
  for (let q = 0; q < life.pieces.quads; q++) {
    if (body(life, q) !== 5010 + n) continue;
    for (let i = 0; i < 12; i++) h = (Math.imul(h, 31) + Math.round(P[q * 12 + i] * 5000) + Math.round(A[q * 12 + i] * 5000)) | 0;
    for (let i = 0; i < 8; i++) h = (Math.imul(h, 31) + Math.round(T[q * 8 + i] * 100)) | 0;
  }
  return h;
};

describe('the house is alive', () => {
  it('knows fourteen rooms, in the building’s own order', () => {
    expect(ROOMS.map((r) => r.id)).toEqual(['grade', 'tank', 'vault', 'cut', 'engine', 'hall', 'cinema', 'coding', 'color', 'directing', 'effects', 'layers', 'claude', 'resolve']);
  });

  it('never lets a room stand still for a second and a half, for a minute', () => {
    const life = open(), last = ROOMS.map(() => ({ print: 0, at: 0 }));
    for (let i = 0; i <= 60 * 12; i++) {
      life.tick(i / 12, all, false);
      ROOMS.forEach((r, n) => { const p = print(life, n); if (p !== last[n].print) last[n] = { print: p, at: i }; expect(i - last[n].at, `${r.id} at ${(i / 12).toFixed(1)} s`).toBeLessThan(18); });
    }
  });

  it('keeps everybody busy: no figure is in one and the same picture and place for two seconds', () => {
    const life = open(), seen = new Map<string, { at: number; now: number }>(), { A, P, T } = life.pieces;
    let worst = 0, who = '';
    for (let i = 0; i <= 60 * 12; i++) {
      life.tick(i / 12, all, false);
      for (let q = 0; q < life.solid; q++) {
        // (a figure's picture: a board of more than a few texels)
        if ((life.pieces.N[q * 16 + 3] & 3) !== 1 || Math.abs(T[q * 8 + 2] - T[q * 8]) < 12) continue;
        const key = `${body(life, q)} ${[P[q * 12], P[q * 12 + 1], P[q * 12 + 2], A[q * 12 + 1]].map((v) => v.toFixed(3))} ${T[q * 8].toFixed(1)} ${T[q * 8 + 1].toFixed(1)}`, s = seen.get(key);
        if (s && s.now === i - 1) { s.now = i; if (i - s.at > worst) { worst = i - s.at; who = `${key} at ${i / 12}`; } } else seen.set(key, { at: i, now: i });
      }
    }
    expect(worst, who).toBeLessThan(24);
  });

  it('keeps everything inside its room', () => {
    const life = open(), { P, A, N } = life.pieces, out = new Map<string, string>();
    const inside = (room: string, what: string, is: number, low: number, high: number, t: number) => { if ((is < low || is > high) && !out.has(`${room} ${what}`)) out.set(`${room} ${what}`, `${is.toFixed(1)} at ${t.toFixed(2)} s, not within ${low} and ${high}`); };
    for (let i = 0; i < 60 * 12; i++) {
      const quads = life.tick(i / 12, all, false), t = i / 12;
      for (let q = 0; q < quads; q++) {
        const n = body(life, q) - 5010; if (n < 0) continue;
        const r = ROOMS[n], board = (N[q * 16 + 3] & 3) === 1, c = q * 12;
        // (a wheel's corners are empty: the middles of its sides are its rim)
        const turned = !board && Number(Math.abs(P[c + 3] - P[c]) > 0.02) + Number(Math.abs(P[c + 4] - P[c + 1]) > 0.02) + Number(Math.abs(P[c + 5] - P[c + 2]) > 0.02) > 1;
        for (let v = 0; v < 4; v++) {
          const at = c + v * 3, to = turned ? c + ((v + 1) % 4) * 3 : at;
          const x = (P[at] + P[to]) / 2 / SIZE, y = (P[at + 1] + P[to + 1]) / 2 / SIZE, h = (P[at + 2] + P[to + 2]) / 2 / SIZE / FLAT - HIGH - r.z - SLAB;
          const u = (r.face === 'L' ? x : y) - r.u, d = (r.face === 'L' ? y : x) - (HOUSE - r.d);
          inside(r.id, 'across', u, -0.6, r.w + 0.6, t); inside(r.id, 'deep', d, -0.6, r.d + 2.2, t); inside(r.id, 'high', h, -17, r.h + 1, t);
          // (a board turns to the lens: its sides may pass a wall by a few units, its head never the ceiling)
          if (board) { inside(r.id, 'a board’s side', u + A[at] / SIZE, -9, r.w + 9, t); inside(r.id, 'a board’s head', h + A[at + 1] / SIZE / FLAT, -17, r.h + 2, t); }
        }
      }
    }
    expect([...out].map((e) => e.join(': '))).toEqual([]);
  });

  it('holds its budget, a room’s and the house’s, and everything it draws is on the sheet', () => {
    const life = open();
    for (let i = 0; i < 120 * 12; i++) {
      const quads = life.tick(i / 12, all, false), of = new Array<number>(ROOMS.length).fill(0);
      expect(quads).toBeLessThan(1500); expect(quads - life.solid).toBeLessThan(SEE); expect(quads).toBeLessThan(MOST);
      for (let q = 0; q < quads; q++) if (body(life, q) >= 5010) of[body(life, q) - 5010]++;
      of.forEach((n, r) => expect(n, ROOMS[r].id).toBeLessThanOrEqual(260));
    }
    expect([...life.live.missed]).toEqual([]);
    for (let q = 0; q < life.pieces.quads * 8; q += 2) { expect(life.pieces.T[q]).toBeLessThan(1024); expect(life.pieces.T[q + 1]).toBeLessThan(2048); }
  });

  it('keeps everybody in a room that is only dimmed, leaves out a room without light, and draws the roof always', () => {
    const life = open(), bodies = (lit: number[]) => { life.tick(3, none, false); life.tick(3, lit, false); return new Set(Array.from({ length: life.pieces.quads }, (_, q) => body(life, q))); };
    expect([...bodies(none)].sort()).toEqual([5004, 5005, 5008]);
    expect([...bodies(only(5, 0.05))].sort()).toEqual([5004, 5005, 5008, 5015]);
    // (the rooms beside the one the camera stands before burn at a fifth: nobody may be gone from them, or they would pop up when it leaves)
    expect(bodies(only(5, 0.2)).size).toBe(3 + ROOMS.length);
  });

  it('answers 0 while nothing changes: inside a twelfth of a second, unless a light goes on or off', () => {
    const life = open();
    expect(life.tick(5, all, false)).toBeGreaterThan(300);
    expect(life.tick(5.04, all, false)).toBe(0); expect(life.tick(5.079, all, false)).toBe(0);
    expect(life.tick(5.079, none, false)).toBeGreaterThan(20);
    expect(life.tick(5.09, none, false)).toBeGreaterThan(20);
  });

  it('is one still picture for a house without motion', () => {
    const life = open(), n = life.tick(0, all, true), before = life.pieces.P.slice(0, n * 12);
    expect(n).toBeGreaterThan(300);
    for (const t of [0.5, 3, 40]) expect(life.tick(t, all, true)).toBe(0);
    expect(life.pieces.P.slice(0, n * 12)).toEqual(before);
  });

  it('puts the solid pieces first and what is seen through after them, each at a place that is a number', () => {
    const life = open(), { T, P } = life.pieces, n = life.tick(7, all, false), see = new Set<number>();
    ATLAS.colours.forEach((_, i) => { if (i >= ATLAS.opaque) see.add(i); });
    for (let q = 0; q < life.solid; q++) { const x = Math.floor(T[q * 8]), y = Math.floor(T[q * 8 + 1]); if (y * ATLAS.across + x < ATLAS.colours.length && x < ATLAS.across && y < 2) expect(see.has(y * ATLAS.across + x)).toBe(false); }
    for (let i = 0; i < n * 12; i++) expect(Number.isFinite(P[i])).toBe(true);
    expect(PX).toBeCloseTo(Math.SQRT1_2);
  });
});

describe('who stands on the sign', () => {
  /** the places a trip stands at while it does something */
  const stands = (t: ReturnType<typeof crewFor>['welder']) => Array.from({ length: Math.ceil(t.long * 12) }, (_, i) => i / 12).flatMap((at) => { const s = t.at(at); return s.steps[s.step][0] === 'do' ? [`${s.u} ${s.v} ${s.z}`] : []; });
  const all = (tops?: { y: number; z: number }[]) => { const c = crewFor(tops); return [...new Set([...stands(c.welder), ...stands(c.clapper)])].sort(); };
  /** what painted.ts gives for the name of today, a px of a face's smoothing aside */
  const today = [311, 267, 220.5, 169.5, 117, 69, 19.5, -26].map((y, i) => ({ y, z: i === 6 ? 590 : 589 }));

  it('stands where it stands today under the name of today', () => {
    expect(all(today)).toEqual(all());
    expect(all()).toEqual([-12, 117, 20, 267, 311, 69].map((y) => `96 ${y} 589`).sort());
  });
  it('stands on real letters under another name, each at its own height', () => {
    const tops = [{ y: 240, z: 600 }, { y: 144, z: 580 }, { y: 48, z: 596 }];
    const real = tops.map((t) => `96 ${t.y} ${t.z}`);
    for (const place of all(tops)) expect(real).toContain(place);
  });
  it('shares when there are one or two, and nothing is drawn nowhere', () => {
    expect(all([{ y: 144, z: 589 }])).toEqual(['96 144 589']);
    const life = openLife(head, null as unknown as ImageBitmap, [{ y: 144, z: 589 }]);
    for (let i = 0; i < 40 * 12; i++) { const n = life.tick(i / 12, none, false) || life.pieces.quads; expect(life.pieces.P.subarray(0, n * 12).every(Number.isFinite)).toBe(true); }
  });
});
