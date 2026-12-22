import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { aspectRatio, parseFloor, parseJson } from '../src/lib/content';
import { channelProjects } from '../src/works/channels';
import { floorLayout, layoutProjects, packRows, paneBand, Placed, rowsOf } from '../src/works/layout';

const W169 = 400;
const W43 = 300;
const SEAM = 8;
const STEP = 408;

describe('packRows — the lego pass', () => {
  it('uniform widths reproduce the classic lattice spacing', () => {
    const placed: Placed[] = [
      { slug: 'a', col: 0, row: 0, span: 1 },
      { slug: 'b', col: 1, row: 0, span: 1 },
      { slug: 'c', col: 2, row: 0, span: 1 },
    ];
    const u = packRows(placed, () => W169, SEAM, STEP);
    expect(u.get('b')! - u.get('a')!).toBe(STEP);
    expect(u.get('c')! - u.get('b')!).toBe(STEP);
  });

  it('a 4:3 pane pulls every later neighbor in its row tight against it', () => {
    const placed: Placed[] = [
      { slug: 'a', col: 0, row: 0, span: 1 },
      { slug: 'fish', col: 1, row: 0, span: 1 },
      { slug: 'c', col: 2, row: 0, span: 1 },
    ];
    const u = packRows(placed, (p) => (p.slug === 'fish' ? W43 : W169), SEAM, STEP);
    expect(u.get('fish')! - u.get('a')!).toBe(W169 / 2 + SEAM + W43 / 2);
    expect(u.get('c')! - u.get('fish')!).toBe(W43 / 2 + SEAM + W169 / 2);
  });

  it('a 2-row 4:3 large advances both its rows together — later tiles align, no overlap', () => {
    const placed: Placed[] = [
      { slug: 'L', col: 0, row: 0, span: 2 },
      { slug: 'r0', col: 2, row: 0, span: 1 },
      { slug: 'r1', col: 2, row: 1, span: 1 },
    ];
    const u = packRows(placed, (p) => (p.slug === 'L' ? W43 : W169), SEAM, STEP);
    const lW = W43 * 2 + SEAM;
    expect(u.get('r0')! - u.get('L')!).toBe(lW / 2 + SEAM + W169 / 2);
    expect(u.get('r1')).toBe(u.get('r0'));
  });

  it('a row of equal 2×2 panes steps by two cells and a seam, whatever the widths', () => {
    const placed: Placed[] = [
      { slug: 'a', col: 0, row: 0, span: 2 },
      { slug: 'scope', col: 2, row: 0, span: 2 },
      { slug: 'c', col: 4, row: 0, span: 2 },
    ];
    const W239 = 538;
    const u = packRows(placed, (p) => (p.slug === 'scope' ? W239 : W169), SEAM, STEP);
    expect(u.get('scope')! - u.get('a')!).toBe((W169 * 2 + SEAM) / 2 + SEAM + (W239 * 2 + SEAM) / 2);
  });
});

const item = (slug: string, tileSize: 'normal' | 'large' = 'normal', position: { col: number; row: number } | null = null) =>
  ({ slug, tileSize, position });

const cellsOf = (p: Placed): string[] => {
  const out: string[] = [];
  for (let dc = 0; dc < p.span; dc++)
    for (let dr = 0; dr < rowsOf(p); dr++) out.push(`${p.col + dc},${p.row + dr}`);
  return out;
};

const noOverlaps = (placed: Placed[], tag = '') => {
  const cells = new Set<string>();
  for (const p of placed) {
    for (const k of cellsOf(p)) {
      expect(cells.has(k), `overlap at ${k} ${tag}`).toBe(false);
      cells.add(k);
    }
  }
  return cells;
};

/** A chapter as it ships: twenty panes, six featured, in json order. */
const chapter = () => [
  item('f0', 'large'), item('f1', 'large'), item('f2', 'large'),
  ...Array.from({ length: 5 }, (_, i) => item(`a${i}`)),
  item('f3', 'large'),
  ...Array.from({ length: 4 }, (_, i) => item(`b${i}`)),
  item('f4', 'large'), item('f5', 'large'),
  ...Array.from({ length: 5 }, (_, i) => item(`c${i}`)),
];

// (owner 2026-09-26: "all panes outside the FEATURED must have the similar sizes as their FEATURED counterparts")
describe('layoutProjects (a carpet of equal panes)', () => {
  it('is deterministic', () => {
    expect(layoutProjects(chapter())).toEqual(layoutProjects(chapter()));
  });

  it('lays every pane as a 2×2 block — the featured size — featured or not', () => {
    const placed = layoutProjects(chapter());
    expect(placed).toHaveLength(20);
    for (const p of placed) expect(p.span, p.slug).toBe(2);
  });

  it('never overlaps panes', () => {
    noOverlaps(layoutProjects(chapter()));
  });

  it('lays a shipped chapter (20 panes, 6 featured) as a clean 5 × 4 block: the featured 3 × 2, ringed by the rest', () => {
    const placed = layoutProjects(chapter());
    const slotC = (p: Placed) => p.col / 2;
    const slotR = (p: Placed) => p.row / 2;
    const cs = placed.map(slotC), rs = placed.map(slotR);
    const [minC, maxC, minR, maxR] = [Math.min(...cs), Math.max(...cs), Math.min(...rs), Math.max(...rs)];
    expect([maxC - minC + 1, maxR - minR + 1]).toEqual([5, 4]); // 20 slots, 20 panes: no ragged row
    for (const p of placed) {
      const ring = slotC(p) === minC || slotC(p) === maxC || slotR(p) === minR || slotR(p) === maxR;
      expect(ring, `${p.slug}: featured inside, the rest on the ring`).toBe(!p.slug.startsWith('f'));
    }
  });

  it('packs a contiguous carpet — every pane shares an edge with another', () => {
    const placed = layoutProjects([item('big', 'large'), ...Array.from({ length: 25 }, (_, i) => item(`p${i}`))]);
    const all = new Set(placed.flatMap(cellsOf));
    for (const p of placed) {
      const own = new Set(cellsOf(p));
      const touches = cellsOf(p).some((k) => {
        const [c, r] = k.split(',').map(Number);
        return [`${c + 1},${r}`, `${c - 1},${r}`, `${c},${r + 1}`, `${c},${r - 1}`].some(
          (n) => all.has(n) && !own.has(n),
        );
      });
      expect(touches, `${p.slug} is disconnected from the carpet`).toBe(true);
    }
  });

  it('leaves no holes in any band row — panes butt two cells apart', () => {
    const placed = layoutProjects(chapter());
    const rows = new Map<number, number[]>();
    for (const p of placed) {
      if (!rows.has(p.row)) rows.set(p.row, []);
      rows.get(p.row)!.push(p.col);
    }
    for (const cols of rows.values()) {
      cols.sort((a, b) => a - b);
      for (let i = 1; i < cols.length; i++) expect(cols[i] - cols[i - 1]).toBe(2);
    }
    // and the band rows themselves stack two cells apart
    const rs = [...rows.keys()].sort((a, b) => a - b);
    for (let i = 1; i < rs.length; i++) expect(rs[i] - rs[i - 1]).toBe(2);
  });

  it('gathers the featured into one solid cluster at the heart, on the camera\'s opening view', () => {
    // stream order must not matter: regular panes arriving first cannot squat the centre
    const placed = layoutProjects([
      ...Array.from({ length: 10 }, (_, i) => item(`s${i}`)),
      ...Array.from({ length: 6 }, (_, i) => item(`big${i}`, 'large')),
      ...Array.from({ length: 4 }, (_, i) => item(`t${i}`)),
    ]);
    const bigs = placed.filter((p) => p.slug.startsWith('big'));
    const cells = bigs.flatMap(cellsOf).map((k) => k.split(',').map(Number));
    const minC = Math.min(...cells.map(([c]) => c));
    const maxC = Math.max(...cells.map(([c]) => c));
    const minR = Math.min(...cells.map(([, r]) => r));
    const maxR = Math.max(...cells.map(([, r]) => r));
    // one solid block: the bounding box is exactly filled by the six (3 × 2 panes)
    expect((maxC - minC + 1) * (maxR - minR + 1)).toBe(24);
    expect(new Set(cells.map((c) => c.join(','))).size).toBe(24);
    // centred on the world origin, where the camera opens (cell centres sit on integers)
    expect(Math.abs((minC + maxC) / 2)).toBeLessThanOrEqual(0.5);
    expect(Math.abs((minR + maxR) / 2)).toBeLessThanOrEqual(0.5);
  });

  it('grows organically — future films can be appended at any scale, no cap', () => {
    for (const [smalls, larges] of [[10, 3], [14, 6], [23, 3], [34, 6], [54, 6], [92, 8], [200, 12], [7, 0]] as const) {
      const items = [
        ...Array.from({ length: smalls }, (_, i) => item(`s${i}`)),
        ...Array.from({ length: larges }, (_, i) => item(`big${i}`, 'large')),
      ];
      const placed = layoutProjects(items);
      const tag = `(${smalls}+${larges})`;
      expect(placed, `${tag}: every film placed`).toHaveLength(items.length);
      expect(new Set(placed.map((p) => p.slug)).size, `${tag}: each once`).toBe(items.length);
      noOverlaps(placed, tag);
      for (const p of placed) expect(p.span).toBe(2);

      // a bounded landscape band — growth adds rows; the width stays between a
      // square and a wide 2.2:1 (in panes), and the band leaves less than a row empty
      const n = items.length;
      const clusterCols = Math.ceil(Math.sqrt(larges));
      const colsUsed = placed.map((p) => p.col);
      const rowsUsed = placed.map((p) => p.row);
      const width = (Math.max(...colsUsed) - Math.min(...colsUsed)) / 2 + 1;
      const height = (Math.max(...rowsUsed) - Math.min(...rowsUsed)) / 2 + 1;
      expect(width, `${tag}: band width`).toBeLessThanOrEqual(Math.max(2, clusterCols, Math.round(Math.sqrt(n * 2.2))));
      expect(width, `${tag}: landscape`).toBeGreaterThanOrEqual(height);
      expect(width * height - n, `${tag}: empty slots`).toBeLessThan(width);

      // the featured stay inside their centred cluster envelope
      if (larges) {
        const bigs = placed.filter((p) => p.slug.startsWith('big'));
        const bw = (Math.max(...bigs.map((p) => p.col)) - Math.min(...bigs.map((p) => p.col))) / 2 + 1;
        const bh = (Math.max(...bigs.map((p) => p.row)) - Math.min(...bigs.map((p) => p.row))) / 2 + 1;
        expect(bw, `${tag}: cluster width`).toBeLessThanOrEqual(clusterCols);
        expect(bh, `${tag}: cluster height`).toBeLessThanOrEqual(Math.ceil(larges / clusterCols));
      }
    }
  });

  it('honors explicit pins in pane slots and keeps every other pane clear of them', () => {
    const placed = layoutProjects([
      item('pin-a', 'normal', { col: 0, row: 0 }),
      item('auto-1'),
      item('pin-b', 'normal', { col: 1, row: 0 }),
      item('auto-2'),
    ]);
    const [a, , b] = placed;
    expect(a.slug).toBe('pin-a');
    expect(b.slug).toBe('pin-b');
    // neighbouring slots on the band: the same band row, one pane (two cells) apart
    expect(b.row).toBe(a.row);
    expect(b.col - a.col).toBe(2);
    noOverlaps(placed);
  });

  // (a pin's slot is counted from the middle of its chapter's band: c0 = -floor(cols / 2), r0 = -floor(rows / 2). The
  //  guide's own example once sent a pane two slots past CH·01's right edge, leaving a middle row of six; review
  //  2026-12-09)
  // (a pin counts on the AI floor only since the four categories, 2026-12-23: the guide's example moved from CH·01's
  //  band to the AI floor's, where HANOI PREMIUM carries that very pin)
  it("the owner's guide's example pin lands where the guide says, on today's AI floor", () => {
    const guide = readFileSync('HOW-TO-EDIT.md', 'utf8').replace(/\r\n/g, '\n');
    const row = guide.split('\n').find((l) => l.startsWith('| position |'))!;
    expect(row).toMatch(/middle/);
    expect(row).toMatch(/4th pane of the top row/);
    expect(row).toMatch(/columns -1 to 2 and rows -1 to 1/);
    const ex = /`(\{ "col": -?\d+, "row": -?\d+ \})`/.exec(row);
    expect(ex, 'the row gives an example pin').not.toBeNull();
    const pin = JSON.parse(ex![1]) as { col: number; row: number };
    const ai = channelProjects(parseFloor(parseJson(readFileSync('public/content/projects.json', 'utf8'), 'projects.json')), 'machine');
    const target = ai.find((it) => it.position?.col === pin.col && it.position.row === pin.row)!.slug;
    const placed = floorLayout(ai, 'machine');
    const top = Math.min(...placed.map((p) => p.row));
    const topRow = placed.filter((p) => p.row === top).sort((a, b) => a.col - b.col);
    expect(topRow.map((p) => p.slug).indexOf(target), `${target} pinned at ${ex![1]}`).toBe(3);
    expect(topRow).toHaveLength(4);
    // the columns and rows the guide names: the pinned pane's slot is the ruler
    const at = placed.find((p) => p.slug === target)!;
    const slots = placed.map((p) => [pin.col + (p.col - at.col) / 2, pin.row + (p.row - at.row) / 2]);
    expect([Math.min(...slots.map((s) => s[0])), Math.max(...slots.map((s) => s[0]))]).toEqual([-1, 2]);
    expect([Math.min(...slots.map((s) => s[1])), Math.max(...slots.map((s) => s[1]))]).toEqual([-1, 1]);
    noOverlaps(placed);
  });

  // (DEATHMAN is pinned under JAECOO J5 on the AI floor and stands on all four since 2026-12-23: the same slot is
  //  another place on another band)
  it('a pin moves its film on the AI floor and on no other', () => {
    const floor = parseFloor(parseJson(readFileSync('public/content/projects.json', 'utf8'), 'projects.json'));
    const bare = floor.map((it) => ({ ...it, position: null }));
    expect(floor.find((it) => it.slug === 'deathman')!.position).not.toBeNull();
    for (const key of ['human', 'editor', 'filmmaker'] as const)
      expect(floorLayout(channelProjects(floor, key), key), key).toEqual(floorLayout(channelProjects(bare, key), key));
    expect(floorLayout(channelProjects(floor, 'machine'), 'machine')).not.toEqual(floorLayout(channelProjects(bare, 'machine'), 'machine'));
    expect(readFileSync('src/works/world.ts', 'utf8')).toContain('const placed = floorLayout(stream, chapter);');
  });

  it('paneBand alternates row by row, so the flights keep their rhythm on even lattice rows', () => {
    const placed = layoutProjects(chapter());
    const bands = [...new Set(placed.map(paneBand))].sort((x, y) => x - y);
    for (let i = 1; i < bands.length; i++) expect(bands[i] - bands[i - 1]).toBe(1);
    expect(paneBand({ slug: 'x', col: 0, row: 3, span: 1 })).toBe(3); // a 1×1 is its own band
  });
});

// (owner 2026-09-28: "The verticle pane must be bigger and larger, as they are allowed to run irregular sizing")
describe('a tall pane: a vertical film stands two pane rows high', () => {
  const tall = (slug: string, tileSize: 'normal' | 'large' = 'large') => ({ slug, tileSize, position: null, tall: true });
  const slots = (placed: Placed[]) => {
    const c0 = Math.min(...placed.map((p) => p.col));
    const r0 = Math.min(...placed.map((p) => p.row));
    return Object.fromEntries(placed.map((p) => [p.slug, [(p.col - c0) / 2, (p.row - r0) / 2]]));
  };

  it('covers twice its lattice rows', () => {
    expect(rowsOf({ span: 2 })).toBe(2);
    expect(rowsOf({ span: 2, tall: true })).toBe(4);
    expect(rowsOf({ span: 1 })).toBe(1);
  });

  it("CH·02's five: the four landscape featured 2 × 2, the tall one standing both rows at their right", () => {
    const placed = layoutProjects([item('katara', 'large'), item('father', 'large'), item('onsen', 'large'), item('jaecoo', 'large'), tall('galaxy')]);
    expect(slots(placed)).toEqual({ katara: [0, 0], father: [1, 0], galaxy: [2, 0], onsen: [0, 1], jaecoo: [1, 1] });
    expect(placed.find((p) => p.slug === 'galaxy')!.tall).toBe(true);
    expect(placed.filter((p) => p.tall)).toHaveLength(1); // a landscape pane never carries it
    noOverlaps(placed);
  });

  it('a regular tall pane takes the first column with two free slots stacked', () => {
    const placed = layoutProjects([item('a'), item('b'), item('c'), tall('v', 'normal'), item('d'), item('e'), item('f')]);
    expect(slots(placed)).toEqual({ a: [0, 0], b: [1, 0], c: [2, 0], v: [3, 0], d: [0, 1], e: [1, 1], f: [2, 1] });
    noOverlaps(placed);
  });

  // (owner 2026-12-17: "A: 4:5 whole") a 4:5 film is tall like a 9:16 one, by its ratio: a featured 9:16 and a regular
  // 4:5 stand side by side, each two slots high, nothing overlapping; the 4:5 card is 366 wide (two rows of 458), so its
  // doubled width (740) is less than a 16:9 pane's (808) and its column packs as tight as the 9:16 one's
  it('a 4:5 film stands tall by its ratio, beside a 9:16 one, nothing overlapping', () => {
    expect(aspectRatio('4:5') < 1).toBe(true);
    const placed = layoutProjects([item('katara', 'large'), item('father', 'large'), item('onsen', 'large'), item('jaecoo', 'large'), tall('galaxy'), item('deathman'), item('anessa'), tall('hanoi', 'normal')]);
    expect(placed.filter((p) => p.tall).map((p) => p.slug).sort()).toEqual(['galaxy', 'hanoi']);
    noOverlaps(placed);
    const W45 = 366, W916 = 258;
    const u = packRows(placed, (p) => (p.slug === 'hanoi' ? W45 : p.slug === 'galaxy' ? W916 : W169), SEAM, STEP);
    const half = (p: Placed) => ((p.slug === 'hanoi' ? W45 : p.slug === 'galaxy' ? W916 : W169) * 2 + SEAM) / 2;
    for (const a of placed) for (const b of placed) {
      if (a === b) continue;
      const rowsA = new Set(Array.from({ length: rowsOf(a) }, (_, k) => a.row + k));
      if (!Array.from({ length: rowsOf(b) }, (_, k) => b.row + k).some((r) => rowsA.has(r))) continue;
      expect(Math.abs(u.get(a.slug)! - u.get(b.slug)!), `${a.slug} and ${b.slug}`).toBeGreaterThanOrEqual(half(a) + half(b) + SEAM - 1e-9);
    }
  });

  it('the lego pass advances all four lattice rows of a tall pane together', () => {
    const placed: Placed[] = [
      { slug: 'a', col: 0, row: 0, span: 2 },
      { slug: 'b', col: 0, row: 2, span: 2 },
      { slug: 'v', col: 2, row: 0, span: 2, tall: true },
      { slug: 'c', col: 4, row: 0, span: 2 },
      { slug: 'd', col: 4, row: 2, span: 2 },
    ];
    const W916 = 258; // the tall card's width: 458 units high at 9:16
    const u = packRows(placed, (p) => (p.slug === 'v' ? W916 : W169), SEAM, STEP);
    expect(u.get('c')).toBe(u.get('d'));
    expect(u.get('c')! - u.get('v')!).toBe((W916 * 2 + SEAM) / 2 + SEAM + (W169 * 2 + SEAM) / 2);
  });
});
