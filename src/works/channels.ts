import { channelsOf, type ChannelKey } from '../lib/roles';

/** WORK'S CATEGORIES (owner, 2026-12-23: "I should sort my work through categories (Colorist, editor, etc.). Please
 *  no 1st AD and Sound Designer tho, cuz those are not my mains."; the morning after, of the four tabs: "Also I prefer
 *  archiving \"filmmaker\" instead." / "Go for Editor - Colorist - AI Generalist", with EDITOR first; 2026-12-27, of the third: "Rename AI Generalist to AI"; 2026-12-31: "Develop a new section call "Coder" ... I code a lot of apps. This section is supposed to bring them onto our platform. But we will get into this later. Just make the section for me first"). Same floor, different films; a film stands
 *  in every category it belongs to (lib/roles.ts channelsOf). `human` is COLORIST and `machine` is AI: the two
 *  chapters' old keys, kept so every link shared before still opens the tab it did. (A film's own role line still reads
 *  "AI Generalist": that is a credit, not a category.) */
export type { ChannelKey };

export interface Channel {
  key: ChannelKey;
  name: string;
}

/** Every category in the tabs' order. THE ONE PLACE A TAB IS ARCHIVED OR BROUGHT BACK: `archived` takes a tab off
 *  every screen without deleting it (its films, its floor and its wall code stay). To relight FILMMAKER, delete
 *  `archived: true`; its tab returns between COLORIST and AI, and its old addresses open it again (HOW-TO-EDIT.md, "The categories"). (Another tab widens the wall's row: components.css holds the width
 *  under which the foot readouts leave, measured for these four.) `coder` is led to by no rule yet (lib/roles.ts): its floor stands open (open-floor.ts). */
const CATEGORIES: { key: ChannelKey; name: string; archived?: boolean }[] = [
  { key: 'editor', name: 'EDITOR' },
  { key: 'human', name: 'COLORIST' },
  { key: 'filmmaker', name: 'FILMMAKER', archived: true },
  { key: 'machine', name: 'AI' },
  { key: 'coder', name: 'CODER' },
];

/** The tabs on show, in their order. A NAME AND A COUNT, NO CODE (owner, 2026-12-30: "across all platforms in work section:
 *  Remove the CH 01 02 03"). */
export const CHANNELS: Channel[] = CATEGORIES.filter((c) => !c.archived).map(({ key, name }) => ({ key, name }));

/** The tabs as a phone's foot has them, two to a row from the top: with an odd number the last stands alone, and it stands ON
 *  TOP (owner, 2026-12-30: "EDITOR AND COLORIST SHOULD BE BOTTOM, and AI on top"). They are made in this order, so a
 *  keyboard and a screen reader meet them as the eye does. */
export function footTabs(tabs: readonly Channel[] = CHANNELS): Channel[] {
  return tabs.length % 2 ? [tabs[tabs.length - 1], ...tabs.slice(0, -1)] : [...tabs.slice(2), ...tabs.slice(0, 2)];
}

/** A tab's small line: what the category holds, and how many. CODER holds apps; with none yet it says what they are and
 *  no number (never "0 APPS"). */
export function countLine(n: number, key?: ChannelKey): string {
  const one = key === 'coder' ? 'APP' : 'FILM';
  return n === 0 ? `${one}S` : `${n} ${one}${n === 1 ? '' : 'S'}`;
}

/** THE CATEGORY THE SITE OPENS ON (owner, 2026-12-29: "The default page when open the website for the first time would
 *  be the Colorist section"; it was the first tab, EDITOR, since 2026-12-24). It is WORK's own address and carries no
 *  `ch`; every other tab writes its own. The tabs' order is not touched by it. */
export const OPENS_ON: ChannelKey = 'human';

/** One category's slice of any list that knows its films — the films, or the
 *  floor's stream with its held places — in json order. */
export function channelProjects<T extends { role?: string; category: 'human' | 'machine' }>(all: T[], key: ChannelKey): T[] {
  return all.filter((p) => channelsOf(p).includes(key));
}

/** the plain words an address may carry for a category whose key is another word */
const ALIASES: Record<string, ChannelKey> = { colorist: 'human', ai: 'machine', director: 'filmmaker' };

/** The tab on show that a name (a key or its plain word) stands for. Anything else, nothing, and an ARCHIVED category
 *  is the one the site opens on: an old `?ch=filmmaker` never opens an empty wall. */
export function channelNamed(name: string): ChannelKey {
  const key = Object.hasOwn(ALIASES, name) ? ALIASES[name] : name;
  return CHANNELS.find((c) => c.key === key)?.key ?? OPENS_ON;
}

/** `?ch=editor`, `?ch=human`, `?ch=machine` (or their plain words); anything else, or nothing, is `OPENS_ON`. */
export function channelFromSearch(search: string): ChannelKey {
  return channelNamed(new URLSearchParams(search).get('ch') ?? '');
}

/** The address after a chapter flip: only `ch` changes, as searchForView changes only `view`. The view and the
 *  testers' pins (?stats=1, ?gfx=, ?loops=, ?fx=, ?win=, ?hold=) stay, because each is read from the address when the
 *  page or the wall is built, and a flip that dropped them lost them at the next reload. The tab the site opens on
 *  is the page's own address and carries no `ch`: with nothing else in it the query is '' (the caller then writes the path, since an
 *  empty address keeps the old query). */
export function searchForChannel(search: string, key: ChannelKey): string {
  const q = new URLSearchParams(search);
  if (key === OPENS_ON) q.delete('ch');
  else q.set('ch', key);
  const s = q.toString();
  return s ? `?${s}` : '';
}
