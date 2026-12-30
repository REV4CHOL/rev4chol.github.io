/** THE SIX WIDE ROOMS of the upper floors, alive: the dark room, the tank, the vault, the cutting room, the engine and the hall of the eye. Each has a
 *  small story that goes round; everybody in it is at their trade. Places are the room's own (u along it, v towards us, z up). */
import { clamp, hash, lerp, mod, Trip, type Live } from './live';
import { cB, cBone, cG, cK, cP, cU, cW, tints, type RoomLife } from './room';

/** THE DARK ROOM: at each of the three balls the turtle turns a new look over the picture; the bird in the director's chair claps for it. */
const KEYS = [cG[5], cP[4], cU[8]] as const, LEDS = [cG[5], cP[4], cU[9]] as const;
const BALLS = [46, 74, 102] as const, RING = ['ringP', 'ringG', 'ringB'] as const;
const grader = new Trip('scopeturtle', [46, 43, 0], [['do', 'act', 2.2], ['to', 74, 43, 0, 1.3], ['do', 'act', 2.2], ['to', 102, 43, 0, 1.3], ['do', 'act', 2.2], ['to', 46, 43, 0, 2.6]]);
const chartFlyer = new Trip('chartmoth', [112, 20, 40], [['do', 'act', 1.4], ['to', 146, 18, 50, 1.6], ['do', 'act', 1.8], ['to', 172, 24, 44, 1.2], ['to', 140, 26, 56, 1.5], ['to', 112, 20, 40, 1.4]]);
const keyRunner = new Trip('beetle', [38, 24, 13], [['to', 60, 24, 13, 0.9], ['do', 'act', 0.9], ['to', 116, 24, 13, 1.7], ['do', 'act', 0.9], ['to', 88, 24, 13, 0.9], ['do', 'act', 0.7], ['to', 38, 24, 13, 1.6]]);
const grade: RoomLife = {
  live(k) {
    const g = k.go(grader), turning = g.steps[g.step][0] === 'do', since = turning ? 0 : g.since;
    k.go(keyRunner);
    if (turning) k.spr('slatebird', 'idle', 150, 36, 15); else k.play('slatebird', 'act', since, 150, 36, 15 + (since < 0.5 ? 3 : 0));
    k.go(chartFlyer);
  },
  glow(k) {
    const t = k.t, g = grader.at(t), turning = g.steps[g.step][0] === 'do', n = g.round * 3 + (g.step >> 1), x = turning ? Math.floor(clamp(g.f * 1.25) * 96) : 96;
    if (x < 96) k.img(LOOKS[mod(n - 1, 3)], 26, 2, 4, 96, 48, 20);
    if (x > 0) k.img(LOOKS[mod(n, 3)], 26, 2, 4, x, 48, 20);
    if (x > 0 && x < 96) k.back(26 + x, 3, 1, 2, 54, cBone);
    // the scope: its marks, and the picture's colours whirling in it
    k.img('marks', 129, 2, 5, 37, 41); k.img(TRACE[Math.floor(t * 8) % 8], 131, 3, 8, 33, 34);
    for (let i = 0; i < 3; i++) { const u = BALLS[i], on = turning && g.step >> 1 === i; k.disc(RING[i], u, 28, 14.2, 7.5, on ? t * 4 : t * 0.5); if (on) k.top(u - 4, 37, 13, 8, 2, cG[5]); }
    for (let i = 0; i < 12; i++) if (hash(i, Math.floor(t * 3)) > 0.4) k.top(28 + i * 8, 20, 13, 3, 2, KEYS[i % 3]);
    for (let i = 0; i < 4; i++) k.back(186, 23, 4 + i * 8, 3 + Math.floor(17 * hash(i, Math.floor(t * 4 + i))), 2, i % 2 ? cU[8] : cG[5]);
    k.pool('poolU', 76, 36);
  },
};
const LOOKS = ['shot0', 'shot1', 'shot2'] as const, TRACE = Array.from({ length: 8 }, (_, i) => `trace${i}`);

/** THE TANK: the beetle feeds the fish from the rim, the fish comes and sings, the frog mixes what it sings, and it is taken down on tape. */
const FEEDS = [['do', 'act', 1.2], ['to', 112, 14, 71, 2.6], ['do', 'act', 1.2], ['to', 74, 14, 71, 1.6], ['do', 'act', 1.2], ['to', 36, 14, 71, 1.8]] as const;
const feeder = new Trip('beetle', [36, 14, 71], FEEDS);
const singer = new Trip('micfish', [38, 30, 3], [['do', 'act', 1.34], ['to', 72, 30, 10, 1.2], ['to', 112, 30, 3, 1.3], ['do', 'act', 1.34], ['to', 74, 30, 5, 1.42], ['do', 'act', 1.34], ['to', 38, 30, 3, 1.66]], -1.1);
const mixer = new Trip('faderfrog', [102, 41, 0], [['do', 'act', 1.17], ['do', 'idle', 0.7], ['do', 'act', 1.17], ['to', 158, 41, 0, 2.2], ['do', 'act', 1.17], ['to', 102, 41, 0, 2.2], ['do', 'idle', 0.99]]);
const tank: RoomLife = {
  live(k) {
    const t = k.t;
    k.go(feeder); k.forth = 22; k.go(singer); k.forth = 0; k.go(mixer);
    for (let i = 0; i < 4; i++) { const c = feeder.at(t - 0.35 - i * 0.28); if (c.steps[c.step][0] === 'do') { const z = 70 - c.since * 28; if (z > 38) k.dot(c.u - 3 + i * 2, 30, z, i % 2 ? cW[6] : cW[5], 2, 2); } }
    for (let i = 0; i < 14; i++) { const z = ((t * (9 + (i % 5) * 3) + i * 23) % 55) + 12; k.dot(12 + hash(i, 2) * 132 + 2 * Math.sin(z * 0.2), 29, z, i % 3 ? cB[4] : cB[5], 1 + (i % 2), 1 + (i % 2)); }
    k.wheel('spokes', 184, 24, 12.5, 9.5, t * 1.7); k.wheel('spokes', 184, 24, 37.5, 9.5, t * 1.7);
  },
  glow(k) {
    const t = k.t, s = singer.at(t), sings = s.steps[s.step][0] === 'do';
    for (let i = 0; i < 14; i++) k.back(5 + ((i * 11 + Math.floor(t * 8)) % 146), 29, 69, 3, 1, cB[5]);
    // how loud it is: at the console, and in lights on the wall
    for (let i = 0; i < 6; i++) k.back(34 + i * 8, 45, 3, 5, 1 + Math.floor((sings ? 7 : 3) * (0.3 + 0.7 * hash(i, Math.floor(t * 6)))), i > 3 ? cP[4] : cG[5]);
    for (let i = 0; i < 3; i++) { const h = 4 + Math.floor((sings ? 44 : 16) * (0.35 + 0.65 * hash(i + 9, Math.floor(t * 8)))); k.back(157 + i * 5, 2, 16, 4, h, i === 1 ? cG[5] : cG[4]); k.back(157 + i * 5, 2, 18 + h, 4, 2, cP[4]); }
    k.back(180, 24, 24, 8, 2, t % 1 < 0.5 ? cP[4] : cP[2]);
    // its song goes out in rings of light
    if (sings) for (let i = 0; i < 4; i++) { const a = (s.since * 1.4 + i / 4) % 1; k.back(s.u + 14 + a * 40, 30, 40 + 6 * Math.sin(a * 9 + i), 2, 2 + Math.floor(a * 9), i % 2 ? cG[5] : cB[5]); }
    k.pool('poolB', 80, 40);
  },
};

/** THE VAULT: the bird climbs to the top shelf for a can and hands it to the snail, who packs it into the crate. */
const librarian = new Trip('slatebird', [58, 30, 0], [['to', 114, 33, 0, 2], ['to', 114, 22, 36, 1.8], ['do', 'act', 1.2], ['to', 114, 33, 0, 1.6], ['to', 142, 32, 0, 1.2], ['do', 'act', 1], ['to', 58, 30, 0, 2.6], ['do', 'act', 1.2]]);
const packer = new Trip('reelsnail', [186, 40, 0], [['to', 96, 41, 0, 4.4], ['do', 'act', 1.4], ['to', 164, 41, 0, 2], ['do', 'act', 1], ['to', 186, 40, 0, 1.4], ['do', 'act', 1.4], ['do', 'idle', 1]]);
const lamplight = new Trip('chartmoth', [34, 24, 24], [['to', 74, 20, 44, 1.8], ['do', 'act', 1], ['to', 150, 24, 52, 2.4], ['do', 'act', 1], ['to', 96, 26, 58, 1.5], ['to', 34, 24, 24, 2], ['do', 'act', 1]]);
const shelfRunner = new Trip('beetle', [20, 10, 39], [['to', 60, 10, 39, 1.5], ['do', 'act', 0.8], ['to', 94, 10, 39, 1.3], ['do', 'act', 0.8], ['to', 20, 10, 39, 2.4]]);
const vault: RoomLife = {
  live(k) {
    k.go(shelfRunner);
    const b = k.go(librarian), has = (b.step === 2 && b.f > 0.5) || b.step === 3 || b.step === 4 || (b.step === 5 && b.f < 0.5);
    if (has) can(k, b.u, b.v, b.z, -5, -44);
    const s = k.go(packer), took = (s.step === 3 && s.f > 0.5) || s.step === 4 || (s.step === 5 && s.f < 0.4);
    if (took) can(k, s.u, s.v, s.z, -4, -40);
    if (s.step === 5 && s.f >= 0.4 && s.f < 0.75) can(k, 180, 30, 14 + 14 * (1 - (s.f - 0.4) / 0.35), -4, -6);
    k.go(lamplight);
  },
  glow(k) {
    const t = k.t, b = librarian.at(t);
    for (let i = 0; i < 10; i++) if (hash(i, Math.floor(t * 1.5 + i * 0.37)) > 0.45) k.back(18 + i * 17, 10, 1 + (i % 3) * 18, 3, 1, LEDS[i % 3]);
    if (b.step === 2) k.back(108, 9, 41, 14, 1, cG[5]);
    k.pool('poolU', 90, 30);
  },
};
/** a film can, held up */
function can(k: Live, u: number, v: number, z: number, dx: number, dy: number): void { k.bit(u, v, z, dx, dy, cP[4], 11, 5); k.bit(u, v, z, dx, dy, cP[6], 11, 1, 1.4); k.bit(u, v, z, dx + 4, dy + 2, cBone, 3, 2, 1.6); }

/** THE CUTTING ROOM: the film runs from reel to reel under the worm's blade; the beetle carries what is cut out to the bin. */
const cutter = new Trip('cutworm', [90, 29, 18], [['do', 'act', 1.34], ['to', 102, 29, 18, 0.9], ['do', 'act', 1.34], ['to', 78, 29, 18, 1.4], ['do', 'act', 1.34], ['to', 90, 29, 18, 0.88]]);
const CUT_ROUND = cutter.long;
const sweeper = new Trip('beetle', [100, 43, 0], [['to', 168, 43, 0, 2.6], ['do', 'act', 1], ['to', 100, 43, 0, 2.6], ['do', 'act', CUT_ROUND - 6.2]], CUT_ROUND - 1.2);
const reels = new Trip('reelsnail', [34, 44, 0], [['to', 72, 44, 0, 2.6], ['do', 'act', 1.4], ['to', 34, 44, 0, 2.6], ['do', 'act', 1.4]]);
const hums = new Trip('chartmoth', [150, 24, 30], [['to', 40, 22, 36, 3.6], ['do', 'act', 1], ['to', 120, 26, 46, 2.6], ['do', 'act', 1], ['to', 150, 24, 30, 1.2]]);
const HUNG = [1, 3, 5, 7, 9, 11, 13] as const, HANG = HUNG.map((n) => `hang${n}`);
const cut: RoomLife = {
  live(k) {
    const t = k.t;
    for (let i = 0; i < HUNG.length; i++) k.sway(HANG[i], 10 + HUNG[i] * 11, 5, 43, 0.13 * Math.sin(t * 1.7 + i * 1.3) * (0.6 + 0.4 * Math.sin(t * 0.5 + i)));
    k.timg('strip', 38, 25, 17.3, 96, 7, 95 - (Math.floor(t * 26) % 96));
    k.disc('disc', 36, 28, 18, 10, t * 2.4); k.disc('disc', 136, 28, 18, 10, t * 2.4); k.disc('disc', 58, 34, 18, 4.5, t * 5); k.disc('disc', 114, 34, 18, 4.5, t * 5);
    k.go(reels);
    const c = k.go(cutter), s = k.go(sweeper);
    if (s.step === 0 || (s.step === 1 && s.f < 0.4)) { k.bit(s.u, s.v, s.z, -9, -19, cP[4], 16, 5); for (let i = 0; i < 4; i++) k.bit(s.u, s.v, s.z, -8 + i * 4, -18, cBone, 2, 3, 1.4); }
    if (s.step === 1 && s.f >= 0.4) k.back(180, 34, 26 - 12 * s.f, 8, 4, cP[4]);
    k.go(hums);
    // the blade's sparks
    if (c.steps[c.step][0] === 'do' && c.since > 0.25 && c.since < 0.8) for (let i = 0; i < 5; i++) { const a = c.since - 0.25; k.dot(c.u - 14 + (hash(i, c.step) - 0.5) * 60 * a, 33, 20 + 30 * a * (0.4 + hash(i, 3)) - 50 * a * a, i % 2 ? cG[6] : cG[5], 2, 2, 8); }
  },
  glow(k) {
    const t = k.t, n = Math.floor(t / 1.7);
    k.back(76, 23, 19, 26, 18, cU[1]); k.img(LOOKS[n % 3], 77, 24, 20, 24, 16, (Math.floor(t * 6) * 2) % 90, 20); k.back(77, 25, 20, 1 + 23 * ((t / 1.7) % 1), 1, cP[4]);
    for (let i = 0; i < 6; i++) k.back(22 + i * 22, 39, 6, 1 + Math.floor(12 * hash(i, Math.floor(t * 3 + i))), 2, i % 2 ? cG[5] : cU[8]);
    k.pool('poolU', 90, 42);
  },
};

/** THE ENGINE: the crab feeds the furnace, the fire leaps, the pistons drive the house; the beetle oils them one by one. */
const stoker = new Trip('ballcrab', [22, 41, 0], [['do', 'act', 1], ['to', 38, 45, 0, 0.9], ['do', 'act', 1], ['to', 22, 41, 0, 0.9]]);
const oiler = new Trip('beetle', [112, 37, 13], [['do', 'act', 0.9], ['to', 137, 37, 13, 0.8], ['do', 'act', 0.9], ['to', 162, 37, 13, 0.8], ['do', 'act', 0.9], ['to', 187, 37, 13, 0.8], ['do', 'act', 0.9], ['to', 112, 37, 13, 2.2]]);
const watch = new Trip('dronefly', [156, 14, 48], [['do', 'act', 1], ['to', 184, 16, 52, 1.3], ['do', 'act', 1], ['to', 120, 18, 54, 2], ['do', 'act', 1], ['to', 156, 14, 48, 1.4]]);
const FIRE = Array.from({ length: 8 }, (_, i) => `fire${i}`), steam = tints('194,194,212', 0.1, 0.5, 5);
const thrust = (n: number, t: number): number => 28 + 15 * (0.5 + 0.5 * Math.sin(t * 3.4 + n * 1.57));
const engine: RoomLife = {
  live(k) {
    const t = k.t;
    // the coal
    k.box(4, 30, 0, 13, 12, 7, cK[3], cK[1], cK[2]); k.box(7, 32, 7, 8, 8, 4, cK[4], cK[2], cK[1]);
    const s = k.go(stoker), full = (s.step === 0 && s.f > 0.6) || s.step === 1;
    if (full) { k.bit(s.u, s.v, s.z, -6, -25, cK[1], 13, 5); k.bit(s.u, s.v, s.z, -3, -28, cK[2], 7, 4); k.bit(s.u, s.v, s.z, -5, -24, cK[5], 2, 2, 1.6); }
    if (s.step === 2 && s.since < 0.6) for (let i = 0; i < 4; i++) { const f = clamp(s.since * 2 - i * 0.12); if (f < 1) k.dot(lerp(42, 62, f), 46, 14 + 26 * f * (1 - f) + 6 * (1 - f), i % 2 ? cK[2] : cK[1], 3, 3, 6); }
    for (let n = 0; n < 4; n++) {
      const u = 112 + n * 25, z = thrust(n, t);
      k.back(u - 2, 29, 26, 5, z - 25, cK[6]); k.back(u - 1, 30, 26, 1, z - 25, cK[8]); k.side(u + 2, 26, 26, 4, z - 25, cK[4]);
      k.box(u - 7, 21, z, 15, 14, 6, cP[6], cP[4], cP[2]);
    }
    const o = k.go(oiler);
    if (o.steps[o.step][0] === 'do' && o.f < 0.8) k.dot(o.u + 9, 37, 13 + 9 * (1 - o.f / 0.8), cG[5], 2, 3);
    k.go(watch);
    k.wheel('needle', 150, 2, 66, 8, 0.6 + 0.9 * Math.sin(t * 1.3) + 0.2 * Math.sin(t * 7)); k.wheel('needle', 178, 2, 66, 8, -0.4 + 1.1 * Math.sin(t * 0.9 + 2));
  },
  glow(k) {
    const t = k.t, s = stoker.at(t), high = s.step === 3 || (s.step === 2 && s.f > 0.35);
    k.card(FIRE[(Math.floor(t * 12) % 4) + (high ? 4 : 0)], 62, 46, 14, -11, high ? -14 : -11, 3);
    k.img('dial', 141, 1, 57, 19, 19); k.img('dial', 169, 1, 57, 19, 19);
    for (let i = 0; i < (high ? 9 : 4); i++) { const a = (t * (0.9 + 0.2 * (i % 3)) + i * 0.27) % 1; k.dot(56 + 12 * hash(i, 2) + 5 * Math.sin(a * 6 + i), 47, 22 + a * 34, a < 0.4 ? cW[7] : a < 0.7 ? cW[6] : cP[4], a < 0.5 ? 2 : 1, a < 0.5 ? 2 : 1); }
    // now and then the pipe lets go of its steam
    const b = t % 3.2; if (b < 2) for (let i = 0; i < 9; i++) { const a = clamp(b * 1.1 - i * 0.13); if (a > 0 && a < 1) k.dot(98 + a * (14 + 16 * hash(i, 5)), 6 + (i % 3), 49 + a * (18 + 16 * hash(i, 8)), steam(0.5 * (1 - a)), Math.round(4 + a * 10), Math.round(3 + a * 7)); }
    for (let i = 0; i < 5; i++) k.back(100 + i * 21, 40, 1, 9, 1, Math.floor(t * 5) % 5 === i ? cG[6] : cG[2]);
    k.pool('poolP', 70, 44); if (high) k.pool('poolP', 66, 46);
  },
};

/** THE HALL OF THE EYE: it reads every picture that comes along the belt; every third is thrown out, and the beetle runs it back to the start. */
const BELT = 13, GAP = 24, HALL_ROUND = (3 * GAP) / BELT;
const again = new Trip('beetle', [46, 44, 0], [['do', 'act', 0.5], ['to', 146, 44, 0, 2.3], ['do', 'act', 0.5], ['to', 46, 44, 0, HALL_ROUND - 3.3]], HALL_ROUND - 1.11);
const flash = new Trip('lensjelly', [150, 30, 14], [['do', 'act', 1.34], ['to', 158, 32, 18, 0.9], ['to', 144, 30, 12, 1.1], ['do', 'act', 1.34], ['to', 150, 30, 14, HALL_ROUND - 4.68]]);
const EYE = Array.from({ length: 15 }, (_, i) => `eye${i}`);
const hall: RoomLife = {
  live(k) {
    const t = k.t, run = t * BELT;
    k.wheel('gear17', 22, 2, 22, 20.5, t * 0.8); k.wheel('gear10', 48, 2, 34, 13.5, -t * 1.36 + 0.3); k.wheel('gear19', 146, 2, 24, 22.5, -t * 0.7); k.wheel('gear9', 174, 2, 34, 12.5, t * 1.45);
    for (let n = Math.floor((run - 184) / GAP); n <= Math.floor(run / GAP); n++) {
      const u = 182 - (run - n * GAP), bad = mod(n, 3) === 1, past = u < 74;
      if (u < -18 || u > 180) continue;
      if (past && bad) { const f = (74 - u) / 24, z = 14 + 16 * f - 26 * f * f; if (z > 0) { k.back(u, Math.min(45, 33 + f * 10), z, 18, 13, cP[2]); k.back(u + 2, Math.min(46, 34 + f * 10), z + 2, 14, 9, cP[4]); } continue; }
      k.back(u, 32, 14, 18, 14, past ? cG[5] : cU[9]); k.img(LOOKS[mod(n, 3)], u + 1, 33, 16, 16, 10, (mod(n, 5) * 22) % 100, 22);
    }
    for (let i = 0; i < 9; i++) k.top(mod(-run + i * 21, 184), 38, 13, 3, 1, cU[9]);
    const a = k.go(again);
    if (a.step === 1 || (a.step === 0 && a.f > 0.6) || (a.step === 2 && a.f < 0.4)) { k.bit(a.u, a.v, a.z, -8, -24, cP[2], 16, 11); k.bit(a.u, a.v, a.z, -6, -22, cP[4], 12, 7, 1.4); }
    k.go(flash);
    k.spr('ballcrab', (run % GAP) / GAP < 0.72 ? 'act' : 'idle', 186, 45, 0, 0, 14);
  },
  glow(k) {
    const t = k.t, run = t * BELT, u = mod(101 - (182 - run), GAP), blink = mod(run, 3 * GAP) / BELT;
    // it follows the one that is before it, and shuts when one is thrown out
    k.img(blink > 5.3 ? 'eyeShut' : blink > 5.18 || blink < 0.1 ? 'eyeHalf' : EYE[clamp(Math.round(u / GAP * 14), 0, 14)], 63, 23, 26, 52, 40);
    if (u > 6 && u < 18) k.back(66, 24, 3, 46, 18, 'rgba(200,255,0,.3)');
    for (let i = 0; i < 8; i++) k.back(3 + i * 20, 39, 5, 12, 2, (i + Math.floor(t * 6)) % 8 < 3 ? cG[5] : cU[4]);
    k.back(192, 44, 4, 14, 6, blink > 4.9 || blink < 0.4 ? cP[5] : cP[2]);
    k.pool('poolG', 90, 42);
  },
};
export const STUDIO = { grade, tank, vault, cut, engine, hall } as const;
