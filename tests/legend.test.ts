import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { isPlaceholder, parseJson, parseProjects, type Project } from '../src/lib/content';
import { FLOOR_LEGEND, captionMeta, floorOpened, legendText, markFloorOpened } from '../src/works/legend';

type Meta = Pick<Project, 'year' | 'role' | 'film' | 'filmPending' | 'filmPrivate'>;
const film = (over: Partial<Meta> = {}): Meta => ({
  year: 2025,
  role: 'Director / Editor / Colorist',
  film: { type: 'youtube', src: 'abc' },
  filmPending: false,
  filmPrivate: false,
  ...over,
});

describe("the floor's legend (owner's testers, 2026-09-27: 'not knowing what to do … what to click on'; 09-28: 'still unclear … a not so tech-savvy person')", () => {
  it('tells a stranger what to do, in sentences — for a mouse and for a thumb', () => {
    // (owner, 2026-12-29: 'DRAG TO MOVE AROUND => "LEFT-CLICK DRAG TO MOVE"'; a finger has no left button)
    expect(legendText(true)).toBe('LEFT-CLICK DRAG TO MOVE ▪ SCROLL TO ZOOM ▪ HOVER A FILM TO PREVIEW IT ▪ CLICK IT TO OPEN');
    expect(legendText(false)).toBe('DRAG TO MOVE ▪ PINCH TO ZOOM ▪ TAP A FILM TO PREVIEW IT ▪ TAP IT AGAIN TO OPEN');
    expect(FLOOR_LEGEND.fine).toBe(legendText(true));
    // (a category with nothing in it yet has no film to preview or to open)
    expect(legendText(true, true)).toBe('LEFT-CLICK DRAG TO MOVE ▪ SCROLL TO ZOOM');
    expect(legendText(false, true)).toBe('DRAG TO MOVE ▪ PINCH TO ZOOM');
  });

  // (the roles A to Z, without Director: owner, 2026-11-25, lib/roles.ts; the DIRECTED BY line is world.ts's own)
  it('the caption ends with what opens the pane, said plainly', () => {
    expect(captionMeta(film(), true)).toBe('2025 · COLORIST / EDITOR ▪ CLICK TO OPEN');
    expect(captionMeta(film(), false)).toBe('2025 · COLORIST / EDITOR ▪ TAP AGAIN TO OPEN');
    expect(captionMeta(film({ role: '' }), true)).toBe('2025 ▪ CLICK TO OPEN'); // empty fields drop out, as before
  });

  // the owner, 2026-11-24: "Remove runtime from all sections on the website"
  it('the caption carries no running time, even for a film whose file has one', () => {
    const timed = { ...film(), runtime: '1:30' };
    expect(captionMeta(timed, true)).toBe('2025 · COLORIST / EDITOR ▪ CLICK TO OPEN');
    expect(captionMeta(timed, false)).not.toContain('1:30');
  });

  it('a placeholder says so first, and what that means; a film awaiting its link, or kept private, is a film', () => {
    expect(captionMeta(film({ film: null }), true)).toBe('PLACEHOLDER · NO FILM YET ▪ 2025 · COLORIST / EDITOR ▪ CLICK TO OPEN');
    expect(captionMeta(film({ film: null, filmPending: true }), true)).toBe('2025 · COLORIST / EDITOR ▪ CLICK TO OPEN');
    expect(captionMeta(film({ film: null, filmPrivate: true }), true)).toBe('2025 · COLORIST / EDITOR ▪ CLICK TO OPEN');
  });

  it("no instruction on the floor speaks the house's VERB ▸ NOUN code any more", () => {
    for (const s of [legendText(true), legendText(false), captionMeta(film(), true), captionMeta(film(), false)]) {
      expect(s).not.toMatch(/[A-Z] ▸ [A-Z]/);
    }
  });

  it('remembers the first opened pane; a storage that throws reads as never opened', () => {
    const m = new Map<string, string>();
    const storage = { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) };
    expect(floorOpened(storage)).toBe(false);
    markFloorOpened(storage);
    expect(floorOpened(storage)).toBe(true);
    const broken = {
      getItem: (): string | null => { throw new Error('private mode'); },
      setItem: (): void => { throw new Error('private mode'); },
    };
    expect(floorOpened(broken)).toBe(false);
    expect(() => markFloorOpened(broken)).not.toThrow();
  });
});

describe('placeholders: none left (19 linked films, MIEN VIEN private, THE GARDEN, ANESSA and HANOI PREMIUM waiting on their links)', () => {
  it('isPlaceholder', () => {
    expect(isPlaceholder(film())).toBe(false);
    expect(isPlaceholder(film({ film: null, filmPending: true }))).toBe(false);
    expect(isPlaceholder(film({ film: null, filmPrivate: true }))).toBe(false);
    expect(isPlaceholder(film({ film: null }))).toBe(true);
  });

  it('MIEN VIEN is private for good (owner 2026-09-28: "it will never arrive"); only THE GARDEN, ANESSA and HANOI PREMIUM wait on a link', () => {
    const root = fileURLToPath(new URL('../public/content/', import.meta.url));
    const projects = parseProjects(parseJson(readFileSync(root + 'projects.json', 'utf8'), 'projects.json'));
    const mien = projects.find((p) => p.slug === 'mien-vien')!;
    expect([mien.film, mien.filmPending, mien.filmPrivate]).toEqual([null, false, true]);
    // (until 2026-11-24 none did; then the owner, of THE LOVERS and XIÊU LÒNG: "Film coming soon"; both links came
    // the same day. None waited again until THE GARDEN, ANESSA and HANOI PREMIUM came without theirs, 2026-12-17)
    expect(projects.filter((p) => p.filmPending).map((p) => p.slug)).toEqual(['the-garden', 'anessa', 'hanoi-premium']);
    for (const p of projects.filter((q) => q.filmPending)) expect([p.film, p.filmPrivate, isPlaceholder(p)], p.slug).toEqual([null, false, false]);
    expect(projects.filter((p) => p.filmPrivate).map((p) => p.slug)).toEqual(['mien-vien']);
    expect(projects.filter((p) => p.film).length).toBe(19); // (18 until DEATHMAN joined CH·02 with its link, 2026-11-24)
  });

  it('projects.json today: no placeholder at all, 23 films; mien-vien is not one', () => {
    const root = fileURLToPath(new URL('../public/content/', import.meta.url));
    const projects = parseProjects(parseJson(readFileSync(root + 'projects.json', 'utf8'), 'projects.json'));
    // (24 until NEON LITURGY left; 23 until MISSION: IMPASSIBLE took COPPER LULLABY's pane, owner 2026-09-27;
    // 22 until GALAXY Z FOLD 8 ULTRA took TERMINAL BLOOM's; 21 until the owner, 2026-09-28: "also completely remove
    // all placeholder panes from the work section"; 18 until the last of them, SALINE THRONE, went the same day)
    expect(projects.filter(isPlaceholder).map((p) => p.slug)).toEqual([]);
    expect(isPlaceholder(projects.find((p) => p.slug === 'mien-vien')!)).toBe(false);
    expect(projects).toHaveLength(23); // (17 until THE LOVERS and XIÊU LÒNG, 2026-11-24; 19 until DEATHMAN, the same day; 20 until THE GARDEN and ANESSA, 2026-12-17; 22 until HANOI PREMIUM, the same day)
  });
});
