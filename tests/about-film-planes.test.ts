import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { data, head } from './film-solids';

/** NOTHING FLICKERS (owner, 2026-12-30: "there are lighting glitch or texture glitch on these buildings, like they keep flickering"): two faces in one plane
 *  leave it to the card's rounding which of them is in front, and a room's lamps go on and off as the lens sways. The baker keeps them a hair apart
 *  (0.02 of a dot, 0.1 of the city's own); here is the check of what it made. */
type P2 = [number, number];
interface Tri { p: number[][]; n: number[]; d: number; face: number }
const cross = (a: number[], b: number[]): number[] => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], sub = (a: number[], b: number[]): number[] => a.map((v, i) => v - b[i]), dot = (a: number[], b: number[]): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
function shared(name: 'tower' | 'city', near: number): string[] {
  const m = head.meshes[name], P = new Float32Array(data, m.P, m.vertices * 3), N = new Int8Array(data, m.N, m.vertices * 4), B = new Uint16Array(data, m.B, m.vertices * 2), I = m.I === undefined ? null : new Uint16Array(data, m.I, m.indices!), many = I ? I.length / 3 : m.quads * 2, sets = new Map<string, Tri[]>(), found: string[] = [];
  for (let t = 0; t < many; t++) {
    const v = [0, 1, 2].map((c) => (I ? I[t * 3 + c] : (t >> 1) * 4 + (t & 1 ? [0, 2, 3] : [0, 1, 2])[c]));
    if (name === 'tower' && N[v[0] * 4 + 3] & 3) continue;
    const p = v.map((q) => [P[q * 3], P[q * 3 + 1], P[q * 3 + 2]]), g = cross(sub(p[1], p[0]), sub(p[2], p[0])), l = Math.hypot(...g);
    // (the houses that world.ts sinks through their street are under it: nobody sees them)
    if (l < 0.02 || (name === 'city' && p.every((q) => q[1] < 0))) continue;
    let n = g.map((x) => x / l);
    const big = n.reduce((a, x, i) => (Math.abs(x) > Math.abs(n[a]) + 1e-3 ? i : a), 0);
    if (n[big] < 0) n = n.map((x) => -x);
    const key = `${name === 'city' ? B[v[0] * 2] : 0} ${n.map((x) => Math.round(x * 40)).join()}`;
    if (!sets.has(key)) sets.set(key, []);
    sets.get(key)!.push({ p, n, d: dot(n, p[0]), face: t });
  }
  for (const set of sets.values()) {
    set.sort((a, b) => a.d - b.d);
    for (let i = 0; i < set.length; i++) for (let j = i + 1; j < set.length && set[j].d - set[i].d < near; j++) {
      const a = set[i], b = set[j], u = sub(a.p[1], a.p[0]), k = Math.hypot(...u), x = u.map((q) => q / k), y = cross(a.n, x), flat = (t: Tri): P2[] => t.p.map((q) => [dot(q, x), dot(q, y)]), A = flat(a), C = flat(b);
      if (b.p.some((q) => Math.abs(dot(q, a.n) - a.d) > near)) continue;
      const inside = (q: P2, T: P2[]): boolean => { const s = T.map((e, c) => { const f = T[(c + 1) % 3]; return (f[0] - e[0]) * (q[1] - e[1]) - (f[1] - e[1]) * (q[0] - e[0]); }); return s.every((w) => w > 0.02) || s.every((w) => w < -0.02); };
      const looks = (T: P2[]): P2[] => [[1 / 3, 1 / 3], [0.1, 0.1], [0.8, 0.1], [0.1, 0.8], [0.45, 0.45]].map(([f, h]) => [T[0][0] + f * (T[1][0] - T[0][0]) + h * (T[2][0] - T[0][0]), T[0][1] + f * (T[1][1] - T[0][1]) + h * (T[2][1] - T[0][1])]);
      if (looks(A).some((q) => inside(q, C)) || looks(C).some((q) => inside(q, A))) found.push(`${a.face} and ${b.face} at ${a.p[0].map((q) => q.toFixed(1)).join()}`);
    }
  }
  return found;
}

describe('no two faces in one plane', () => {
  it('in the building', () => expect(shared('tower', 0.008).slice(0, 5)).toEqual([]));
  it('in the houses of the city', () => expect(shared('city', 0.03).slice(0, 5)).toEqual([]));
  it('no thing of the city is torn: one goes down through its street as a whole (world.ts), or stays', () => {
    const b = gunzipSync(readFileSync('public/content/film/world.bin')), from = b.byteOffset + 4 + b.readUInt32LE(0), raw = b.buffer.slice(from, b.byteOffset + b.byteLength) as ArrayBuffer;
    const m = head.meshes.city, P = new Float32Array(data, m.P, m.vertices * 3), R = new Float32Array(raw, m.P, m.vertices * 3), B = new Uint16Array(data, m.B, m.vertices * 2), by = new Map<string, number[]>();
    for (let v = 0; v < m.vertices; v++) { const k = `${B[v * 2]}/${B[v * 2 + 1]}`, d = [0, 1, 2].map((r) => P[v * 3 + r] - R[v * 3 + r]), was = by.get(k); if (!was) by.set(k, d); else expect(Math.hypot(...d.map((x, r) => x - was[r])), k).toBeLessThan(0.01); }
    expect([...by.values()].filter((d) => Math.hypot(...d) > 1).length).toBeGreaterThan(15);
  });
});
