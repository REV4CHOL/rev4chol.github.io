/** THE FILM'S CAMERA: where it stands, looks and is sharp at every place of the story, and on its way into the black hole. Pure; no DOM.
 *
 *  Places are dots from the building's foot: along the train, up, and out towards us; angles are degrees, 0 along the train and
 *  -90 towards the middle of the ring. The camera rides with the train: it, the city, him and the hole hold their place, the
 *  rails and the clouds go by under them (owner, 2026-12-30: "I want this train in a loop going forever tho, and the background in a loop too"). */
import { SPEED } from '../../works/overseer/city-plan';

export type V3 = readonly [number, number, number];
/** All there is to say about one picture. Everything in it can be mixed with another's. */
export interface Shot {
  eye: V3; yaw: number; pitch: number;
  /** what it is sharp on, how many dots away that is, and how fast it goes soft from there */
  aim: V3; sharp: number; soft: number;
  rooms: readonly number[]; dark: readonly [god: number, city: number, tower: number, windows: number];
  sign: number; front: number; cut: number;
  lamp: { at: V3; r: number; c: V3 };
  rim: number; line: number; near: number; veil: number;
  light: V3; shade: V3; warm: number;
  /** the hole: how wide it is seen (the tangent of half of it), how bright */
  wide: number; hole: number;
  /** the dark blocks by the lens, there or not, one at each side */
  left: number; right: number;
  /** the photo, the facts, the signal */
  face: number; facts: number; signal: number;
}

const RAD = Math.PI / 180;
/** The building's own units (x out, y back along the train, z up; 260 square) in dots from its foot. */
export const SIZE = 0.118;
const UP = Math.sqrt(2 / 3), PLINTH = 40;
export const inHouse = ([x, y, z]: V3): V3 => [-(y - 130) * SIZE, (z + PLINTH) * UP * SIZE, (x - 130) * SIZE];

const ROOMS = ['grade', 'tank', 'vault', 'cut', 'engine', 'hall', 'cinema', 'coding', 'color', 'video', 'layers', 'dream', 'lamp', 'resolve'] as const;
type Room = (typeof ROOMS)[number];
const lit = (on: readonly Room[], off: number): number[] => ROOMS.map((n) => (on.includes(n) ? 1.15 : off));
const all = (v: number): number[] => ROOMS.map(() => v);

/** the direction of a look, dots of the train */
export const lookOf = (yaw: number, pitch: number): V3 => {
  const y = yaw * RAD, p = pitch * RAD;
  return [Math.cos(p) * Math.cos(y), Math.sin(p), Math.cos(p) * Math.sin(y)];
};
interface Stop extends Omit<Partial<Shot>, 'eye' | 'yaw' | 'pitch' | 'sharp' | 'aim'> { eye: V3; look: V3; focus: V3 | number }
const NO_LAMP = { at: [0, 40, 0] as V3, r: 8, c: [0, 0, 0] as V3 };
const lampAt = (at: V3, r: number, c: V3) => ({ at: inHouse(at), r: r * SIZE, c });
const awayFrom = (eye: V3, to: readonly number[], aim: V3): number => Math.max(9, to.reduce((s, v, i) => s + v * (aim[i] - eye[i]), 0));
function stop({ eye, look, focus, ...more }: Stop): Shot {
  const d = [look[0] - eye[0], look[1] - eye[1], look[2] - eye[2]], l = Math.hypot(...d), to = d.map((v) => v / l);
  const aim = typeof focus === 'number' ? (eye.map((v, i) => v + to[i] * focus) as unknown as V3) : inHouse(focus);
  return {
    eye, yaw: Math.atan2(d[2], d[0]) / RAD, pitch: Math.asin(d[1] / l) / RAD, aim, sharp: awayFrom(eye, to, aim), soft: 10, rooms: all(1), dark: [0.58, 0.62, 1.45, 0.85], sign: 1, front: 0.1, cut: 0,
    lamp: NO_LAMP, rim: 1.5, line: 1.2, near: 5, veil: 0.8, light: [1.02, 1, 1], shade: [0.8, 0.82, 1.18], warm: 0.25, wide: Math.tan(35 * RAD), hole: 0.85, left: 0, right: 0, face: 0, facts: 0, signal: 0, ...more,
  };
}
/** in front of a room: its own lamp, its edges burning, the rest of the house asleep */
const inside = { rim: 2.3, line: 1.8, veil: 0.5, near: 9, sign: 0.3, soft: 7, dark: [0.58, 0.62, 0.6, 0.7] as const, warm: 0.8 };
const skills = { ...inside, sign: 0.75, soft: 8, dark: [0.58, 0.62, 0.6, 0.75] as const, warm: 0.6 };
const OPEN: V3 = [-66, 104, 96], TRACKING: V3 = [-118, 92, 104];
const away = (from: V3, yaw: number, pitch: number): V3 => { const d = lookOf(yaw, pitch); return [from[0] + 100 * d[0], from[1] + 100 * d[1], from[2] + 100 * d[2]]; };

/** THE TEN STOPS, as the owner approved them in the stills of 2026-12-30. */
export const STORY: readonly Shot[] = [
  /* the whole building */ stop({ eye: OPEN, look: [10, 37, -12], focus: [150, 150, 380], soft: 12, rooms: all(1.35), line: 1.4, left: 1, face: 1 }),
  /* up to him */ stop({ eye: OPEN, look: [10, 90, -12], focus: [130, 130, 520], soft: 11, face: 1 }),
  /* the dark room */ stop({ ...inside, eye: inHouse([196, 462, 462]), look: inHouse([134, 216, 438]), focus: [110, 236, 455], rooms: lit(['grade'], 0.22), lamp: lampAt([96, 226, 462], 70, [2.6, 0.95, 0.42]), light: [1.12, 0.98, 0.86], shade: [0.95, 0.85, 1.1] }),
  /* the cutting room */ stop({ ...inside, eye: inHouse([486, 250, 376]), look: inHouse([230, 118, 350]), focus: [250, 110, 350], rooms: lit(['cut'], 0.2), lamp: lampAt([236, 104, 356], 80, [0.95, 0.5, 0.22]), light: [1.08, 0.99, 0.9], shade: [0.9, 0.88, 1.1] }),
  /* the eye */ stop({ ...inside, eye: inHouse([500, 236, 290]), look: inHouse([230, 112, 262]), focus: [250, 110, 262], rooms: lit(['hall'], 0.22), lamp: lampAt([236, 104, 266], 70, [0.28, 0.95, 1.35]), light: [0.92, 1.03, 1.08], shade: [0.75, 0.95, 1.12], warm: 0.25 }),
  /* the train and him */ stop({ eye: [-138, 84, 172], look: [58, 73, -58], focus: [130, 130, 300], soft: 8, rooms: all(1.3), line: 1.3, front: 0.5, right: 1, face: 1 }),
  /* CREATIVE */ stop({ ...skills, cut: 46, eye: inHouse([262, 552, 180]), look: inHouse([128, 250, 104]), focus: [110, 250, 106], rooms: lit(['cinema', 'coding', 'color', 'video'], 0.22), light: [1.08, 0.99, 0.92] }),
  /* TECHNICAL */ stop({ ...skills, cut: 24, eye: inHouse([552, 262, 180]), look: inHouse([250, 128, 106]), focus: [250, 110, 106], rooms: lit(['layers', 'dream', 'lamp', 'resolve'], 0.22) }),
  /* the facts, in the hole's dark */ stop({ eye: OPEN, look: [-20.5, 111.6, 55], focus: 90, soft: 10, hole: 0.55, facts: 1 }),
  /* the long ride */ stop({ eye: TRACKING, look: away(TRACKING, -34, -5), focus: [130, 130, 420], soft: 9, rooms: all(1.35), line: 1.4, hole: 0.6, face: 1, signal: 1 }),
];
/** Where the hole is seen from the train: along, up, out. */
export const HOLE: V3 = [0.8467, 0.0698, -0.5275];

const smooth = (t: number): number => t * t * (3 - 2 * t), clamp = (v: number, a = 0, b = 1): number => Math.min(b, Math.max(a, v));
const mix = (a: number, b: number, t: number): number => a + (b - a) * t;
const mixed = (a: readonly number[], b: readonly number[], t: number): number[] => a.map((v, i) => mix(v, b[i], t));
/** Between two places the camera goes round the building, never through it: its angle, its distance and its height each on their own. */
export function between(a: V3, b: V3, t: number): V3 {
  const A = Math.atan2(a[2], a[0]), B = Math.atan2(b[2], b[0]), ra = Math.hypot(a[0], a[2]), rb = Math.hypot(b[0], b[2]);
  let turn = B - A;
  turn -= Math.round(turn / (2 * Math.PI)) * 2 * Math.PI;
  const at = A + turn * t, r = mix(ra, rb, t) + 5 * Math.sin(Math.PI * t) * Math.min(1, Math.abs(turn));
  return [Math.cos(at) * r, mix(a[1], b[1], t), Math.sin(at) * r];
}
export function mixShots(a: Shot, b: Shot, t: number): Shot {
  const n = <K extends keyof Shot>(k: K): number => mix(a[k] as unknown as number, b[k] as unknown as number, t);
  let turn = b.yaw - a.yaw;
  turn -= Math.round(turn / 360) * 360;
  // (what a stop alone has comes in its last third and is gone in its first)
  const own = (p: number, q: number): number => Math.max(p * (1 - smooth(clamp(t * 3))), q * smooth(clamp(t * 3 - 2))), both = (p: number, q: number): number => (p && q ? mix(p, q, t) : own(p, q));
  const lampA = Math.max(...a.lamp.c), lampB = Math.max(...b.lamp.c), lamp = t < 0.5 ? a.lamp : b.lamp, glow = lampA && lampB ? Math.abs(1 - 2 * t) : lampA ? 1 - smooth(clamp(t * 2)) : smooth(clamp(t * 2 - 1));
  // (it stays sharp on what it leaves, then on what it comes to, and never on the air between them)
  const eye = between(a.eye, b.eye, t), yaw = a.yaw + turn * t, pitch = n('pitch'), aim = mixed(a.aim, b.aim, t) as unknown as V3;
  return {
    eye, yaw, pitch, aim, sharp: awayFrom(eye, lookOf(yaw, pitch), aim), soft: n('soft'),
    rooms: mixed(a.rooms, b.rooms, t), dark: mixed(a.dark, b.dark, t) as unknown as Shot['dark'], sign: n('sign'), front: n('front'), cut: n('cut'),
    lamp: { at: lamp.at, r: lamp.r, c: lamp.c.map((v) => v * glow) as unknown as V3 }, rim: n('rim'), line: n('line'), near: n('near'), veil: n('veil'),
    light: mixed(a.light, b.light, t) as unknown as V3, shade: mixed(a.shade, b.shade, t) as unknown as V3, warm: n('warm'), wide: n('wide'), hole: n('hole'),
    left: both(a.left, b.left), right: both(a.right, b.right), face: both(a.face, b.face), facts: own(a.facts, b.facts), signal: own(a.signal, b.signal),
  };
}
export function shotAt(place: number): Shot {
  const p = clamp(place, 0, STORY.length - 1), i = Math.min(STORY.length - 2, Math.floor(p)), t = p - i;
  return t === 0 ? STORY[i] : t === 1 ? STORY[i + 1] : mixShots(STORY[i], STORY[i + 1], smooth(t));
}

/** THE WAY INTO THE HOLE: this long from the press to its ring, s; and this much longer until only its walls are seen. */
export const FLIGHT = 2.7, FALL = 0.9;
/** `u` 0..1 from the press to the ring. First off the train and over its roofs, then straight on; the hole opens faster and faster. */
export function flightAt(from: Shot, u: number): Shot {
  const t = clamp(u), off = smooth(clamp(t / 0.62)), on = t * t * t, d = HOLE;
  const over = between(from.eye, [-10, 118, 20], off), to = [Math.atan2(d[2], d[0]) / RAD, Math.asin(d[1]) / RAD], turn = smooth(clamp(t / 0.5));
  return {
    ...from, eye: [over[0] + d[0] * 520 * on, over[1] + d[1] * 520 * on, over[2] + d[2] * 520 * on], yaw: mix(from.yaw, to[0], turn), pitch: mix(from.pitch, to[1], turn),
    sharp: Math.exp(mix(Math.log(from.sharp), Math.log(500), smooth(clamp(t * 1.6)))), front: mix(from.front, 1, off), left: 0, right: 0,
    wide: from.wide * Math.exp(3.4 * Math.pow(t, 2.6)), hole: mix(from.hole, 1, t), face: from.face * (1 - smooth(clamp(t * 5))), signal: from.signal * (1 - smooth(clamp(t * 5))), facts: 0,
  };
}

/** How far round, radians, the rails and the clouds have gone by after `t` seconds: the train's own way on WORK, 50 dots a second. */
export const goneBy = (t: number, radius: number): number => ((SPEED * t) / radius) % (2 * Math.PI);
