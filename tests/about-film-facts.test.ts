/** THE FACTS OUT OF THE BLACK HOLE (src/about/film/facts-ride.ts), measured on the very numbers the picture is drawn from: whole at every window and
 *  length, his face free, nobody gone through, nothing that jumps, and lightning the eye can bear. */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CUTS, type Cut } from './facts-cuts';
import { city, dot, faceAt, head, himAt, house, nearest, rails } from './film-solids';
import { openGaze } from '../src/about/film/gaze';
import { CAP, DEEP, FACTS_AT, landsAt, LENS, MOST_LINES, NEXT, openRide, OUT, RIDE, strikeAt, TO_HOLE, type Ride } from '../src/about/film/facts-ride';
import { fitsFor, HALF, handFrame, saysFor } from '../src/about/film/framing';
import { factsHtml } from '../src/about/film/words';
import cityPlan from '../src/works/overseer/city.json';
import { advance, resting, setOut, still, type Way } from '../src/about/film/plan';
import { HOLE, LAP_SECS, heldAt, lapAt, leanOf, legSecs, lookOf, rolled, shotOn, STORY } from '../src/about/film/story';

type V = number[];
const RAD = Math.PI / 180, S = STORY[FACTS_AT], AXES = [0, 1, 2], { ring, fr, base } = head;
const norm = (v: V): V => { const l = Math.hypot(...v); return v.map((q) => q / l); }, cross = (a: ArrayLike<number>, b: ArrayLike<number>): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/* ---- the stop's lens, in the world */
const FORTH = dot(cross(ring.up, AXES.map((i) => base[i] - ring.c[i])), fr.ahead) > 0 ? 1 : -1, foot = AXES.map((i) => base[i] - ring.c[i]);
const footAt = (t: number): V => { const a = lapAt(t) * RAD * FORTH, u = ring.up, c = Math.cos(a), s = Math.sin(a), k = dot(u, foot) * (1 - c), w = cross(u, foot); return AXES.map((i) => foot[i] * c + w[i] * s + u[i] * k + ring.c[i]); };
const hole = norm(AXES.map((i) => fr.ahead[i] * HOLE[0] + fr.up[i] * HOLE[1] + fr.out[i] * HOLE[2])) as [number, number, number], gaze = openGaze(Array.from({ length: 9 }, () => hole)), look = (t: number): readonly number[] => gaze.follow(t, footAt);
const ahead = [...lookOf(S.yaw, S.pitch)], flat = norm(cross(ahead, [0, 1, 0])), [right, up] = rolled(flat, cross(flat, ahead), -S.lean * leanOf(S.yaw, S.pitch, 0));
const toLens = (p: ArrayLike<number>, at: V): V => { const q = AXES.map((i) => p[i] - at[i]), a = [dot(q, fr.ahead) - S.eye[0], dot(q, fr.up) - S.eye[1], dot(q, fr.out) - S.eye[2]]; return [dot(a, right), dot(a, up), dot(a, ahead)]; };
/** the lens's own space, in the train's dots; and in the world, the train's foot being at `at` */
const riding = (p: ArrayLike<number>): V => AXES.map((i) => right[i] * p[0] + up[i] * p[1] + ahead[i] * p[2] + S.eye[i]);
const inWorld = (p: V, at: V): V => AXES.map((i) => at[i] + fr.ahead[i] * p[0] + fr.up[i] * p[1] + fr.out[i] * p[2]);

/* ---- on the picture, px of 1920 x 1080 */
const px = (p: ArrayLike<number>): V => [960 + (p[0] / p[2]) * LENS, 540 - (p[1] / p[2]) * LENS];
function hull(P: V[]): V[] {
  P = P.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const half = (Q: V[]): V[] => { const o: V[] = []; for (const p of Q) { while (o.length > 1 && (o.at(-1)![0] - o.at(-2)![0]) * (p[1] - o.at(-2)![1]) - (o.at(-1)![1] - o.at(-2)![1]) * (p[0] - o.at(-2)![0]) <= 0) o.pop(); o.push(p); } o.pop(); return o; };
  return [...half(P), ...half(P.slice().reverse())];
}
/** how far two convex shapes are apart; under 0 they lie over each other */
function apart(A: V[], B: V[]): number {
  let best = -1e9;
  for (const Q of [A, B]) for (let i = 0; i < Q.length; i++) { const a = Q[i], b = Q[(i + 1) % Q.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, n = [(b[1] - a[1]) / l, (a[0] - b[0]) / l], x = A.map((p) => dot2(p, n)), y = B.map((p) => dot2(p, n)); best = Math.max(best, Math.min(...y) - Math.max(...x), Math.min(...x) - Math.max(...y)); }
  return best;
}
const dot2 = (a: V, b: V): number => a[0] * b[0] + a[1] * b[1];
/** a letter's eight corners */
function corners(R: Ride, c: Cut, i: number): V[] {
  const b = R.bones, o = i * 16, g = c.glyphs[i], P: V[] = [];
  for (const z of [0, DEEP]) for (const x of [-g.w / 2, g.w / 2]) for (const y of [-CAP / 2 - g.under, CAP / 2 + g.over]) P.push(AXES.map((r) => b[o + r * 4] * x + b[o + r * 4 + 1] * y + b[o + r * 4 + 2] * z + b[o + r * 4 + 3]));
  return P;
}
const wordBox = (R: Ride, c: Cut, l: number): V[] => [[0, 0], [1, 0], [0, 1], [1, 1]].map(([x, y]) => AXES.map((r) => R.small.at[l * 3 + r] + R.small.x[l * 3 + r] * c.lines[l].word * x + R.small.y[l * 3 + r] * y));

const FACE = new Float32Array(48), face: V[] = [];
/** the moment `t`: he has turned so far, `dt` s have gone by */
function moment(R: Ride, t: number, dt: number, place = FACTS_AT, to = FACTS_AT, eye: V = [0, 0, 0]): void {
  const F = faceAt(t, look), at = footAt(t);
  for (let i = 0; i < 16; i++) { face[i] = toLens(F.subarray(i * 3, i * 3 + 3), at); FACE.set(face[i], i * 3); }
  R.sees(FACE); R.step(dt, place, to); R.pose(t, eye);
}
/** where the camera is on a way at `t`, seen from this stop's */
const eyeOn = (w: Way, t: number): V => { const s = shotOn(w), e = heldAt(s.eye, lapAt(t) - 360 * Math.round(lapAt(t) / 360), s.hold - 1), a = AXES.map((i) => e[i] - S.eye[i]); return [dot(a, right), dot(a, up), dot(a, ahead)]; };
const faces = (): V[][] => [0, 8].map((b) => face.slice(b, b + 8)).filter((B) => B.every((p) => p[2] > 20)).map((B) => hull(B.map(px)));
const open = (c: Cut, w = 1920, h = 1080): Ride => { const R = openRide(c.lines, c.glyphs); R.fit(wideOf(w, h)); return R; };
/** half the window's width as the lens has it, a tangent: it goes by the window's height (stage.ts) */
const wideOf = (w: number, h: number): number => ((w / h) * 540) / LENS;
/** they stand, as long as you like */
const standing = (c: Cut, t: number, w?: number, h?: number): Ride => { const R = open(c, w, h); for (let i = 6; i > 0; i--) moment(R, t - i * 0.05, 1); return R; };

const WINDOWS = [[1366, 768], [1440, 790], [1920, 1080], [2560, 1300]] as const, NAMES = Object.keys(CUTS) as (keyof typeof CUTS)[];

describe('the facts stand whole, whatever they say', () => {
  for (const name of NAMES) it(`${name}: inside the window through the whole lap, and never over his face`, () => {
    for (const [w, h] of [...WINDOWS, [1500, 1000], [3440, 1440], [1280, 1300], [960, 1040]] as const) {
      const c = CUTS[name], R = standing(c, 10, w, h), half = wideOf(w, h) * LENS; let edge = 1e9, free = 1e9, words = 1e9, when = '';
      for (let t = 10; t < 10 + LAP_SECS; t += t % LAP_SECS > 50 || t % LAP_SECS < 10 ? 0.05 : 0.5) {
        moment(R, t, 0.05); const H = faces();
        c.glyphs.forEach((_, i) => { const P = corners(R, c, i).map(px); for (const p of P) edge = Math.min(edge, half - Math.abs(p[0] - 960), p[1], 1080 - p[1]); const q = hull(P); for (const f of H) { const d = apart(q, f); if (d < free) { free = d; when = `letter ${i} at ${t.toFixed(1)}`; } } });
        c.lines.forEach((_, l) => { if (R.line.word[l] < 0.05) return; const P = wordBox(R, c, l).map(px); for (const p of P) edge = Math.min(edge, half - Math.abs(p[0] - 960), p[1]); for (const f of H) words = Math.min(words, apart(hull(P), f)); });
      }
      expect(edge, `${w} x ${h}: the window's edge`).toBeGreaterThan(name === 'today' ? 12 : 5);
      expect(free, `${w} x ${h}: his face, ${when}`).toBeGreaterThan(name === 'today' ? 20 : 8);
      expect(words, `${w} x ${h}: his face and a small word`).toBeGreaterThan(15);
    }
  }, 120000);
});

/** a letter's own height on the picture, px of 1080 */
const tall = (R: Ride, i: number): number => (Math.hypot(R.bones[i * 16 + 1], R.bones[i * 16 + 5], R.bones[i * 16 + 9]) * CAP * LENS) / R.bones[i * 16 + 11];

describe('on a phone, whose small words are written larger (framing.ts, saysFor)', () => {
  for (const [w, h, top, ends] of [[390, 664, 132, 0], [430, 739, 132, 0], [360, 620, 132, 0], [375, 548, 132, 0], [320, 548, 132, 0], [844, 342, 52, 59], [780, 320, 52, 0], [667, 325, 52, 0], [673, 760, 110, 0], [960, 520, 52, 0]] as const) it(`${w} x ${h}: each line and its small word inside the window and clear of the others, and never over his face`, () => {
    const f = handFrame(w, h, top, true, { ends, bar: 0 }), fits = fitsFor(w, h, f, [w < h ? 88 : 0]), focal = h / 2 / HALF / fits[FACTS_AT].wide, says = saysFor(fits, f, FACTS_AT), c = CUTS.today, R = openRide(c.lines, c.glyphs), half = w / 2 / focal; expect(says).toBeGreaterThan(1); R.fit(half, says, fits[FACTS_AT].wide);
    // (px from the middle of the window, through the lens as it is swung for it)
    const to = [...lookOf(S.yaw + fits[FACTS_AT].yaw, S.pitch + fits[FACTS_AT].pitch)], level = norm(cross(to, [0, 1, 0])), [over, rise] = rolled(level, cross(level, to), -S.lean * leanOf(S.yaw + fits[FACTS_AT].yaw, S.pitch + fits[FACTS_AT].pitch, 0)), on = (p: ArrayLike<number>): V => { const d = AXES.map((i) => right[i] * p[0] + up[i] * p[1] + ahead[i] * p[2]), z = dot(d, to); return [(dot(d, over) / z) * focal, -(dot(d, rise) / z) * focal]; };
    for (let i = 9; i > 0; i--) moment(R, 10 - i * 0.05, 1);
    let edge = 1e9, high = 1e9, low = 1e9, words = 1e9, lines = 1e9, own = 1e9, free = 1e9, said = 1e9, least = 1e9;
    for (let t = 10; t < 10 + LAP_SECS; t += t % LAP_SECS > 50 || t % LAP_SECS < 24 ? 0.1 : 0.5) {
      moment(R, t, t % LAP_SECS > 50 || t % LAP_SECS < 24 ? 0.1 : 0.5); const H = [0, 8].map((b) => face.slice(b, b + 8)).filter((B) => B.every((p) => p[2] > 20)).map((B) => hull(B.map(on)));
      const letters = c.glyphs.map((_, i) => hull(corners(R, c, i).map(on))), W = c.lines.map((_, l) => (R.line.word[l] < 0.05 ? null : hull(wordBox(R, c, l).map(on))));
      for (const P of [...letters, ...W]) if (P) for (const p of P) { edge = Math.min(edge, w / 2 - Math.abs(p[0])); high = Math.min(high, h / 2 + p[1] - top); low = Math.min(low, h / 2 - p[1] - f.foot); }
      for (const q of letters) for (const g of H) free = Math.min(free, apart(q, g));
      W.forEach((A, l) => { if (!A) return; for (const g of H) said = Math.min(said, apart(A, g)); W.forEach((B, k) => { if (B && k > l) words = Math.min(words, apart(A, B)); }); c.glyphs.forEach((g, i) => { if (R.line.word[g.line] < 0.05) return; if (g.line === l) own = Math.min(own, apart(A, letters[i])); else lines = Math.min(lines, apart(A, letters[i])); }); });
      if (t > 40 && t < 45) c.glyphs.forEach((_, i) => (least = Math.min(least, (Math.hypot(R.bones[i * 16 + 1], R.bones[i * 16 + 5], R.bones[i * 16 + 9]) * CAP * focal) / R.bones[i * 16 + 11])));
    }
    expect(edge, 'the sides').toBeGreaterThan(ends + 3); expect(high, 'the header').toBeGreaterThan(16); expect(low, 'the row').toBeGreaterThan(4);
    expect(free, 'his face').toBeGreaterThan(3.5); expect(said, 'his face and a small word').toBeGreaterThan(7); expect(least, 'a letter, px').toBeGreaterThan(12);
    expect(words, 'two small words').toBeGreaterThan(20); expect(lines, 'a small word and another line').toBeGreaterThan(-4); expect(own, 'a small word and its line').toBeGreaterThan(-8); // (of a letter's whole box, its tail and what stands over it counted: the drawn ones are clear)
  }, 60000);
});

describe('the picture the owner chose', () => {
  it('stands on its three rounds: the longest line nearest and largest, the year no smaller than a year can be read', () => {
    for (const [w, h] of WINDOWS) {
      const c = CUTS.today, R = standing(c, 30, w, h), high = c.lines.map((l) => { const all = Array.from({ length: l.count }, (_, i) => tall(R, l.first + i)); return all.reduce((a, b) => a + b) / l.count; });
      [92, 78, 76].forEach((v, l) => expect(Math.abs(high[l] - v), `${w} x ${h}, line ${l}: ${high[l]}`).toBeLessThan(6));
      expect(R.line.r[0]).toBeGreaterThan(R.line.r[1]); expect(R.line.r[1]).toBeGreaterThan(R.line.r[2]);
      expect([...R.line.k]).toEqual([1, 1, 1]);
    }
  });
  it('a line is made smaller only when it must be, and no fact is ever left out: any length, one line to the most there is room for', () => {
    for (let many = 1; many <= MOST_LINES; many++) for (const wide of [8, 60, 300, 700, 1500, 2600]) for (const [w, h] of [[1366, 768], [3440, 1440]] as const) {
      const n = Math.max(1, Math.round(wide / 25)), glyphs = Array.from({ length: many * n }, (_, i) => ({ line: Math.floor(i / n), x: ((i % n) * wide) / n, w: Math.max(6, wide / n - 1), over: 7, under: 7 })), c: Cut = { glyphs, lines: Array.from({ length: many }, (_, l) => ({ wide, first: l * n, count: n, word: 9 })) }, R = open(c, w, h), half = wideOf(w, h) * LENS;
      for (let i = 0; i < 8; i++) { R.step(1, FACTS_AT, FACTS_AT); R.sees(new Float32Array(48)); R.pose(30, [0, 0, 0]); }
      for (let i = 0; i < glyphs.length; i++) for (const p of corners(R, c, i).map(px)) expect(half - Math.abs(p[0] - 960), `${many} lines of ${wide} cells at ${w} x ${h}, letter ${i}`).toBeGreaterThan(8);
      if (wide <= 60 && many <= 3) expect(tall(R, 0)).toBeGreaterThan(70);
    }
  });
  it('no line stands in the one before it, and each small word has its own place', () => {
    for (const name of NAMES) {
      const c = CUTS[name], R = standing(c, 30), box = (l: number): V[] => hull(Array.from({ length: c.lines[l].count }, (_, i) => corners(R, c, c.lines[l].first + i).slice(0, 4).map(px)).flat());
      for (let l = 0; l < c.lines.length; l++) { const w = hull(wordBox(R, c, l).map(px)); for (let k = 0; k < c.lines.length; k++) if (k !== l) expect(apart(w, hull(wordBox(R, c, k).map(px))), `${name}: the small words of ${l} and ${k}`).toBeGreaterThan(0); expect(apart(w, box(l)), `${name}: line ${l} and its own small word`).toBeGreaterThan(-c.lines[l].wide); }
      c.lines.forEach((line, l) => { if (l) for (let i = 0; i < line.count; i++) for (let j = 0; j < c.lines[l - 1].count; j++) expect(apart(hull(corners(R, c, line.first + i).slice(0, 4).map(px)), hull(corners(R, c, c.lines[l - 1].first + j).slice(0, 4).map(px))), `${name}: letter ${i} of line ${l} and ${j} of the one before`).toBeGreaterThan(0); });
    }
  });
});

/* ---- what is solid: the train's own things in its dots, the city's moving parts at moments spread over their round, him and the rails in the world */
const CITY = Array.from({ length: 6 }, (_, i) => city((cityPlan.period * i) / 6));
/** the least room between any letter and a solid thing, dots; `near`: those he hides are not asked */
function room(R: Ride, c: Cut, t: number, near = false): { d: number; who: string } {
  const at = footAt(t), him = himAt(t, look), moving = CITY[Math.round(t * 7) % 6]; let d = 40, who = 'nothing within 40 dots';
  c.glyphs.forEach((g, i) => {
    const b = R.bones, o = i * 16, s = Math.hypot(b[o], b[o + 4], b[o + 8]); if (!s || (near && b[o + 11] > 600)) return;
    for (const y of [-0.25, 0.25]) for (const z of [0.25, 0.75]) {
      const p = riding(AXES.map((r) => b[o + r * 4 + 1] * y * CAP + b[o + r * 4 + 2] * z * DEEP + b[o + r * 4 + 3])), w = inWorld(p, at), reach = s * Math.hypot(g.w / 2, CAP / 4 + Math.max(g.over, g.under) / 2, DEEP / 4);
      for (const [q, solid] of [[w, him], [w, rails], [p, house], [p, moving]] as const) { const n = nearest(q, solid, reach + d); if (n.who && n.d - reach < d) { d = n.d - reach; who = `letter ${i}, ${n.who}`; } }
    }
  });
  return { d, who };
}
describe('nobody is gone through', () => {
  it('the two ways of asking agree: what is before the lens is there in the world', () => { const p = [12, -30, 140]; toLens(inWorld(riding(p), footAt(17)), footAt(17)).forEach((v, i) => expect(v).toBeCloseTo(p[i], 6)); });
  for (const name of ['today', 'long', 'six'] as const) it(`${name}: standing, through the whole lap`, () => {
    const c = CUTS[name], R = standing(c, 10);
    for (let t = 10; t < 10 + LAP_SECS; t += 0.5) { moment(R, t, 0.5); if ((t * 2) % (t > 52 ? 1 : 4)) continue; const n = room(R, c, t); expect(n.d, `${t}: ${n.who}`).toBeGreaterThan(4); }
  }, 240000);
  for (const [how, place, to] of [['in', 8, 8], ['next', 8.0001, 9], ['back', 7.9999, 7]] as const) it(`${how}: coming and going at any moment, over nobody's face, right way round`, () => {
    const c = CUTS.today;
    for (let t0 = 0.5; t0 < LAP_SECS; t0 += t0 > 9 && t0 < 45 ? 6 : 1.5) {
      const R = how === 'in' ? open(c) : standing(c, t0); if (how === 'in') moment(R, t0 - 0.05, 0.05, 9, 9);
      for (let n = 0; n < (how === 'in' ? 60 : 18); n++) {
        const t = t0 + n * 0.05, at = `${t0} + ${(n * 0.05).toFixed(2)}`; moment(R, t, 0.05, place, to); if (!R.up) break;
        const H = faces();
        c.glyphs.forEach((_, i) => {
          const b = R.bones, o = i * 16; if (!b[o] && !b[o + 4]) return;
          const m = AXES.map((r) => b[o + r * 4 + 3]), M = px(m), X = px(AXES.map((r) => m[r] + b[o + r * 4] * 8)), Y = px(AXES.map((r) => m[r] + b[o + r * 4 + 1] * 8));
          expect((X[0] - M[0]) * (M[1] - Y[1]) - (Y[0] - M[0]) * (M[1] - X[1]), `letter ${i} seen from behind, ${at}`).toBeGreaterThan(0);
          if (m[2] < 600) for (const f of H) expect(apart(hull(corners(R, c, i).map(px)), f), `letter ${i} over his face, ${at}`).toBeGreaterThan(0);
        });
        if (n % 3 === 0) { const q = room(R, c, t, true); expect(q.d, `${at}: ${q.who}`).toBeGreaterThan(0.5); }
      }
    }
  }, 240000);
});

describe('while the camera sets off', () => {
  it('they reach the hole where it is then, over nobody\'s face and through nobody, on to the next scene and on a leap to any other', () => {
    const c = CUTS.today, D = norm([...TO_HOLE]); let far = 0;
    for (const to of [9, 7, 5, 0]) for (let t0 = 1; t0 < LAP_SECS; t0 += t0 > 9 && t0 < 45 ? 12 : 4.5) {
      const R = standing(c, t0); let way = setOut(still(FACTS_AT), to, 2.2), last: V | null = null;
      for (let n = 0; n < 60; n++) {
        const t = t0 + n / 60, at = `to ${to}, ${t0} + ${(n / 60).toFixed(2)}`; way = advance(way, 1 / 60, legSecs); const eye = eyeOn(way, t); moment(R, t, 1 / 60, way.at, way.to, eye); if (!R.up) break;
        far = Math.max(far, Math.hypot(...eye)); const b = R.bones, m = AXES.map((r) => b[r * 4 + 3] - eye[r]), k = Math.hypot(...m); last = m.map((v) => v / k);
        if (n % 5) continue;
        const from = (p: ArrayLike<number>): V => px(AXES.map((r) => p[r] - eye[r])), H = [0, 8].map((q) => face.slice(q, q + 8)).filter((B) => B.every((p) => p[2] - eye[2] > 30)).map((B) => hull(B.map(from)));
        c.glyphs.forEach((_, i) => { const P = corners(R, c, i); if ((b[i * 16] || b[i * 16 + 4]) && b[i * 16 + 11] - eye[2] < 600 && P.every((p) => p[2] - eye[2] > 20)) for (const f of H) expect(apart(hull(P.map(from)), f), `letter ${i} over his face, ${at}`).toBeGreaterThan(0); });
        const q = room(R, c, t, true); expect(q.d, `${at}: ${q.who}`).toBeGreaterThan(0.5);
      }
      // (the line that goes last, on its last picture)
      expect(Math.acos(dot(last!, D)) / RAD, `to ${to}, ${t0}`).toBeLessThan(6);
    }
    expect(far, 'the camera had gone some way by then').toBeGreaterThan(8);
  }, 240000);
});

describe('it moves, and never jumps', () => {
  /** how far a letter's middle goes on the picture from one frame to the next, px */
  const jump = (R: Ride, c: Cut, run: () => void): number => { const at = (): (V | null)[] => c.glyphs.map((_, i) => (R.up && Math.abs(R.bones[i * 16]) + Math.abs(R.bones[i * 16 + 4]) > 0 ? px(AXES.map((r) => R.bones[i * 16 + r * 4 + 3])) : null)), a = at(); run(); const b = at(); return Math.max(0, ...a.map((p, i) => (p && b[i] ? Math.hypot(p[0] - b[i]![0], p[1] - b[i]![1]) : 0))); };
  it('in, at rest, over his head, out either way and turned round on the way, whenever it is', () => {
    const c = CUTS.today, F = 1 / 60;
    for (let t0 = 0; t0 < LAP_SECS; t0 += 2.3) for (const way of [-1, 1]) {
      const R = open(c); let t = t0; const go = (secs: number, most: number, what: string, place: number, to: number): void => { for (let i = 0; i < secs * 60; i++) { t += F; const d = jump(R, c, () => moment(R, t, F, place, to)); expect(d, `${what}, ${t0} + ${(t - t0).toFixed(2)}`).toBeLessThan(most); } };
      go(3.2, 90, 'in', 8, 8); go(0.3, 90, 'leaving', 8 + way * 1e-4, 8 + way); go(1, 160, 'turned round', 8, 8); go(0.9, 100, 'leaving for good', 8 + way * 1e-4, 8 + way);
      expect(R.up).toBe(false);
    }
    const R = standing(c, 50); for (let t = 50; t < 80; t += F) { const d = jump(R, c, () => moment(R, t, F)); expect(d, `standing, ${t.toFixed(2)}`).toBeLessThan(75); }
  }, 240000);
  it('called as the camera comes, one line after the other; quite away a moment after it is asked to go', () => {
    const c = CUTS.today, R = open(c), run = (secs: number, place: number, to: number): void => { for (let i = 0; i < secs * 60; i++) moment(R, 30 + i / 60, 1 / 60, place, to); };
    run(1, 7.8, 8); expect(R.up).toBe(false);
    run(landsAt(0) + 0.05, 7.95, 8); expect(R.up).toBe(true); expect(R.line.e[0]).toBeGreaterThan(0.99); expect(R.line.e[2]).toBeLessThan(0.99);
    run(2, 8, 8); expect([...R.line.e]).toEqual([1, 1, 1]); expect([...R.line.word]).toEqual([1, 1, 1]);
    expect(landsAt(2)).toBeLessThan(2.5); expect(NEXT).toBeGreaterThan(1 / 3); expect(RIDE).toBeLessThan(2);
    run(OUT + 0.03, 8.0001, 9); expect(R.up).toBe(false); expect(OUT).toBeLessThan(0.8);
  });
  it('a camera that only goes by calls nobody, and one in haste waits for nobody', () => {
    const R = open(CUTS.today);
    for (let p = 7; p < 9; p += 0.01) { moment(R, 30, 1 / 60, p, 9); expect(R.up).toBe(false); }
    for (let i = 0; i < 40; i++) moment(R, 30, 1 / 60, 8, 8);
    moment(R, 31, 1 / 60, 8.45, 9); expect(R.up).toBe(false);
  });
  it('a leap to a scene far away takes them away in the same time, and a leap to them calls them as it ends', () => {
    // (plan.ts: on a leap the place is beside the stop it goes to from the first moment on)
    const c = CUTS.today, R = open(c), run = (way: Way, secs: number): Way => { for (let i = 0; i < secs * 60; i++) { way = advance(way, 1 / 60, legSecs); moment(R, 30 + i / 60, 1 / 60, way.at, way.to); } return way; };
    let way = run(setOut(still(3), FACTS_AT, 2), 1.7); expect(R.up).toBe(false);
    way = run(way, 4); expect(resting(way)).toBe(true); expect([...R.line.e]).toEqual([1, 1, 1]);
    way = run(setOut(way, 2, 2), 0.3); expect(R.up).toBe(true); expect(R.line.e[0]).toBeGreaterThan(0.5);
    way = run(way, 0.5); expect(R.up).toBe(false);
    // (turned round on the way: they come out again as the camera comes back)
    way = run(setOut(still(FACTS_AT), 9), 0.2); R.stand(false); way = run(setOut(way, FACTS_AT, 2), 5); expect(resting(way)).toBe(true); expect([...R.line.e]).toEqual([1, 1, 1]);
  });
  it('MOTION OFF: they stand at once and stay as they are', () => {
    const c = CUTS.today, R = open(c); moment(R, LAP_SECS + 1.5, 0); R.stand(true); R.pose(1.5, [0, 0, 0]); const a = [...R.bones];
    expect(R.up).toBe(true); expect([...R.line.e]).toEqual([1, 1, 1]); expect([...R.line.word]).toEqual([1, 1, 1]);
    R.stand(true); R.pose(1.5, [0, 0, 0]); expect([...R.bones]).toEqual(a);
    R.stand(false); expect(R.up).toBe(false);
  });
});

describe('what strikes is bearable', () => {
  it('never three in any second, with any number of facts, and none before the first line lands', () => {
    for (let many = 1; many <= MOST_LINES; many++) {
      const out = { since: -1, n: -1, line: 0 }, at: number[] = []; let was = -1;
      for (let u = 0; u < 40; u += 1 / 120) { strikeAt(u, many, out); expect(out.line).toBeLessThan(many); if (out.since >= 0 && out.n !== was) { was = out.n; at.push(u - out.since); } if (u < landsAt(0)) expect(out.since).toBe(-1); }
      expect(at.length).toBeGreaterThan(30);
      for (const a of at) expect(at.filter((b) => b >= a && b < a + 1).length, `${many} lines, from ${a}`).toBeLessThanOrEqual(3);
      at.forEach((a, i) => { if (i) expect(a - at[i - 1]).toBeGreaterThan(0.4); });
    }
  });
});

describe('the words themselves', () => {
  const read = (f: string): string => readFileSync(f, 'utf8'), css = read('src/styles/film.css'), page = read('src/about/film/page.ts');
  it("stand in the page for a reader, for find and for copying, a date's slash as it is written; in plain sight where no letters can be made", () => {
    expect(read('about.html')).toContain('<dl class="visually-hidden f-at" id="f-facts"></dl>');
    expect(factsHtml([{ k: 'Born', v: '04/04/2003' }])).toBe('<div><dt>BORN</dt><dd>04/04/2003</dd></div>');
    expect(page).toContain('plainFacts(!stage.told);'); expect(/gone = true;[\s\S]{0,300}plainFacts\(true\);/.test(page), 'the graphics lost').toBe(true);
    expect(css).toMatch(/\.film\[data-stop="8"\]:not\(\[data-moving\]\) \.f-facts \{ opacity: 1; \}/);
    expect(FACTS_AT).toBe(8);
  });
  it('nothing of the bench they were chosen on is left', () => {
    for (const f of ['facts', 'facts-cut', 'facts-ride', 'facts-shaders', 'stage', 'page', 'contract']) expect(read(`src/about/film/${f}.ts`), f).not.toMatch(/window\.FACTS|FACTS_(T|MARK|VAL|COST)\b|BOARD_K/);
  });
});
