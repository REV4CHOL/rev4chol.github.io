import { describe, expect, it } from 'vitest';
import type { Project } from '../src/lib/content';
import { readFileSync } from 'node:fs';
import { CHANNELS, channelFromSearch, channelProjects, searchForChannel } from '../src/works/channels';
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

describe('the two channels', () => {
  it('broadcasts exactly CH·01 human and CH·02 machine', () => {
    expect(CHANNELS.map((c) => c.key)).toEqual(['human', 'machine']);
    expect(CHANNELS[0].name).toBe('COLORIST'); // (owner 2026-09-26: chapter 1 is COLORIST, chapter 2 is AI)
    expect(CHANNELS[1].name).toBe('AI');
    expect(CHANNELS.map((c) => c.index)).toEqual(['CH·01', 'CH·02']);
  });

  it('filters the floor by category, preserving json order', () => {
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

  it('tunes from the url, defaulting to CH·01 on anything unknown', () => {
    expect(channelFromSearch('?ch=machine')).toBe('machine');
    expect(channelFromSearch('?ch=human')).toBe('human');
    expect(channelFromSearch('?ch=MACHINE')).toBe('human'); // exact key only
    expect(channelFromSearch('?ch=junk')).toBe('human');
    expect(channelFromSearch('')).toBe('human');
  });
});

// A chapter flip wrote `?ch=<key>` over the whole address, so a tester's ?stats=1, ?gfx=, ?loops=, ?fx=, ?win= and
// ?hold= were gone after the next reload, and the wall stopped counting its pictures at once (the readout's wish is
// read from the address at every wall build). Only `ch` changes now, as searchForView changes only `view`.
describe('the address after a chapter flip', () => {
  it('a plain address reads as before', () => {
    expect(searchForChannel('', 'machine')).toBe('?ch=machine');
    expect(searchForChannel('?ch=machine', 'human')).toBe('?ch=human');
    expect(searchForChannel('?ch=junk', 'machine')).toBe('?ch=machine');
  });

  it("keeps every other parameter, in its place, and every pin still reads", () => {
    const pins = '?stats=1&gfx=lite&fx=off&win=narrow&loops=one&hold=1&view=list';
    const there = searchForChannel(pins, 'machine');
    expect(there).toBe(`${pins}&ch=machine`);
    expect(searchForChannel('?ch=human&stats=1&loops=one', 'machine')).toBe('?ch=machine&stats=1&loops=one');
    const back = searchForChannel(there, 'human');
    expect(back).toBe(`${pins}&ch=human`);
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
    expect(page).toContain("history.replaceState(history.state, '', searchForChannel(location.search, key));");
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
    expect(k).toBeGreaterThanOrEqual(2.2); // AI's letters stand well over CH·02's (16 px was the owner's fear)
    expect(k).toBeLessThanOrEqual(2.8); // …and nowhere near the 4x (40 px) the width rule forced
    expect(blocks('.ch-idx').join('')).toMatch(/font-size:\s*calc\(var\(--t-2xs\) \* var\(--uiz\)\)/);
  });

  it('holds on every screen: one font-size for the name, tied to the label, no phone override, no measured scale', () => {
    const sizes = blocks('.ch-name').flatMap((b) => [...b.matchAll(/font-size:\s*([^;]+);/g)].map((m) => m[1].trim()));
    expect(sizes).toEqual(['calc(var(--t-2xs) * var(--ch-k) * var(--uiz))']);
    expect(css).not.toMatch(/--ch-scale/);
  });
});
