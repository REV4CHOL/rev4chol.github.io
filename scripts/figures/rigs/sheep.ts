/** THE ELECTRIC SHEEP, as THE LIST builds it (buildSheep), given clips: it breathes and hops in place, it turns
 *  round, and it trots toward each of the floor's four ways. */
import { buildSheep } from '../../../src/works/list-machines';
import { breathe, hop, TAU, type FigureDef } from '../figures';

const trot = (turn: number) => ({ frames: 12, pose: (i: number, n: number) => ({ open: breathe(i, n, 0.12, 0.3), rise: hop(i, n, 3, 2), turn }) });

export const figure: FigureDef = {
  name: 'sheep', scale: 1.6, ground: -10.5, build: buildSheep,
  clips: {
    idle: { frames: 24, pose: (i, n) => ({ open: breathe(i, n, 0.1, 0.42), rise: hop(i, n, 2, 2) }) },
    turn: { frames: 16, pose: (i, n) => ({ open: 0.2, turn: (i / n) * TAU }) },
    'move.sw': trot(0),
    'move.se': trot(Math.PI / 2),
    'move.ne': trot(Math.PI),
    'move.nw': trot(-Math.PI / 2),
  },
};
