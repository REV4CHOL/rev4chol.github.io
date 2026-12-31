/** THE CLOUDS OF THE FILM: the storm he stands in and the sea of them under the rails, as WORK has them (overseer/ring.ts), going by for ever.
 *  Pure: each cloud's own place on the ring, and where it is once the ring has gone so far round. */
export interface Ring { c: number[]; r: number; right: number[]; up: number[]; out: number[] }
export interface Cloud { a: number; off: number; up: number; /** how much higher it stands far from us */ lift: number; kind: number; k: number; lit: number }

const dice = (s: number) => (): number => { s = (s * 16807) % 2147483647; return s / 2147483647; };
/** BANKS AND HOLLOWS (owner, 2026-12-31: "The track and clouds in our About is not as tilted and uneven like the Work section reference. Our about iteration is too even!"): they lay as level as a floor.
 *  Now they rise and sink in long waves, larger and lighter where they are high, small and dark where they are low; little beside the rails, which they never hide, and more the farther from them.
 *  -1..1, by a cloud's own place, so that the banks go by with their clouds. */
export const bank = (a: number, off: number): number => 0.42 * Math.sin(2 * a + 0.7 + off * 0.006) + 0.34 * Math.sin(3 * a - 1.9 - off * 0.009) + 0.24 * Math.sin(7 * a + 2.1 + off * 0.017);
const waved = (q: Cloud): Cloud => { const h = bank(q.a, q.off), far = Math.min(1, Math.max(0, (Math.abs(q.off) - 60) / 260)), high = h > 0 ? 84 : 130; return { ...q, up: q.up + h * (9 + high * far), k: q.k * (1 + h * (0.14 + 0.5 * far)), lit: q.lit * (1 + (0.1 + (h > 0 ? 0 : 0.36) * far) * h) }; };
/** the deepest hollows are open: there is the dark under the storm */
const there = (q: Cloud): boolean => Math.abs(q.off) < 90 || bank(q.a, q.off) > -0.34;
/** how far out, its height near us and far away, how many, their light, how far each strays */
const ROWS = [[76.8, -88, -70, 26, 0.8, 12], [34.8, -81, -66, 28, 0.96, 9], [-30.8, -62, -84, 24, 0.96, 8], [-52.8, -52, -92, 21, 0.86, 10]] as const;
export const CLOUDS: readonly Cloud[] = (() => {
  const all: Cloud[] = [];
  ROWS.forEach(([off, near, far, n, lit, stray], row) => {
    const r = dice(1301 + 97 * row), way = (): number => 2 * r() - 1;
    for (let i = 0; i < n; i++) { const a = (2 * Math.PI * (i + 0.35 * way())) / n, o = off + stray * way(), u = stray * way(), l = 0.08 * way(); all.push({ a, off: o, up: far + u, lift: near - far, kind: Math.floor(r() * 12), k: 0.5, lit: lit + l }); }
  });
  const r = dice(77);
  for (let q = 0; q < 5; q++) { const n = 22 + q * 7; for (let i = 0; i < n; i++) { const a = (2 * Math.PI * (i + 0.7 * r())) / n, off = 105 + q * 92 + 40 * r(), up = -118 - q * 20 + 26 * r(); all.push({ a, off, up, lift: 0, kind: Math.floor(r() * 12), k: 0.62 + 0.13 * q, lit: 0.78 - 0.04 * q }); } }
  for (let q = 0; q < 3; q++) for (let i = 0; i < 16; i++) { const a = (2 * Math.PI * (i + r())) / 16, off = -120 - q * 110 + 40 * r(), up = -150 - q * 14 + 24 * r(); all.push({ a, off, up, lift: 0, kind: Math.floor(r() * 12), k: 0.6, lit: 0.72 }); }
  return all.filter(there).map(waved);
})();

export type Place = [number, number, number];
export function onRing(R: Ring, a: number, off: number, up: number, to: Place = [0, 0, 0]): Place {
  const c = Math.cos(a) * (R.r + off), s = Math.sin(a) * (R.r + off);
  for (let i = 0; i < 3; i++) to[i] = R.c[i] + R.right[i] * c + R.up[i] * up + R.out[i] * s;
  return to;
}
export function cloudAt(R: Ring, q: Cloud, turned: number, to?: Place): Place {
  const a = q.a + turned, f = q.lift ? Math.min(1, Math.max(0, (Math.sin(a) + 0.35) / 0.9)) : 0;
  return onRing(R, a, q.off, q.up + q.lift * f, to);
}
const step = (a: number, b: number, v: number): number => { const q = Math.min(1, Math.max(0, (v - a) / (b - a))); return q * q * (3 - 2 * q); };
/** THE SIDE AWAY FROM THE LIGHT SINKS TO NIGHT, as in WORK (owner, 2026-12-31: "Darker clouds and more cinematic contrast on the darker sides?"; their pick: "B: Dark as in WORK"): so much of the
 *  light is gone at the darkest. The sky there goes down with it (shaders.ts, SKYF). Inside the ring, by his feet, nothing changes. */
export const NIGHT = 0.85;
const day = (p: ArrayLike<number>): number => { const x = p[0] + 100, z = p[2], l = Math.max(1, Math.hypot(x, z)); return 1 - NIGHT * (1 - step(-0.7, 0.75, (x * 0.93 - z * 0.37) / l)) * step(60, 330, l); };
/** how much of the hole's light comes to a place */
export const comes = (p: ArrayLike<number>): number => day(p) * near(p);
const near = (p: ArrayLike<number>): number => { const l = Math.hypot(300 - p[0], 550 - p[1], 130 - p[2]) / 900; return (1.82 / (1 + 3 * l * l)) * (1 - 0.62 * step(-40, 200, p[2]) * (1 - step(-260, 190, p[0]))); };
