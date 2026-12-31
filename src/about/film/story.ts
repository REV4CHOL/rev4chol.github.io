/** THE FILM'S CAMERA: where it stands, looks and is sharp at every place of the story, and on its way into the black hole. Pure; no DOM.
 *
 *  Places are dots from the building's foot: along the train, up, and out towards us; angles are degrees, 0 along the train and
 *  -90 towards the middle of the ring. The camera rides with the train: it, the city, him and the hole hold their place, the
 *  rails and the clouds go by under them (owner, 2026-12-30: "I want this train in a loop going forever tho, and the background in a loop too"). */
import { SPEED } from '../../works/overseer/city-plan';
import { eased, type Way } from './plan';

export type V3 = readonly [number, number, number];
/** All there is to say about one picture. Everything in it can be mixed with another's. */
export interface Shot {
  eye: V3; yaw: number; pitch: number;
  /** what it is sharp on, how many dots away that is, and how fast it goes soft from there */
  aim: V3; sharp: number; soft: number;
  /** 1: wherever he is before the lens, it is sharp on HIM, not on `aim` (stage.ts knows where he stands: the train takes us round him) */
  his: number;
  /** 1: DEEP FOCUS, everything there is sharp from the nearest to the farthest; only outer space stays soft */
  deep: number;
  rooms: readonly number[]; dark: readonly [god: number, city: number, tower: number, windows: number];
  sign: number; front: number; cut: number;
  lamp: { at: V3; r: number; c: V3 };
  rim: number; line: number; near: number; veil: number;
  light: V3; shade: V3; warm: number;
  /** the hole: how wide it is seen (the tangent of half of it), how bright */
  wide: number; hole: number;
  /** how far round him the train has ridden in a still of this shot, degrees (stage.ts, `still`; the film itself rides by the clock: `lapAt`) */
  lap: number;
  /** 0: the camera rides on the train and the world goes by; 1: it goes along beside the train and keeps its heading in the world, so that the hole
   *  stays before it and the train turns under it */
  hold: number;
  /** 1: the lens stands as upright as HE does, and the ring slopes; 0: as the train does, and the ring lies level (leanOf) */
  lean: number;
  /** the photo, the signal */
  face: number; signal: number;
}

const RAD = Math.PI / 180;
/** RACCORD WITH WORK (owner, 2026-12-31: "whether our POV looking at GOD making sense from Work section's perspective? As in keeping raccord"; their pick: "A: Behind him, as in WORK"). The ring, he, the city and
 *  the clouds stood as WORK has them; the hole stood so many degrees too far round to the right. It went round behind his head, and all that keeps to it went along: the two cameras that hold
 *  their heading on it, the way into it, and the place of the lap at which the page opens. */
export const BEHIND = 47;
/** IT STANDS AS CLOSE TO US AS THERE (owner, 2026-12-31: "the black hole is suppoosed to be closer to us, like in work section"). On WORK its ring is 1.3 times as wide as his metal head and the clouds hide
 *  its foot; here it was 0.83 times, whole in the open sky. So many times as large, and lower (HOLE). */
export const NEARER = 1.5;
const behind = ([x, y, z]: V3): V3 => { const c = Math.cos(BEHIND * RAD), s = Math.sin(BEHIND * RAD); return [x * c + z * s, y, z * c - x * s]; };
/** The building's own units (x out, y back along the train, z up; 260 square) in dots from its foot. */
export const SIZE = 0.118;
const UP = Math.sqrt(2 / 3), PLINTH = 40;
export const inHouse = ([x, y, z]: V3): V3 => [-(y - 130) * SIZE, (z + PLINTH) * UP * SIZE, (x - 130) * SIZE];

const ROOMS = ['grade', 'tank', 'vault', 'cut', 'engine', 'hall', 'cinema', 'coding', 'color', 'directing', 'effects', 'layers', 'claude', 'resolve'] as const;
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
export function stop({ eye, look, focus, ...more }: Stop): Shot {
  const d = [look[0] - eye[0], look[1] - eye[1], look[2] - eye[2]], l = Math.hypot(...d), to = d.map((v) => v / l);
  const aim = typeof focus === 'number' ? (eye.map((v, i) => v + to[i] * focus) as unknown as V3) : inHouse(focus);
  return {
    eye, yaw: Math.atan2(d[2], d[0]) / RAD, pitch: Math.asin(d[1] / l) / RAD, aim, sharp: awayFrom(eye, to, aim), soft: 10, his: 0, deep: 0, rooms: all(1), dark: [0.88, 0.62, 1.45, 0.85], sign: 1, front: 0.1, cut: 0,
    lamp: NO_LAMP, rim: 1.5, line: 1.2, near: 5, veil: 0.8, light: [1.02, 1, 1], shade: [0.8, 0.82, 1.18], warm: 0.25, wide: Math.tan(35 * RAD) * NEARER, hole: 0.85, face: 0, signal: 0, lap: 0, hold: 0, lean: 0, ...more,
  };
}
/** THE RING SLOPES (owner, 2026-12-31: "The track and clouds in our About is not as tilted and uneven like the Work section reference. Our about iteration is too even!"). On WORK he stands upright and the
 *  ring lies 24 degrees off his level. Here the camera took the ring's own upright for its own: so the ring was level in every scene, and he leaned. In the wide scenes the lens stands upright with him
 *  now. UPRIGHT: his own, seen from the train at the beginning of its lap. */
export const UPRIGHT: V3 = [0.1404, 0.9126, 0.3841];
/** the steepest the ring ever gets, degrees: up to half of it all of the slope is there, and from there on it gives way (the house and its words ride on it) */
const STEEP = 14;
/** How far, radians, the lens has to roll for him to stand upright in it, looking so from a camera that has gone `lap` degrees round with the train. */
export function leanOf(yaw: number, pitch: number, lap: number): number {
  const h = heldAt(UPRIGHT, lap, 1), f = lookOf(yaw, pitch), l = Math.hypot(f[0], f[2]), r: V3 = [-f[2] / l, 0, f[0] / l], u: V3 = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]];
  const a = Math.atan2(h[0] * r[0] + h[2] * r[2], h[0] * u[0] + h[1] * u[1] + h[2] * u[2]) / RAD;
  return STEEP * Math.tanh(a / STEEP) * RAD;
}
/** a lens's right and up, rolled by so much */
export const rolled = (r: readonly number[], u: readonly number[], a: number): [right: number[], up: number[]] => { const c = Math.cos(a), s = Math.sin(a); return [r.map((v, i) => v * c + u[i] * s), u.map((v, i) => v * c - r[i] * s)]; };
/** in front of a room: its own lamp, its edges burning, the rest of the house asleep */
const inside = { rim: 2.3, line: 1.8, veil: 0.5, near: 9, sign: 0.3, soft: 7, dark: [0.88, 0.62, 0.6, 0.7] as const, warm: 0.8 };
const skills = { ...inside, sign: 0.75, soft: 8, dark: [0.88, 0.62, 0.6, 0.75] as const, warm: 0.6 };
const ROOFS: V3 = [-86, 102, 118], TRACKING: V3 = behind([-122, 94, 108]), DISC_EYE: V3 = behind([-240, 172, 140]);
const away = (from: V3, yaw: number, pitch: number): V3 => { const d = lookOf(yaw, pitch); return [from[0] + 100 * d[0], from[1] + 100 * d[1], from[2] + 100 * d[2]]; };

/** THE TRAIN RUNS BY ITSELF (owner, 2026-12-30: "I want our cutscene stops to just keep playing, while the train just keep running on its own, never
 *  waiting for any cutscenes"): WORK's own speed, for ever, whatever stop the visitor is at. A lap takes 66 s: up to his face, along his side, behind his
 *  back, through the eclipse (he stands before the hole at about 325 degrees), and again. */
export const BEGINS = -16;
const ROUND = 527;
export const LAP_SECS = (2 * Math.PI * ROUND) / SPEED;
export const lapAt = (t: number): number => BEGINS + (360 * t) / LAP_SECS;
/** WHERE THE TRAIN IS AS THE PAGE BOOTS, by the film's clock, s (owner, 2026-12-31, with a picture of it: "I want About page to start from this angle first, like the train
 *  start here whenever About page boot up"): his great green eye goes by on the left, the hole's light breaks out behind his head, and ten seconds on he stands
 *  before the hole. A still of the first stop has the train at that place of the lap. (55.2 until the hole went round behind him: the train is as much farther, and the hole's light breaks out
 *  behind his crown as it did, both his faces to us.) */
export const STARTS = 55.2 + (BEHIND / 360) * LAP_SECS;
const STARTS_LAP = Math.round(lapAt(STARTS)) - 360;

/** THE TEN STOPS: ten cameras that go with it (owner, 2026-12-30: "I want us to ACTUALLY go behind the GOD, like bruh go circle loop around the GOD and
 *  the entire universe surrounding us"). */
export const STORY: readonly Shot[] = [
  /* up to him: the film opens here */ stop({ lean: 1, lap: STARTS_LAP, eye: [-98, 78, 104], look: [-6, 98, -46], focus: [130, 130, 520], soft: 8, rooms: all(1.35), face: 1 }),
  /* the whole building */ stop({ lean: 1, lap: 0, eye: ROOFS, look: [14, 48, -30], focus: [150, 150, 380], soft: 9, deep: 1, rooms: all(1.35), line: 1.4, face: 1 }),
  /* the dark room */ stop({ ...inside, lap: 44, eye: inHouse([196, 462, 462]), look: inHouse([134, 216, 438]), focus: [110, 236, 455], rooms: lit(['grade'], 0.22), lamp: lampAt([96, 226, 462], 70, [2.6, 0.95, 0.42]), light: [1.12, 0.98, 0.86], shade: [0.95, 0.85, 1.1] }),
  /* the cutting room */ stop({ ...inside, lap: 82, eye: inHouse([486, 250, 376]), look: inHouse([230, 118, 350]), focus: [250, 110, 350], rooms: lit(['cut'], 0.2), lamp: lampAt([236, 104, 356], 80, [0.95, 0.5, 0.22]), light: [1.08, 0.99, 0.9], shade: [0.9, 0.88, 1.1] }),
  /* the eye */ stop({ ...inside, lap: 112, eye: inHouse([500, 236, 290]), look: inHouse([230, 112, 262]), focus: [250, 110, 262], rooms: lit(['hall'], 0.22), lamp: lampAt([236, 104, 266], 70, [0.28, 0.95, 1.35]), light: [0.92, 1.03, 1.08], shade: [0.75, 0.95, 1.12], warm: 0.25 }),
  /* behind him */ stop({ lean: 1, lap: 196, eye: [-128, 70, 128], look: [-22, 112, -120], focus: [130, 130, 300], soft: 7, his: 1, rooms: all(1.3), line: 1.3, front: 0.5, face: 1 }),
  /* CREATIVE */ stop({ ...skills, lap: 238, eye: [-48, 32, 4], look: [-15.3, 14.6, -2.4], focus: [110, 250, 106], rooms: lit(['cinema', 'coding', 'color', 'directing'], 0.22), light: [1.08, 0.99, 0.92] }),
  /* TECHNICAL */ stop({ ...skills, lap: 280, eye: [-8, 31, 52], look: [2.6, 14.8, 15.3], focus: [250, 110, 106], rooms: lit(['effects', 'layers', 'claude', 'resolve'], 0.22) }),
  /* the facts, on the hole's disc (facts-ride.ts) */ stop({ lean: 1, lap: 352 + BEHIND, hold: 1, eye: DISC_EYE, look: away(DISC_EYE, -45.35 - BEHIND, -2.89), focus: 124, soft: 5, his: 1, wide: Math.tan(33 * RAD) * NEARER, hole: 0.46 }),
  /* the long ride */ stop({ lean: 1, lap: 360 + BEHIND, hold: 1, eye: TRACKING, look: away(TRACKING, -34 - BEHIND, -5), focus: [130, 130, 420], soft: 8, deep: 1, rooms: all(1.35), line: 1.4, hole: 0.6, face: 1, signal: 1 }),
];
/** What a way is bent towards, and how long it takes, s. Between two rooms the camera draws back a little; from the eye it goes out and up as his back
 *  comes by; from the last room it stands far off while he passes before the hole. */
const WAYS: readonly { secs: number; by?: Shot }[] = [
  { secs: 3.4 }, { secs: 4.6 }, { secs: 3.6 }, { secs: 3 },
  { secs: 7, by: stop({ lean: 1, lap: 150, eye: [-60, 96, 210], look: [10, 60, -40], focus: [130, 130, 300], soft: 7, rooms: all(1.1), line: 1.4, front: 0.5 }) },
  { secs: 5.4 }, { secs: 4.4 },
  { secs: 8, by: stop({ lean: 1, lap: 345, hold: 1, eye: [-60, 170, 150], look: [-25, 150, -120], focus: [130, 130, 300], soft: 6, rooms: all(1.3), line: 1.4, front: 0.5, hole: 0.75 }) },
  { secs: 4.4 },
];
/** WHERE HE IS THE ONE IN FOCUS (owner, 2026-12-30, of the shot behind the building: "This shot should have focus on GOD instead"; and before the hole: "This shot too"): how much the lens leaves the
 *  building for him, 0..1, by where his middle stands on the picture (0..1 each way) and how far off he is. The ride takes him out of the picture and back:
 *  the lens lets go of him as his middle passes the edge, and is on the building until he comes again. HE HIMSELF, THE RAILS AND THE CLOUDS ARE SHARP IN
 *  EVERY SCENE, wherever the lens is (owner, 2026-12-31: "GOD Must always be in focus, along with the track and clouds in scene 1 and 9 too"; shaders.ts,
 *  INKF): this only says how soft the building and the city are. */
export function onHim(his: number, x: number, y: number, far: number): number {
  const off = Math.max(Math.abs(x - 0.5), 0.6 * Math.abs(y - 0.5)) * 2;
  return his * smooth(clamp((1.45 - off) / 0.45)) * smooth(clamp((far - 120) / 80));
}
/** how fast what is not to be sharp goes soft while he is the one in focus: the building and the city before him */
export const SOFT_ON_HIM = 3;
/** how long the camera takes between two neighbouring stops, s */
export const legSecs = (from: number, to: number): number => WAYS[Math.max(0, Math.min(WAYS.length - 1, Math.min(from, to)))].secs;
/** Where the hole is seen from the train: along, up, out. */
export const HOLE: V3 = behind([0.8485, 0.0262, -0.5286]);

const smooth = eased, clamp = (v: number, a = 0, b = 1): number => Math.min(b, Math.max(a, v));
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
    eye, yaw, pitch, aim, sharp: awayFrom(eye, lookOf(yaw, pitch), aim), soft: n('soft'), his: n('his'), deep: n('deep'),
    rooms: mixed(a.rooms, b.rooms, t), dark: mixed(a.dark, b.dark, t) as unknown as Shot['dark'], sign: n('sign'), front: n('front'), cut: n('cut'),
    lamp: { at: lamp.at, r: lamp.r, c: lamp.c.map((v) => v * glow) as unknown as V3 }, rim: n('rim'), line: n('line'), near: n('near'), veil: n('veil'),
    light: mixed(a.light, b.light, t) as unknown as V3, shade: mixed(a.shade, b.shade, t) as unknown as V3, warm: n('warm'), wide: n('wide'), hole: n('hole'), lap: n('lap'), hold: n('hold'), lean: n('lean'),
    face: both(a.face, b.face), signal: own(a.signal, b.signal),
  };
}
export function shotAt(place: number): Shot {
  const p = clamp(place, 0, STORY.length - 1), i = Math.min(STORY.length - 2, Math.floor(p)), t = p - i;
  if (t === 0 || t === 1) return STORY[i + t];
  const e = smooth(t), by = WAYS[i].by;
  return by ? mixShots(mixShots(STORY[i], by, e), mixShots(by, STORY[i + 1], e), e) : mixShots(STORY[i], STORY[i + 1], e);
}

/** STRAIGHT TO ANY SCENE from wherever the camera is (plan.ts, Leap): round the building at its own distance and height, never through it and past no
 *  scene (tests/about-film-leap.test.ts looks at every pair from all round the lap). */
export const leapShot = (a: Shot, b: Shot, t: number): Shot => mixShots(a, b, eased(t));
/** the camera's shot on any way */
export const shotOn = (w: Way): Shot => (w.leap ? leapShot(shotOn(w.leap.from), STORY[w.to], w.leap.t) : shotAt(w.at));
/** Where a camera stands seen from the train when the train has turned by `lap` degrees under one that keeps its heading in the world. */
export function heldAt([x, y, z]: V3, lap: number, hold: number): V3 {
  const l = lap * hold * RAD, c = Math.cos(l), s = Math.sin(l);
  return [x * c - z * s, y, x * s + z * c];
}
/** How long a leap takes, s: two for the shortest, up to a little over four, more the farther it goes round the building and away from it. `lap` is how far the train has turned
 *  from its nearest whole round. */
export function leapSecs(a: Shot, b: Shot, lap: number): number {
  const p = heldAt(a.eye, lap, a.hold), q = heldAt(b.eye, lap, b.hold), far = Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
  return clamp(1.9 + far / 138, 2, 4.2);
}

/** THE WAY INTO THE HOLE: this long from the press to its ring, s; and this much longer until CONTACT may come. From STREAMS on its light streams
 *  past; from WALLS_AT on all else goes, and a second later (4.8) there are only its walls of light. The film's sound keeps the same clock (owner, 2026-12-31: "have more of a build-up way before, like just after
 *  pressing initiate contact"). */
export const FLIGHT = 4.2, FALL = 1, WALLS_AT = 3.8, STREAMS = 2.9;
/** How much higher the way is, dots, by where the train is as it begins: while he stands before the hole the camera goes up over his shoulder and his head, else straight on. (Where the one gives
 *  way to the other both are clear of him by 26 dots at the least; a height between the two is not.) */
export function overHim(lap: number): number {
  const l = ((lap % 360) + 360) % 360;
  return l > 272 || l < 42 ? 325 : 0;
}
/** A pull that is felt from the first moment and never lets go: 0 to 1, each moment stronger than the one before by the same share. */
const tide = (t: number, k: number): number => (Math.exp(k * t) - 1) / (Math.exp(k) - 1);
/** how much larger the hole is seen at `u` of the way than from where it began: it grows from the first second on, and faster and faster */
export const pullAt = (u: number): number => Math.exp(3.4 * Math.pow(clamp(u), 2.2));
/** `u` 0..1 from the press to the ring. First off the train and over its roofs, then straight on; the hole opens faster and faster. */
export function flightAt(from: Shot, u: number, lap = 0): Shot {
  const t = clamp(u), off = smooth(clamp(t / 0.6)), on = tide(t, 4.4), d = HOLE;
  const over = between(from.eye, [-10, 118, 20], off), to = [Math.atan2(d[2], d[0]) / RAD, Math.asin(d[1]) / RAD], turn = smooth(clamp(t / 0.5));
  return {
    ...from, eye: [over[0] + d[0] * 520 * on, over[1] + d[1] * 520 * on + overHim(lap) * smooth(clamp(t / 0.85)), over[2] + d[2] * 520 * on], yaw: mix(from.yaw, to[0], turn), pitch: mix(from.pitch, to[1], turn),
    sharp: Math.exp(mix(Math.log(from.sharp), Math.log(500), smooth(clamp(t * 1.6)))), front: mix(from.front, 1, off), deep: from.deep * (1 - smooth(clamp(t * 2))),
    wide: from.wide * pullAt(t), hole: mix(from.hole, 1, t), face: from.face * (1 - smooth(clamp(t * 5))), signal: from.signal * (1 - smooth(clamp(t * 5))),
  };
}

/** THE HAND AND THE TRAIN (owner, 2026-12-30: "rumble, camera swaying handheld effect to simulate the weight of the train and the entire atmosphere
 *  around us"): somebody stands on a roof with the camera. Slow sway and a tilt of the horizon, a little unrest, the floor's rumble, and the two
 *  beats of the wheels over each joint of the rails. `k` is how much of it (0: none), `far` how far away the picture is sharp. */
export interface Hand { move: V3; yaw: number; pitch: number; /** radians */ roll: number }
/** the joints of the rails stand this far apart, dots; the second pair of wheels comes this much later, s */
const JOINT = 31, AXLE = 0.13;
const TRAIN = JOINT / SPEED;
export const HAND_MOST = 1.1;
export function handheld(t: number, k: number, far: number): Hand {
  const w = (f: number, p: number): number => Math.sin(t * f * 2 * Math.PI + p);
  // (never in step with itself: no two of its ways have a common beat)
  // (what is heavy moves slowly: the floor rolls and the springs give after each joint, 3 to 5 times a second. At 9 it was a tremor, and the fine drawing of the
  // houses glittered with it: owner, 2026-12-30, "these buildings, like they keep flickering")
  const sway = (a: number): number => 0.55 * w(0.137, a) + 0.30 * w(0.311, a * 1.7 + 1) + 0.15 * w(0.743, a * 2.3 + 2), nerve = (a: number): number => 0.6 * w(1.61, a) + 0.4 * w(2.93, a * 1.9);
  const beat = (u: number): number => { const q = ((u % TRAIN) + TRAIN) % TRAIN; return Math.exp(-q * 5.5) * Math.sin(q * 2 * Math.PI * 2.7); }, knock = beat(t) + 0.65 * beat(t - AXLE), rumble = (a: number): number => (0.6 * w(3.1, a) + 0.4 * w(4.7, a * 1.3)) * (0.65 + 0.35 * w(0.23, a));
  const near = Math.min(1, far / 90), size = Math.min(HAND_MOST, 0.010 * far) * k;
  return {
    move: [size * 0.8 * sway(0.4), size * (0.7 * sway(2.1) + 0.10 * rumble(1) * near + 0.30 * knock * near), size * 0.8 * sway(4.2)],
    yaw: k * (0.42 * sway(1.1) + 0.05 * nerve(0.5) + 0.018 * rumble(2)), pitch: k * (0.32 * sway(3.3) + 0.05 * nerve(2.2) + 0.030 * rumble(4) + 0.105 * knock), roll: (k * (0.55 * sway(5.1) + 0.06 * knock) * Math.PI) / 180,
  };
}

/** How far round, radians, the rails and the clouds have gone by after `t` seconds: the train's own way on WORK, 50 dots a second. */
export const goneBy = (t: number, radius: number): number => ((SPEED * t) / radius) % (2 * Math.PI);

/** WHERE THE HOLE STANDS ON THE GLASS (0..1 across, 0..1 down), from how far it is to the right, up and ahead of the lens. Beside the lens or behind it has no
 *  place there: it is put far out on the side it is on. (Divided by nothing, the place flew off to no end as the hole went by at a right angle, and came back
 *  mirrored; the beams, stronger the farther they reach, lit the whole sky for one picture.) */
export function sideOf(right: number, up: number, ahead: number, tx: number, ty: number): readonly [number, number] {
  const z = Math.max(ahead, 0.02);
  return [(right / z / tx) * 0.5 + 0.5, 0.5 - (up / z / ty) * 0.5];
}
/** How much of its beams is seen: all while it is before the lens, none well before it goes by. */
export const beamsAt = (ahead: number): number => { const k = Math.min(1, Math.max(0, (ahead - 0.08) / 0.3)); return k * k * (3 - 2 * k); };
