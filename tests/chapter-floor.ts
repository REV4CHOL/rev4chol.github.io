import { readFileSync } from 'node:fs';
import { parseFloor, parseJson } from '../src/lib/content';
import { channelProjects, type ChannelKey } from '../src/works/channels';
import { floorToWorld, ISO, WORLD_PAD } from '../src/works/constants';
import { floorLayout, wallBox } from '../src/works/layout';
import { floorStream } from '../src/works/open-floor';
import type { Box, WorldRect } from '../src/works/life-plan';
import type { Carpet } from '../src/works/slab';

/** A chapter's floor as works/world.ts builds it from the shipped films: its panes, its carpet and the floor's bounds
 *  round it. `round`: the places its wall is measured by, which are its panes, or on a floor with nothing in it yet
 *  (works/open-floor.ts) the room they would take. */
export function chapterFloor(key: ChannelKey): { panes: Box[]; round: Box[]; films: number; carpet: Carpet; world: WorldRect } {
  const items = channelProjects(parseFloor(parseJson(readFileSync('public/content/projects.json', 'utf8'), 'projects.json')), key);
  const placed = floorLayout(floorStream(items)), carpet: Carpet = { minX: Infinity, maxX: -Infinity, minY: Infinity, maxY: -Infinity, wall: wallBox(placed) };
  const round = placed.map((b) => {
    const at = floorToWorld(b.u, b.v), ex = (ISO.a * (b.w + b.h)) / 2, ey = (ISO.b * (b.w + b.h)) / 2;
    carpet.minX = Math.min(carpet.minX, at.x - ex); carpet.maxX = Math.max(carpet.maxX, at.x + ex);
    carpet.minY = Math.min(carpet.minY, at.y - ey); carpet.maxY = Math.max(carpet.maxY, at.y + ey);
    return { u0: b.u - b.w / 2, u1: b.u + b.w / 2, v0: b.v - b.h / 2, v1: b.v + b.h / 2 };
  });
  const halo = Math.max(WORLD_PAD, (carpet.maxX - carpet.minX) * 0.3, (carpet.maxY - carpet.minY) * 0.45);
  const panes = items.length ? round : [];
  return { panes, round, films: panes.length, carpet, world: { minX: carpet.minX - halo, maxX: carpet.maxX + halo, minY: carpet.minY - halo, maxY: carpet.maxY + halo } };
}
