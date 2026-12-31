import { describe, expect, it } from 'vitest';
import { STORY, heldAt, leapShot, shotAt } from '../src/about/film/story';
import { PLATE, rideAt, type Rider } from '../src/about/film/traffic';
import { MOMENTS, partAt } from '../src/works/overseer/city-plan';
import { data, head, riders } from './film-solids';

/** THE CITY'S TRAMS AND BOATS (owner, 2026-12-31: "I see a city getting squeezed into the REVACHOL buildings every now and then, looking too illogical"): each at its full
 *  length for ever, clear of everything, never gone and there at once. Dots of the city; the train's own three ways are its plates'. */
const still = head.plates.length, m = head.meshes.city, P = new Float32Array(data, m.P, m.vertices * 3), B = new Uint16Array(data, m.B, m.vertices * 2);
const poses = new Int16Array(data.slice(head.poses, head.poses + (head.bones.length - still) * MOMENTS * 24)), part = new Float32Array(12), ride = new Float64Array(12);
type V = number[];
const cross = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], minus = (a: V, b: V): V => a.map((v, i) => v - b[i]), dot = (a: ArrayLike<number>, b: ArrayLike<number>): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], unit = (a: V): V => { const l = Math.hypot(...a); return a.map((v) => v / l); };
/** a thing of the city, or a part of one that rides: its corners in its own dots, and the ways its faces look */
interface Thing { bone: number; name: string; at: V[]; faces: V[] }
const things = (() => {
  const by = new Map<string, Thing>(), I = new Uint16Array(data, m.I!, m.indices!);
  for (let v = 0; v < m.vertices; v++) { const k = `${B[v * 2]}/${B[v * 2 + 1]}`, q = by.get(k) ?? { bone: B[v * 2], name: k, at: [], faces: [] }, c = [0, 1, 2].map((r) => P[v * 3 + r] * 0.4); by.set(k, q); if (!q.at.some((o) => Math.hypot(...minus(o, c)) < 0.05)) q.at.push(c); }
  for (let i = 0; i < I.length; i += 3) { const [a, b, c] = [0, 1, 2].map((j) => [0, 1, 2].map((r) => P[I[i + j] * 3 + r] * 0.4)), n = cross(minus(b, a), minus(c, a)); if (Math.hypot(...n) < 1e-3) continue; const u = unit(n), q = by.get(`${B[I[i] * 2]}/${B[I[i] * 2 + 1]}`)!; if (!q.faces.some((f) => Math.abs(dot(f, u)) > 0.995)) q.faces.push(u); }
  return [...by.values()];
})();
interface Placed { name: string; at: V[]; ways: V[]; mid: V; r: number }
/** three rows of four, as rideAt writes them, over the mesh's own numbers (2.5 a dot) */
const put = (q: Thing, M: ArrayLike<number>): Placed => {
  const at = q.at.map((p) => [0, 1, 2].map((r) => (M[r * 4] * p[0] + M[r * 4 + 1] * p[1] + M[r * 4 + 2] * p[2]) / 0.4 + M[r * 4 + 3])), mid = [0, 1, 2].map((r) => at.reduce((s, c) => s + c[r], 0) / at.length);
  return { name: q.name, at, ways: q.faces.map((f) => unit([0, 1, 2].map((r) => M[r * 4] * f[0] + M[r * 4 + 1] * f[1] + M[r * 4 + 2] * f[2]))), mid, r: Math.max(...at.map((c) => Math.hypot(...minus(c, mid)))) };
};
/** how far two are apart at the least; under 0 where no plane goes between them */
function gap(a: Placed, b: Placed): number {
  const far = Math.hypot(...minus(a.mid, b.mid)) - a.r - b.r;
  if (far > 4) return far;
  let most = -99;
  for (const w of [...a.ways, ...b.ways]) { let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9; for (const c of a.at) { const d = dot(c, w); a0 = Math.min(a0, d); a1 = Math.max(a1, d); } for (const c of b.at) { const d = dot(c, w); b0 = Math.min(b0, d); b1 = Math.max(b1, d); } most = Math.max(most, a0 - b1, b0 - a1); }
  return most;
}
const plateM = (n: number, p: ArrayLike<number> = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0]): V => { const q = head.plates[n]; return [0, 1, 2].flatMap((r) => [0, 1, 2, 3].map((c) => (q[r] * p[c] + q[3 + r] * p[4 + c] + q[6 + r] * p[8 + c]) / (c < 3 ? 1 : 0.4) + (c < 3 ? 0 : q[9 + r]))); };
const all = riders.flatMap((r, i) => (r ? [{ r, i, parts: things.filter((q) => q.bone === i + still) }] : [])), boats = all.filter((c) => !c.r.tram), trams = all.filter((c) => c.r.tram);
const placed = (c: (typeof all)[number], t: number): Placed[] => { rideAt(c.r, t, head.plates, ride); return c.parts.map((q) => put(q, ride)); };
const least = (a: Placed[], b: Placed[]): { d: number; who: string } => { let w = { d: 99, who: '' }; for (const x of a) for (const y of b) { const d = gap(x, y); if (d < w.d) w = { d, who: `${x.name} and ${y.name}` }; } return w; };
/** what stands about: all but the water itself, which the boats lie in; and what moves in its own ways, a moment of it */
const stands = things.filter((q) => q.bone < still && Math.max(...q.at.map((c) => c[1])) > 7.3).map((q) => put(q, plateM(q.bone)));
const moves = (t: number): Placed[] => things.filter((q) => q.bone >= still && !riders[q.bone - still]).map((q) => { partAt(poses, q.bone - still, t, part, 0); return put(q, plateM(head.bones[q.bone], part)); });
/** what the trams ride on */
const beams = new Set(things.filter((q) => q.bone < still && Math.min(...q.at.map((c) => c[1])) > 14 && Math.max(...q.at.map((c) => c[0])) - Math.min(...q.at.map((c) => c[0])) > 25).map((q) => q.name));
/** what is near enough to ask */
const by = (list: Placed[], c: Placed[]): Placed[] => list.filter((s) => c.some((q) => Math.hypot(...minus(s.mid, q.mid)) - s.r - q.r < 4));
const secs = (r: Rider): number => (r.tram ? 32 : r.half.secs);
/** the corners of the whole of it, for its steps */
const corners = (c: (typeof all)[number], t: number): V[] => placed(c, t).flatMap((q) => q.at);
const apart = (a: V[], b: V[]): number => Math.max(...a.map((c, i) => Math.hypot(...minus(c, b[i]))));

describe("the city's trams and boats", () => {
  it('are six and twelve, in the two halves the building leaves, and stand no lower than WORK has them', () => {
    expect([trams.length, boats.length]).toEqual([6, 12]);
    for (const c of all) { expect(head.low[c.i + still]).toBe(0); expect(head.bones[c.i + still]).not.toBe(3); }
  });
  it('are at their full length for ever, and never leap: no corner of one moves more than a tenth of a dot from picture to picture, nor starts or stops at once', () => {
    let most = 0, jolt = 0;
    for (const c of all) {
      const [first] = [placed(c, 0)].map((q) => q.map((x) => x.r));
      let a = corners(c, -2 / 60), b = corners(c, -1 / 60);
      // (once round and a little on: the seam too)
      for (let t = 0; t < secs(c.r) + 0.5; t += 1 / 60) {
        const now = placed(c, t), n = now.flatMap((q) => q.at);
        for (const [i, q] of now.entries()) expect(Math.abs(q.r / first[i] - 1)).toBeLessThan(0.002);
        most = Math.max(most, apart(n, b)); jolt = Math.max(jolt, Math.max(...n.map((p, i) => Math.hypot(...p.map((v, r) => v - 2 * b[i][r] + a[i][r])))));
        a = b; b = n;
      }
    }
    expect(most).toBeLessThan(0.1); expect(jolt).toBeLessThan(0.02);
    // (WORK's own way of them, through the same question: they leap from one end of a plate to the other)
    const old = (t: number): number => { partAt(poses, 17, t, part, 0); return part[3]; };
    expect(Math.max(...Array.from({ length: 960 }, (_, i) => Math.abs(old((i + 1) / 60) - old(i / 60))))).toBeGreaterThan(20);
  }, 60_000);
  it('are the same again once they have been round', () => {
    for (const c of all) for (const t of [0, 3.7, 11.2, 29.9]) expect(apart(corners(c, t), corners(c, t + 40 * secs(c.r)))).toBeLessThan(1e-6);
  });
  it('keep well away from the building', () => {
    const tower = head.meshes.tower, T = new Float32Array(data, tower.P, tower.vertices * 3), q = head.plates[3], x = (p: ArrayLike<number>): number => ((p[0] - q[9]) * q[0] + (p[1] - q[10]) * q[1] + (p[2] - q[11]) * q[2]) / 0.4, y = (p: ArrayLike<number>): number => ((p[0] - q[9]) * q[3] + (p[1] - q[10]) * q[4] + (p[2] - q[11]) * q[5]) / 0.4;
    let wall = 0, near = 99;
    for (let v = 0; v < tower.vertices; v++) { const p = T.subarray(v * 3, v * 3 + 3); if (y(p) < 22) wall = Math.max(wall, Math.abs(x(p))); }
    for (const c of all) for (let t = 0; t < secs(c.r); t += 0.1) for (const p of corners(c, t)) near = Math.min(near, Math.abs(x(p)) - wall);
    expect(wall).toBeGreaterThan(14); expect(near).toBeGreaterThan(3);
  }, 60_000);
  it('touch nothing that stands, nor the houses that slide together over the canal, nor the people on the bridges', () => {
    const worst: Record<string, { d: number; at: string }> = {}, isBeam = (q: Placed): boolean => beams.has(q.name), tell = (kind: string, w: { d: number; who: string }, t: number): void => { if (w.d < (worst[kind]?.d ?? 99)) worst[kind] = { d: +w.d.toFixed(2), at: `${w.who} at ${t.toFixed(2)}` }; };
    // (what moves comes round every 16 s, and so do a tram's 32 and a boat's 80; each boat of a half goes the same way, one after the other)
    for (const c of [...trams, ...[0, 1].map((h) => boats.filter((b) => b.r.half === boats[h * 11].r.half)[0])]) for (let t = 0; t < secs(c.r); t += 0.1) {
      const now = placed(c, t), kind = c.r.tram ? 'tram' : 'boat';
      tell(kind + ', stands', least(now, by(stands, now).filter((s) => !(c.r.tram && isBeam(s)))), t);
    }
    for (let t = 0; t < 16; t += 0.1) { const m = moves(t), slide = m.filter((q) => /^(19|20)\//.test(q.name)); for (const c of all) for (let n = 0; n < secs(c.r) / 16; n++) { const now = placed(c, t + n * 16); const kind = c.r.tram ? 'tram' : 'boat'; tell(kind + ', houses', least(now, by(slide, now)), t + n * 16); tell(kind + ', moves', least(now, by(m, now)), t + n * 16); } }
    // (under a footbridge there is little room over their heads; a tram has its beam's own posts right under it)
    expect(worst['boat, stands'].d, worst['boat, stands'].at).toBeGreaterThan(0.08); expect(worst['boat, moves'].d, worst['boat, moves'].at).toBeGreaterThan(0.5); expect(worst['boat, houses'].d).toBeGreaterThan(0.9);
    expect(worst['tram, stands'].d, worst['tram, stands'].at).toBeGreaterThan(0.7); expect(worst['tram, moves'].d).toBeGreaterThan(0.9);
  }, 120_000);
  it('keep away from each other', () => {
    let near = { d: 99, who: '' }, when = 0;
    for (let t = 0; t < 160; t += 0.2) { const now = all.map((c) => placed(c, t)); for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) if (all[i].r.half === all[j].r.half) { const w = least(now[i], now[j]); if (w.d < near.d) { near = w; when = t; } } }
    expect(near.d, `${near.who} at ${when.toFixed(1)}`).toBeGreaterThan(2);
  }, 120_000);
  it('are never in the way of the lens, on no way of it, wherever they are (about-film-way and -leap look at sixteen seconds of the city: these need longer)', () => {
    const shots = [...Array.from({ length: (STORY.length - 1) * 40 + 1 }, (_, i) => shotAt(i / 40)), ...STORY.flatMap((a) => STORY.flatMap((b) => (a === b ? [] : Array.from({ length: 19 }, (_, i) => leapShot(a, b, (i + 1) / 20)))))];
    const { base, fr } = head, eyes = shots.flatMap((s) => (s.hold ? Array.from({ length: 18 }, (_, i) => i * 20 - 180) : [0]).map((lap) => heldAt(s.eye, lap, s.hold))).map((e): Placed => { const at = [0, 1, 2].map((r) => base[r] + fr.ahead[r] * e[0] + fr.up[r] * e[1] + fr.out[r] * e[2]); return { name: `the lens at ${e.map((v) => v.toFixed(0)).join()}`, at: [at], ways: [], mid: at, r: 0 }; });
    let near = { d: 99, who: '' };
    for (const c of all) for (let t = 0; t < secs(c.r); t += 1) for (const q of placed(c, t)) for (const e of eyes) { const d = gap(q, e); if (d < near.d) near = { d, who: `${q.name} and ${e.name}` }; }
    expect(near.d, near.who).toBeGreaterThan(6); expect(near.d).toBeLessThan(60);
  }, 60_000);
  it('ride where the plates meet as if there were no seam', () => {
    // (a place on the seam, from either plate: the two are one)
    const on = (n: number, x: number): V => { const q = head.plates[n]; return [0, 1, 2].map((r) => (q[r] * x + q[3 + r] * 7.2 - q[6 + r] * 7.2) / 0.4 + q[9 + r]); };
    for (let n = 0; n < 6; n++) expect(Math.hypot(...minus(on(n, -PLATE / 2), on(n + 1, PLATE / 2)))).toBeLessThan(0.05);
  });
});
