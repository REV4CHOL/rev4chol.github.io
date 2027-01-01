import { describe, expect, it } from 'vitest';
import type { Project } from '../src/lib/content';
import { readFileSync } from 'node:fs';
import { CHANNELS, OPENS_ON, channelFromSearch, channelNamed, channelProjects, countLine, searchForChannel } from '../src/works/channels';
import { pinnedTier } from '../src/lib/quality';
import { fxOff, statsWanted } from '../src/lib/readout';
import { winPin } from '../src/lib/window-fit';
import { loopsPin } from '../src/works/reel';
import { viewFromSearch } from '../src/works/index-list';

const proj = (slug: string, category: 'human' | 'machine'): Project => ({
  slug,
  title: slug,
  year: 2026,
  role: '',
  runtime: '',
  client: '',
  artist: '',
  productionHouse: '',
  director: '',
  short: '',
  tags: [],
  accent: '#C8FF00',
  tileSize: 'normal',
  aspect: '16:9',
  filmPending: false,
  filmPrivate: false,
  category,
  credits: [],
  film: null,
  films: [],
  stills: [], bigStills: [], phoneOrder: null,
  position: null,
  focus: '50% 50%',
});

describe('the categories', () => {
  // (owner, 2026-12-23, the morning after four tabs went live: "Also I prefer archiving \"filmmaker\" instead." /
  //  "Go for Editor - Colorist - AI Generalist"; asked, "EDITOR first, as written" and the AI tab "AI GENERALIST"; 2026-12-27: "Rename AI Generalist to AI")
  // (owner, 2026-12-30: "across all platforms in work section: Remove the CH 01 02 03")
  // (owner, 2026-12-31: "Develop a new section call "Coder". This section still retains the same UI/UX as other sections within WORK")
  // (owner, 2027-01-01, of the row of tabs: "The order from left to right should be: AI => CODER => COLORIST => EDITOR")
  it('broadcasts exactly AI, CODER, COLORIST and EDITOR, in that order, each a name with no code', () => {
    expect(CHANNELS.map((c) => c.key)).toEqual(['machine', 'coder', 'human', 'editor']);
    expect(CHANNELS.map((c) => c.name)).toEqual(['AI', 'CODER', 'COLORIST', 'EDITOR']);
    for (const c of CHANNELS) expect(Object.keys(c)).toEqual(['key', 'name']);
    for (const f of ['src/works/channels.ts', 'src/works/index-list.ts', 'src/works/reel.ts', 'src/works/reel-view.ts', 'src/pages/works.ts', 'works.html', 'index.html']) expect(readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\//g, ''), f).not.toMatch(/CH·\d|CH·0\$/);
  });

  // (owner, 2026-12-30, of the phone: "EDITOR AND COLORIST SHOULD BE BOTTOM, and AI on top")
  it('on a phone, two to a row, AI and CODER stand on top, COLORIST and EDITOR under them', () => {
    expect([CHANNELS.slice(0, 2), CHANNELS.slice(2)].map((row) => row.map((c) => c.name))).toEqual([['AI', 'CODER'], ['COLORIST', 'EDITOR']]);
  });

  it('a tab counts what it holds: films, or apps; with nothing in it yet its line has no number', () => {
    expect([12, 1].map((n) => countLine(n, 'editor'))).toEqual(['12 FILMS', '1 FILM']);
    expect([0, 1, 7].map((n) => countLine(n, 'coder'))).toEqual(['APPS', '1 APP', '7 APPS']);
  });

  it('WORK opens on COLORIST (owner, 2026-12-29: "The default page when open the website for the first time would be the Colorist section"); the tabs keep their order', () => {
    expect(OPENS_ON).toBe('human');
    expect(CHANNELS.map((c) => c.key)).toEqual(['machine', 'coder', 'human', 'editor']);
  });

  it('a film stands in every category its role line and its kind give it, in json order', () => {
    const all = [
      { ...proj('a', 'human'), role: 'Colorist' }, { ...proj('b', 'machine'), role: 'Director / Editor / Colorist' },
      { ...proj('c', 'human'), role: 'Editor / 1st AD' }, { ...proj('d', 'machine'), role: 'AI Generalist' },
    ];
    const at = (key: Parameters<typeof channelProjects>[1]) => channelProjects(all, key).map((p) => p.slug);
    expect(at('human')).toEqual(['a']); // (owner, 2026-12-29: "all the AI Films must not be in Colorist, despite I wrote Colorist in the description. This is my directive")
    expect(at('editor')).toEqual(['b', 'c']);
    expect(at('filmmaker')).toEqual(['b']);
    expect(at('machine')).toEqual(['b', 'd']);
  });

  it('an entry with no role line stands in its own category, preserving json order', () => {
    const all = [proj('a', 'human'), proj('b', 'machine'), proj('c', 'human'), proj('d', 'machine')];
    expect(channelProjects(all, 'human').map((p) => p.slug)).toEqual(['a', 'c']);
    expect(channelProjects(all, 'machine').map((p) => p.slug)).toEqual(['b', 'd']);
  });

  it('filters a floor stream too — held places stay in their chapter, in order', () => {
    const held = (slug: string, category: 'human' | 'machine') =>
      ({ blank: true as const, slug, category, tileSize: 'large' as const, position: null });
    const floor = [proj('a', 'human'), held('blank-1', 'human'), proj('b', 'machine'), held('blank-3', 'machine')];
    expect(channelProjects(floor, 'human').map((p) => p.slug)).toEqual(['a', 'blank-1']);
    expect(channelProjects(floor, 'machine').map((p) => p.slug)).toEqual(['b', 'blank-3']);
  });

  it('tunes from the url; the tab WORK opens on is the default for anything unknown', () => {
    expect(channelFromSearch('?ch=machine')).toBe('machine');
    expect(channelFromSearch('?ch=human')).toBe('human');
    expect(channelFromSearch('?ch=editor')).toBe('editor');
    // (the plain words, for an address typed by hand; the page writes the keys only)
    expect(['colorist', 'ai'].map((w) => channelFromSearch(`?ch=${w}`))).toEqual(['human', 'machine']);
    for (const q of ['?ch=toString', '?ch=MACHINE', '?ch=junk', '?ch=', '']) expect(channelFromSearch(q), q).toBe(OPENS_ON);
  });

  // (FILMMAKER is archived, not deleted: an old address or entry that names it opens the tab WORK opens on, never an empty one)
  it('an address that names the archived FILMMAKER, by its key or by `director`, opens the tab WORK opens on', () => {
    for (const q of ['?ch=filmmaker', '?ch=director']) expect(channelFromSearch(q), q).toBe(OPENS_ON);
    expect(channelNamed('filmmaker')).toBe(OPENS_ON);
  });

  it('the archived category still answers for its films, so it can be relit', () => {
    const all = [{ ...proj('a', 'human'), role: 'Director' }, { ...proj('b', 'human'), role: 'Colorist' }];
    expect(channelProjects(all, 'filmmaker').map((p) => p.slug)).toEqual(['a']);
  });
});

// A chapter flip wrote `?ch=<key>` over the whole address, so a tester's ?stats=1, ?gfx=, ?loops=, ?fx=, ?win= and
// ?hold= were gone after the next reload, and the wall stopped counting its pictures at once (the readout's wish is
// read from the address at every wall build). Only `ch` changes now, as searchForView changes only `view`.
describe('the address after a chapter flip', () => {
  it('a plain address carries the category; COLORIST, the page\'s own, carries none', () => {
    expect(searchForChannel('', 'machine')).toBe('?ch=machine');
    expect(searchForChannel('', 'editor')).toBe('?ch=editor');
    expect(searchForChannel('', 'human')).toBe('');
    expect(searchForChannel('?ch=editor', 'machine')).toBe('?ch=machine');
    expect(searchForChannel('?ch=machine', 'human')).toBe('');
    expect(searchForChannel('?ch=filmmaker&stats=1', 'human')).toBe('?stats=1');
    expect(searchForChannel('?ch=junk', 'machine')).toBe('?ch=machine');
  });

  it("keeps every other parameter, in its place, and every pin still reads", () => {
    const pins = '?stats=1&gfx=lite&fx=off&win=narrow&loops=one&hold=1&view=list';
    const there = searchForChannel(pins, 'machine');
    expect(there).toBe(`${pins}&ch=machine`);
    expect(searchForChannel('?ch=editor&stats=1&loops=one', 'machine')).toBe('?ch=machine&stats=1&loops=one');
    const back = searchForChannel(there, 'human');
    expect(back).toBe(pins);
    for (const [s, ch] of [[there, 'machine'], [back, 'human']] as const) {
      expect(channelFromSearch(s)).toBe(ch);
      expect(statsWanted(s)).toBe(true);
      expect(pinnedTier(s)).toBe(pinnedTier('?gfx=lite'));
      expect(pinnedTier(s)).not.toBeNull();
      expect(fxOff(s)).toBe(true);
      expect(winPin(s)).toBe('narrow');
      expect(loopsPin(s)).toBe('one');
      expect(new URLSearchParams(s).get('hold')).toBe('1');
      expect(viewFromSearch(s, null)).toBe('list');
    }
  });

  it('the page flips with it, the entry\'s state passed through (pin)', () => {
    const page = readFileSync('src/pages/works.ts', 'utf8');
    expect(page).toContain("history.replaceState(history.state, '', searchForChannel(location.search, key) || location.pathname);"); // ('' as an address would keep the old query)
    expect(page).not.toContain('`?ch=${key}`');
  });
});

describe('a chapter name reads bigger than its label (owner: "the AI must be bigger than ch02 on top. Same goes for COLORIST" — then, of 40 px names: "too damn big")', () => {
  const css = readFileSync('src/styles/components.css', 'utf8').replace(/\/\*[\s\S]*?\*\//g, ''); // (comments out: a selector reads clean)
  const blocks = (sel: string) =>
    [...css.matchAll(/([^{}]+)\{([^}]*)\}/g)]
      .filter((m) => m[1].split(',').some((s) => s.trim() === sel))
      .map((m) => m[2]);

  it('sets the name in the label\'s own type times --ch-k — bigger letters, not a wide-as-the-label giant', () => {
    const k = Number(/--ch-k:\s*([\d.]+)/.exec(blocks('.ch-switch').join(''))?.[1]);
    expect(k).toBeGreaterThanOrEqual(2.2); // AI's letters stand well over the line above them (16 px was the owner's fear)
    expect(k).toBeLessThanOrEqual(2.8); // …and nowhere near the 4x (40 px) the width rule forced
    expect(blocks('.ch-idx').join('')).toMatch(/font-size:\s*calc\(var\(--t-2xs\) \* var\(--uiz\)\)/);
  });

  // (owner, 2026-12-30: "On PC and Tablet, it will be in centered aligned text")
  it('the count stands centred over its name, by its letters: neither counts the air after its last one', () => {
    expect(blocks('.ch-switch button').join('')).toContain('justify-items: center');
    for (const sel of ['.ch-idx', '.ch-name']) { const b = blocks(sel).join(''), air = /letter-spacing:\s*([\d.]+)em/.exec(b)?.[1]; expect(b, sel).toContain(`margin-right: -${air}em`); }
    expect(css).toContain('.ch-mark { position: absolute; right: 100%; white-space: pre; }'); // (the lit one's mark is no part of its name)
  });

  it('holds on every screen: one font-size for the name, tied to the label, no phone override, no measured scale', () => {
    const sizes = blocks('.ch-name').flatMap((b) => [...b.matchAll(/font-size:\s*([^;]+);/g)].map((m) => m[1].trim()));
    expect(sizes).toEqual(['calc(var(--t-2xs) * var(--ch-k) * var(--uiz))']);
    expect(css).not.toMatch(/--ch-scale/);
  });
});
