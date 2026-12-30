/** THE FOURTEEN ROOMS: where each stands in the house and what lives in it. The order is the building's own (a room's number is its place here; the
 *  shader dims it by that number); the same list with the painters of what never moves is the bench's house.js. */
import { claude } from './claude';
import { directing } from './directing';
import { effects } from './effects';
import type { Box } from './live';
import type { RoomLife } from './room';
import { SKILLS } from './skills';
import { STUDIO } from './studio';

export interface Room extends Box { id: string; life: RoomLife }
const wide = (id: keyof typeof STUDIO, face: Box['face'], z: number, h: number, d: number): Room => ({ id, face, u: 2, w: 214, z, h, d, life: STUDIO[id] });
const small = (id: string, face: Box['face'], u: number, z: number, life: RoomLife): Room => ({ id, face, u, w: 105, z, h: 90, d: 36, life });
export const ROOMS: readonly Room[] = [
  wide('grade', 'L', 410, 96, 48), wide('tank', 'R', 410, 96, 48), wide('vault', 'L', 310, 88, 44), wide('cut', 'R', 310, 88, 46), wide('engine', 'L', 204, 94, 48), wide('hall', 'R', 204, 94, 48),
  small('cinema', 'L', 2, 102, SKILLS.cinema), small('coding', 'L', 109, 102, SKILLS.coding), small('color', 'L', 2, 0, SKILLS.color), small('directing', 'L', 109, 0, directing),
  small('effects', 'R', 109, 102, effects), small('layers', 'R', 2, 102, SKILLS.layers), small('claude', 'R', 109, 0, claude), small('resolve', 'R', 2, 0, SKILLS.resolve),
];
