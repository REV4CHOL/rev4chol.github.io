/** WHERE THE CITY'S CARS AND TRAMS COME FROM AND GO. Each keeps to its own plate: at the plate's end it is back at the start, while the one on the next plate goes on
 *  in its place. No car drives through the building's plate, nor off the first and the last: there one was gone at once, half a car over the edge, and another stood
 *  there. Now it drives in as through a gate, its front held at the end of the road, and comes out of the next one the same way. Pure. */
import { MOMENTS, OF_ONE } from '../../works/overseer/city-plan';

/** dots of the city: a leap longer than this is a car's; the places in a row of people are closer */
const FAR = 20;
export interface Road { /** which way it goes */ way: 1 | -1; /** where it is gone and where it is back */ out: number; back: number; /** does the road end there */ ends: boolean; starts: boolean }
/** `plate`: whose each moving part is. A plate's +x is towards the plate before it. */
export function roadsOf(poses: Int16Array, plate: readonly number[], unit: number): (Road | null)[] {
  const at = (p: number, i: number, k: number): number => poses[(p * MOMENTS + ((i + MOMENTS) % MOMENTS)) * OF_ONE + 9 + k] / unit;
  const leaps = plate.map((_, p) => { for (let i = 0; i < MOMENTS; i++) if (Math.abs(at(p, i + 1, 0) - at(p, i, 0)) > FAR) return i; return -1; });
  const lane = (p: number, q: number): boolean => leaps[q] === leaps[p] && Math.abs(at(p, leaps[p], 2) - at(q, leaps[q], 2)) < 1;
  return plate.map((mine, p) => {
    const i = leaps[p];
    if (i < 0) return null;
    const step = at(p, i, 0) - at(p, i - 1, 0), way = at(p, i + 1, 0) < at(p, i, 0) ? 1 : -1, on = (n: number): boolean => plate.some((other, q) => other === mine + n && leaps[q] >= 0 && lane(p, q));
    return { way, out: at(p, i, 0) + step, back: at(p, i + 1, 0), ends: !on(-way), starts: !on(way) };
  });
}
/** how much of its length is seen with its middle at `x`: `half`, half its length */
export function seenOf(road: Road | null, x: number, half: number): number {
  if (!road || half <= 0) return 1;
  const left = road.ends ? (road.out - x) * road.way : half, come = road.starts ? (x - road.back) * road.way : half;
  return Math.max(0, Math.min(1, left / half, come / half));
}
