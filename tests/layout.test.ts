import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { aspectRatio, isBlank, parseFloor, parseJson, type Project } from '../src/lib/content';
import { CHANNELS, channelProjects, type ChannelKey } from '../src/works/channels';
import { floorStream } from '../src/works/open-floor';
import { CARD_H, cardSize } from '../src/works/constants';
import { AIR, floorLayout, wallBox, wallPlan, wallSheets, type Berth, type WallItem } from '../src/works/layout';
import { toWorld } from '../src/works/life-plan';
import { slabBox } from '../src/works/slab';
import { chapterFloor } from './chapter-floor';
import { opened } from './floor-view';

// THE WALL OF ROWS THAT SHARE ONE WIDTH (owner, 2026-12-29: "I want all panes' size bigger, cuz right now 4:3 get hit the
// hardest (too small from the other ratios)"). Until then every pane had one height on a lattice of equal slots, so a
// 4:3 film had 56 % of a scope film's room, and the rows ended where their films' widths took them.
const RATIOS = [16 / 9, 4 / 3, 2.39, 3 / 2, 16 / 9, 9 / 16, 4 / 3, 2.39];
/** A made-up category of n films, their ratios dealt by a small counter; every third one featured. */
const made = (n: number, seed = 1, talls = true): WallItem[] =>
  Array.from({ length: n }, (_, i) => { const r = RATIOS[(i * 5 + seed * 3 + ((i * i) >> 1)) % RATIOS.length]; return { slug: `f${i}`, ratio: r < 1 && !talls ? 4 / 3 : r, large: i % 3 === 0 }; });
const left = (b: Berth): number => b.u - b.w / 2, right = (b: Berth): number => b.u + b.w / 2, back = (b: Berth): number => b.v - b.h / 2, front = (b: Berth): number => b.v + b.h / 2;
const rowsOf = (all: readonly Berth[]): Berth[][] => { const out: Berth[][] = []; for (const b of all) if (!b.tall) (out[b.row] ??= []).push(b); return out.map((r) => r.sort((a, b) => a.u - b.u)); };

const stream = parseFloor(parseJson(readFileSync('public/content/projects.json', 'utf8'), 'projects.json'));
const shipped = CHANNELS.map(({ key }) => ({ key, films: floorStream(channelProjects(stream, key)) })).map(({ key, films }) => ({ key, films, wall: floorLayout(films) }));

describe('the wall', () => {
  it('is the same at every visit, its middle on the floor\'s origin, its films in the order they were handed in', () => {
    for (const n of [1, 2, 3, 7, 12, 20, 30]) {
      const items = made(n), wall = wallPlan(items), w = wallBox(wall);
      expect(wallPlan(items)).toEqual(wall);
      expect(wall.map((b) => b.slug)).toEqual(items.map((it) => it.slug));
      expect(w.u0 + w.u1).toBeCloseTo(0, 6); expect(w.v0 + w.v1).toBeCloseTo(0, 6);
    }
    expect(wallPlan([])).toEqual([]);
  });
  it('holds any number of films: no two overlap, and the seam is the same between all of them', () => {
    for (let n = 1; n <= 30; n++) for (const seed of [1, 2]) {
      const wall = wallPlan(made(n, seed));
      for (const [i, a] of wall.entries()) for (const b of wall.slice(i + 1)) {
        const du = Math.max(left(a) - right(b), left(b) - right(a)), dv = Math.max(back(a) - front(b), back(b) - front(a));
        expect(Math.max(du, dv), `${n} films: ${a.slug} and ${b.slug}`).toBeGreaterThan(AIR - 1e-6);
      }
      for (const row of rowsOf(wall)) row.slice(1).forEach((b, k) => expect(left(b) - right(row[k])).toBeCloseTo(AIR, 6));
    }
  });
  it('every row runs from one side of it to the other: none sticks out (one did, into the sea), none leaves a hole', () => {
    for (const wall of [...shipped.map((s) => s.wall), ...[2, 5, 9, 16, 25].map((n) => wallPlan(made(n, 1, false)))]) {
      const rows = rowsOf(wall), u0 = left(rows[0][0]), u1 = right(rows[0].at(-1)!);
      for (const r of rows) { expect(left(r[0])).toBeCloseTo(u0, 6); expect(right(r.at(-1)!)).toBeCloseTo(u1, 6); }
      rows.slice(1).forEach((r, k) => expect(back(r[0]) - front(rows[k][0])).toBeCloseTo(AIR, 6));
    }
  });
  it('no film is cut or stretched: each pane is its card, larger or smaller', () => {
    for (const { films, wall } of shipped) for (const b of wall) {
      const it = films.find((f) => f.slug === b.slug)!, { cw, ch } = isBlank(it) ? { cw: 400, ch: CARD_H } : cardSize(aspectRatio(it.aspect), b.tall);
      expect(b.w / b.h, b.slug).toBeCloseTo(cw / ch, 6);
      expect(b.w, b.slug).toBeCloseTo(cw * b.mul, 6);
    }
  });
  it('a 4:3 film has about as much room as the others (owner: "4:3 get hit the hardest")', () => {
    for (const { key, films, wall } of shipped) {
      if (films.every(isBlank)) continue;
      const area = (b: Berth): number => b.w * b.h, wide = wall.filter((b) => !b.tall), mean = wide.reduce((t, b) => t + area(b), 0) / wide.length;
      const of = (r: string): number[] => wide.filter((b) => (films.find((f) => f.slug === b.slug) as { aspect: string }).aspect === r).map((b) => area(b) / mean);
      const four = of('4:3');
      expect(four.length, key).toBeGreaterThan(0);
      expect(Math.min(...four), `${key}: the smallest`).toBeGreaterThan(0.68);
      // (its share if every pane were one height, as they stood until 2026-12-29: 0.62 to 0.75 of the others', by the wall)
      const shape = wide.map((b) => b.w / b.h), level = (4 / 3) / (shape.reduce((t, x) => t + x, 0) / shape.length);
      expect(four.reduce((t, x) => t + x, 0) / four.length, `${key}: on the average`).toBeGreaterThan(Math.max(0.76, 1.06 * level));
    }
  });
  it('the featured stand inside: in the rows at the middle, and in from the ends of theirs', () => {
    for (const { key, films, wall } of shipped) {
      const large = new Set(films.filter((f) => f.tileSize === 'large').map((f) => f.slug)), rows = rowsOf(wall), n = rows.map((r) => r.filter((b) => large.has(b.slug)).length);
      const most = Math.max(...n), at = n.indexOf(most);
      if (rows.length > 3) expect(at > 0 && at < rows.length - 1, `${key}: ${n}`).toBe(true);
      for (const r of rows) { const plain = r.filter((b) => !large.has(b.slug)); if (plain.length > 1 && plain.length < r.length) expect(large.has(r[0].slug) || large.has(r.at(-1)!.slug)).toBe(false); }
    }
  });
  it('a vertical film stands two rows high at the right end, never cut (the owner\'s rule for vertical footage)', () => {
    for (const items of [made(8), made(14, 2), made(21)]) {
      const wall = wallPlan(items), rows = rowsOf(wall), talls = wall.filter((b) => b.tall);
      expect(talls.map((b) => b.slug)).toEqual(items.filter((it) => it.ratio < 1).map((it) => it.slug));
      for (const b of talls) {
        expect(b.w / b.h).toBeCloseTo(cardSize(9 / 16, true).cw / cardSize(9 / 16, true).ch, 6);
        expect(back(b)).toBeCloseTo(back(rows[b.row][0]), 6); expect(front(b)).toBeCloseTo(front(rows[b.row + 1][0]), 6);
        expect(left(b)).toBeGreaterThan(right(rows[0].at(-1)!));
      }
    }
    const only = wallPlan([{ slug: 'a', ratio: 9 / 16, large: false }, { slug: 'b', ratio: 4 / 5, large: true }]); // (a category of nothing else)
    expect(only.every((b) => b.tall && b.h > 0)).toBe(true);
  });
  it('AI: DEATHMAN still stands in front of JAECOO J5, where the owner asked for it (2026-11-24), GALAXY and HANOI PREMIUM side by side', () => {
    const at = new Map(shipped.find((s) => s.key === 'machine')!.wall.map((b) => [b.slug, b])), d = at.get('deathman')!, j = at.get('jaecoo-j5')!;
    expect(d.row).toBe(j.row + 1);
    expect(Math.min(right(d), right(j)) - Math.max(left(d), left(j))).toBeGreaterThan(0.8 * d.w);
    const [g, h] = ['galaxy-z-fold-8-ultra', 'hanoi-premium'].map((s) => at.get(s)!);
    expect([g.tall, h.tall, g.row === h.row]).toEqual([true, true, true]);
    expect(left(h) - right(g)).toBeCloseTo(AIR, 6);
  });
  it('a film with a held place counts as a 16:9 one', () => {
    expect(floorLayout([{ blank: true, gap: false, slug: 'blank-1', category: 'human', tileSize: 'normal' } as never])[0]).toMatchObject({ slug: 'blank-1', tall: false });
  });
});

// (owner, 2026-12-29, of a row that ran into the lake: "Pull this row of panes back a bit so it would not eat into the sea
// patch"; then: "about the distance between the pane to the patch of land: I want it to still be connected to each
// other, not clearly divided")
describe('the sea patch lies against the wall as one more tile', () => {
  it.each(CHANNELS.map(({ key }) => key))('%s: the panes\' own seam between them, and no pane on the water', (key) => {
    const { panes, carpet } = chapterFloor(key), sea = slabBox(carpet), w = carpet.wall!;
    expect(w.v0 - sea.v1, 'the seam').toBeCloseTo(AIR, 6);
    expect((Math.min(w.u1, sea.u1) - Math.max(w.u0, sea.u0)) / (w.u1 - w.u0), 'the part of the wall\'s edge it lies along').toBeGreaterThan(0.3);
    for (const p of panes) expect(p.v0, 'every pane is in front of the water').toBeGreaterThanOrEqual(sea.v1 + AIR - 1e-6);
  });
  it('a good part of it shows at the opening, on a computer and a tablet', () => {
    for (const { key } of CHANNELS) for (const [w, h, fine] of [[1920, 950, true], [2560, 1300, true], [1440, 790, true], [1366, 939, false]] as const) {
      const f = chapterFloor(key), { scale: s } = opened(f, w, h, fine), sea = slabBox(f.carpet), at = toWorld(sea.u0, sea.v1);
      expect((w / 2 - (at.x * s)) / w, `${key} ${w}: from its near corner to the screen's edge`).toBeGreaterThan(0.1);
    }
  });
});

describe('films are larger than they were, a 4:3 one by a quarter at the least (measured on the wall before: a 16:9 pane 800 units wide)', () => {
  // the opening scales of the wall before, on the same windows
  const WAS: Record<string, Record<ChannelKey | string, number>> = {
    '1440 x 790': { editor: 0.292, human: 0.256, machine: 0.41 }, '1920 x 950': { editor: 0.399, human: 0.323, machine: 0.5 }, '2560 x 1300': { editor: 0.5, human: 0.471, machine: 0.5 },
  };
  it.each(Object.keys(WAS))('on a computer, %s', (size) => {
    const [w, h] = size.split(' x ').map(Number), shares: number[] = [];
    for (const { key, films, wall } of shipped) {
      if (!(key in WAS[size])) continue; // (a category there was not then)
      const s = opened(chapterFloor(key), w, h, true).scale;
      for (const b of wall) {
        const it = films.find((f) => f.slug === b.slug)!, { cw, ch } = cardSize(aspectRatio((it as Project).aspect), b.tall), was = cw * ch * 4 * WAS[size][key] ** 2;
        shares.push((b.w * b.h * s * s) / was);
        expect(shares.at(-1), `${key} ${b.slug}`).toBeGreaterThan((it as Project).aspect === '4:3' ? 1.25 : 0.95);
      }
    }
    expect(shares.reduce((t, x) => t + x, 0) / shares.length, 'on the average').toBeGreaterThan(1.2);
  });
});

// (owner, 2026-12-31, a picture of the AI wall with a black slab in it: "AI's work section got an error here. FIX")
describe('the dark plate under the films lies under films, and nowhere else', () => {
  const item = (slug: string, ratio: number, large = false): WallItem => ({ slug, ratio, large });
  const walls: [string, Berth[]][] = [
    ...shipped.map(({ key, wall }): [string, Berth[]] => [key, wall]),
    ['two tall ones beside two of four rows', wallPlan([...Array.from({ length: 11 }, (_, i) => item(`w${i}`, i % 3 ? 16 / 9 : 2.39, i % 4 === 0)), item('t1', 9 / 16), item('t2', 4 / 5)])],
    ['one row and a tall one', wallPlan([item('a', 16 / 9), item('t', 9 / 16)])], ['a tall one alone', wallPlan([item('t', 9 / 16)])], ['one film', wallPlan([item('a', 16 / 9)])],
  ];
  it.each(walls)('%s', (_, wall) => {
    const sheets = wallSheets(wall), box = wallBox(wall), N = 60;
    const held = (u: number, v: number, by: number): boolean => wall.some((b) => Math.abs(u - b.u) <= b.w / 2 + by && Math.abs(v - b.v) <= b.h / 2 + by);
    for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++) {
      const u = box.u0 + ((box.u1 - box.u0) * i) / N, v = box.v0 + ((box.v1 - box.v0) * j) / N, dark = sheets.some((s) => u >= s.u0 - 1e-6 && u <= s.u1 + 1e-6 && v >= s.v0 - 1e-6 && v <= s.v1 + 1e-6);
      if (held(u, v, 0)) expect(dark, 'under every film').toBe(true);
      if (dark) expect(held(u, v, AIR), 'only under films and the air between them').toBe(true);
    }
  });
  it('is the whole wall where every row runs to its end, and stops short in AI, whose wall has a tall film beside two of its three rows', () => {
    for (const { key, wall } of shipped) { const tall = wall.some((b) => b.tall), sheets = wallSheets(wall); if (tall) expect(sheets.length, key).toBeGreaterThan(1); else { expect(sheets.length, key).toBe(1); const box = wallBox(wall); for (const k of ['u0', 'u1', 'v0', 'v1'] as const) expect(sheets[0][k], `${key} ${k}`).toBeCloseTo(box[k], 6); } }
    expect(shipped.some(({ key, wall }) => key === 'machine' && wall.some((b) => b.tall))).toBe(true);
  });
});
