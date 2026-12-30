/** ALIVE OUT ON THE HOUSE: the crew on the sign and on the roof, the lift in its glass shaft, the film that runs beside it. The house's own
 *  units: x out, y back along the train, z up. */
import { clamp, lerp, mod, Trip, type Live } from './live';
import { BELT } from './pieces';
import { cG, cK, cP, cU, cW, tints } from './room';

const ROOF = 518, FRONT = 260;
/** the sign's letters, as the bench's tower3d.js measures and stands them: the middle of each along y, and the height of their tops */
const LETTER = { R: 311, E: 267, V: 221, A: 170, C: 117, H: 69, O: 20, L: -12 } as const, TOPS = 589, FACE = 96, BEAM = 543;
/** A painted letter's middle along y and the height of its top (painted.ts `tops`). */
export interface Top { y: number; z: number }
/** what painted.ts gives for REVACHOL, left to right: within a few units of this, everybody keeps the places above */
const AS_DRAWN = [311, 267, 220.5, 169.5, 117, 69, 19.5, -26].map((y) => ({ y, z: TOPS })), NEAR = 4;
/** Those who stand on the sign's letters: the places above, or for another name the real letters nearest to them. */
export function crewFor(tops?: readonly Top[]): { welder: Trip; clapper: Trip } {
  const drawn = !tops?.length || (tops.length === AS_DRAWN.length && tops.every((t, i) => Math.abs(t.y - AS_DRAWN[i].y) <= NEAR && Math.abs(t.z - TOPS) <= NEAR));
  const on = (y: number): [number, number, number] => {
    if (drawn) return [FACE, y, TOPS];
    const t = tops.reduce((best, t) => (Math.abs(t.y - y) < Math.abs(best.y - y) ? t : best));
    return [FACE, t.y, t.z];
  };
  // (the clapper flies over the tallest)
  const over = (drawn ? TOPS : Math.max(...tops.map((t) => t.z))) + 46;
  const R = on(LETTER.R), E = on(LETTER.E), C = on(LETTER.C), H = on(LETTER.H), O = on(LETTER.O), L = on(LETTER.L);
  return {
    welder: new Trip('ballcrab', C, [['do', 'act', 2], ['to', ...H, 1.7], ['do', 'act', 2], ['to', ...O, 1.7], ['do', 'act', 2], ['to', ...H, 1.7], ['do', 'act', 1], ['to', ...C, 1.7], ['to', ...E, 4], ['do', 'act', 2], ['to', ...C, 4]]),
    clapper: new Trip('slatebird', L, [['do', 'act', 1], ['do', 'idle', 0.8], ['do', 'act', 1], ['to', FACE + 4, 60, over, 1.2], ['to', FACE + 4, 230, over, 2.2], ['to', ...R, 1.2], ['do', 'act', 1], ['do', 'idle', 0.8], ['do', 'act', 1], ['to', FACE + 4, 230, over, 1.2], ['to', FACE + 4, 60, over, 2.2], ['to', ...L, 1.2]]),
  };
}
const patrol = new Trip('beetle', [104, 326, BEAM], [['to', 104, 200, BEAM, 3.2], ['do', 'act', 1], ['to', 104, 60, BEAM, 3.6], ['do', 'act', 1], ['to', 104, -36, BEAM, 2.6], ['do', 'act', 1], ['to', 104, 326, BEAM, 8]]);
const highWalker = new Trip('reelsnail', [86, 300, 605], [['to', 86, 160, 605, 7], ['do', 'act', 1.34], ['to', 86, 10, 605, 7.4], ['do', 'act', 1.34], ['to', 86, 300, 605, 13]]);
const lookout = new Trip('camheron', [206, 176, ROOF], [['do', 'act', 1.34], ['do', 'idle', 1], ['to', 206, 206, ROOF, 1.6], ['do', 'act', 1.34], ['to', 150, 206, ROOF, 2.6], ['do', 'act', 1.34], ['do', 'idle', 1], ['to', 150, 176, ROOF, 1.6], ['do', 'act', 1.34], ['to', 206, 176, ROOF, 2.6]]);
const roofSheep = new Trip('sheep', [130, 240, ROOF], [['do', 'idle', 1], ['to', 180, 240, ROOF, 2.6], ['do', 'turn', 1.34], ['do', 'idle', 0.8], ['to', 130, 240, ROOF, 2.6], ['do', 'turn', 1.34]]);
const MASTS = [[70, 14, 74], [18, 18, 96], [90, 22, 44]] as const, VENTS = [44, 84] as const;
const light = tints('183,156,255', 0.12, 0.72, 6), dark = tints('129,112,255', 0.12, 0.72, 6);

export function onTheRoof(k: Live, { welder, clapper }: ReturnType<typeof crewFor>): void {
  const t = k.t;
  k.outside(5008);
  const w = k.go(welder);
  k.go(patrol); k.go(highWalker); k.go(clapper); k.go(roofSheep); k.go(lookout);
  // the drone goes round and round above them all
  const a = t * 0.42, c = Math.cos(a), s = Math.sin(a), x = 130 + 138 * c, y = 130 + 176 * s, z = ROOF + 138 + 8 * Math.sin(t * 1.3);
  k.spr('dronefly', t % 6 < 1 ? 'act' : k.way(-138 * s, 176 * c), x, y, z);
  // the vents breathe
  for (let v = 0; v < 2; v++) for (let n = 0; n < 9; n++) { const q = (t * 0.3 + n / 9 + v * 0.4) % 1, e = Math.round(5 + q * 12); k.dot(222 + 12 * q + 4 * Math.sin(q * 7 + n), VENTS[v] - 6 * q, ROOF + 26 + q * 56, (q < 0.4 ? light : dark)(0.72 * (1 - q)), e, Math.round(e * 0.75)); }
  k.shines(true);
  for (let i = 0; i < MASTS.length; i++) if ((t + i * 0.7) % 2 < 1) k.dot(MASTS[i][0] - 1, MASTS[i][1], ROOF + MASTS[i][2] + 2, cP[4], 4, 4);
  if (w.steps[w.step][0] === 'do') for (let i = 0; i < 6; i++) { const q = (t * 2.2 + i * 0.17) % 1, r = Math.sin(i * 2.4 + Math.floor(t * 2.2 + i * 0.17)); k.dot(FACE + 8, w.v + 10 + r * 16 * q, w.z + 8 + 14 * q - 26 * q * q, q < 0.4 ? cW[7] : i % 2 ? cG[6] : cW[6], 2, 2, 8); }
}

/** THE LIFT: from floor to floor all day; at each stop its rider leaves by the door in the corner and another comes in. */
const FLOORS = [12, 322, 114, 422, 216, 12, 216, 422, 114, 322] as const, DWELL = 2.4, CAB = 224, WIDE = 33;
const lift = new Trip('', [CAB, CAB, FLOORS[0]], FLOORS.flatMap((z, i) => [['do', '', DWELL], ['to', CAB, CAB, FLOORS[(i + 1) % FLOORS.length], 1 + Math.abs(FLOORS[(i + 1) % FLOORS.length] - z) / 105]] as const));
const RIDERS = ['ballcrab', 'scopeturtle', 'slatebird', 'beetle'] as const;
export function theLift(k: Live): void {
  const l = lift.at(k.t), z = Math.round(l.z), stop = l.round * FLOORS.length + (l.step >> 1), still = l.step % 2 === 0, a = CAB + 1, b = CAB + WIDE, w = WIDE;
  k.outside(5005); k.shines(true);
  // its two far walls lit, its floor, its roof; the posts and the glass towards us
  k.back(a, CAB, z, w, 58, cU[7]); k.side(CAB, a, z, w, 58, cU[6]); k.back(a, CAB + 1, z + 46, w, 8, cU[10]); k.side(CAB + 1, a, z + 46, w, 8, cU[9]);
  for (let i = 0; i < 2; i++) { k.back(a + 9 + i * 12, CAB + 1, z + 3, 2, 42, cU[8]); k.side(CAB + 1, a + 9 + i * 12, z + 3, 2, 42, cU[8]); }
  k.top(a, a, z, w, w, cU[5]); k.box(CAB, CAB, z + 58, w + 2, w + 2, 5, cU[7], cU[10], cU[9]); k.box(CAB, CAB, z - 4, w + 2, w + 2, 4, cU[6], cU[9], cU[8]);
  k.back(CAB, b, z, 2, 58, cU[9]); k.back(b, b, z, 2, 58, cU[10]); k.side(b, CAB, z, 2, 58, cU[8]); k.side(b, b, z, 2, 58, cU[9]);
  k.back(CAB + 2, b, z, w - 2, 58, 'rgba(220,207,255,.09)'); k.side(b, CAB + 2, z, w - 2, 58, 'rgba(220,207,255,.09)');
  k.line(CAB + 17, CAB + 17, z + 63, CAB + 17, CAB + 17, ROOF, cK[6]);
  // a lamp on its roof: lime while it goes, pink while the door is open
  k.dot(CAB + 16, CAB + 26, z + 69, still ? cP[4] : cG[5], 5, 5);
  k.shines(false);
  const out = clamp(l.since / 1.1), inn = clamp((l.since - 1.2) / 1.1), mid = CAB + 18, far = 203;
  if (!still) { k.spr(RIDERS[mod(stop + 1, 4)], l.f < 0.3 || l.f > 0.75 ? 'idle' : 'act', mid, mid, z + 1); return; }
  if (out < 1) { const at = lerp(mid, far, out); k.spr(RIDERS[mod(stop, 4)], 'move.nw', at, at, z + 1); }
  if (inn > 0) { const at = lerp(far, mid, inn); k.spr(RIDERS[mod(stop + 1, 4)], inn < 1 ? 'move.se' : 'idle', at, at, z + 1); }
}

/** THE FILM beside the lift, over both faces, running up without an end */
const LOOP = 288;
export function theFilm(k: Live): void {
  k.outside(5004);
  const run = Math.floor(k.t * 24) % LOOP;
  for (let face = 0; face < 2; face++) for (let z = 0, at = (LOOP * 4 - run + face * 40) % LOOP; z < ROOF; ) {
    // (the sheet's rows run down: what stands `at` above the picture's foot)
    const h = Math.min(LOOP - at, ROOF - z);
    if (face) k.simg('film', FRONT + 1, BELT.at, z, BELT.wide, h, 0, LOOP - at - h); else k.img('film', BELT.at, FRONT + 1, z, BELT.wide, h, 0, LOOP - at - h);
    z += h; at = 0;
  }
}
