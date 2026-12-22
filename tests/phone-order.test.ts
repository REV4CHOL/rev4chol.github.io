import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { ContentError, parseJson, parseProjects } from '../src/lib/content';
import { channelProjects } from '../src/works/channels';
import { stripFilms } from '../src/works/reel';

// THE PHONE STRIP'S OWN ORDER (owner, 2026-11-25, on their phone: "When first open work section and scroll down, I want
// the first films for the viewers that they will see are: 1. Temptation 2. Philia 3. Mien Vien 4. Mr. Purple 5. The
// Lovers 6. The Betrothal 7. HALIDE 8. Far East then the rest"). A film's `phoneOrder` in projects.json is its place on
// the phone's strip; the films without one follow in the file's order. The floor, the counts and the film pages'
// next-film chain keep the file's order. (THE LIST has its own since the same day: A to Z, tests/list-order.test.ts.)
// Chapter two has its own first films since 2026-11-29 (owner, on their phone: "When opening the work section for AI,
// make sure it starts first with GALAXY FOLD, then DEATHMAN, then JAECOO, then KATARA, then etc.").

const file = (f: string) => readFileSync(fileURLToPath(new URL(`../${f}`, import.meta.url)), 'utf8');
const real = () => parseProjects(parseJson(file('public/content/projects.json'), 'projects.json'));

const film = (slug: string, phoneOrder: number | null = null, category: 'human' | 'machine' = 'human') => ({ slug, phoneOrder, category });
const slugs = (list: readonly { slug: string }[]) => list.map((p) => p.slug);

describe('the strip\'s films in the phone\'s order (works/reel.ts: stripFilms)', () => {
  it('the numbered films come first, lowest number first; the rest follow in the order given', () => {
    const chapter = [film('a'), film('b', 2), film('c'), film('d', 1), film('e', 3), film('f')];
    expect(slugs(stripFilms(chapter, 'human'))).toEqual(['d', 'b', 'e', 'a', 'c', 'f']);
  });
  it('a chapter with no number keeps the order given', () => {
    const chapter = [film('a'), film('b'), film('c')];
    expect(slugs(stripFilms(chapter, 'human'))).toEqual(['a', 'b', 'c']);
  });
  it('the numbers need not run on from 1 without a gap: only their order counts', () => {
    expect(slugs(stripFilms([film('a', 9), film('b'), film('c', 4), film('d', 20)], 'human'))).toEqual(['c', 'a', 'd', 'b']);
  });
  it('the list given is left as it was (the floor reads the same list)', () => {
    const chapter = [film('a'), film('b', 1)];
    stripFilms(chapter, 'human');
    expect(slugs(chapter)).toEqual(['a', 'b']);
  });
});

// (the four categories, owner, 2026-12-23: a category holds films of both kinds, and each kind has its own numbers)
describe('a category of both kinds: its home kind\'s numbers first, then the other\'s, then the file\'s order', () => {
  const mixed = [film('a'), film('m2', 2, 'machine'), film('h2', 2), film('m1', 1, 'machine'), film('b', null, 'machine'), film('h1', 1)];
  it('the human films\' numbers lead in COLORIST, EDITOR and FILMMAKER, the machine films\' in AI', () => {
    for (const key of ['human', 'editor', 'filmmaker'] as const) expect(slugs(stripFilms(mixed, key)), key).toEqual(['h1', 'h2', 'm1', 'm2', 'a', 'b']);
    expect(slugs(stripFilms(mixed, 'machine'))).toEqual(['m1', 'm2', 'h1', 'h2', 'a', 'b']);
  });
});

describe('`phoneOrder` in projects.json (lib/content.ts)', () => {
  const valid = (over: Record<string, unknown> = {}) => ({
    slug: 'neon-dream', title: 'Neon Dream', year: 2025, role: 'Colorist', runtime: '', tags: ['short film'], accent: '#C8FF00',
    tileSize: 'normal', credits: [], film: null, filmPending: true, stills: [], category: 'human', ...over,
  });
  it('a film without it has none; a whole number from 1 is its place', () => {
    expect(parseProjects([valid()])[0].phoneOrder).toBeNull();
    expect(parseProjects([valid({ phoneOrder: null })])[0].phoneOrder).toBeNull();
    expect(parseProjects([valid({ phoneOrder: 3 })])[0].phoneOrder).toBe(3);
  });
  it('anything else is refused by name', () => {
    for (const bad of [0, -1, 1.5, '2', true, [1]]) {
      expect(() => parseProjects([valid({ phoneOrder: bad })]), JSON.stringify(bad)).toThrow(ContentError);
      expect(() => parseProjects([valid({ phoneOrder: bad })]), JSON.stringify(bad)).toThrow(/phoneOrder/);
    }
  });
  it('two films of one chapter cannot hold the same place: the message names both', () => {
    const two = [valid({ phoneOrder: 2 }), valid({ slug: 'second-film', phoneOrder: 2 })];
    expect(() => parseProjects(two)).toThrow(ContentError);
    expect(() => parseProjects(two)).toThrow(/phoneOrder 2.*neon-dream.*second-film|neon-dream.*second-film.*phoneOrder 2/s);
  });
  it('the same number in two chapters is fine: each chapter has its own strip', () => {
    const two = [valid({ phoneOrder: 1 }), valid({ slug: 'second-film', category: 'machine', phoneOrder: 1 })];
    expect(slugs(parseProjects(two))).toEqual(['neon-dream', 'second-film']);
  });
});

describe('the site\'s own films', () => {
  // (THE GARDEN joined at the chapter's end, 2026-12-17, with no place on the strip given: it follows the rest; since
  //  2026-12-23 COLORIST is every film the owner graded, five of the AI kind among them)
  const FLOOR = ['remnants-of-a-dream', 'mien-vien', 'katara', 'the-father', 'forest-onsen', 'mistchild', 'an-hoi', 'lien-quan', 'jaecoo-j5',
    'soda-coast', 'electric-fish', 'soft-hours-lonely-lands', 'philia', 'mission-impassible', 'halide', 'far-east', 'the-lovers', 'xieu-long',
    'deathman', 'the-garden'];
  // Temptation, Philia, Miên Viễn, Mr. Purple, The Lovers, The Betrothal, HALIDE, Far East: the owner's eight, by slug
  const FIRST = ['xieu-long', 'philia', 'mien-vien', 'electric-fish', 'the-lovers', 'an-hoi', 'halide', 'far-east'];

  it('chapter one\'s strip opens on the owner\'s eight, in their order, then the rest in the file\'s order', () => {
    const strip = slugs(stripFilms(channelProjects(real(), 'human'), 'human'));
    expect(strip.slice(0, 8)).toEqual(FIRST);
    expect(strip.slice(8, 11)).toEqual(['deathman', 'jaecoo-j5', 'katara']); // (then the AI films the owner numbered, in their order)
    expect(strip.slice(11)).toEqual(FLOOR.filter((s) => !strip.slice(0, 11).includes(s)));
    expect(strip.slice(11)).toEqual(['remnants-of-a-dream', 'the-father', 'forest-onsen', 'mistchild', 'lien-quan', 'soda-coast', 'soft-hours-lonely-lands',
      'mission-impassible', 'the-garden']);
  });
  it('EDITOR and FILMMAKER open by the same rule: the owner\'s eight that stand there, then DEATHMAN, JAECOO, KATARA, then the rest', () => {
    const strip = (key: 'editor' | 'filmmaker') => slugs(stripFilms(channelProjects(real(), key), key));
    expect(strip('editor')).toEqual(['mien-vien', 'electric-fish', 'the-lovers', 'an-hoi', 'halide', 'far-east', 'deathman', 'jaecoo-j5', 'katara',
      'mistchild', 'soda-coast', 'soft-hours-lonely-lands']);
    expect(strip('filmmaker')).toEqual(strip('editor').filter((s) => s !== 'mien-vien'));
  });
  it('the eight are named by the titles the owner used', () => {
    const title = (slug: string) => real().find((p) => p.slug === slug)!.title;
    const named = [/temptation/i, /philia/i, /miên viễn/i, /mr_purple/i, /the lovers/i, /the betrothal/i, /halide/i, /far east/i];
    FIRST.forEach((slug, i) => expect(title(slug), slug).toMatch(named[i]));
  });
  it('the floor and the counts keep the file\'s order: the chapter\'s own list is untouched', () => {
    expect(slugs(channelProjects(real(), 'human'))).toEqual(FLOOR);
  });
  // GALAXY FOLD, DEATHMAN, JAECOO, KATARA: the owner's four for chapter two, by slug
  // (ANESSA and then HANOI PREMIUM joined at the chapter's end, 2026-12-17, with no place on the strip given: they
  //  follow the rest, in the file's order)
  const FLOOR_TWO = ['katara', 'the-father', 'forest-onsen', 'jaecoo-j5', 'galaxy-z-fold-8-ultra', 'deathman', 'anessa', 'hanoi-premium'];
  const FIRST_TWO = ['galaxy-z-fold-8-ultra', 'deathman', 'jaecoo-j5', 'katara'];
  it('chapter two\'s strip opens on the owner\'s four, in their order, then the rest in the file\'s order', () => {
    const strip = slugs(stripFilms(channelProjects(real(), 'machine'), 'machine'));
    expect(strip.slice(0, 4)).toEqual(FIRST_TWO);
    expect(strip.slice(4)).toEqual(FLOOR_TWO.filter((s) => !FIRST_TWO.includes(s)));
    expect(strip.slice(4)).toEqual(['the-father', 'forest-onsen', 'anessa', 'hanoi-premium']);
  });
  it('chapter two\'s four are named by the titles the owner used', () => {
    const title = (slug: string) => real().find((p) => p.slug === slug)!.title;
    const named = [/galaxy z fold/i, /deathman/i, /jaecoo/i, /katara/i];
    FIRST_TWO.forEach((slug, i) => expect(title(slug), slug).toMatch(named[i]));
  });
  it('chapter two\'s floor and counts keep the file\'s order too', () => {
    expect(slugs(channelProjects(real(), 'machine'))).toEqual(FLOOR_TWO);
  });
});

describe('the strip is built from that order, and only the strip', () => {
  const view = file('src/works/reel-view.ts');
  it('one helper gives a chapter\'s films to the strip and to its rail', () => {
    expect(view).toMatch(/const filmsOf = \(key: ChannelKey\) => stripFilms\(channelProjects\(projects, key\), key\);/);
    expect(view).toMatch(/const films = filmsOf\(ch\.key\);/); // (the panes)
    expect(view).toMatch(/const films = filmsOf\(active\)/); // (the rail's ticks: one per film, in the panes' order)
    expect(view).not.toMatch(/const films = channelProjects\(/);
  });
  it('no other part of WORK reads the phone\'s order', () => {
    for (const f of ['src/pages/works.ts', 'src/works/index-list.ts', 'src/works/world.ts', 'src/works/layout.ts', 'src/works/channels.ts'])
      expect(file(f), f).not.toMatch(/stripFilms|phoneOrder/);
  });
  it('the owner\'s guide says how to set it', () => {
    expect(file('HOW-TO-EDIT.md')).toMatch(/\| phoneOrder \|/);
  });
});
