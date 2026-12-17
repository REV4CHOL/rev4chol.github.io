import { describe, expect, it } from 'vitest';
import { hashSlug, STILL_EXTS, stillSlotRatio, stillSlotUrls, WIDE_STILL, wallRhythm, wallRows, wideStills } from '../src/project/dossier';

describe('stills auto-discovery contract', () => {
  it('probes every format per slot, jpg first, gif included', () => {
    expect([...STILL_EXTS]).toEqual(['jpg', 'jpeg', 'png', 'webp', 'gif']);
    expect(stillSlotUrls('neon-dream', 1)).toEqual([
      '/content/projects/neon-dream/stills/01.jpg',
      '/content/projects/neon-dream/stills/01.jpeg',
      '/content/projects/neon-dream/stills/01.png',
      '/content/projects/neon-dream/stills/01.webp',
      '/content/projects/neon-dream/stills/01.gif',
    ]);
    expect(stillSlotUrls('x', 12)[0]).toBe('/content/projects/x/stills/12.jpg');
  });
});

describe('slug hashing', () => {
  it('is deterministic — the same film always seeds the same dossier', () => {
    expect(hashSlug('neon-dream')).toBe(hashSlug('neon-dream'));
    expect(hashSlug('neon-dream')).not.toBe(hashSlug('static-hymn'));
  });
});

describe('footage-wall rhythm', () => {
  it('follows pair, pair, full — the 2-2-1 breathing cycle', () => {
    expect(wallRhythm(5)).toEqual(['pair', 'pair', 'full']);
    expect(wallRhythm(10)).toEqual(['pair', 'pair', 'full', 'pair', 'pair', 'full']);
    expect(wallRhythm(30)).toEqual(Array(6).fill(['pair', 'pair', 'full']).flat());
  });

  it('promotes a lone leftover still to a full-bleed row', () => {
    expect(wallRhythm(1)).toEqual(['full']);
    expect(wallRhythm(3)).toEqual(['pair', 'full']);
    expect(wallRhythm(7)).toEqual(['pair', 'pair', 'full', 'pair']);
    expect(wallRhythm(6)).toEqual(['pair', 'pair', 'full', 'full']);
  });

  it('consumes exactly n stills for any count', () => {
    for (let n = 0; n <= 32; n++) {
      const rows = wallRhythm(n);
      const used = rows.reduce((s, r) => s + (r === 'pair' ? 2 : 1), 0);
      expect(used).toBe(n);
    }
    expect(wallRhythm(0)).toEqual([]);
  });
});

// (owner, 2026-11-24, DEATHMAN: "Notice the main.jpg, they are meant to be place in big pictures for the stills": the
//  2-2-1 rhythm gives 18 stills four full rows, and the film has five main pictures. A film may name the stills that
//  take a full row; the others pair up in order between them.)
describe("a film's own big stills", () => {
  it('a film that names none keeps the 2-2-1 rhythm', () => {
    for (const n of [0, 1, 5, 7, 18, 30]) expect(wallRows(n, [])).toEqual(wallRhythm(n));
    expect(wallRows(18)).toEqual(wallRhythm(18));
  });

  it('each named still takes a full row; the others pair up in order between them', () => {
    expect(wallRows(18, [1, 6, 9, 12, 15, 18])).toEqual(
      ['full', 'pair', 'pair', 'full', 'pair', 'full', 'pair', 'full', 'pair', 'full', 'pair', 'full'],
    );
    expect(wallRows(5, [3])).toEqual(['pair', 'full', 'pair']);
  });

  it('a still left alone before a named one, or at the end, takes a full row too', () => {
    expect(wallRows(4, [3])).toEqual(['pair', 'full', 'full']);
    expect(wallRows(4, [2])).toEqual(['full', 'full', 'pair']);
  });

  it('every still is placed once, whatever is named (numbers outside the wall are ignored)', () => {
    for (const big of [[1], [2, 3], [0, 99], [18], [1, 2, 3, 4]]) {
      for (let n = 0; n <= 20; n++) {
        const rows = wallRows(n, big);
        expect(rows.reduce((s, k) => s + (k === 'pair' ? 2 : 1), 0)).toBe(n);
      }
    }
  });
});


// A STILL WIDER THAN ITS FILM STANDS WHOLE ON A ROW OF ITS OWN (owner, 2026-12-17, of a 4:3 film with twenty 4:3 stills
// and three wide scope stills of about 1600 x 670; of the ways shown they chose "Whole, own row"): such a still is never
// cropped to the film's shape; it takes a full-width row by itself, in its own shape, and the other stills keep the
// usual rhythm.
describe('a still wider than its film', () => {
  const FOUR_THREE = 4 / 3;

  it('is one whose own shape is more than WIDE_STILL (1.15) times the film\'s: a scope frame in a 4:3 film is; the films of today have none', () => {
    expect(WIDE_STILL).toBe(1.15);
    // (1600 x 670 is 2.39:1, 1.79 times 4:3; the films of today: a 4:3 film's 4:3 stills, PHILIA's 1600 x 844 in a 16:9
    //  film, 1.066 times, the nearest of every still on file; a scope film's 1600 x 668)
    expect(wideStills([[1600, 1200], [1600, 670], [1600, 1200]], FOUR_THREE)).toEqual([2]);
    expect(wideStills([[1600, 844], [1600, 900]], 16 / 9)).toEqual([]);
    expect(wideStills([[1600, 668], [1600, 670]], 2.39)).toEqual([]);
    expect(wideStills([[900, 1600]], 9 / 16)).toEqual([]);
    expect(wideStills([[1280, 1600]], 4 / 5)).toEqual([]); // (a 4:5 film's own stills, owner 2026-12-17)
    // (just under the line is not wide, 1.13 times; just past it is, 1.154 times)
    expect(wideStills([[1600, 1060]], FOUR_THREE)).toEqual([]);
    expect(wideStills([[1600, 1040]], FOUR_THREE)).toEqual([1]);
  });

  it('a still whose size is not known behaves as today: never wide', () => {
    expect(wideStills([null, [1600, 670], null], FOUR_THREE)).toEqual([2]);
    expect(wideStills([null, null], FOUR_THREE)).toEqual([]);
  });

  it("its slot takes the still's own shape; every other slot keeps the film's (null)", () => {
    expect(stillSlotRatio([1600, 670], FOUR_THREE)).toBeCloseTo(1600 / 670, 6);
    expect(stillSlotRatio([1600, 1200], FOUR_THREE)).toBeNull();
    expect(stillSlotRatio([1600, 844], 16 / 9)).toBeNull();
    expect(stillSlotRatio(null, FOUR_THREE)).toBeNull();
  });

  it('always takes a full row; a pair never holds one', () => {
    const plan = (n: number, wide: number[], big: number[] = []) => {
      const rows = wallRows(n, big, wide);
      let at = 1;
      return rows.map((k) => { const r: [string, number[]] = [k, k === 'pair' ? [at, at + 1] : [at]]; at += k === 'pair' ? 2 : 1; return r; });
    };
    for (const wide of [[1], [3], [5], [2, 3], [7, 13, 21], [23], [1, 2, 3]]) {
      for (const n of [5, 8, 13, 23]) {
        const rows = plan(n, wide);
        expect(rows.reduce((s, [, ns]) => s + ns.length, 0), `${n} ${wide}`).toBe(n);
        for (const [kind, ns] of rows) {
          if (kind === 'pair') expect(ns.some((x) => wide.includes(x)), `${n} ${wide}: pair ${ns}`).toBe(false);
          if (ns.some((x) => wide.includes(x))) expect(kind).toBe('full');
        }
      }
    }
  });

  it('the others keep the 2-2-1 rhythm, which starts again after a wide row; one left alone before a wide still takes a full row', () => {
    // (no wide still: exactly today's rhythm)
    for (const n of [0, 1, 5, 7, 18, 30]) expect(wallRows(n, [], [])).toEqual(wallRhythm(n));
    // (THE GARDEN's shape: 23 stills, three of them wide; here 7, 14 and 23)
    expect(wallRows(23, [], [7, 14, 23])).toEqual([
      'pair', 'pair', 'full', 'full', // 1-2, 3-4, 5, 6 (alone before the wide 7)
      'full', // 7 wide
      'pair', 'pair', 'full', // 8-9, 10-11, 12
      'full', // 13 (alone before the wide 14)
      'full', // 14 wide
      'pair', 'pair', 'full', 'pair', // 15-16, 17-18, 19, 20-21
      'full', // 22 alone at the end of its run
      'full', // 23 wide
    ]);
    expect(wallRows(5, [], [3])).toEqual(['pair', 'full', 'pair']);
    expect(wallRows(6, [], [1])).toEqual(['full', 'pair', 'pair', 'full']);
  });

  it("a film's own big stills are still honoured beside its wide ones", () => {
    expect(wallRows(18, [1, 6, 9, 12, 15, 18], [])).toEqual(wallRows(18, [1, 6, 9, 12, 15, 18]));
    expect(wallRows(8, [1], [5])).toEqual(['full', 'pair', 'full', 'full', 'pair', 'full']);
    // (a still both named big and wide takes one full row)
    expect(wallRows(5, [3], [3])).toEqual(['pair', 'full', 'pair']);
  });
});
