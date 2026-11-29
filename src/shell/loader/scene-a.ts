/** A · THE ORBIT WAKES (owner, 2026-11-30: "I love both A and C"). The link card come alive: the lime REVACHOL and its
 *  outlined twin stand where the ASCII logo stood; each beat of the loading draws one of the card's four orbits round
 *  the name and brings its bodies in (the first: the moon and the prism; the second: the rack; the third: the totem
 *  and its flung set; the fourth: the flatbed, then the roles plate). A sheep runs the lowest orbit from the first
 *  frame, another leaps the letters at every beat. Retimed for the first visit's 4 s: the beats are 0.8 s apart and
 *  each reaction is given room. */
import {
  C, D, sq, fig, figReady, figAnchor, drawName, drawPlate, onLime, orbit, onOrbit, trail, dust, stars, rise, step, okOf, hash, rng,
  type G2, type Orbit, type Sched, type St, type Ink,
} from './engine';
import type { Stage } from './layout';

type P = [number, number];
interface Ring { cx: number; cy: number; rx: number; ry: number; keep: (x: number, y: number) => boolean }
interface Cfg {
  k: number; nx: number; ny: number; plate: P; orbits: Orbit[];
  moon: P; prism: P; totem: P; peek: P | null; rack: P | null; flatbed: P;
  sheepB: P; sheepC: P | null; sheepF: P; setW: P; setB: P | null; sparks: P[]; E: P; H: P; from: P;
  moonbeam: [P, P]; beams: [P, P, Ink][]; drift: [number, number, number, Ink][]; rackLine: P | null; film: P[]; ring: Ring;
}
interface Block { x: number; y: number; n: number; c: Ink; al: number; far: boolean; task: number; d: number }

const GROW = 120 / 92;
const cp = (x: number, y: number): P => [x / 3, y / 3 - 6];
const rp = (x: number, y: number): P => [(600 + (x - 587) * GROW) / 3, (305 + (y - 294) * GROW) / 3 - 6];
const ro = (o: Orbit): Orbit => { const [cx, cy] = rp(o.cx, o.cy); return { ...o, cx, cy, rx: (o.rx * GROW) / 3, ry: (o.ry * GROW) / 3 }; };
const LAND: Cfg = {
  k: 1, nx: 54, ny: 64, plate: [75.33, 134.67],
  orbits: [ro({ cx: 587, cy: 318, rx: 326, ry: 50, rot: -3, c: 'lilac', w: 0.07, ph: 1 }), ro({ cx: 560, cy: 318, rx: 268, ry: 150, rot: 24, c: 'blue', w: 0.06, ph: 4 }),
    ro({ cx: 587, cy: 338, rx: 322, ry: 108, rot: -3, c: 'lilac', w: 0.08, ph: 2.5 }), ro({ cx: 612, cy: 312, rx: 318, ry: 128, rot: -31, c: 'pink', w: 0.05, ph: 0.4, thin: 1 })],
  moon: cp(438, 69), prism: cp(228, 105), totem: cp(870, 105), peek: cp(789, 189), rack: cp(132, 288), flatbed: cp(837, 372),
  sheepB: cp(750, 501), sheepC: cp(132, 186), sheepF: cp(831, 33), setW: cp(681, 90), setB: cp(273, 378),
  sparks: [cp(345, 222), cp(465, 225), cp(387, 354), cp(744, 45), cp(852, 534)],
  E: [126, 81], H: [246, 81], from: [40, 150],
  moonbeam: [rp(467, 151), rp(372.4, 152)],
  beams: [[rp(395.4, 170), rp(486, 280), 'pink'], [rp(404.4, 161), rp(560, 280), 'lime'], [rp(388.4, 179), rp(420, 290), 'blue'], [rp(397.4, 177), rp(432, 290), 'blue']],
  drift: ([[880, 366, 3, 'bone'], [890, 372, 2, 'pink'], [888, 356, 2, 'lilac'], [896, 350, 2, 'bone'], [902, 344, 1, 'lime']] as [number, number, number, Ink][]).map(([x, y, n, c]) => [...rp(x, y), n, c] as [number, number, number, Ink]),
  rackLine: [90, 115], film: ([[793, 416], [770, 386], [730, 378], [620, 378], [520, 380], [478, 374], [462, 360]] as P[]).map(([x, y]) => rp(x, y)),
  ring: { cx: 200, cy: 100, rx: 110, ry: 57, keep: (x, y) => !(x > 100 && x < 300 && y > 76 && y < 108) && !(x > 95 && x < 257 && y > 118 && y < 148) && !(x < 130 && y < 39) && y > 34 && y < 165 && x > 76 && x < 313 },
};
/* PORTRAIT (a phone, an upright tablet): a narrower cluster, the figures above and below the name, fewer of them */
const PORT: Cfg = {
  k: 0.8, nx: -7, ny: 125, plate: [22, 172],
  orbits: [{ cx: 110, cy: 152, rx: 86, ry: 30, rot: -6, c: 'lilac', w: 0.07, ph: 1 }, { cx: 104, cy: 150, rx: 60, ry: 104, rot: 16, c: 'blue', w: 0.06, ph: 4 },
    { cx: 110, cy: 160, rx: 84, ry: 62, rot: 4, c: 'lilac', w: 0.08, ph: 2.5 }, { cx: 114, cy: 150, rx: 78, ry: 112, rot: -24, c: 'pink', w: 0.05, ph: 0.4, thin: 1 }],
  moon: [40, 44], prism: [24, 74], totem: [128, 44], peek: null, rack: null, flatbed: [26, 194],
  sheepB: [150, 192], sheepC: null, sheepF: [150, 12], setW: [104, 40], setB: null,
  sparks: [[30, 120], [96, 108], [186, 112], [176, 30], [196, 214]],
  E: [74, 139], H: [146, 139], from: [20, 200],
  moonbeam: [[52, 57], [50, 80]],
  beams: [[[50, 84], [78, 146], 'pink'], [[52, 82], [100, 146], 'lime'], [[47, 88], [60, 148], 'blue']],
  drift: [[198, 168, 2, 'bone'], [202, 172, 1, 'pink'], [200, 164, 1, 'lilac']],
  rackLine: null, film: [[60, 206], [74, 190], [96, 186], [120, 184]],
  ring: { cx: 110, cy: 150, rx: 92, ry: 118, keep: (x, y) => !(x > 14 && x < 206 && y > 134 && y < 168) && !(x > 18 && x < 184 && y > 168 && y < 192) && x > 18 && x < 202 && y > 26 && y < 250 },
};
const SEED = 4107;
const SCAT = new Map<Cfg, Block[]>();
function scat(G: Cfg): Block[] {
  const hit = SCAT.get(G); if (hit) return hit;
  const r = rng(SEED), out: Block[] = [], R = G.ring, INKS: Ink[] = ['bone', 'bone', 'bone', 'lilac', 'lilac', 'blue', 'blue', 'pink', 'lime'];
  for (let i = 0; i < 120 && out.length < (G === LAND ? 56 : 34); i++) {
    const a = r() * Math.PI * 2, rr = 0.62 + r() * 0.62, n = r() < 0.25 ? 3 : r() < 0.6 ? 2 : 1, c = INKS[Math.floor(r() * INKS.length)], al = 0.45 + r() * 0.55, far = r() < 0.5;
    const x = R.cx + Math.cos(a) * R.rx * rr, y = R.cy + Math.sin(a) * R.ry * rr;
    if (R.keep(x, y)) out.push({ x, y, n, c, al, far, task: out.length % 4, d: out.length % 5 });
  }
  SCAT.set(G, out); return out;
}

/** How far orbit i is drawn at t: it starts with its beat, nears 85 % while the beat waits, closes when it comes. */
const frac = (S: Sched, i: number, t: number, tau: number): number => {
  const k = S.tasks[i]; if (!k || t < k.start) return 0; const tt = Math.floor(t * 12) / 12;
  if (k.fail) return 0.08 + 0.6 * (1 - Math.exp(-(tt - k.start) / 0.14));
  if (tt >= k.ok) return 0.85 + 0.15 * rise(t, k.ok, 3); return 0.08 + 0.77 * (1 - Math.exp(-Math.max(0, tt - k.start) / tau));
};
const START = [0.5, 0.25, 0, 0.75], DIR = [1, -1, 1, -1];

function drawOrbits(g: G2, L: Stage, G: Cfg, S: Sched, t: number, far: boolean, front: boolean, tau: number): void {
  G.orbits.forEach((o, i) => {
    const pts = orbit(o, 3.5), Np = pts.length, f = frac(S, i, t, tau);
    if (f <= 0) return;
    const age = step(t) - step(okOf(S, i)), lit = age >= 0 && age < 3 && okOf(S, i) !== Infinity;
    const count = Math.floor(f * Np), s0 = Math.floor(START[i] * Np);
    for (let j = 0; j < count; j++) {
      const p = pts[(s0 + DIR[i] * j + Np * 4) % Np];
      if (p.far !== far) continue;
      const beat = Math.cos(2 * p.t + i * 1.7) + 0.6 * Math.sin(5 * p.t + i);
      if (beat < -0.9) continue;
      const col = lit ? C[o.c] : D[o.c];
      if (!far && onLime(p.x, p.y, G.nx, G.ny, G.k, 1)) continue;
      if (o.thin) { if (beat > 0.2) sq(g, L, p.x, p.y, 1, col, 0.85); continue; }
      const big = beat > 0.7 || (lit && beat > 0.3);
      sq(g, L, p.x, p.y, big ? 2 : 1, col, far ? (o.c === 'blue' ? 1 : 0.75) : 0.92);
    }
    if (f < 1 && far === front) { // the head: a lime block running ahead of the drawn dots
      const p = pts[(s0 + DIR[i] * count + Np * 4) % Np];
      if (!onLime(p.x, p.y, G.nx, G.ny, G.k, 1)) { sq(g, L, p.x - 1, p.y - 1, 2, C.lime, 1); sq(g, L, p.x - 2 * DIR[i], p.y, 1, C.bone, 0.7); }
    }
  });
}
const beam = (g: G2, L: Stage, a: P, b: P, c: Ink, f: number, lit: boolean) => { const n = Math.floor(Math.hypot(b[0] - a[0], b[1] - a[1]) / 1.8); for (let j = 0; j <= n * f; j++) sq(g, L, a[0] + ((b[0] - a[0]) * j) / n, a[1] + ((b[1] - a[1]) * j) / n, 1, lit ? C[c] : D[c], 0.95); };
/** A drop from h art px above: the offset, then whole-pixel squash and dust after it lands. */
const drop = (t: number, t0: number, h: number, n: number) => { const p = rise(t, t0, n), age = step(t) - step(t0) - n; return { on: t0 !== Infinity && t >= t0, dy: -Math.round(h * (1 - p) * (1 - p)), squash: age === 0 ? 2 : age === 1 ? 1 : 0, age }; };
const HOP = [0, -2, -3, -3, -2, 0];
/** The leaps: one at every beat, then one every two seconds once the beats are all in. */
function leapAt(S: Sched, t: number, G: Cfg, LEN: number) {
  const ev: number[] = []; for (let i = 0; i < 4; i++) if (okOf(S, i) !== Infinity) ev.push(okOf(S, i));
  const end = ev.length === 4 ? ev[3] : Infinity;
  if (t > end) for (let e = end + 2; e <= t; e += 2) ev.push(e);
  let k = -1; for (let i = 0; i < ev.length; i++) if (ev[i] <= t) k = i;
  if (k < 0) return null;
  const a = k === 0 ? G.from : k % 2 ? G.E : G.H, b = k % 2 ? G.H : G.E, s = step(t) - step(ev[k]);
  const peak = Math.min(60, Math.abs(b[0] - a[0]) * 0.45);
  const arc = (u: number): P => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u - peak * 4 * u * (1 - u)];
  if (s >= LEN) return { x: b[0], y: b[1], flip: b[0] < a[0], rest: s - LEN, u: null as number | null, arc };
  const u = s / LEN, [x, y] = arc(u);
  return { x, y, flip: b[0] < a[0], u, arc, rest: -1 };
}

export function drawA(g: G2, st: St): void {
  const { L, S, t } = st, G = L.portrait ? PORT : LAND, n = st.n;
  const na = Math.max(0, step(t) - step(st.arrive)); // steps since the picture joined (the name was standing already)
  const T0 = (i: number) => okOf(S, i);
  const [SX, SY] = figAnchor('sheep');
  const NX = G.nx, NY = G.ny, K = G.k, F = S.first;
  const NN = (k: number) => (F ? k + 2 : Math.max(2, k - 1)); // a first visit: each reaction given room; a later page: a step quicker
  const TAU = F ? 0.3 : 0.14;
  stars(g, L, 11, L.portrait ? 30 : 44, t);
  // ---- DEEPEST: the far halves, the moon and its beam, the prism
  drawOrbits(g, L, G, S, t, true, true, TAU);
  const blocks = scat(G);
  const showBlock = (b: Block) => T0(b.task) !== Infinity && step(t) - step(T0(b.task)) >= b.d && !(hash((b.x * 7) | 0, n >> 2) > 0.95);
  for (const b of blocks) if (b.far && showBlock(b)) sq(g, L, b.x, b.y, b.n, D[b.c], b.al);
  const moon = drop(t, T0(0) + 1 / 12, 0, 1);
  if (moon.on && (moon.age >= 0 || n % 2)) fig(g, L, 'moon', G.moon[0], G.moon[1] + ((n >> 3) % 2 ? 1 : 0)); // it bobs a pixel
  if (moon.on && figReady('moon') && figReady('prism')) beam(g, L, G.moonbeam[0], G.moonbeam[1], 'bone', rise(t, T0(0) + 2 / 12, 3), false);
  const pr = drop(t, T0(0), 30, NN(3));
  if (pr.on) { fig(g, L, 'prism', G.prism[0], G.prism[1] + pr.dy, { squash: pr.squash }); if (pr.age >= 0) dust(g, L, G.prism[0] + 25, G.prism[1] + 65, 10, pr.age); }
  // the runner: from the first frame, round the lowest orbit (the loading's heartbeat)
  const run = (o: Orbit, u0: number, sp: number, lag: number) => { const u = u0 + (sp * Math.floor(t * 12)) / 12, p = onOrbit(o, u), p2 = onOrbit(o, u + 0.004);
    return { x: Math.round(p.x), y: Math.round(p.y + HOP[(n + lag) % 6]), far: p.far, flip: p2.x < p.x, squash: (n + lag) % 6 === 0 ? 1 : 0, u }; };
  const R1 = run(G.orbits[2], 0.62, F ? 0.18 : 0.3, 0), R2 = T0(2) !== Infinity ? run(G.orbits[0], 0.1 + 0.3 * T0(2), F ? 0.22 : 0.36, 3) : null;
  const runner = (r: ReturnType<typeof run> | null, behindTwin: boolean) => { if (r && r.far === behindTwin) { fig(g, L, 'sheep', r.x - SX, r.y - SY, { flip: !r.flip, squash: r.squash, clip: 'run' });
    const back = r.flip ? 1 : -1; for (let j = 1; j <= 4; j++) sq(g, L, r.x + back * (14 + j * 3), r.y - 6 - (j % 2), 1, j % 2 ? D.lilac : D.bone, 0.9 - j * 0.15); } };
  runner(R1, true); runner(R2, true);
  // the white set, flung off the totem at the third beat, then tumbling round the pink orbit
  const FL = F ? 9 : 6;
  const setWAt = () => { const t2 = T0(2); if (t2 === Infinity || t < t2 + 2 / 12) return null;
    const s = step(t) - step(t2 + 2 / 12);
    if (s < FL) { const u = s / FL, a: P = [G.totem[0] + 14, G.totem[1] - 4], b = G.setW; return { x: a[0] + (b[0] - a[0]) * u, y: a[1] + (b[1] - a[1]) * u - 22 * 4 * u * (1 - u), trail: [a, b, u] as [P, P, number], far: false, orbit: false }; }
    const p = onOrbit(G.orbits[3], 0.62 + ((s - FL) / 12) * (F ? 0.1 : 0.16)); return { x: p.x - 10, y: p.y - 10, far: p.far, orbit: true, trail: null }; };
  const sw = setWAt();
  if (sw && sw.far) fig(g, L, 'set-white', sw.x, sw.y, { clip: 'turn' });
  // ---- BACK: the outlined twin glitches in behind the name
  if (na >= 1) { const amp = na === 1 ? 24 : na === 2 ? 10 : na === 3 ? 3 : n % 17 === 0 ? 6 : 0;
    drawName(g, L, 'twin', NX, NY, K, amp ? { bands: [[0, 120, amp], [120, 150, -amp * 1.6], [150, 175, amp * 0.5], [175, 260, -amp]] } : {}); }
  // ---- BETWEEN the names: beams, the film, the totem, the peeking set, the rack
  if (pr.on && figReady('prism')) for (let j = 0; j < G.beams.length; j++) { const [a, b, c] = G.beams[j]; beam(g, L, a, b, c, rise(t, T0(0) + (4 + j) / 12, 3), step(t) - step(T0(0)) < 9); }
  const fb = drop(t, T0(3), 0, NN(4));
  if (fb.on && G.film) { const f = rise(t, T0(3) + 3 / 12, NN(3)), pts = G.film; let run2 = 0;
    for (let j = 0; j < pts.length - 1; j++) { const [x0, y0] = pts[j], [x1, y1] = pts[j + 1], len = Math.hypot(x1 - x0, y1 - y0);
      for (let d = 0; d <= len; d += 1, run2++) { if (run2 > f * 140) break; const x = x0 + ((x1 - x0) * d) / len, y = y0 + ((y1 - y0) * d) / len;
        for (const dy of [-3, -2, -1, 0, 1]) sq(g, L, x, y + dy, 1, C.void);
        const fr = run2 + n; if (fr % 3 === 0) { sq(g, L, x, y - 3, 1, D.bone); sq(g, L, x, y + 1, 1, D.bone); }
        if (fr % 9 < 6) { const cc = D[(['pink', 'blue', 'lilac', 'lime'] as Ink[])[Math.floor(fr / 9) % 4]]; sq(g, L, x, y - 1, 1, cc, 0.8); sq(g, L, x, y, 1, cc, 0.8); } } } }
  const to = drop(t, T0(2), -40, NN(4)); // rises from behind the name
  if (to.on) fig(g, L, 'totem', G.totem[0], G.totem[1] - to.dy);
  if (G.peek) { const pk = drop(t, T0(2) + 3 / 12, -20, NN(3)); if (pk.on) fig(g, L, 'set-eye', G.peek[0], G.peek[1] - pk.dy); }
  if (G.rack && T0(1) !== Infinity && t >= T0(1)) { const rk = rise(t, T0(1), NN(3)), dx = -Math.round(36 * (1 - rk) * (1 - rk));
    fig(g, L, 'rack', G.rack[0] + dx, G.rack[1], { squash: step(t) - step(T0(1)) === NN(3) ? 1 : 0 });
    if (rk < 1) trail(g, L, G.rack[0] + dx - 14, G.rack[1] + 58, G.rack[0] + dx - 6, G.rack[1] + 56, G.rack[0] + dx, G.rack[1] + 59, 6, [C.lilac, C.bone]); }
  runner(R1, false); runner(R2, false);
  if (sw && sw.orbit && !sw.far && onLime(sw.x + 10, sw.y + 10, NX, NY, K, 4)) fig(g, L, 'set-white', sw.x, sw.y, { clip: 'turn' }); // (behind the lime where it crosses it)
  // ---- FRONT: the lime name (nothing covers it). It tears as the picture joins; now and then a small tear.
  const amp = na === 0 ? 0 : na === 1 ? 18 : na === 2 ? 9 : na === 3 ? 3 : n % 29 === 0 ? 7 : 0;
  drawName(g, L, 'lime', NX, NY, K, amp ? { bands: [[0, 72, -amp], [72, 92, amp * 1.4], [92, 112, -amp * 0.4], [112, 260, amp * 0.6]] } : {});
  // ---- IN FRONT: the near halves, drifting blocks, the rack's line, the scatter
  drawOrbits(g, L, G, S, t, false, false, TAU);
  for (const b of blocks) if (!b.far && showBlock(b) && !onLime(b.x, b.y, NX, NY, K, 2)) sq(g, L, b.x, b.y, b.n, D[b.c], b.al);
  if (T0(2) !== Infinity && t >= T0(2)) G.drift.forEach(([x, y, s, c], j) => { const k = (n + j * 2) % 12; sq(g, L, x + Math.floor(k / 3), y - Math.floor(k / 4), s, D[c]); });
  if (G.rackLine && T0(1) !== Infinity && t >= T0(1) + 3 / 12) { const f = rise(t, T0(1) + 3 / 12, NN(3)), [x0, y0] = G.rackLine;
    for (let i = 0; i < 61 * f; i++) for (let r = 0; r < 4; r++) if ((i + r + n) % 2 === 0 && !onLime(x0 + i, y0 + r, NX, NY, K, 0)) sq(g, L, x0 + i, y0 + r, 1, D.lime, 0.95); }
  // the plate: wiped in after the fourth beat, riding the lowest orbit's near arc
  const tp = T0(3) + (F ? 3 / 12 : 0), pl = rise(t, tp, F ? 5 : 2);
  if (pl > 0) drawPlate(g, L, G.plate[0], G.plate[1], K, (5 * Math.PI) / 180, { clip: pl, dx: -Math.round(12 * (1 - pl)) });
  // the flatbed walks in from the right (bobbing a pixel a step)
  if (fb.on) { const p = rise(t, T0(3), NN(4)), dx = Math.round(40 * (1 - p)); fig(g, L, 'flatbed', G.flatbed[0] + dx, G.flatbed[1] + (p < 1 ? n % 2 : 0));
    if (p < 1) dust(g, L, G.flatbed[0] + dx + 52, G.flatbed[1] + 46, 8, n % 3); }
  // the hanging sheep catches the plate's far end; the blue set rolls onto its near end
  if (pl >= 1) { const s = step(t) - step(tp) - (F ? 5 : 3), dy = s < 0 ? null : s === 0 ? -6 : s === 1 ? 2 : 0, sway = [0, 1, 0, -1][(n >> 2) % 4];
    if (dy != null) { fig(g, L, 'sheep', G.sheepB[0] + sway, G.sheepB[1] + dy, { rot: 2, clip: 'idle' }); if (s === 1) dust(g, L, G.sheepB[0] + 10, G.sheepB[1] + 2, 8, 0); }
    if (G.setB) { const sb = s - 1; if (sb >= 0) { const x = G.setB[0] + Math.max(0, 4 - sb) * 6; fig(g, L, 'set-blue', x, G.setB[1], { rot: 3, clip: 'turn', t: sb < 5 ? t : 0 }); if (sb < 5) trail(g, L, x + 30, G.setB[1] + 8, x + 20, G.setB[1] + 4, x + 14, G.setB[1] + 9, 4, [C.blue, C.bone]); } } }
  // sheep C lands on the rack's top
  if (G.sheepC && T0(1) !== Infinity) { const d = drop(t, T0(1) + 4 / 12, 30, NN(3)); if (d.on) { const hop = d.age > 0 && n % 12 < 2 ? -2 : 0;
    fig(g, L, 'sheep', G.sheepC[0], G.sheepC[1] + d.dy + hop, { squash: d.squash, clip: 'idle' }); if (d.age >= 0) dust(g, L, G.sheepC[0] + 16, G.sheepC[1] + 34, 6, d.age); } }
  // sheep F chases the flung set over the name
  if (sw) {
    if (sw.trail) { const [a, b, u] = sw.trail; trail(g, L, a[0] + 10, a[1] + 8, (a[0] + b[0]) / 2 + 10, a[1] - 14, sw.x + 10, sw.y + 10, 8, [C.bone, C.lilac, C.bone, C.lime]);
      fig(g, L, 'sheep', G.sheepF[0] + Math.round(10 * (1 - u)), G.sheepF[1] + HOP[n % 6], { clip: 'run' }); }
    else if (!sw.far) { const p = onOrbit(G.orbits[3], 0.62 + ((step(t) - step(T0(2) + 2 / 12) - FL) / 12) * (F ? 0.1 : 0.16) - 0.05);
      if (!onLime(p.x, p.y - 17, NX, NY, K, 14)) fig(g, L, 'sheep', Math.round(p.x - SX), Math.round(p.y - SY + HOP[n % 6]), { flip: onOrbit(G.orbits[3], 0.7).x > p.x, clip: 'run' }); }
  }
  if (sw && !sw.far && sw.orbit && !onLime(sw.x + 10, sw.y + 10, NX, NY, K, 4)) fig(g, L, 'set-white', sw.x, sw.y, { clip: 'turn' });
  else if (sw && sw.trail) fig(g, L, 'set-white', sw.x, sw.y, { clip: 'turn' });
  // the leaper: over the letters at every beat
  const lp = leapAt(S, t, G, F ? 11 : 8);
  if (lp) {
    if (lp.u != null) { for (let j = 1; j <= 5; j++) { const u = lp.u - j * 0.06; if (u < 0) break; const [x, y] = lp.arc(u); sq(g, L, x + (lp.flip ? 4 : -4), y - 14, j > 3 ? 1 : 2, [C.lilac, C.bone, C.lime][j % 3], 0.9 - j * 0.14); }
      fig(g, L, 'sheep', Math.round(lp.x) - SX, Math.round(lp.y) - SY, { flip: !lp.flip, clip: 'run' }); if (lp.u < 0.13) dust(g, L, lp.x, lp.y, 8, 0); }
    else { fig(g, L, 'sheep', lp.x - SX, lp.y - SY + (lp.rest % 12 === 6 ? -2 : 0), { flip: !lp.flip, squash: lp.rest === 0 ? 2 : lp.rest === 1 ? 1 : 0, clip: 'idle' }); if (lp.rest < 3) dust(g, L, lp.x, lp.y, 8, lp.rest); }
  }
  // the sparks: one pops at each beat (a burst of blocks, then the plus, at full light), the fifth with the plate
  G.sparks.forEach(([x, y], i) => { const t0 = i < 4 ? T0(i) + 1 / 12 : tp + 3 / 12; if (t0 === Infinity || t < t0) return;
    const s = step(t) - step(t0);
    if (s < 3) for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, 1], [1, -1], [-1, 1]]) sq(g, L, x + 4 + dx * (3 + s * 3), y + 4 + dy * (3 + s * 3), 1, s === 2 ? D.lime : C.lime);
    if (s >= 1 && !(s > 6 && hash(i, n >> 1) > 0.9)) fig(g, L, 'plus', x, y); });
}
