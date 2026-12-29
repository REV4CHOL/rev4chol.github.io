import { readFileSync } from 'node:fs';
import { parseFloor, parseJson } from '../src/lib/content';
import { channelProjects, type ChannelKey } from '../src/works/channels';
import { floorToWorld, ISO, WORLD_PAD } from '../src/works/constants';
import { floorLayout, wallBox } from '../src/works/layout';
import type { Box, WorldRect } from '../src/works/life-plan';
import type { Carpet } from '../src/works/slab';

/** A chapter's floor as works/world.ts builds it from the shipped films: its panes, its carpet and the floor's bounds
 *  round it. */
export function chapterFloor(key: ChannelKey): { panes: Box[]; films: number; carpet: Carpet; world: WorldRect } {
  const stream = channelProjects(parseFloor(parseJson(readFileSync('public/content/projects.json', 'utf8'), 'projects.json')), key);
  const placed = floorLayout(stream), carpet: Carpet = { minX: Infinity, maxX: -Infinity, minY: Infinity, maxY: -Infinity, wall: wallBox(placed) };
  const panes = placed.map((b) => {
    const at = floorToWorld(b.u, b.v), ex = (ISO.a * (b.w + b.h)) / 2, ey = (ISO.b * (b.w + b.h)) / 2;
    carpet.minX = Math.min(carpet.minX, at.x - ex); carpet.maxX = Math.max(carpet.maxX, at.x + ex);
    carpet.minY = Math.min(carpet.minY, at.y - ey); carpet.maxY = Math.max(carpet.maxY, at.y + ey);
    return { u0: b.u - b.w / 2, u1: b.u + b.w / 2, v0: b.v - b.h / 2, v1: b.v + b.h / 2 };
  });
  const halo = Math.max(WORLD_PAD, (carpet.maxX - carpet.minX) * 0.3, (carpet.maxY - carpet.minY) * 0.45);
  return { panes, films: panes.length, carpet, world: { minX: carpet.minX - halo, maxX: carpet.maxX + halo, minY: carpet.minY - halo, maxY: carpet.maxY + halo } };
}
