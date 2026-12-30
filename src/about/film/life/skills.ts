/** FIVE OF THE SKILLS' ROOMS, alive: the cinematographer's stage, the coder's desk, the colorist's laboratory, the layers of a picture, the grading
 *  suite. (The three others were drawn anew and have files of their own.) Places are the room's own: u along it, v towards us, z up. */
import { clamp, hash, lerp, mod, Trip } from './live';
import { air, cB, cBone, cG, cK, cP, cT, cU, cW, type RoomLife } from './room';

/** CINEMATOGRAPHY: the bird claps the take, the sheep plays before the painted sun, the heron rides its rails and films. */
const player = new Trip('sheep', [34, 13, 1], [['do', 'idle', 1.4], ['to', 44, 13, 9, 0.35], ['to', 52, 13, 1, 0.35], ['do', 'turn', 1.34], ['to', 44, 13, 10, 0.4], ['to', 36, 13, 1, 0.4], ['do', 'idle', 0.7], ['to', 50, 14, 1, 1.3], ['do', 'turn', 1.34], ['to', 34, 13, 1, 1.42]]);
const slate = new Trip('slatebird', [18, 27, 0], [['to', 32, 27, 0, 0.7], ['do', 'act', 1], ['to', 18, 27, 0, 0.8], ['do', 'idle', 1.2], ['to', 24, 25, 0, 0.6], ['do', 'act', 1], ['to', 18, 27, 0, 0.7], ['do', 'idle', 1], ['do', 'act', 1], ['do', 'idle', 1]]);
const camera = new Trip('camheron', [88, 30, 1], [['do', 'idle', 1.2], ['to', 72, 30, 1, 2.1], ['do', 'act', 1.34], ['to', 88, 30, 1, 2], ['do', 'act', 1.34], ['do', 'idle', 1.02]]);
const inTheLight = new Trip('chartmoth', [20, 20, 34], [['to', 30, 18, 26, 0.8], ['to', 24, 22, 38, 0.7], ['to', 40, 20, 34, 1], ['to', 20, 20, 34, 1.1]]);
const cinema: RoomLife = {
  live(k) {
    k.go(player); k.go(inTheLight); k.go(slate);
    const c = k.go(camera);
    if (k.t % 1 < 0.6) k.bit(c.u, c.v, c.z, 7, -62, cP[4], 3, 3);
    // the sleepers under it, and its cable dragging after it
    for (let i = 0; i < 4; i++) k.top(lerp(c.u, 98, i / 4), 34 - (i % 2), 0, 6, 1, cK[3]);
  },
  glow(k) {
    const t = k.t;
    k.side(4, 13, 49, 15, 12, t % 2.3 < 0.08 ? cW[6] : cW[7]);
    k.card('beam', 3, 20, 54, 0, -3, 2);
    for (let i = 0; i < 7; i++) { const a = (t * 0.11 + i / 7) % 1; k.dot(10 + 34 * hash(i, 4) + 4 * Math.sin(t * 0.7 + i), 22, 50 - a * 40, cW[6]); }
    k.top(18, 6, 2, 36, 14, 'rgba(255,240,218,.12)');
  },
};

/** CODING: the crab types in bursts; a bug crawls over the screen, is caught in a frame and drops off; packets run between the desk and the rack. */
const bug = new Trip('beetle', [12, 4, 40], [['to', 26, 4, 30, 1.2], ['to', 44, 4, 38, 1.3], ['to', 52, 4, 26, 0.9], ['do', 'act', 0.7], ['to', 52, 9, 1, 0.45], ['do', 'act', 0.75], ['to', 14, 9, 0, 1.3], ['to', 12, 4, 40, 1.4]]);
const runner = new Trip('beetle', [86, 32, 0], [['do', 'act', 0.7], ['to', 26, 33, 0, 1.9], ['do', 'act', 0.8], ['to', 86, 32, 0, 1.9]]);
const TYPE = 3.3, REST = 0.6;
const typed = (t: number): number => Math.floor(t / TYPE) * (TYPE - REST) + Math.min(t % TYPE, TYPE - REST);
const coding: RoomLife = {
  live(k) {
    const t = k.t, busy = t % TYPE < TYPE - REST;
    k.spr('ballcrab', busy ? 'act' : 'move.se', 54, 25, 18, 0, busy ? 16 : 8);
    const r = k.go(runner), out = r.step === 1 || (r.step === 2 && r.f < 0.5);
    k.bit(r.u, r.v, r.z, -5, -20, out ? cG[5] : cB[4], 10, 6); k.bit(r.u, r.v, r.z, -5, -20, cBone, 10, 1, 1.4);
    for (let i = 0; i < 3; i++) if (busy) k.top(37 + Math.floor(hash(i, Math.floor(t * 9)) * 34), 19 + i * 2, 14, 3, 1, i ? cG[5] : cBone);
  },
  glow(k) {
    const t = k.t, w = typed(t), o = (Math.floor(w * 3) * 4) % 188;
    k.img('code', 3, 3, 3, 60, 50, 0, o); k.simg('code', 3, 3, 6, 29, 54, 4, (o * 2 + 40) % 184);
    // the line being written
    k.back(3, 3, 3, 60, 6, cU[0]); const q = (w * 1.6) % 1; k.back(6, 4, 5, 34 * q, 2, cG[5]); k.back(6, 4, 5, 34 * Math.min(q, 0.4), 2, cP[4]); if (t % 0.7 < 0.4) k.back(8 + 34 * q, 4, 4, 3, 4, cG[6]);
    const b = k.go(bug);
    if (b.step === 3 || (b.step === 2 && b.f > 0.5)) { const c = t % 0.24 < 0.12 ? cG[6] : cP[4], u = b.u - 13, z = b.z - 8; k.back(u, 6, z, 26, 1, c); k.back(u, 6, z + 21, 26, 1, c); k.back(u, 6, z, 1, 22, c); k.back(u + 25, 6, z, 1, 22, c); }
    const r = runner.at(t);
    for (let i = 0; i < 7; i++) { const on = r.step === 0 || hash(i, Math.floor(t * 4 + i)) > 0.5; k.back(87, 26, 4 + i * 6, on ? 9 : 4, 2, i % 3 ? cG[5] : cP[4]); }
    k.pool('poolG', 60, 30);
  },
};

/** COLORIST: the moth takes a drop out of each tube to the mixer, the turtle turns the wheel and lays the new colour on the wall. */
const POUR = 3, TUBES = [14, 34, 54] as const, FIZZ = [cP[6], cG[6], cB[5]] as const, DROP = [cP[4], cG[5], cB[3]] as const;
const carrier = new Trip('chartmoth', [64, 26, 22], [['to', 14, 18, 44, 0.9], ['do', 'act', 0.6], ['to', 64, 26, 22, 0.9], ['do', 'act', 0.6], ['to', 34, 18, 44, 0.8], ['do', 'act', 0.6], ['to', 64, 26, 22, 0.9], ['do', 'act', 0.7], ['to', 54, 18, 44, 0.8], ['do', 'act', 0.7], ['to', 64, 26, 22, 0.8], ['do', 'act', 0.7]]);
const swatcher = new Trip('scopeturtle', [86, 30, 0], [['do', 'act', 1.34], ['to', 88, 18, 0, 0.8], ['do', 'act', 1.34], ['to', 86, 30, 0, 0.8], ['do', 'act', 1.34], ['to', 80, 24, 0, 0.7], ['do', 'act', 1.34], ['to', 86, 30, 0, 1.34]]);
const mop = new Trip('beetle', [44, 32, 0], [['to', 18, 32, 0, 1.5], ['do', 'act', 0.7], ['to', 44, 32, 0, 1.5], ['do', 'act', 0.7]]);
const SWIRL = ['swirl0', 'swirl1', 'swirl2'] as const, PAINTS = [cP[4], cG[5], cB[3], cW[5], cT[4], cU[7]] as const;
const color: RoomLife = {
  live(k) {
    const t = k.t;
    k.swheel('hues', 1, 18, 36, 17.5, t * 0.45);
    // (a pointer that stands still, for the wheel to turn under)
    k.side(3, 17, 51, 2, 5, cBone);
    for (let n = 0; n < 3; n++) for (let i = 0; i < 4; i++) k.dot(TUBES[n] - 1 + ((i * 5) % 5), 11, ((t * 14 + i * 9 + n * 5) % 33) + 7, FIZZ[n], 2, 2, 9);
    const last = mod(Math.floor((t - 2.4) / POUR), 3);
    k.disc(SWIRL[last], 64, 27, 9.2, 8.4, t * 2.6);
    k.go(mop);
    const c = k.go(carrier), n = c.step >> 2, has = c.step % 4 === 2 || (c.step % 4 === 1 && c.f > 0.5);
    if (has) k.bit(c.u, c.v, c.z, -2, -4, DROP[n], 4, 5);
    if (c.step % 4 === 3 && c.f < 0.7) k.dot(64, 27, 22 - 12 * (c.f / 0.7), DROP[n], 3, 4, 5);
    k.go(swatcher);
  },
  glow(k) {
    const t = k.t, s = swatcher.at(t);
    // the colours that were mixed, on the tiles
    for (let i = 0; i < 6; i++) { const wet = s.round * 2 + (s.step >= 6 ? 1 : 0), mine = Math.floor((wet - i + 5) / 6), h = mod(wet, 6) === i && (s.step === 2 || s.step === 6) ? 1 + 9 * s.f : 10; k.back(70 + (i % 3) * 11, 2, 38 + (i < 3 ? 12 : 0) + (10 - h), 9, h, PAINTS[mod(mine * 5 + i, 6)]); }
    k.top(20, 14, 0, 40, 14, 'rgba(255,240,218,.12)');
  },
};

/** PHOTOSHOP: a picture as four sheets of glass. The beetle follows the marching ants with the blade, what it cut out rises; the drone paints; the crab brings colour. */
const SHEETS = ['rgba(17,73,168,.55)', 'rgba(15,90,92,.55)', 'rgba(196,30,78,.55)', 'rgba(86,72,238,.55)'] as const, GU = 36, GV = 4, GW = 46, GD = 27;
const blade = new Trip('beetle', [44, 10, 53], [['to', 74, 10, 53, 1.3], ['to', 74, 26, 53, 0.8], ['to', 44, 26, 53, 1.3], ['to', 44, 10, 53, 0.8], ['do', 'act', 1.4], ['do', 'idle', 0.7], ['do', 'act', 1]]);
const brush = new Trip('dronefly', [88, 28, 34], [['to', 72, 30, 30, 0.8], ['do', 'act', 1], ['to', 56, 30, 30, 1], ['do', 'act', 1], ['to', 88, 28, 34, 1.4], ['do', 'act', 1], ['to', 92, 22, 50, 0.8], ['to', 88, 28, 34, 0.8]]);
const dipper = new Trip('ballcrab', [17, 22, 0], [['do', 'act', 1.2], ['to', 30, 28, 0, 1], ['do', 'act', 1], ['to', 17, 22, 0, 1]]);
const ANTS = Array.from({ length: 6 }, (_, i) => `ants${i}`), CHIPS = [cP[4], cG[5], cB[3], cW[5], cT[3]] as const;
const layers: RoomLife = {
  live(k) {
    const t = k.t, c = k.go(dipper), chip = CHIPS[mod(c.round, 5)];
    if (c.step === 1 || (c.step === 0 && c.f > 0.6) || (c.step === 2 && c.f < 0.6)) { k.bit(c.u, c.v, c.z, -5, -27, chip, 9, 7); k.bit(c.u, c.v, c.z, -5, -27, cBone, 9, 1, 1.4); }
    const b = brush.at(t), wet = b.step === 1 ? b.f : b.step === 2 ? 1 + b.f : b.step === 3 ? 2 + b.f : b.step > 3 ? 3 : 0;
    for (let n = 0; n < 4; n++) {
      const z = 6 + n * 15 + 2 * Math.sin(t * 0.9 + n * 0.8), edge = z + 0.4;
      k.top(GU, GV, z, GW, GD, SHEETS[n]);
      k.line(GU, GV + GD, edge, GU + GW, GV + GD, edge, cB[5]); k.line(GU + GW, GV, edge, GU + GW, GV + GD, edge, cB[5]);
      if (n === 0) for (let i = 0; i < 5; i++) k.top(GU + 4 + i * 8, GV + 4, z, 4, 8 + 6 * (1 + Math.sin(t * 1.4 + i)), cB[3]);
      if (n === 1) { const s = 4 * Math.sin(t * 0.8); k.top(GU + 5 + s, GV + 12, z, 18, 11, cT[4]); k.top(GU + 21 - s, GV + 5, z, 18, 17, cT[3]); }
      if (n === 2) { k.disc('sun', GU + 23, GV + 14, z + 0.2, 8.5, 0); if (wet > 0) k.top(GU + 38 - 11 * wet, GV + 19, z + 1, 11 * wet, 4, chip); }
      if (n === 3) {
        k.timg(ANTS[Math.floor(t * 8) % 6], GU + 7, GV + 5, z + 0.6);
        const a = blade.at(t);
        if (a.step >= 4) { const up = a.step === 4 ? a.f : a.step === 5 ? 1 : 1 - a.f; k.top(GU + 9 + 3 * up, GV + 7, z + 1 + 11 * up, 28, 14, cP[4]); k.top(GU + 11 + 3 * up, GV + 9, z + 1 + 11 * up, 10, 10, cW[6]); }
      }
    }
    const a = blade.at(t); if (a.step < 4) k.go(blade);
    k.go(brush);
  },
  glow(k) {
    const t = k.t, at = blade.at(t).step < 4 ? 3 : brush.at(t).step < 4 ? 2 : Math.floor(t) % 2;
    k.back(9, 4, 7 + at * 10, 26, 10, 'rgba(200,255,0,.3)'); k.back(7, 4, 7 + at * 10, 2, 10, cG[5]);
    for (let n = 0; n < 4; n++) k.back(21, 5, 10 + n * 10, 3 + Math.floor(10 * (0.5 + 0.5 * Math.sin(t * (0.9 + n * 0.2) + n * 2))), 3, n === at ? cG[5] : cB[4]);
  },
};

/** RESOLVE: the crab rides the three balls, the scopes answer, the picture goes from node to node; the moth brings the next still. */
const KEYS = [cU[8], cG[5], cP[4]] as const, WHEELS = [32, 56, 80] as const, ARC = ['ringP', 'ringG', 'ringB'] as const, NODES = [[3, 28], [10, 12], [10, 32], [17, 20], [24, 28]] as const, WIRES = [[0, 1], [0, 2], [1, 3], [2, 3], [3, 4]] as const;
const rider = new Trip('ballcrab', [32, 21, 13], [['do', 'act', 1.5], ['to', 56, 21, 13, 0.8], ['do', 'act', 1.5], ['to', 80, 21, 13, 0.8], ['do', 'act', 1.5], ['to', 32, 21, 13, 1.4]]);
const checker = new Trip('scopeturtle', [84, 33, 0], [['do', 'act', 1.34], ['to', 58, 33, 0, 1.8], ['do', 'act', 1.34], ['to', 84, 33, 0, 1.8]]);
const bringer = new Trip('chartmoth', [60, 12, 54], [['to', 18, 16, 50, 1.5], ['do', 'act', 1.2], ['to', 60, 12, 54, 1.4], ['do', 'act', 1]]);
const PARADE = Array.from({ length: 24 }, (_, i) => `parade${i}`), BALL = [cP[4], cG[5], cB[3]] as const;
const resolve: RoomLife = {
  live(k) {
    k.go(rider); k.go(checker);
    const b = k.go(bringer); if (b.step === 0 || (b.step === 1 && b.f < 0.5)) { air(k, b.u, b.v, b.z, -8, -10, cBone, 15, 11, 1); air(k, b.u, b.v, b.z, -7, -9, cW[5], 13, 5, 1.6); air(k, b.u, b.v, b.z, -7, -4, cU[4], 13, 4, 1.6); }
  },
  glow(k) {
    const t = k.t, r = rider.at(t), on = r.step % 2 === 0 ? r.step >> 1 : -1;
    k.img(PARADE[Math.floor(t * 4.584) % 24], 7, 3, 9, 56, 42);
    for (let i = 0; i < 3; i++) { const u = WHEELS[i]; k.disc(ARC[i], u, 26, 15.3, 7.8, t * (i === on ? 5 : 0.8)); if (i === on) k.top(u - 6, 33, 13, 12 * r.f, 1, BALL[i]); }
    // the work goes along the wires
    k.simg('nodes', 2, 3, 13, 31, 40);
    const step = t * 0.9, w = WIRES[Math.floor(step) % 5], f = step % 1, p = NODES[w[0]], q = NODES[w[1]];
    k.side(3, 4 + lerp(p[0], q[0], f) - 1, 14 + lerp(p[1], q[1], f) - 1, 3, 3, cW[7]);
    for (let i = 0; i < NODES.length; i++) k.side(2, 2 + NODES[i][0], 12 + NODES[i][1], 5, 5, i === w[1] && f > 0.75 ? cG[5] : i === w[0] ? cG[4] : cU[8]);
    for (let i = 0; i < 9; i++) if (hash(i, Math.floor(t * 3 + i * 0.3)) > 0.4) k.top(22 + i * 8, 15, 13, 3, 2, KEYS[i % 3]);
    k.top(70, 8, 0, 4, 1, cU[8]); k.back(70, 2, 10, 4 + 24 * clamp(0.5 + 0.5 * Math.sin(t * 1.1)), 3, cU[7]); k.back(70, 2, 17, 4 + 24 * clamp(0.5 + 0.5 * Math.sin(t * 0.8 + 2)), 3, cG[4]); k.back(70, 2, 24, 4 + 24 * clamp(0.5 + 0.5 * Math.sin(t * 1.4 + 4)), 3, cP[4]);
    k.pool('poolU', 60, 32);
  },
};
export const SKILLS = { cinema, coding, color, layers, resolve } as const;
