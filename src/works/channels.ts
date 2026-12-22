import { channelsOf, type ChannelKey } from '../lib/roles';

/** WORK'S FOUR CATEGORIES (owner, 2026-12-23: "I should sort my work through categories (Colorist, editor, etc.). Please
 *  no 1st AD and Sound Designer tho, cuz those are not my mains."). Same floor, different films; a film stands in every
 *  category it belongs to (lib/roles.ts channelsOf). `human` is COLORIST and `machine` is AI: the two chapters' old
 *  keys, kept so every link shared before still opens where it did. */
export type { ChannelKey };

export interface Channel {
  key: ChannelKey;
  index: string;
  name: string;
}

export const CHANNELS: Channel[] = [
  { key: 'human', index: 'CH·01', name: 'COLORIST' },
  { key: 'editor', index: 'CH·02', name: 'EDITOR' },
  { key: 'filmmaker', index: 'CH·03', name: 'FILMMAKER' },
  { key: 'machine', index: 'CH·04', name: 'AI' },
];

/** One category's slice of any list that knows its films — the films, or the
 *  floor's stream with its held places — in json order. */
export function channelProjects<T extends { role?: string; category: 'human' | 'machine' }>(all: T[], key: ChannelKey): T[] {
  return all.filter((p) => channelsOf(p).includes(key));
}

/** the plain words an address may carry for a category whose key is another word */
const ALIASES: Record<string, ChannelKey> = { colorist: 'human', ai: 'machine', director: 'filmmaker' };

/** ?ch=editor, ?ch=filmmaker, ?ch=machine (or their plain words); anything else, or nothing, is CH·01. */
export function channelFromSearch(search: string): ChannelKey {
  const ch = new URLSearchParams(search).get('ch') ?? '';
  return CHANNELS.find((c) => c.key === ch)?.key ?? (Object.hasOwn(ALIASES, ch) ? ALIASES[ch] : 'human');
}

/** The address after a chapter flip: only `ch` changes, as searchForView changes only `view`. The view and the
 *  testers' pins (?stats=1, ?gfx=, ?loops=, ?fx=, ?win=, ?hold=) stay, because each is read from the address when the
 *  page or the wall is built, and a flip that dropped them lost them at the next reload. CH·01 is the page's own
 *  address and carries no `ch`: with nothing else in it the query is '' (the caller then writes the path, since an
 *  empty address keeps the old query). */
export function searchForChannel(search: string, key: ChannelKey): string {
  const q = new URLSearchParams(search);
  if (key === CHANNELS[0].key) q.delete('ch');
  else q.set('ch', key);
  const s = q.toString();
  return s ? `?${s}` : '';
}
