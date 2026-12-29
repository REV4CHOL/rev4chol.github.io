import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseJson, parseProjects } from '../src/lib/content';
import { channelsOf, type ChannelKey } from '../src/lib/roles';
import { CHANNELS } from '../src/works/channels';

// THE FOUR CATEGORIES (owner, 2026-12-23: "I should sort my work through categories (Colorist, editor, etc.). Please no
// 1st AD and Sound Designer tho, cuz those are not my mains."). One rule, lib/roles.ts, says which a film stands in.
const human = (role?: string) => channelsOf({ role, category: 'human' });
const machine = (role?: string) => channelsOf({ role, category: 'machine' });

const films = parseProjects(parseJson(readFileSync('public/content/projects.json', 'utf8'), 'projects.json'));

describe('the categories a film stands in', () => {
  it('Colorist, Editor and Director each put it in one, the AI kind in AI, always in the tabs\' order', () => {
    expect(human('Colorist')).toEqual(['human']);
    expect(human('Director / Editor / Colorist')).toEqual(['human', 'editor', 'filmmaker']);
    expect(machine('Director / Editor / Colorist / Sound Designer')).toEqual(['editor', 'filmmaker', 'machine']);
  });
  it('an AI film never stands on COLORIST (owner, 2026-12-29: "all the AI Films must not be in Colorist, despite I wrote Colorist in the description")', () => {
    for (const role of ['Colorist', 'AI Lead / Colorist', 'Director / Editor / Colorist', ' COLORIST ']) expect(machine(role), role).not.toContain('human');
    for (const p of films) if (p.category === 'machine') expect(channelsOf(p), p.slug).not.toContain('human');
  });
  it('only a whole role counts: AI Lead, AI Generalist, 1st AD, VFX Artist, Sound Designer and Art Director are none', () => {
    expect(machine('AI Lead / Colorist')).toEqual(['machine']);
    expect(human('1st AD / Colorist / Editor / VFX Artist')).toEqual(['human', 'editor']);
    expect(machine('AI Generalist')).toEqual(['machine']);
    expect(human('Art Director / Colorist')).toEqual(['human']);
    expect(human('Sound Designer / 1st AD')).toEqual([]);
  });
  it('capitals and loose spaces do not matter', () => {
    expect(human('  EDITOR/colorist ')).toEqual(['human', 'editor']);
  });
  it('an entry with no role line (a held place) stands in its own category', () => {
    expect(human()).toEqual(['human']);
    expect(machine()).toEqual(['machine']);
    expect(machine('')).toEqual(['machine']);
  });
});

describe('the site\'s own films', () => {
  it('15 COLORIST, 12 EDITOR, 8 AI, and 11 for the archived FILMMAKER', () => {
    const count = (key: ChannelKey) => films.filter((p) => channelsOf(p).includes(key)).length;
    expect([count('human'), count('editor'), count('filmmaker'), count('machine')]).toEqual([15, 12, 11, 8]);
  });
  it('every film stands in at least one tab on show: none is missing from WORK', () => {
    // (an archived category is no tab: a film with `Director` alone would stand nowhere the visitor can reach)
    expect(films.filter((p) => !CHANNELS.some((c) => channelsOf(p).includes(c.key))).map((p) => p.slug), 'give its role line Colorist or Editor').toEqual([]);
  });
});
