import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { BELT } from '../src/about/film/life/pieces';
import { acrossSign, DISPLAY, fitted, MICRO, namePlace, pack, paintedWords, roomsOf, SIGN, SKILL_ROOMS, type Tile, WIDEST, wordsOf } from '../src/about/film/painted';
import { BIO_AT, filmWords } from '../src/about/film/words';
import { FILM_MOST, parseAbout, parseJson, parseSite } from '../src/lib/content';

// EVERY WORD OF THE FILM IS THE OWNER'S TO CHANGE (2026-12-30: "ensure this entire animation has editable text in our files"):
// about.json and site.json hold them all, a word too long is refused by name or made smaller, and each skill finds a room.
const read = (f: string) => readFileSync(f, 'utf8').replace(/\r\n/g, '\n');
const raw = () => parseJson(read('public/content/about/about.json'), 'about.json') as Record<string, unknown>;
const about = parseAbout(raw()), site = parseSite(parseJson(read('public/content/site.json'), 'site.json'));
const film = (f: unknown) => () => parseAbout({ ...raw(), film: f });

describe("about.json's film", () => {
  it('holds the words only the film has, as they stand today', () => {
    expect(about.film).toEqual({ banks: { creative: 'CREATIVE', technical: 'TECHNICAL' }, signal: ['INITIATE', 'CONTACT?'], cue: 'CLICK TO TRAVEL', tap: 'TAP TO TRAVEL', next: 'NEXT', back: 'BACK' });
  });
  it('may be left out, whole or field by field: the words are then the same', () => {
    expect(parseAbout({}).film).toEqual(about.film);
    expect(film({})().film).toEqual(about.film);
    expect(film({ banks: { creative: 'Direction' } })().film).toEqual({ ...about.film, banks: { creative: 'Direction', technical: 'TECHNICAL' } });
  });
  it('refuses what does not fit its place, naming the field', () => {
    for (const [f, name] of [
      [[], '"film" must be an object'], [{ banks: 'x' }, '"film.banks"'], [{ banks: { creative: 'A'.repeat(FILM_MOST.bank + 1) } }, '"film.banks.creative" is too long'],
      [{ banks: { technical: ' ' } }, '"film.banks.technical" must not be empty'], [{ signal: 'GO' }, '"film.signal" must be an array'], [{ signal: [] }, '"film.signal" must have at least one'],
      [{ signal: ['ONE', 'TWO', 'THREE'] }, '"film.signal" has 3 entries, at most 2'], [{ signal: ['ONE', 'CORRESPONDENCE'] }, '"film.signal[1]" is too long'],
      [{ next: ' ' }, '"film.next" must not be empty'], [{ back: 'A'.repeat(FILM_MOST.mark + 1) }, '"film.back" is too long'],
      [{ cue: 'A'.repeat(FILM_MOST.cue + 1) }, '"film.cue" is too long'], [{ cue: 3 }, '"film.cue" must be a string'],
      [{ lines: ['a', 'b', 'c', 'd', 'e'] }, '"film.lines" has 5 entries, at most 4'], [{ lines: ['a', 'x'.repeat(FILM_MOST.line + 1)] }, '"film.lines[1]" is too long'], [{ lines: [null] }, '"film.lines[0]"'],
    ] as const) expect(film(f), name).toThrow(`[about.json] ${name}`);
  });
  it("a bad word does not stop the page: it is named, and the film says today's words; any other fault still does", async () => {
    const said = vi.spyOn(console, 'error').mockImplementation(() => {});
    const open = async (body: unknown) => {
      vi.resetModules();
      vi.stubGlobal('fetch', async () => new Response(JSON.stringify(body), { headers: { 'content-type': 'application/json' } }));
      return (await import('../src/lib/content')).loadAbout();
    };
    const got = await open({ ...raw(), film: { cue: 'A'.repeat(FILM_MOST.cue + 1) } });
    expect([got.film, got.statement]).toEqual([about.film, about.statement]);
    expect(String(said.mock.calls[0][1])).toContain('"film.cue" is too long');
    await expect(open({ ...raw(), bio: 'x' })).rejects.toThrow('"bio"');
    said.mockRestore();
    vi.unstubAllGlobals();
  });
  it('counts letters, not bytes: an accented letter typed in two parts is one', () => {
    const typed = 'Đạo diễn phim '.normalize('NFD'); // (13 letters, more code points)
    expect(typed.length).toBeGreaterThan(FILM_MOST.bank);
    expect(film({ banks: { creative: typed } })().film.banks.creative).toBe('Đạo diễn phim'.normalize('NFC'));
  });
  it('the guide says each limit', () => {
    const guide = read('HOW-TO-EDIT.md');
    for (const n of [`at most ${FILM_MOST.bank} letters`, `at most ${FILM_MOST.signal} letters`, `at most ${FILM_MOST.cue} letters`, `at most ${FILM_MOST.line} letters`]) expect(guide, n).toContain(n);
  });
});

describe('what the page writes', () => {
  const words = filmWords(site.name, about);
  it('has the signal, the cue and the banks from the file', () => {
    expect([words.signal, words.cue, words.banks]).toEqual([['INITIATE', 'CONTACT?'], 'CLICK TO TRAVEL', { creative: 'CREATIVE', technical: 'TECHNICAL' }]);
  });
  it("has the cursor's word and the way back's from the file, the arrows from the code", () => {
    expect([words.next, words.back]).toEqual(['NEXT', 'BACK']);
    const mine = filmWords('X', film({ next: 'Tiếp', back: 'Lùi' })());
    expect([mine.next, mine.back]).toEqual(['TIẾP', 'LÙI']);
    expect(read('src/about/film/page.ts')).toContain('`${words.next} ▸`');
    expect(read('src/about/film/trail.ts')).toContain('`◂ ${word}`');
  });
  it("cuts the bio by itself, or takes the owner's own lines; an empty one is a stop without words", () => {
    expect([...words.bio.matchAll(/data-at="(\d)"/g)].map((m) => +m[1])).toEqual([0, 1, 2, 3].map((i) => BIO_AT + i));
    expect(filmWords('X', film({ lines: ['One <b>.', '', 'Three.'] })()).bio).toBe(`<p class="f-sub" data-at="${BIO_AT}">One &#60;b&#62;.</p><p class="f-sub" data-at="${BIO_AT + 2}">Three.</p>`);
  });
});

describe('which room a skill gets', () => {
  const four = ['a', 'b', 'c', 'd'];
  it('the skills of today have their own rooms, in any order and any capitals', () => {
    const own = Object.fromEntries(SKILL_ROOMS.map((r) => [r.id, r.skill]));
    expect(roomsOf(about.skills.creative, about.skills.technical)).toEqual(own);
    expect(roomsOf([...about.skills.creative].reverse(), [...about.skills.technical].reverse())).toEqual(own);
    expect(roomsOf([' coLOrist '], []).color).toBe('coLOrist');
  });
  it('they read A to Z on the building: left to right, from the top', () => {
    for (const bank of ['creative', 'technical'] as const) {
      const rooms = SKILL_ROOMS.filter((r) => r.bank === bank), names = rooms.map((r) => r.skill.toLowerCase());
      expect([...names].sort()).toEqual(names);
      // (the side wall is read towards the train's head: its left is the greater u)
      const left = Math.min(...rooms.map((r) => (bank === 'creative' ? r.u : -r.u)));
      expect(rooms.map((r) => [(bank === 'creative' ? r.u : -r.u) === left, r.z])).toEqual([[true, 102], [false, 102], [true, 0], [false, 0]]);
    }
    expect(SKILL_ROOMS.map((r) => r.group)).toEqual([16, 17, 18, 19, 20, 21, 22, 23]);
  });
  it('a changed word appears on the room that is left over', () => {
    expect(roomsOf(['Cinematography', 'Sound Design', 'Colorist', 'Directing'], [])).toEqual({ cinema: 'Cinematography', coding: 'Sound Design', color: 'Colorist', directing: 'Directing' });
    expect(roomsOf([], ['Nuke', 'Claude', 'Blender', 'DaVinci Resolve'])).toEqual({ effects: 'Blender', layers: 'Nuke', claude: 'Claude', resolve: 'DaVinci Resolve' });
  });
  it("a skill of the other bank, or one named twice, is a word like any other: it stays on its own bank's wall", () => {
    expect(roomsOf(['Claude'], ['Coding'])).toEqual({ cinema: 'Claude', effects: 'Coding' });
    expect(roomsOf(['Coding', 'Coding'], [])).toEqual({ coding: 'Coding', cinema: 'Coding' });
  });
  it('more than four, fewer, or none: the first four of the file have rooms, a room left over has no name', () => {
    expect(roomsOf([...four, 'Colorist'], [])).toEqual({ cinema: 'a', coding: 'b', color: 'c', directing: 'd' });
    expect(roomsOf(['Colorist', '', ' '], [])).toEqual({ color: 'Colorist' });
    expect(roomsOf([], [])).toEqual({});
  });
});

describe('the words on the building', () => {
  it('are the name in capitals, the statement, the banks and the rooms', () => {
    expect(paintedWords('Miên Viễn', about)).toEqual({ name: 'MIÊN VIỄN', statement: about.statement, banks: about.film.banks, rooms: roomsOf(about.skills.creative, about.skills.technical) });
  });
  it("are drawn in the site's own two voices, the Vietnamese companions first where they stand first", () => {
    const tokens = read('src/styles/tokens.css');
    expect(tokens).toContain(`--f-display: ${DISPLAY};`);
    expect(tokens).toContain(`--f-micro: ${MICRO};`);
  });
  it('a name of 1 to 12 letters, and a longer one, stays on its board, evenly and in the middle', () => {
    for (let n = 1; n <= 20; n++) {
      const widths = Array.from({ length: n }, (_, i) => 40 + ((i * 7) % 14)), { k, at } = acrossSign(widths), ends = at.map((x, i) => x + widths[i] * k);
      expect(k).toBeGreaterThan(0); expect(k).toBeLessThanOrEqual(1);
      expect(at[0], `${n}`).toBeGreaterThanOrEqual(-1e-9);
      expect(ends[n - 1], `${n}`).toBeLessThanOrEqual(SIGN.len + 1e-9);
      expect(at[0] + ends[n - 1], `${n}`).toBeCloseTo(SIGN.len, 6);
      const gaps = at.slice(1).map((x, i) => x - ends[i]);
      for (const g of gaps) { expect(g).toBeGreaterThan(0); expect(g).toBeCloseTo(gaps[0], 6); }
    }
    expect(acrossSign([])).toEqual({ k: 1, at: [] });
  });
  it('REVACHOL reaches from end to end at its full size, as it was drawn', () => {
    // (its letters' own widths at 64 px, measured in the browser)
    const { k, at } = acrossSign([45.4, 41.5, 50.4, 53, 49.3, 47.9, 50.3, 40]);
    expect([k, at[0]]).toEqual([1, 0]);
    expect(at[7] + 40).toBeCloseTo(SIGN.len, 6);
  });
  it('a word that fits is left alone; a longer one is made smaller; accents take the room under the line first', () => {
    const place = { long: 97, over: 5.5, under: 2.5 };
    expect(fitted({ long: 94, over: 5.3, under: 0 }, place)).toEqual({ k: 1, down: 0 });
    expect(fitted({ long: 194, over: 5.3, under: 0 }, place)).toEqual({ k: 0.5, down: 0 });
    for (const word of [{ long: 60, over: 7, under: 0.5 }, { long: 60, over: 7.2, under: 1.8 }, { long: 300, over: 7.2, under: 1.8 }]) {
      const { k, down } = fitted(word, place);
      expect(word.long * k).toBeLessThanOrEqual(place.long + 1e-9);
      expect(word.over * k - down).toBeLessThanOrEqual(place.over + 1e-9);
      expect(word.under * k + down).toBeLessThanOrEqual(place.under + 1e-9);
    }
  });
  it('no name of a room ends under the film that hangs down the wall, nor past its own room, however long it is (owner 2026-12-30: "This text is clipping on left. Fix. Ensure this never happen again")', () => {
    const long = (n: number): string[] => Array.from({ length: 4 }, (_, i) => String.fromCharCode(65 + i).repeat(n));
    for (const n of [1, 6, 19, 40]) {
      const words = wordsOf(paintedWords('REVACHOL', { ...about, skills: { creative: long(n), technical: long(n) } }));
      for (const r of SKILL_ROOMS) {
        const side = r.bank === 'technical', { from, to } = namePlace(r), mid = (from + to) / 2, w = words.find((q) => q.side === side && Math.abs(q.at[side ? 1 : 0] - mid) < 1e-9 && Math.abs(q.at[2] - r.z - 4.6) < 1e-9)!;
        for (const wide of [10, 94, 97, 194, 600]) { // (its width in the owner's own face is measured on the page: whatever it is)
          const half = (wide * fitted({ long: wide, over: 5.3, under: 0 }, w.place).k) / 2, a = mid - half, b = mid + half;
          expect(a, `${r.id} ${wide}`).toBeGreaterThanOrEqual(r.u + 4 - 1e-9);
          expect(b, `${r.id} ${wide}`).toBeLessThanOrEqual(r.u + 105 - 4 + 1e-9);
          expect(b <= BELT.at - 4 + 1e-9 || a >= BELT.at + BELT.wide + 4, `${r.id} ${wide}: under the film`).toBe(true);
        }
      }
    }
    // (one number for both: the film is drawn where the names are told it hangs)
    expect(read('src/about/film/life/roof.ts').match(/BELT\.at, .*?BELT\.wide|BELT\.at, z, BELT\.wide/g)).toHaveLength(2);
  });
  it('its pictures lie side by side on a sheet no wider than 2048, with air between them', () => {
    const tiles: Tile[] = Array.from({ length: 60 }, (_, i) => ({ w: 40 + ((i * 97) % 900), h: 30 + ((i * 31) % 110), x: 0, y: 0 })), { w, h } = pack(tiles);
    expect(w).toBeLessThanOrEqual(WIDEST);
    tiles.forEach((a, i) => {
      expect(a.x + a.w).toBeLessThanOrEqual(w); expect(a.y + a.h).toBeLessThanOrEqual(h);
      for (const b of tiles.slice(i + 1)) expect(a.x + a.w + 4 <= b.x || b.x + b.w + 4 <= a.x || a.y + a.h + 4 <= b.y || b.y + b.h + 4 <= a.y).toBe(true);
    });
    expect(pack([])).toEqual({ w: 1, h: 1 });
  });
});
