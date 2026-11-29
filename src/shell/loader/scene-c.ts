/** C · THE CAST BUILDS THE NAME (owner, 2026-11-30: "I love both A and C"). The name stands whole from the first frame
 *  (the inlined picture); when the picture joins, the cast takes the eight lime letters out of it and puts them back
 *  two at each beat: R rides on a sheep's back and is tossed up; E hangs from the moon on a dotted line that is cut;
 *  V is held sideways in the prism's beams and dropped, tumbling upright; A and H lie tilted under the line and are
 *  head-butted up by two sheep; C is juggled through its own place by a sheep below; O rolls off the flatbed; L leans
 *  on the totem and is shoved home. At the last beat the twin glitches in behind the name, the roles plate snaps
 *  under, the card's orbits draw round. A later page: the letters stay home, the finale lands in three steps. */
import { C, D, sq, fig, figSize, drawName, drawPlate, onLime, orbit, onOrbit, dust, stars, rise, step, okOf, hash, lerp, type G2, type Orbit, type St, type Ink } from './engine';
import { NAME } from './name';

type P = [number, number];
type Go = 'arc' | 'drop' | 'tumble' | 'pop' | 'slide';
type By = 'carry' | 'moon' | 'prism' | 'butt' | 'juggle' | 'flatbed' | 'totem' | null;
interface Letter { task: number; w: P; rot: number; go: Go; by: By; flip?: boolean }
interface Cfg { k: number; nx: number; ny: number; plate: P; L: Letter[]; moon: P; prism: P; totem: P; flatbed: P | null; rest1: P; juggleFeet: number; hang: P; orbits: Orbit[] }

const GROW = 120 / 92, PI = Math.PI;
const ro = (o: Orbit): Orbit => ({ ...o, cx: (600 + (o.cx - 587) * GROW) / 3, cy: (305 + (o.cy - 294) * GROW) / 3 - 6, rx: (o.rx * GROW) / 3, ry: (o.ry * GROW) / 3 });
const LAND: Cfg = {
  k: 1, nx: 54, ny: 64, plate: [75.33, 134.67],
  L: [
    { task: 0, w: [-36, 40], rot: 0, go: 'arc', by: 'carry' },
    { task: 0, w: [2, -50], rot: 0.06, go: 'drop', by: 'moon' },
    { task: 1, w: [-4, -38], rot: PI / 2, go: 'tumble', by: 'prism' },
    { task: 1, w: [4, 36], rot: 0.42, go: 'pop', by: 'butt' },
    { task: 2, w: [0, 0], rot: 0, go: 'drop', by: 'juggle' },
    { task: 2, w: [2, 36], rot: -0.42, go: 'pop', by: 'butt', flip: true },
    { task: 3, w: [46, 34], rot: 0, go: 'arc', by: 'flatbed' },
    { task: 3, w: [32, -2], rot: -0.3, go: 'slide', by: 'totem' },
  ],
  moon: [114, 4], prism: [64, 10], totem: [290, 29], flatbed: [279, 118], rest1: [44, 75], juggleFeet: 154, hang: [250, 161],
  orbits: [ro({ cx: 587, cy: 318, rx: 326, ry: 50, rot: -3, c: 'lilac', w: 0.07, ph: 1 }), ro({ cx: 560, cy: 318, rx: 268, ry: 150, rot: 24, c: 'blue', w: 0.06, ph: 4 }),
    ro({ cx: 587, cy: 338, rx: 322, ry: 108, rot: -3, c: 'lilac', w: 0.08, ph: 2.5 }), ro({ cx: 612, cy: 312, rx: 318, ry: 128, rot: -31, c: 'pink', w: 0.05, ph: 0.4, thin: 1 })],
};
const PORT: Cfg = {
  k: 0.8, nx: -7, ny: 125, plate: [22, 172],
  L: [
    { task: 0, w: [8, 36], rot: 0, go: 'arc', by: 'carry' },
    { task: 0, w: [0, -44], rot: 0.06, go: 'drop', by: 'moon' },
    { task: 1, w: [0, -32], rot: PI / 2, go: 'tumble', by: 'prism' },
    { task: 1, w: [2, 32], rot: 0.42, go: 'pop', by: 'butt' },
    { task: 2, w: [0, -40], rot: 0, go: 'tumble', by: null },
    { task: 2, w: [2, 32], rot: -0.42, go: 'pop', by: null },
    { task: 3, w: [-6, 40], rot: 0, go: 'arc', by: null },
    { task: 3, w: [-4, -34], rot: -0.3, go: 'drop', by: 'totem' },
  ],
  moon: [58, 72], prism: [18, 60], totem: [132, 44], flatbed: null, rest1: [20, 100], juggleFeet: 0, hang: [150, 192],
  orbits: [{ cx: 110, cy: 152, rx: 86, ry: 30, rot: -6, c: 'lilac', w: 0.07, ph: 1 }, { cx: 104, cy: 150, rx: 60, ry: 104, rot: 16, c: 'blue', w: 0.06, ph: 4 },
    { cx: 110, cy: 160, rx: 84, ry: 62, rot: 4, c: 'lilac', w: 0.08, ph: 2.5 }, { cx: 114, cy: 150, rx: 78, ry: 112, rot: -24, c: 'pink', w: 0.05, ph: 0.4, thin: 1 }],
};
const JUG = [16, 6, -6, -16, -22, -16, -6, 6]; // C's height over its place while it is juggled, a step each
const HOP = [0, -2, -3, -3, -2, 0];
interface Pos { x: number; y: number; rot: number; sl: { x: number; y: number; w: number; h: number }; home?: boolean; age?: number; waiting?: boolean; going?: boolean; u?: number; s?: number }

export function drawC(g: G2, st: St): void {
  const { L, S, t, n } = st, G = L.portrait ? PORT : LAND, K = G.k, NX = G.nx, NY = G.ny, F = S.first, FIN = F ? 5 : 2;
  const A0 = st.arrive; // the cast enters when the picture joins
  const T0 = (i: number) => okOf(S, i);
  const box = (j: number) => { const b = NAME.letters[j]; return { x: NX + (b.x * K) / 3, y: NY + (b.y * K) / 3, w: (b.w * K) / 3, h: (b.h * K) / 3 }; };
  /** Where letter j stands at tt: taken out of the name to wait with its carrier, going home at its beat, or home. */
  const letter = (j: number, tt: number): Pos => {
    const d = G.L[j], sl = box(j), wx = sl.x + d.w[0], wy = sl.y + d.w[1];
    const tOK = T0(d.task);
    // a later page, or a beat that came before the picture joined: the letter never leaves home
    if (!F || tOK <= A0 + 1 / 12) return { x: sl.x, y: sl.y, rot: 0, home: true, age: 99, sl };
    const a0 = A0 + Math.floor(j / 2) / 12, p = rise(tt, a0, 5), e = 1 - (1 - p) * (1 - p);
    const waitAt = (u: number) => { const s = step(u); let x = lerp(sl.x, wx, e), y = lerp(sl.y, wy, e) - Math.round(10 * Math.sin(Math.PI * e)), rot = d.rot * e;
      if (e >= 1) {
        if (d.by === 'carry') y += HOP[s % 6];
        if (d.by === 'moon') { x += [0, 1, 1, 0, -1, -1][(s >> 1) % 6]; rot = d.rot * [1, 0, -1, 0][(s >> 2) % 4]; }
        if (d.by === 'juggle') { y += JUG[s % 8]; rot = (((s >> 1) % 4) * PI) / 2; }
        if (d.go === 'tumble' && d.by !== 'prism') rot = (((s >> 1) % 4) * PI) / 2;
        if (d.by === 'flatbed') rot = ((((s / 3) | 0) % 4) * PI) / 2;
        if (d.by === 'butt' && s % 8 === 0) x += 1;
        if (d.by === 'totem' && s % 10 < 2) x -= 1;
      }
      return { x, y, rot }; };
    if (tt < tOK) return { ...waitAt(tt), sl, waiting: true };
    const s = step(tt) - step(tOK);
    if (s >= FIN) return { x: sl.x, y: sl.y, rot: 0, home: true, age: s - FIN, sl };
    const f = waitAt(tOK), u = s / FIN;
    let x = lerp(f.x, sl.x, u), y = lerp(f.y, sl.y, u), rot = f.rot * (1 - u);
    if (d.go === 'arc') y -= Math.min(26, Math.abs(f.x - sl.x) * 0.4 + 8) * 4 * u * (1 - u);
    if (d.go === 'drop') y = lerp(f.y, sl.y, u * u);
    if (d.go === 'tumble') { y = lerp(f.y, sl.y, u * u); rot = ((FIN - s) * PI) / 2; }
    if (d.go === 'pop') y = u < 0.67 ? lerp(f.y, sl.y - 8, u / 0.67) : sl.y - 8 + (8 * (u - 0.67)) / 0.33;
    return { x, y, rot, going: true, u, s, sl };
  };
  const Ls = [0, 1, 2, 3, 4, 5, 6, 7].map((j) => letter(j, t));
  const whole = Ls.every((l) => l.home && (l.age ?? 0) >= 1);
  const lastIn = T0(3) === Infinity ? Infinity : T0(3) + FIN / 12;
  const tw0 = T0(3), pl0 = lastIn - 1 / 12, orb0 = pl0 + 2 / 12; // at the last beat: the twin glitches in as O and L go home, the plate snaps under as they land
  stars(g, L, 11, L.portrait ? 30 : 44, t);
  // ---- the card's orbits, drawn round once the name is whole (far halves first)
  const orbF = rise(t, orb0, F ? 10 : 6);
  const orbits = (far: boolean) => { if (orbF <= 0) return; G.orbits.forEach((o, i) => { const pts = orbit(o, 3.5), Np = pts.length, cnt = Math.floor(orbF * Np), s0 = Math.floor([0.5, 0.25, 0, 0.75][i] * Np);
    for (let j = 0; j < cnt; j++) { const p = pts[(s0 + (i % 2 ? -j : j) + Np * 4) % Np]; if (p.far !== far) continue; const beat = Math.cos(2 * p.t + i * 1.7) + 0.6 * Math.sin(5 * p.t + i); if (beat < -0.9) continue;
      if (!far && onLime(p.x, p.y, NX, NY, K, 1)) continue; if (o.thin) { if (beat > 0.2) sq(g, L, p.x, p.y, 1, D[o.c], 0.85); continue; } sq(g, L, p.x, p.y, beat > 0.7 ? 2 : 1, D[o.c], far ? 0.75 : 0.92); } }); };
  orbits(true);
  // ---- the moon and its line (E hangs from it until its beat)
  const mo = F ? rise(t, A0, 4) : 1, bob = (n >> 3) % 2 ? 1 : 0;
  fig(g, L, 'moon', G.moon[0], G.moon[1] - Math.round(30 * (1 - mo)) + bob);
  if (Ls[1].waiting) { const l = Ls[1], mx = G.moon[0] + 11, my = G.moon[1] + 24 - Math.round(30 * (1 - mo)) + bob, tx = l.x + l.sl.w / 2, ty = l.y + 2;
    for (let y = my; y < ty; y += 2) sq(g, L, lerp(mx, tx, (y - my) / Math.max(1, ty - my)), y, 1, D.bone, 0.9); }
  if (Ls[1].going && Ls[1].s === 0) for (let j = 0; j < 4; j++) sq(g, L, G.moon[0] + 11 + (j % 2 ? 2 : -2), G.moon[1] + 26 + j * 3, 1, C.bone); // the cut line falls away
  // ---- the prism (top left) holds V sideways in its three beams
  const pIn = F ? rise(t, A0 + 1 / 12, 4) : 1, px = G.prism[0] - Math.round(40 * (1 - pIn) * (1 - pIn));
  fig(g, L, 'prism', px, G.prism[1]);
  const V = Ls[2], hx = px + 30, hy = G.prism[1] + 18;
  if (V.waiting || (V.going && (V.s ?? 0) < 1)) ([['pink', -3], ['lime', 0], ['blue', 3]] as [Ink, number][]).forEach(([c, dy]) => { const tx = V.x + V.sl.w / 2, ty = V.y + V.sl.h / 2 + dy, nn = Math.floor(Math.hypot(tx - hx, ty - hy) / 2);
    for (let j = 0; j <= nn; j++) if ((j + n) % 2 === 0) sq(g, L, lerp(hx, tx, j / nn), lerp(hy, ty, j / nn), 1, V.going ? C[c] : D[c], 0.95); });
  // ---- the outlined twin glitches in behind the whole name
  const tws = step(t) - step(tw0);
  if (tw0 !== Infinity && tws >= 0) { const amp = tws === 0 ? 26 : tws === 1 ? 12 : tws === 2 ? 4 : n % 17 === 0 ? 6 : 0;
    drawName(g, L, 'twin', NX, NY, K, amp ? { bands: [[0, 120, amp], [120, 150, -amp * 1.6], [150, 175, amp * 0.5], [175, 260, -amp]] } : {}); }
  // ---- the totem, behind the name's end: L leans on it, and it shoves L home
  const toIn = F ? rise(t, A0 + 3 / 12, 5) : 1, L7 = Ls[7], shove = L7.going && L7.s === 0 ? -2 : 0;
  fig(g, L, 'totem', G.totem[0] + Math.round(60 * (1 - toIn) * (1 - toIn)) + shove, G.totem[1]);
  // ---- the flatbed (O rides on it): behind the letters, nothing covers the lime
  if (G.flatbed) { const fIn = F ? rise(t, A0 + 2 / 12, 5) : 1, O = Ls[6], kick = O.going && O.s === 0 ? 2 : 0;
    fig(g, L, 'flatbed', G.flatbed[0] + Math.round(70 * (1 - fIn) * (1 - fIn)) + kick, G.flatbed[1] + (fIn < 1 ? n % 2 : 0)); }
  // ---- the carriers under and beside the letters (drawn before the letters: nothing covers the lime)
  const [sw, sh] = figSize('sheep');
  G.L.forEach((d, j) => { const l = Ls[j];
    if (d.by === 'carry') {
      if (l.waiting || (l.going && (l.s ?? 0) < 1)) fig(g, L, 'sheep', Math.round(l.x + l.sl.w / 2 - sw / 2), Math.round(l.y + l.sl.h + (l.going ? 3 : 0)), { squash: l.going ? 2 : 0, clip: 'run', flip: true });
      else if (l.home && l.age !== 99) { const s = step(t) - step(T0(0)) - 1, u = Math.min(1, s / 3), f = letter(0, T0(0)), a: P = [f.x + f.sl.w / 2 - sw / 2, f.y + f.sl.h], b = G.rest1;
        if (T0(3) !== Infinity && t > lastIn + 0.5) { const o = G.orbits[2], q = 0.62 + 0.3 * (Math.floor(t * 12) / 12 - lastIn - 0.5), p = onOrbit(o, q), p2 = onOrbit(o, q + 0.004);
          if (!onLime(p.x, p.y - 17, NX, NY, K, 12) || p.far) fig(g, L, 'sheep', Math.round(p.x - sw / 2), Math.round(p.y - sh + HOP[n % 6]), { flip: p2.x > p.x, clip: 'run' }); }
        else fig(g, L, 'sheep', Math.round(lerp(a[0], b[0], u)), Math.round(lerp(a[1], b[1], u) - 18 * 4 * u * (1 - u) + (u >= 1 && n % 12 < 2 ? -2 : 0)), { clip: u >= 1 ? 'idle' : 'run', squash: s === 3 ? 1 : 0 }); }
    }
    if (d.by === 'butt' && l.age !== 99) { const ground = l.sl.y + d.w[1] + l.sl.h, side = d.flip ? 1 : -1;
      if (l.waiting) { const e = rise(t, A0 + 3 / 12, 4); if (e > 0) fig(g, L, 'sheep', Math.round(l.x + l.sl.w / 2 + side * (l.sl.w / 2 + 12) - sw / 2 + side * Math.round(30 * (1 - e))), Math.round(ground - sh + HOP[(n + j) % 6]), { flip: !d.flip, clip: 'run' }); }
      else if (l.going) fig(g, L, 'sheep', Math.round(l.sl.x + l.sl.w / 2 + side * 10 - sw / 2), Math.round(ground - sh - 12 + (l.s ?? 0) * 6), { flip: !d.flip, rot: d.flip ? -1 : 1, clip: 'idle' });
      else { const s = l.age ?? 0, top = l.sl.y + 1; // after the butt: up onto the letter it put home
        const y = s < 2 ? lerp(ground, top, (s + 1) / 3) - 10 : top; fig(g, L, 'sheep', Math.round(l.sl.x + l.sl.w / 2 - sw / 2), Math.round(y - sh + (n % 24 === j * 3 ? -2 : 0)), { flip: !d.flip, squash: s === 2 ? 2 : 0, clip: 'idle' });
        if (s >= 2 && s < 5) dust(g, L, l.sl.x + l.sl.w / 2, top, 7, s - 2); } }
    if (d.by === 'juggle' && l.age !== 99) { const feet = G.juggleFeet, x = l.sl.x + l.sl.w / 2 - sw / 2, plateIn = t >= pl0 + 1 / 12;
      if (!plateIn) { const up = l.waiting && JUG[n % 8] > 10 ? -3 : 0; fig(g, L, 'sheep', Math.round(x + (l.home ? 26 : 0)), feet - sh + up, { squash: l.waiting && JUG[n % 8] === 16 ? 1 : 0, clip: l.home ? 'idle' : 'run' }); } } });
  // ---- the letters: going home, or home (once all are home, the whole lime name)
  if (whole) { const amp = n % 29 === 0 ? 7 : 0; drawName(g, L, 'lime', NX, NY, K, amp ? { bands: [[0, 72, -amp], [72, 92, amp * 1.4], [92, 112, -amp * 0.4], [112, 260, amp * 0.6]] } : {}); }
  else Ls.forEach((l, j) => { const dx = ((l.x - l.sl.x) * 3) / K, dy = ((l.y - l.sl.y) * 3) / K, age = l.age ?? 0;
    drawName(g, L, `letter-${j}`, NX, NY, K, { dx, dy, rot: l.rot, mid: !l.home, sy: l.home && age === 0 ? 0.86 : l.home && age === 1 ? 0.95 : 0 });
    if (l.home && age < 3) dust(g, L, l.sl.x + l.sl.w / 2, l.sl.y + l.sl.h, 8, age);
    const gl = G.L[j].go, fall = gl === 'drop' || gl === 'tumble';
    if (l.going && gl !== 'pop') for (let k = 1; k <= 3; k++) sq(g, L, l.x + l.sl.w / 2 + (k % 2 ? 2 : -2), l.y + l.sl.h / 2 - k * 4 * (fall ? 1 : 0) + (fall ? 0 : k * 2), 1, [C.lime, C.bone, C.lilac][k - 1], 0.9 - k * 0.2); });
  // ---- in front: the near orbits, the plate (snaps in under the name), the hanging sheep, sparks
  orbits(false);
  const pls = step(t) - step(pl0);
  if (pl0 !== Infinity && pls >= 0) drawPlate(g, L, G.plate[0], G.plate[1], K, (5 * PI) / 180, { dx: pls === 0 ? -22 : pls === 1 ? 5 : 0 });
  if (pl0 !== Infinity && pls >= 1) { const s = pls - 1, sway = [0, 1, 0, -1][(n >> 2) % 4]; fig(g, L, 'sheep', G.hang[0] + sway, G.hang[1] + (s === 0 ? -6 : 0), { rot: 2, clip: 'idle' }); }
  [0, 3, 5, 7].forEach((j, i) => { const l = Ls[j]; if (!l.home || l.age === 99) return; const s = l.age ?? 0, x = l.sl.x + (i % 2 ? -8 : l.sl.w - 2), y = l.sl.y + (i % 2 ? l.sl.h - 2 : -10);
    if (s < 2) for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, 1]]) sq(g, L, x + 4 + dx * (3 + s * 3), y + 4 + dy * (3 + s * 3), 1, C.lime);
    if (s >= 1 && !(s > 8 && hash(i, n >> 1) > 0.88)) fig(g, L, 'plus', Math.round(x), Math.round(y)); });
  // a later page, or the letters home before the picture joined: the sparks of the finale still pop with the plate
  if (Ls.every((l) => l.age === 99) && pl0 !== Infinity && pls >= 1) [[0, 0], [3, 1], [5, 2], [7, 3]].forEach(([j, i]) => { const b = box(j), s = pls - 1;
    const x = b.x + (i % 2 ? -8 : b.w - 2), y = b.y + (i % 2 ? b.h - 2 : -10);
    if (s < 2) for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) sq(g, L, x + 4 + dx * (3 + s * 3), y + 4 + dy * (3 + s * 3), 1, C.lime);
    if (s >= 1) fig(g, L, 'plus', Math.round(x), Math.round(y)); });
}
