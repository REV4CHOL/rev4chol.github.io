/** THE ORRERY'S PLAN (pure; the tests hold it): where the dots, the riders and the standing figures of ABOUT's hero go,
 *  in art px, worked out once for a layout. Three tilted orbits (lime, lilac, blue) are centred on the portrait; the
 *  sheep and the two small sets ride them; the prism, the eye and the moon stand where the hero is free.
 *
 *  THE RULE: nothing meets a KEPT box (a worded element, 3 art px of room round it). The portrait is different: the
 *  picture lies UNDER it, so a rider goes behind the frame and comes out again; what would be inside the frame is
 *  never left on the canvas (`orrery.ts` empties that box last). A ride is cut to the parts that can be seen, so a
 *  figure is never long away, on a phone least of all. */
import { onOrbit, rng, type Ink, type Orbit } from '../shell/loader/engine';

export interface Box { x: number; y: number; w: number; h: number }
export const PAD = 3;

/** A figure's drawn part inside its card box (the loader's `fig` places the card box): measured from cast.png over every
 *  frame; `cw` the card box's width, for a mirrored figure. */
export const INK = {
  sheep: { x: 2, y: 4, w: 30, h: 24, cw: 32 },
  prism: { x: -6, y: -1, w: 57, h: 67, cw: 50 },
  'set-white': { x: 0, y: 0, w: 19, h: 20, cw: 20 },
  'set-blue': { x: -2, y: 0, w: 16, h: 18, cw: 14 },
  'set-eye': { x: 0, y: 0, w: 28, h: 41, cw: 28 },
  moon: { x: 0, y: 0, w: 23, h: 27, cw: 23 },
  plus: { x: 0, y: 0, w: 10, h: 10, cw: 10 },
} as const;
export type FigName = keyof typeof INK;

export const meets = (a: Box, b: Box, pad = 0): boolean =>
  a.x < b.x + b.w + pad && a.x + a.w > b.x - pad && a.y < b.y + b.h + pad && a.y + a.h > b.y - pad;
const meetsAny = (a: Box, bs: readonly Box[], pad: number): boolean => bs.some((b) => meets(a, b, pad));
/** How much of a box can be seen (0 to 1): on the stage and not behind the portrait. */
export function seen(a: Box, portrait: Box, W: number, H: number): number {
  const cut = (x0: number, y0: number, x1: number, y1: number): number => Math.max(0, Math.min(a.x + a.w, x1) - Math.max(a.x, x0)) * Math.max(0, Math.min(a.y + a.h, y1) - Math.max(a.y, y0));
  return (cut(0, 0, W, H) - cut(Math.max(0, portrait.x), Math.max(0, portrait.y), Math.min(W, portrait.x + portrait.w), Math.min(H, portrait.y + portrait.h))) / (a.w * a.h);
}

/** The three orbits round the portrait. A wide stage: they sweep the free field on the portrait's wider side. An
 *  upright one: tall, running down the margins and out over the photo's head and foot. */
export function orbitsFor(W: number, H: number, p: Box): [Orbit, Orbit, Orbit] {
  const cx = p.x + p.w / 2, cy = p.y + p.h / 2;
  if (H > W) {
    const rx = Math.max(p.w * 0.36, W / 2 - 4);
    return [
      { cx, cy, rx, ry: p.h * 0.57, rot: -5, c: 'lime', w: 0.02, ph: 1 },
      { cx, cy, rx: rx * 0.9, ry: p.h * 0.62, rot: 9, c: 'lilac', w: 0.03, ph: 2.5 },
      { cx, cy, rx: rx * 0.72, ry: p.h * 0.68, rot: -14, c: 'blue', w: 0.04, ph: 4 },
    ];
  }
  const reach = Math.max(cx, W - cx), side = cx >= W / 2 ? 1 : -1; // (the free field's side leans up, away from the name)
  return [
    { cx, cy, rx: reach * 0.9, ry: p.h * 0.5, rot: 9 * side, c: 'lime', w: 0.04, ph: 1 },
    { cx, cy, rx: Math.max(reach * 0.66, p.w * 0.8), ry: p.h * 0.62, rot: -7 * side, c: 'lilac', w: 0.05, ph: 2.5 },
    { cx, cy, rx: Math.max(reach * 0.42, p.w * 0.72), ry: p.h * 0.66, rot: 24 * side, c: 'blue', w: 0.05, ph: 4 },
  ];
}

/** An orbit's dots. size 1 or 2; beat: the dot's place in the slow wave that opens gaps along the ring. */
export interface Dots { ink: Ink; n: number; x: Int16Array; y: Int16Array; far: Uint8Array; beat: Float32Array }
export function dotsFor(o: Orbit, i: number, keep: readonly Box[], p: Box, W: number, H: number, gap = 3.5): Dots {
  const xs: number[] = [], ys: number[] = [], far: number[] = [], beat: number[] = [];
  let lx = NaN, ly = NaN;
  for (let k = 0; k < 3000; k++) {
    const u = k / 3000, q = onOrbit(o, u);
    if (Math.hypot(q.x - lx, q.y - ly) < gap) continue;
    lx = q.x; ly = q.y;
    const d: Box = { x: Math.round(q.x), y: Math.round(q.y), w: 2, h: 2 };
    if (d.x < 0 || d.y < 0 || d.x + 2 > W || d.y + 2 > H || meets(d, p, 2) || meetsAny(d, keep, PAD)) continue;
    xs.push(d.x); ys.push(d.y); far.push(q.far ? 1 : 0); beat.push(u * Math.PI * 2 + i * 1.7);
  }
  return { ink: o.c, n: xs.length, x: Int16Array.from(xs), y: Int16Array.from(ys), far: Uint8Array.from(far), beat: Float32Array.from(beat) };
}

/** A rider's way: one place an art px or so apart, the hidden stretches cut short. lvl: 0 not drawn, 1 and 2 coming or
 *  going beside a kept box, 3 there. x, y: the ink's top left. */
export interface Ride { name: FigName; n: number; x: Int16Array; y: Int16Array; lvl: Uint8Array; left: Uint8Array; far: Uint8Array }
/** the hidden steps kept between two visible stretches, and the shortest stretch worth coming out for */
const AWAY = 16, SHORT = 14;
/** room over a rider for its hop */
export const HOP = 3;
/** On an upright stage the words end close over the photo: how far a rider comes down at the top of its orbit, so it runs
 *  along behind the frame's upper edge, its head and back in sight. 0: there is room, or too little to show it in. */
function dropFor(o: Orbit, top: number, keep: readonly Box[], p: Box): number {
  let words = 0;
  for (const b of keep) if (b.y + b.h <= p.y + 1 && b.x < p.x + p.w && b.x + b.w > p.x) words = Math.max(words, b.y + b.h);
  const line = words + PAD + HOP + 1; // (the highest a rider may stand)
  return p.y - line >= 8 ? Math.max(0, line - (o.cy - o.ry * (1 - (o.w ?? 0) * 1.5) + top)) : 0;
}
/** A strip of a figure showing in a margin too narrow for it, beside the frame: not worth showing. */
const sliver = (b: Box, p: Box, W: number): boolean => {
  const mid = b.y + b.h / 2;
  if (mid < p.y || mid > p.y + p.h) return false;
  return (b.x < p.x && p.x < b.w) || (b.x + b.w > p.x + p.w && W - p.x - p.w < b.w);
};
export function rideFor(name: FigName, o: Orbit, dir: 1 | -1, keep: readonly Box[], p: Box, W: number, H: number): Ride | null {
  const ink = INK[name], foot = name === 'sheep' ? 2 : Math.ceil(ink.h / 2);
  const drop = H > W ? dropFor(o, foot - ink.h, keep, p) : 0;
  let len = 0, a = onOrbit(o, 0);
  for (let k = 1; k <= 200; k++) { const b = onOrbit(o, k / 200); len += Math.hypot(b.x - a.x, b.y - a.y); a = b; }
  const N = Math.max(60, Math.min(4000, Math.round(len)));
  const X = new Int16Array(N), Y = new Int16Array(N), S = new Uint8Array(N), F = new Uint8Array(N); // (S: 0 a kept box, 1 out of sight, 2 seen)
  for (let k = 0; k < N; k++) {
    const q = onOrbit(o, (((dir * k) / N) % 1 + 1) % 1);
    const up = Math.max(0, Math.min(1, (o.cy - q.y) / o.ry)); // (0 beside the frame, 1 over its middle)
    const b: Box = { x: Math.round(q.x - ink.w / 2), y: Math.round(q.y + foot - ink.h + drop * up), w: ink.w, h: ink.h };
    X[k] = b.x; Y[k] = b.y; F[k] = q.far ? 1 : 0;
    const hop: Box = { x: b.x, y: b.y - HOP, w: b.w, h: b.h + HOP };
    S[k] = meetsAny(hop, keep, PAD) || sliver(b, p, W) ? 0 : seen(b, p, W, H) > 0.1 ? 2 : 1;
  }
  const at = (k: number): number => ((k % N) + N) % N;
  const first = S.findIndex((s, k) => s === 2 && S[at(k - 1)] !== 2);
  const all = first < 0 && S[0] === 2;
  if (first < 0 && !all) return null;
  const x: number[] = [], y: number[] = [], lvl: number[] = [], left: number[] = [], far: number[] = [];
  const push = (k: number, l: number): void => { const m = at(k); x.push(X[m]); y.push(Y[m]); far.push(F[m]); lvl.push(l); left.push(X[at(m + 4)] < X[m] ? 1 : 0); };
  if (all) for (let k = 0; k < N; k++) push(k, 3);
  else for (let k = first, end = first + N; k < end;) {
    let e = k; while (e < end && S[at(e)] === 2) e++;
    let r = e; while (r < end && S[at(r)] !== 2) r++;
    if (e - k >= SHORT) {
      for (let j = k; j < e; j++) {
        // beside a kept box it comes and goes in two steps; at the photo's edge or the screen's it simply passes
        const near = Math.min(S[at(k - 1)] === 0 ? j - k : 99, S[at(e)] === 0 ? e - 1 - j : 99);
        push(j, near < 4 ? 1 : near < 8 ? 2 : 3);
      }
      for (let j = 0; j < Math.min(H > W ? AWAY / 2 : AWAY, r - e); j++) push(e, 0);
    }
    k = Math.max(r, k + 1);
  }
  if (!lvl.length) return null;
  return { name, n: x.length, x: Int16Array.from(x), y: Int16Array.from(y), lvl: Uint8Array.from(lvl), left: Uint8Array.from(left), far: Uint8Array.from(far) };
}

/** The free place for a `w x h` box nearest to a wanted middle, or null. `peek`: how much of it must be seen (1: whole,
 *  clear of the portrait; less: it may stand half behind the frame). */
export function placeFree(w: number, h: number, wantX: number, wantY: number, keep: readonly Box[], p: Box, W: number, H: number, peek = 1): Box | null {
  let best: Box | null = null, bestD = Infinity;
  for (let y = 2; y + h <= H - 2; y += 2) for (let x = 2; x + w <= W - 2; x += 2) {
    const d = (x + w / 2 - wantX) ** 2 + (y + h / 2 - wantY) ** 2;
    if (d >= bestD) continue;
    const b: Box = { x, y, w, h };
    if (meetsAny(b, keep, PAD) || (peek >= 1 ? meets(b, p, PAD) : seen(b, p, W, H) < peek)) continue;
    best = b; bestD = d;
  }
  return best;
}

export interface Stand extends Box { name: FigName }
export interface Plan {
  W: number; H: number; portrait: Box;
  dots: Dots[];
  rides: { ride: Ride; speed: number; from: number }[];
  stands: Stand[];
  /** the three beams from the prism to the eye: places, oldest first, by colour */
  beams: { ink: Ink; n: number; x: Int16Array; y: Int16Array }[];
  stars: { n: number; x: Int16Array; y: Int16Array; b: Uint8Array };
}

const RIDERS: readonly { name: FigName; orbit: 0 | 1 | 2; dir: 1 | -1; speed: number; from: number }[] = [
  { name: 'set-white', orbit: 1, dir: -1, speed: 12, from: 0.1 },
  { name: 'set-blue', orbit: 1, dir: -1, speed: 12, from: 0.6 },
  { name: 'sheep', orbit: 0, dir: 1, speed: 26, from: 0.3 },
];

/** keep: the worded boxes; portrait: the frame. Both in art px. */
export function planOrrery(W: number, H: number, portrait: Box, keep: readonly Box[], seed = 11): Plan {
  const orbits = orbitsFor(W, H, portrait), upright = H > W;
  const stands: Stand[] = [], taken: Box[] = [...keep];
  const stand = (name: FigName, x: number, y: number, peek = 1): Stand | null => {
    const ink = INK[name];
    const b = placeFree(ink.w, ink.h, x, y, taken, portrait, W, H) ?? (peek < 1 ? placeFree(ink.w, ink.h, x, y, taken, portrait, W, H, peek) : null);
    if (!b) return null;
    const s: Stand = { ...b, name }; stands.push(s); taken.push(b);
    return s;
  };
  // the free field: beside the portrait on a wide stage (its wider side), under and over it on an upright one
  const left = portrait.x + portrait.w / 2 >= W / 2;
  const f0 = left ? 0 : portrait.x + portrait.w, fw = left ? portrait.x : W - f0;
  const fx = (u: number): number => f0 + fw * (left ? u : 1 - u);
  let prism: Stand | null, eye: Stand | null;
  if (upright) {
    const under = portrait.y + portrait.h;
    prism = stand('prism', W * 0.3, H);
    eye = stand('set-eye', W * 0.8, under + 30);
    stand('moon', W * 0.84, eye ? portrait.y : under + 30, 0.4);
    eye ??= stand('set-eye', W * 0.76, portrait.y, 0.3); // (no room under the photo: it looks over the frame's edge)
  } else {
    prism = stand('prism', fx(0.17), H * 0.42);
    eye = stand('set-eye', fx(0.74), H * 0.36);
    stand('moon', fx(0.46), H * 0.24);
  }
  const sparks: [number, number][] = upright ? [[W * 0.08, portrait.y - 8], [W * 0.55, H * 0.98], [W * 0.92, portrait.y + portrait.h + 9]]
    : [[fx(0.31), H * 0.27], [fx(0.6), H * 0.56], [fx(0.9), H * 0.2], [fx(0.04), H * 0.6], [fx(0.93), H * 0.78]];
  for (const [x, y] of sparks) stand('plus', x, y);

  const beams: Plan['beams'] = [];
  if (prism && eye) {
    // from the prism's crystal to the eye's tube, bowed upward; a dot every 4 art px, none in a kept box or the frame
    const ex = eye.x + (eye.x > prism.x ? 2 : eye.w - 2), ey = eye.y + 24, sx = prism.x + (eye.x > prism.x ? 37 : 9), sy = prism.y + 8;
    (['pink', 'lime', 'blue'] as const).forEach((ink, i) => {
      const xs: number[] = [], ys: number[] = [], mx = (sx + ex) / 2, my = Math.min(sy, ey) - 26 + i * 16;
      const n = Math.max(4, Math.round(Math.hypot(ex - sx, ey - sy) / 4));
      for (let j = 0; j <= n; j++) {
        const t = j / n, v = 1 - t;
        const b: Box = { x: Math.round(v * v * sx + 2 * v * t * mx + t * t * ex), y: Math.round(v * v * (sy + i * 3) + 2 * v * t * my + t * t * (ey + i * 3 - 3)), w: 2, h: 2 };
        if (b.x < 0 || b.y < 0 || b.x + 2 > W || b.y + 2 > H || meets(b, portrait, PAD) || meetsAny(b, keep, PAD)) continue;
        xs.push(b.x); ys.push(b.y);
      }
      beams.push({ ink, n: xs.length, x: Int16Array.from(xs), y: Int16Array.from(ys) });
    });
  }

  const r = rng(seed), sx: number[] = [], sy: number[] = [], sb: number[] = [];
  for (let i = 0, n = Math.max(24, Math.min(150, Math.round((W * H) / 1100))); i < n; i++) {
    const b: Box = { x: Math.floor(r() * W), y: Math.floor(r() * H), w: 1, h: 1 }, k = r();
    if (meets(b, portrait, 1) || meetsAny(b, keep, PAD)) continue;
    sx.push(b.x); sy.push(b.y); sb.push(k > 0.93 ? 2 : k > 0.7 ? 1 : 0);
  }
  return {
    W, H, portrait, stands, beams,
    dots: orbits.map((o, i) => dotsFor(o, i, keep, portrait, W, H)),
    rides: RIDERS.flatMap(({ name, orbit, dir, speed, from }) => {
      const ride = rideFor(name, orbits[orbit], dir, keep, portrait, W, H);
      return ride ? [{ ride, speed: upright ? speed * 0.7 : speed, from }] : []; // (an upright stage shows a short stretch at a time)
    }),
    stars: { n: sx.length, x: Int16Array.from(sx), y: Int16Array.from(sy), b: Uint8Array.from(sb) },
  };
}

/** Which place of its way a rider is at, t seconds in. */
export const rideAt = (n: number, speed: number, from: number, t: number): number => Math.floor(from * n + t * speed) % n;
