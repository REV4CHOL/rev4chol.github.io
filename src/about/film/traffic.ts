/** HOW THE CITY'S TRAMS AND BOATS GO ABOUT (owner, 2026-12-31: "The city train need to fix the traffic, I see a city getting squeezed into the REVACHOL buildings every
 *  now and then, looking too illogical"). Until then each kept to its own plate and leapt back to its start; at the building, where the next one could not go on in its
 *  place, it was drawn shorter and shorter against the wall. Now none is ever cut short, gone or there at once. The building parts the city in two, and each half has its own
 *  trams and boats. THE TRAMS ride along their beam and back, and wait at the ends as at a terminus. THE BOATS go round: down one side of the canal, up the other, and turn
 *  where there is room, before the building and before the station (or the first footbridge, whose stairs leave none). They pass the two houses that slide together over the
 *  canal while these stand apart, and wait for it if need be. WORK's own city keeps its ways: its building's place is empty.
 *
 *  All of it comes from the time alone. Dots of the city: `along` the train, backwards from the middle of the first plate, and `z` across it. Pure. */
import { MOMENTS, OF_ONE } from '../../works/overseer/city-plan';

/** from the middle of one plate to the next, and over how many of those dots a thing turns from the one's heading to the other's */
export const PLATE = 43.8, BEND = 12;
/** the middle of the canal, under the beam; how far from it the boats keep; half the way of a boat's turn, in dots at the speed it comes with, by the angle */
const MIDDLE = -7.2, LANE = 3.3, WIDE = 2 * LANE, TURN = Math.PI * WIDE;
/** the baker's own size of a dot; and how much deeper than in WORK a boat lies, or the heads of its people would go through the footbridges */
const DOT = 0.4, DEEPER = 0.35;

interface Half {
  /** the trams' two stops, one after the other along the beam, and when the first of them leaves */ stops: readonly (readonly [number, number])[]; leaves: number;
  /** where the boats begin to turn, at either end; how many there are; how long once round takes, s */ from: number; to: number; boats: number; secs: number;
  /** WHERE A BOAT IS WHEN: s, dots gone since it left `from`, dots a second. From one of these to the next its speed goes over smoothly; the last is the first, once round on. */
  when: readonly (readonly [number, number, number])[];
}
/** a tram's ride and its whole round, s; and how long after the one before it each leaves */
const RIDE = 12, ROUND = 32, AFTER = 0.6;
const FRONT: Half = {
  stops: [[7, 29.2], [28, 60], [66, 101.2]], leaves: 9.4,
  from: 20.8, to: 100.8, boats: 5, secs: 80,
  // (the houses over the canal stand open from 12 to 20 of every 16 s: one boat goes through each way, and the next has its place 16 s later)
  when: [[9.3, 6.1, 0], [12.1, 10.6, 3.2], [19.85, 35.4, 3.2], [34.8, 80, 2.1], [45.2, 80 + TURN, 2.1], [60.1, 124.6 + TURN, 3.2], [67.85, 149.4 + TURN, 3.2], [71.9, 160 + TURN, 2.2], [81.2, 160 + 2 * TURN, 2.2], [86.3, 166.1 + 2 * TURN, 0], [89.3, 166.1 + 2 * TURN, 0]],
};
const REAR: Half = {
  stops: [[161.7, 188.6], [188.6, 215.5], [215.5, 242.4]], leaves: 1.4,
  from: 162, to: 240.4, boats: 7, secs: 80,
  when: [[0, 0, 2.1], [29.7, 78.4, 2.1], [40, 78.4 + TURN, 2.1], [69.7, 156.8 + TURN, 2.1], [80, 156.8 + 2 * TURN, 2.1]],
};

export interface Rider { tram: boolean; half: Half; /** which of them it is */ nth: number; y: number }
/** dots: a part that leaps farther than this between two of its moments is a tram or a boat in WORK's city; the places in a row of people are closer */
const FAR = 20;
/** Which of the city's moving parts ride here, by their number; the others move as they always did. */
export function ridersOf(poses: Int16Array, unit: number): (Rider | null)[] {
  let trams = 0, boats = 0;
  return Array.from({ length: poses.length / (MOMENTS * OF_ONE) }, (_, p) => {
    const at = (i: number, k: number): number => poses[(p * MOMENTS + (i % MOMENTS)) * OF_ONE + 9 + k] / unit, y = at(0, 1);
    if (!Array.from({ length: MOMENTS }, (_, i) => Math.abs(at(i + 1, 0) - at(i, 0))).some((d) => d > FAR)) return null;
    if (y > 12) { const n = trams++, first = n < FRONT.stops.length; return { tram: true, half: first ? FRONT : REAR, nth: first ? n : n - FRONT.stops.length, y }; }
    const n = boats++, first = n < FRONT.boats;
    return { tram: false, half: first ? FRONT : REAR, nth: first ? n : n - FRONT.boats, y: y - DEEPER };
  });
}

const smooth = (v: number): number => { const k = v < 0 ? 0 : v > 1 ? 1 : v; return k * k * (3 - 2 * k); };
const within = (t: number, all: number): number => ((t % all) + all) % all;
/** how far a boat has gone at `t` */
function gone({ when, secs }: Half, t: number): number {
  const u = when[0][0] + within(t - when[0][0], secs);
  let i = 0;
  while (i < when.length - 2 && when[i + 1][0] <= u) i++;
  const a = when[i], b = when[i + 1], s = b[0] - a[0], k = (u - a[0]) / s, l = 1 - k;
  return a[1] * l * l * (1 + 2 * k) + b[1] * k * k * (3 - 2 * k) + s * k * l * (a[2] * l - b[2] * k);
}
/** Where one is: along, across, and which way its bow points in its plate's own x and z (a tram's two ends are alike). */
export function whereAt({ tram, half, nth }: Rider, t: number, out: Float64Array): void {
  if (tram) {
    // (the one in front leaves first, there and back: they never come nearer than at their stops)
    const u = within(t - half.leaves, ROUND), [a, b] = half.stops[nth], last = half.stops.length - 1;
    out[0] = a + (b - a) * (smooth((u - (last - nth) * AFTER) / RIDE) - smooth((u - ROUND / 2 - nth * AFTER) / RIDE));
    out[1] = MIDDLE; out[2] = 1; out[3] = 0;
    return;
  }
  const long = half.to - half.from, once = long + TURN, s = within(gone(half, t + (nth * half.secs) / half.boats), 2 * once);
  // (the way back is the way there, seen from the other side)
  const way = s < once ? 1 : -1, d = s < once ? s : s - once, a = d > long ? (d - long) / WIDE : 0, sin = Math.sin(a), cos = Math.cos(a);
  // A TURN: it slows of itself, nearly on the spot across the canal, where it has two dots to either wall; the bow comes round a little later than the way does
  out[0] = (half.from + half.to) / 2 + way * (Math.min(d, long) - long / 2 + LANE * (2 * sin - (sin * sin * sin) / 2));
  out[1] = MIDDLE + (way * LANE * (cos + cos * cos * cos)) / 2;
  const bow = a - (sin * cos) / 2;
  out[2] = -way * Math.cos(bow); out[3] = -way * Math.sin(bow);
}
const now = new Float64Array(4);
/** ...and as the train has it: three rows of four (its turn, its place). Over a seam it goes from one plate's three ways to the next one's little by little. */
export function rideAt(rider: Rider, t: number, plates: readonly ArrayLike<number>[], out: Float64Array): void {
  whereAt(rider, t, now);
  const p = Math.floor(now[0] / PLATE), x = now[0] - p * PLATE, a = plates[p], b = plates[p + 1], k = smooth((x - PLATE / 2) / BEND + 0.5), l = 1 - k, c = now[2], s = now[3];
  for (let r = 0; r < 3; r++) {
    const X = a[r] * l + b[r] * k, Y = a[3 + r] * l + b[3 + r] * k, Z = a[6 + r] * l + b[6 + r] * k;
    out[r * 4] = X * c + Z * s; out[r * 4 + 1] = Y; out[r * 4 + 2] = Z * c - X * s;
    out[r * 4 + 3] = (b[r] * k * PLATE - X * x + Y * rider.y + Z * now[1]) / DOT + a[9 + r] * l + b[9 + r] * k;
  }
}
