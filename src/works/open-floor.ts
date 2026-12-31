import type { FloorBlank, FloorItem } from '../lib/content';

/** THE FLOOR OF A CATEGORY WITH NOTHING IN IT YET: CODER, until its first app (owner, 2026-12-31: "Develop a new section
 *  call "Coder" ... still retains the same UI/UX as other sections within WORK. I code a lot of apps ... we will get into
 *  this later. Just make the section for me first"; of three pictures: "C: Open floor").
 *
 *  The meadow, the teddy's home, the overseer's seat, the opening and the reach of a drag are all measured from the wall of
 *  films. So an empty category keeps the room of a wall, three by three: gaps, which are measured and never put on the
 *  floor. The first entry the category gets takes its place, and this one is gone. Pure. */
export const OPEN_PLACES = 9;

const openWall = (): FloorBlank[] =>
  Array.from({ length: OPEN_PLACES }, (_, i) => ({ blank: true, gap: true, slug: `gap-${i}`, category: 'human', tileSize: 'normal', position: null }));

/** What a category's floor is laid out from: what stands in it, or the open wall. */
export const floorStream = (items: FloorItem[]): FloorItem[] => (items.length ? items : openWall());
