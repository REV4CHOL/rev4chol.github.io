/** THE PICTURE COMES APART ON THE WAY INTO THE HOLE (owner, 2026-12-31: "a combination between glitching, datamosh, gaussian splat and pixelated", with "more of a
 *  build-up way before, like just after pressing initiate contact"). From half a second after the press on, rows of the film's own picture slip, red and blue part, a
 *  patch falls to coarse pixels, blocks stay behind while all else is drawn on (as in a video that has lost a frame: they show what stood there a moment ago). One
 *  at a time at first, then closer and closer together and larger, until they run into one another in the fall.
 *  WHEN AND WHERE is worked out here, once, from a seed, on a video's own clock of 24 steps a second (the sound's stutters keep the same beats: 0.6 s apart at 1 s,
 *  0.05 s at 4 s). It is a last look at the picture that is there: nothing is lit, nothing is darkened, only moved and made coarse, so nothing can flash.
 *  Pure but for the few lines of GLSL at the end, which the film's last pass and the hole's walls are given (shaders.ts). */
import { mulberry32 } from '../../lib/rng';

/** steps a second; the first break and the last, s after the press; how many may be seen at once */
export const TICK = 24, FIRST = 0.5, OVER = 6.6, MOST = 10;
/** a held breath of two steps right before the last wave (the sound holds it too), s */
export const BREATH = [104 / TICK, 106 / TICK] as const;
/** none is a quarter of the picture or more: what changes in a smaller part of it is no flash to anybody */
const LARGEST = 0.24;
export const SLIP = 0, PART = 1, COARSE = 2, LAG = 3;
export interface Break {
  /** SLIP, PART, COARSE or LAG */ kind: number;
  /** its first step and the first one it is gone in */ from: number; till: number;
  /** the part of the picture it is in: 0..1 from the left and from the top */ x: number; y: number; w: number; h: number;
  /** how strong, 0..1 */ k: number; seed: number;
}

/** from one beat to the next, s, at `s` seconds after the press */
export const gapAt = (s: number): number => Math.min(0.62, Math.max(1 / TICK, 0.6 * Math.pow(1 / 12, (s - 1) / 3)));

const clamp = (v: number, a: number, b: number): number => Math.min(b, Math.max(a, v));
/** Where the light is in the picture: in the dark nobody sees anything break. First along the disc, that lies across it from the left to the upper right; as it goes by
 *  under us, low and to the right; in the fall on the walls, all round and never in the middle. */
function lightAt(s: number, a: number, b: number): [number, number] {
  if (s < 2.9) return [0.12 + 0.8 * a, 0.62 - 0.3 * a + 0.36 * (b - 0.5)];
  if (s < 3.9) return [0.25 + 0.7 * a, 0.94 - 0.42 * a * b - 0.1 * b];
  const turn = 2 * Math.PI * a, far = 0.3 + 0.16 * b;
  return [0.5 + 1.1 * far * Math.cos(turn), 0.47 + far * Math.sin(turn)];
}

/** every break of the way, in the order they begin. (From 3.4 s on one begins at nearly every step: one each, that stays longer. With three each only the newest were
 *  seen, for three steps, and that flickered: twice as much of the picture changed its light more than three times a second, `film/flash.mjs`.) */
export const BREAKS: readonly Break[] = (() => {
  const next = mulberry32(4801), all: Break[] = [], many = (s: number): number => (s < 1.4 ? 1 : s < 2.6 ? 2 : s < 3.4 ? 3 : 1);
  let turn = 0;
  for (let s = FIRST; s < OVER; s += gapAt(s)) {
    const from = Math.round(s * TICK), grown = Math.min(1, Math.max(0, (s - FIRST) / 3.9)), size = 0.3 + 0.7 * Math.pow(grown, 1.5);
    for (let i = 0; i < many(s); i++) {
      // (the first four are one of each kind, so that all of it is known before it runs together)
      const kind = turn < 4 ? [SLIP, PART, COARSE, LAG][turn] : [SLIP, COARSE, LAG, SLIP, PART, COARSE, LAG][Math.floor(next() * 7)];
      turn++;
      const wide = kind < COARSE, w = wide ? 1 : (0.16 + 0.24 * next()) * (0.55 + size), h = Math.min(LARGEST / w, (kind === SLIP ? 0.05 + 0.13 * next() : kind === PART ? 0.12 + 0.16 * next() : 0.2 + 0.26 * next()) * (0.45 + size * 0.8));
      const lasts = kind === LAG ? 8 + Math.floor(next() * 7) : 3 + Math.floor(next() * 3) + (kind === COARSE ? 2 : 0) + (s > 3.4 ? 3 : 0), [cx, cy] = lightAt(s, next(), next());
      all.push({ kind, from, till: from + lasts, x: wide ? 0 : clamp(cx - w / 2, 0, 1 - w), y: clamp(cy - h / 2, 0.06, 1 - h), w, h, k: size, seed: Math.floor(next() * 997) + 1 });
    }
  }
  return all;
})();

/** What of it is seen `s` seconds after the press: the newest MOST of them. */
export function breaksAt(s: number): Break[] {
  if (!(s >= FIRST)) return [];
  const k = Math.floor(s * TICK + 1e-6);
  if (k >= Math.round(BREATH[0] * TICK) && k < Math.round(BREATH[1] * TICK)) return [];
  return BREAKS.filter((b) => b.from <= k && k < b.till).slice(-MOST);
}

/** The same for the graphics card, written into `out`: twice MOST lines of four numbers (where; how), and how many there are. `pull` says how much larger the hole
 *  is seen at a second than at the press: what stayed behind shows the picture as it was when it stopped. */
export function tell(s: number, pull: (s: number) => number, out: Float32Array): number {
  const now = breaksAt(s);
  now.forEach((b, i) => {
    out.set([b.x, 1 - b.y - b.h, b.w, b.h], i * 4);
    out.set([b.kind, b.k, b.seed, b.kind === LAG ? Math.min(1.7, pull(s) / pull(b.from / TICK)) : 0], (MOST + i) * 4);
  });
  return now.length;
}

/** GLSL: `torn(q)` is the place of the picture that is seen at the place `q` (both 0..1 from the bottom left), and `apart` how far red and blue stand from it there.
 *  `uTears` cells of the picture's grid lie across and down; `uMid` is the hole's middle. */
export const TORN = `
uniform vec4 uBreak[${2 * MOST}]; uniform int uBreaks; uniform vec2 uTears, uMid; vec2 apart = vec2(0.0);
float dice(vec2 p, float s) { p = fract(p * vec2(0.1031, 0.1130) + s * 0.0173); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 7.13); }
vec2 torn(vec2 q) {
  for (int i = 0; i < uBreaks; i++) {
    vec4 b = uBreak[i], h = uBreak[i + ${MOST}]; vec2 at = (floor(q * uTears) + 0.5) / uTears, u = (at - b.xy) / b.zw;
    if (u.x < 0.0 || u.y < 0.0 || u.x > 1.0 || u.y > 1.0) continue;
    float edge = 2.0 * max(abs(u.x - 0.5), abs(u.y - 0.5));
    if (h.x < 0.5) { float row = floor(q.y * uTears.y * 2.0), n = dice(vec2(row, 3.0), h.z), whole = dice(vec2(floor(u.y * 3.0), 7.0), h.z) - 0.5; float d = (whole * 0.16 + (n > 0.62 ? (n - 0.81) * 0.5 : 0.0)) * h.y; q.x = fract(q.x + d); apart.x += 0.006 * h.y; }
    else if (h.x < 1.5) { if (dice(vec2(floor(q.y * uTears.y * 0.5), 1.0), h.z) > edge * 0.6) apart.x += (0.004 + 0.016 * h.y) * (dice(vec2(1.0), h.z) < 0.5 ? -1.0 : 1.0); }
    else if (h.x < 2.5) { float many = h.y > 0.6 && dice(vec2(5.0), h.z) > 0.5 ? 4.0 : 2.0; vec2 big = floor(q * uTears / many); if (dice(big, h.z) > edge * edge * 0.9) q = (big + 0.5) * many / uTears; }
    else { vec2 big = floor(q * uTears * 0.5); if (dice(big, h.z) > edge * edge * 0.8) { vec2 d = q - uMid, room = (mix(vec2(0.0), vec2(1.0), step(0.0, d)) - uMid) / (d + sign(d) * 1e-5 + 1e-7); q = clamp(uMid + d * min(h.w, max(1.0, min(room.x, room.y))), 0.0, 1.0); apart.x += 0.003 * h.y; } }
  }
  apart.x = clamp(apart.x, -0.011, 0.011); return q;
}`;
