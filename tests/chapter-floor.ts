import { readFileSync } from 'node:fs';
import { aspectRatio, isBlank, parseFloor, parseJson } from '../src/lib/content';
import { channelProjects, type ChannelKey } from '../src/works/channels';
import { CARD_H, CARD_W, cardSize, ISO, rowAxisWorld, SEAM, SIZE_MUL_LARGE, STEP_W, WORLD_PAD } from '../src/works/constants';
import { floorLayout, packRows, rowsOf } from '../src/works/layout';
import { paneBox, type Box, type WorldRect } from '../src/works/life-plan';

/** A chapter's floor as works/world.ts builds it from the shipped films: its panes, its carpet (the open gaps measured
 *  with them) and the floor's bounds round it. */
export function chapterFloor(key: ChannelKey): { panes: Box[]; films: number; carpet: WorldRect; world: WorldRect } {
  const stream = channelProjects(parseFloor(parseJson(readFileSync('public/content/projects.json', 'utf8'), 'projects.json')), key);
  const placed = floorLayout(stream, key);
  const bySlug = new Map(placed.map((p) => [p.slug, p]));
  const cards = new Map(stream.map((it) => [it.slug, isBlank(it) ? { cw: CARD_W, ch: CARD_H } : cardSize(aspectRatio(it.aspect), bySlug.get(it.slug)!.tall === true)]));
  const packedU = packRows(placed, (p) => cards.get(p.slug)!.cw, SEAM, STEP_W);
  const panes: Box[] = [], held: Box[] = [];
  const carpet: WorldRect = { minX: Infinity, maxX: -Infinity, minY: Infinity, maxY: -Infinity };
  for (const it of stream) {
    const pl = bySlug.get(it.slug)!, at = rowAxisWorld(packedU.get(it.slug)!, pl.row + (rowsOf(pl) - 1) / 2);
    const { cw, ch } = cards.get(it.slug)!, mul = pl.span === 2 ? SIZE_MUL_LARGE : 1;
    const ex = ((Math.abs(ISO.a) * cw + Math.abs(ISO.c) * ch) / 2) * mul, ey = ((Math.abs(ISO.b) * cw + Math.abs(ISO.d) * ch) / 2) * mul;
    carpet.minX = Math.min(carpet.minX, at.x - ex); carpet.maxX = Math.max(carpet.maxX, at.x + ex);
    carpet.minY = Math.min(carpet.minY, at.y - ey); carpet.maxY = Math.max(carpet.maxY, at.y + ey);
    if (!(isBlank(it) && it.gap)) (isBlank(it) ? held : panes).push(paneBox(at.x, at.y, cw, ch, mul));
  }
  const halo = Math.max(WORLD_PAD, (carpet.maxX - carpet.minX) * 0.3, (carpet.maxY - carpet.minY) * 0.45);
  return { panes: [...panes, ...held], films: panes.length, carpet, world: { minX: carpet.minX - halo, maxX: carpet.maxX + halo, minY: carpet.minY - halo, maxY: carpet.maxY + halo } };
}
