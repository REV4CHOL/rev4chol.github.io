/** WHERE THE FACTS' LETTERS ARE (owner, 2026-12-30: "these texts must feel like 2.5D, and actually came out from the black hole"; of three ways they
 *  picked ON THE DISC). Numbers only, no picture: what facts.ts draws and what the tests measure is the same.
 *   - AT REST each line stands on a round of the hole's disc, come out to us; the longest on the widest. A line too long for the window is made smaller
 *     until all of it stands inside: never cut.
 *   - HE GOES FIRST (owner: "full focus on GOD"). Once a lap his face goes through the whole picture from right to left. The lines give way: they slide
 *     along before it, and where it leaves them no room they leap over his head, letter by letter, and follow it home on the other side. A line is only
 *     ever TURNED ABOUT THE LENS, so it comes no nearer to anything, and goes through nobody.
 *   - THE WAY IN AND OUT is a spiral out of the hole's middle and back into it. While his face stands before the hole they are really behind him: a place
 *     six times as far and six times as large looks the same, and he hides it; where the sky beside him is open they are near again, which nobody sees.
 *  All places are in the lens's own space at rest at this stop: right, up, ahead, in the film's dots. Nothing is made anew in a frame. */
import { HOLE, leanOf, lookOf, rolled, STORY } from './story';

/** the stop they stand at */
export const FACTS_AT = 8;
/** a capital's height, cells; the lens of 1920 x 1080: px a unit of its tangent; how deep the letters are, cells */
export const CAP = 22, LENS = 1280, DEEP = 11;
/** more lines than this are said in plain text (page.ts) */
export const MOST_LINES = 6;

export interface RideGlyph { line: number; /** its left cell in the line, and its width */ x: number; w: number; /** cells over a capital's height, and under the foot */ over: number; under: number }
export interface RideLine { /** cells */ wide: number; first: number; count: number; /** how wide its small word is, in heights of its capitals */ word: number }

type V = [number, number, number];
const RAD = Math.PI / 180, clamp = (v: number, a = 0, b = 1): number => Math.min(b, Math.max(a, v)), ease = (t: number): number => { const q = clamp(t); return q * q * (3 - 2 * q); }, mix = (a: number, b: number, t: number): number => a + (b - a) * t;
/** the lesser of two, round where they meet: never more than either */
const less = (a: number, b: number, k: number): number => { const h = Math.max(0, k - Math.abs(a - b)) / k; return Math.min(a, b) - h * h * k * 0.25; };
const dot = (a: ArrayLike<number>, b: ArrayLike<number>): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a: V): V => { const l = Math.hypot(...a); return [a[0] / l, a[1] / l, a[2] / l]; };
const turned = (v: V, about: V, a: number): V => { const c = Math.cos(a), s = Math.sin(a), k = dot(about, v) * (1 - c), w = cross(about, v); return [v[0] * c + w[0] * s + about[0] * k, v[1] * c + w[1] * s + about[1] * k, v[2] * c + w[2] * s + about[2] * k]; };

/* ---------------------------------------------------------------- the disc, come out to us */
/** the way to the hole's middle, through this stop's lens */
export const TO_HOLE: V = (() => { const { yaw, pitch, lean } = STORY[FACTS_AT], f = lookOf(yaw, pitch) as V, r0 = norm(cross(f, [0, 1, 0])), [r, u] = rolled(r0, cross(r0, f), -lean * leanOf(yaw, pitch, 0)) as [V, V]; return norm([dot(HOLE, r), dot(HOLE, u), dot(HOLE, f)]); })();
const FAR = 240;
export const MID: V = [TO_HOLE[0] * FAR, TO_HOLE[1] * FAR, TO_HOLE[2] * FAR];
/** its axis, and its two ways in the plane: towards us, and to the right */
export const DISC: { up: V; e1: V; e2: V } = (() => {
  const up = norm(turned(turned([0, 1, 0], [1, 0, 0], -27 * RAD), TO_HOLE, 7 * RAD)), k = dot(TO_HOLE, up), e1 = norm([up[0] * k - TO_HOLE[0], up[1] * k - TO_HOLE[1], up[2] * k - TO_HOLE[2]]), e2 = norm(cross(up, e1));
  return { up, e1, e2: e2[0] < 0 ? [-e2[0], -e2[1], -e2[2]] : e2 };
})();
/** THE THREE ROUNDS the owner saw: how wide, dots; a capital's height, px of 1080; the middle of the line on it, degrees from the nearest place */
const ROUNDS = [{ r: 134, cap: 92, a: -8 }, { r: 110, cap: 78, a: -14 }, { r: 80, cap: 76, a: -36 }] as const;
/** the same where the small words are made larger for a phone (`says`, fit): the lines stand farther apart, for each of those words has to have its place between two */
const APART = [{ r: 137, cap: 82, a: -8 }, { r: 105, cap: 68, a: -14 }, { r: 48, cap: 64, a: -30 }] as const;
/** how high a place of the disc is seen, a tangent */
const heightAt = (r: number, a: number): number => { const c = Math.cos(a) * r, d = Math.sin(a) * r; return (MID[1] + DISC.e1[1] * c + DISC.e2[1] * d) / (MID[2] + DISC.e1[2] * c + DISC.e2[2] * d); };
/** the round on which a place at `a` is seen so high */
const roundAt = (to: number, a: number): number => { let lo = 40, hi = ROUNDS[0].r + 6; for (let i = 0; i < 24; i++) { const r = (lo + hi) / 2; if (heightAt(r, a) > to) lo = r; else hi = r; } return lo; };
/** The round of a line: the first stands nearest, and one or two take the first of the three. More than three share the same room: their feet stand
 *  as far apart as there is height for, each line half as high as that. */
function roundOf(l: number, many: number, apart = false): { r: number; cap: number; a: number } {
  if (many <= 3) { const q = (apart ? APART : ROUNDS)[l]; return { ...q, a: q.a * RAD }; }
  const a = ROUNDS[1].a * RAD, low = heightAt(ROUNDS[0].r, a), high = heightAt(54, a);
  return { r: roundAt(mix(low, high, l / (many - 1)), a), a, cap: ((high - low) / (many - 1)) * LENS * 0.5 };
}
/** how much of their round's turning they take: the rest of them looks at us; and the most of it, so that none is ever seen from behind */
const LOOKS = 0.3, TURN = 65 * RAD;
/** the small words' capitals, px of 1080, and how far over the line, cells; the room between a line's foot and the heads of the one before it, a
 *  tangent: a small word stands there */
export const SMALL = 16.5;
const OVER_FIRST = 12, OVER = 15, ROOM = 28 / LENS;
/** how far round its line may reach to either side: farther its letters stand edge to edge */
const REACH = 64 * RAD;

/* ---------------------------------------------------------------- the time of it, s */
/** a line's ride out of the hole; when the next one sets out; the moment of it at which it lands */
export const RIDE = 1.5, NEXT = 0.5, FIRST = 0.1, LANDS = 0.86;
export const landsAt = (l: number): number => FIRST + NEXT * l + RIDE * LANDS;
/** the way out, and the way back into place when the visitor turns round on it */
export const OUT = 0.75;
const BACK_IN = 0.5;
/** how near the camera has come when they are called */
const CALLED = 0.1;

/* ---------------------------------------------------------------- lightning, by one clock for all of it */
/** THE EYE'S PEACE: whatever strikes, strikes by this clock: a line as it lands, then one place at a time, 0.42 s apart at the least: never three
 *  a second. Seconds since the last strike, and its number; -1: none yet. */
export const BEAT = 0.42;
/** from the last landing until the small lightning begins, s */
export const CALMS = 0.7;
/** a ring of energy runs out over the disc once in so many s of the train's clock for as long as they stand, from so long after the last landing */
export const RIPPLE = 5.2, RIPPLES = 0.6;
export function strikeAt(u: number, many: number, out: { since: number; n: number; line: number }): void {
  let last = -1, n = -1, line = 0;
  for (let l = 0; l < many; l++) if (u >= landsAt(l)) { last = landsAt(l); n = l; line = l; }
  const calm = landsAt(many - 1) + CALMS;
  if (u >= calm) { const b = Math.floor((u - calm) / BEAT); last = calm + b * BEAT; n = many + b; line = Math.floor(lot(n * 3 + 1) * many); if (lot(n) < 0.3) { out.since = -1; out.n = n; out.line = line; return; } }
  out.since = last < 0 ? -1 : u - last; out.n = n; out.line = line;
}
export const lot = (n: number): number => { const s = Math.sin(n * 91.345 + 7.13) * 47453.55; return s - Math.floor(s); };

/* ---------------------------------------------------------------- his face, and the room it leaves */
/** the gap kept to his face, to the window's edge, and how softly they begin to give way, radians */
const GAP = 2.55 * RAD, EDGE = 1.8 * RAD, SOFT = 3 * RAD;
/** the smallest a line ever is (only in a window about as tall as wide, while his face fills it) */
const LEAST = 0.03;
/** THE LEAP, by how far his face has come, radians of the lens: a letter's own, from the first to the last of a line, and from line to line */
const LEAP = 4.4 * RAD, ROW = 2 * RAD, LINES = 2.1 * RAD;
/** how long before it, and after, a line keeps its way up and down free */
const SOON = 7 * RAD;
/** THE HOLE IS ENDLESSLY FAR: a camera that sets off takes its place in the picture along. So whatever is on its way there goes with the camera too, the
 *  more the nearer it is to the hole: 0..1 */
export const alongWith = (k: number): number => ease(k * 2);
/** how much farther than it looks a letter is while he hides it, and the part of the spiral it is so for */
const BEHIND = 6, HIDDEN = 0.42;

export interface Ride {
  readonly many: number;
  /** four texels a letter: its three ways and its middle by rows, then heat, whether it flies, half its width, its line */
  readonly bones: Float32Array;
  /** there is something to draw */
  readonly up: boolean;
  /** seconds since they were called, how far they are out again 0..1 */
  readonly u: number; readonly q: number;
  /** a line: how far out of the hole, 0..1; how much of its small word is there; its own disc: middle, ways, and how much smaller it is; the part of
   *  the round it takes, from and to; its radius now; the dark behind it */
  readonly line: { e: Float32Array; word: Float32Array; mid: Float32Array; e1: Float32Array; e2: Float32Array; k: Float32Array; from: Float32Array; to: Float32Array; r: Float32Array; near: Float32Array };
  /** the small words: their lower left corner, the way they run and the way they stand (a capital's height long) */
  readonly small: { at: Float32Array; x: Float32Array; y: Float32Array };
  /** the window: half its width, as a tangent; `says`: the small words so many times as large (a phone, framing.ts: they would be too small to read) */
  fit(wide: number, says?: number, lens?: number): void;
  /** half of a small word's stillness on the picture, times: as much larger as the word is, as much less as the lens takes in more */
  readonly stills: number;
  /** his face now: the corners of its two boxes through this stop's lens, 2 x 8 x 3 */
  sees(corners: ArrayLike<number>): void;
  /** `dt` s have gone by; the camera is at `place` and goes to `to` */
  step(dt: number, place: number, to: number): void;
  /** MOTION OFF: they stand, or are not there */
  stand(there: boolean): void;
  /** Writes where everything is at `t`, the lens now at `eye` (in the space of the stop's). */
  pose(t: number, eye: ArrayLike<number>): void;
  /** How far his face still has to go until the letters are half-way over his head, radians of the lens; NaN: no leap is coming. The sound of it starts
   *  before it does. */
  readonly over: number;
  /** Writes which way the line that speaks stands from the lens, in the stop's own space: the one that comes next to its place, and the middle of all of
   *  them once they stand. Says how far out of the hole it is, 0..1. */
  speaks(out: Float32Array, eye: ArrayLike<number>): number;
  /** a place of a line's own disc: `r` dots from its middle, at `a` */
  rim(out: Float32Array | number[], l: number, r: number, a: number): void;
}

export function openRide(lines: readonly RideLine[], glyphs: readonly RideGlyph[]): Ride {
  const many = lines.length, n = glyphs.length, f3 = (): Float32Array => new Float32Array(many * 3), f1 = (): Float32Array => new Float32Array(many);
  const bones = new Float32Array(Math.max(1, n) * 16), line = { e: f1(), word: f1(), mid: f3(), e1: f3(), e2: f3(), k: f1(), from: f1(), to: f1(), r: f1(), near: f1() }, small = { at: f3(), x: f3(), y: f3() };
  /** at home: the round, the line's middle on it, the size of a cell; the middle's place and the way to it; how far it reaches to either side of that,
   *  radians; from what height to what height its two ends stand, tangents: the first letters, then the last */
  const home = lines.map((_, l) => ({ ...roundOf(l, many), cell: 0, A: [0, 0, 0] as V, az: 0, el: 0, left: 0, right: 0, bands: new Float64Array(4), lift: 0 }));
  const rest = new Float64Array(n), slotAz = new Float64Array(many * 2), slotK = new Float64Array(many * 2), faceAt = new Float64Array(many * 2), overAt = new Float64Array(many * 2), M = new Float64Array(9), heads = Array.from({ length: many }, () => new Float64Array(100)), v = new Float64Array(3), w = new Float64Array(3);
  let wide = 960 / LENS, tiny = SMALL, room = ROOM, stills = 1, u = -1, q = 0, hand = -1, hides = false, past = false, stands = true, centre = 9, top = 0;

  /* ---- at home */
  /** along a round from `from` by so many cells: they look at us, so that far round to the side they take more of it each */
  const along = (from: number, by: number, cell: number, r: number): number => { let a = from; for (let i = 0; i < 24; i++) a += ((by / 24) * cell * Math.cos(a * LOOKS)) / (r * Math.max(0.35, Math.cos(a))); return a; };
  const onDisc = (out: Float64Array, r: number, a: number): void => { const c = Math.cos(a) * r, s = Math.sin(a) * r; for (let i = 0; i < 3; i++) out[i] = MID[i] + DISC.e1[i] * c + DISC.e2[i] * s; };
  /** a letter's own three ways when it looks `f` round: across, up, away from us */
  const ways = new Float64Array(9);
  function face(f: number): void {
    const c = Math.cos(f), s = Math.sin(f); let k = 0, m = 0;
    for (let i = 0; i < 3; i++) { ways[i] = DISC.e2[i] * c - DISC.e1[i] * s; ways[6 + i] = -(DISC.e1[i] * c + DISC.e2[i] * s); k += ways[i] * ways[i]; }
    k = 1 / Math.sqrt(k); for (let i = 0; i < 3; i++) { ways[i] *= k; ways[3 + i] = DISC.up[i] + 0.06 * ways[6 + i]; m += ways[3 + i] * ways[3 + i]; } // (they lean back a little, as a sign that stands in the wind)
    m = 1 / Math.sqrt(m); for (let i = 0; i < 3; i++) ways[3 + i] *= m;
  }
  /** Lays a line at home with its middle at `a` and cells of `cell`: whether all of it is in the window, and whether it stands clear of the line before.
   *  `heads`: how high a line stands, degree by degree. */
  function lay(l: number, a: number, cell: number): boolean { // (the second it leaves in `stands`)
    const h = home[l], g = lines[l], most = Math.atan(wide) - EDGE; h.a = a; h.cell = cell;
    onDisc(v, h.r, a); h.A = [v[0], v[1], v[2]]; h.az = Math.atan2(v[0], v[2]); h.el = Math.atan2(v[1], Math.hypot(v[0], v[2]));
    let lo = 9, hi = -9, over = 0, clear = true; const b = h.bands, mine = heads[l].fill(-9), before = l ? heads[l - 1] : null; b[0] = b[2] = 9; b[1] = b[3] = -9; line.from[l] = along(a, -g.wide / 2, cell, h.r); line.to[l] = along(a, g.wide / 2, cell, h.r);
    for (let i = g.first; i < g.first + g.count; i++) {
      const c = glyphs[i]; rest[i] = along(a, c.x + c.w / 2 - g.wide / 2, cell, h.r); over = Math.max(over, c.over); onDisc(v, h.r, rest[i]); face(rest[i] * LOOKS);
      let left = 9, right = -9, foot = 9, head = -9;
      for (let k = 0; k < 8; k++) {
        const x = (k & 1 ? 0.5 : -0.5) * c.w * cell, y = (k & 2 ? CAP + c.over : -c.under) * cell, z = k & 4 ? DEEP * cell : 0; let X = 0, Y = 0, Z = 0;
        X = v[0] + ways[0] * x + ways[3] * y + ways[6] * z; Y = v[1] + ways[1] * x + ways[4] * y + ways[7] * z; Z = v[2] + ways[2] * x + ways[5] * y + ways[8] * z;
        const az = Math.atan2(X, Z), y1 = Y / Z, at = g.count < 4 ? -1 : (c.x + c.w / 2) / g.wide; lo = Math.min(lo, az); hi = Math.max(hi, az); left = Math.min(left, az); right = Math.max(right, az); if (!z) { foot = Math.min(foot, y1); head = Math.max(head, y1); }
        if (at < 0.3) { b[0] = Math.min(b[0], y1); b[1] = Math.max(b[1], y1); }
        if (at > 0.7 || at < 0) { b[2] = Math.min(b[2], y1); b[3] = Math.max(b[3], y1); }
      }
      for (let d = Math.max(0, Math.floor(left / RAD) + 50); d <= Math.min(99, Math.floor(right / RAD) + 50); d++) { mine[d] = Math.max(mine[d], head); if (before && foot < before[d] + room) clear = false; }
    }
    const says = (g.word * tiny) / LENS / 2, high0 = (over + (l ? OVER : OVER_FIRST)) * cell; h.lift = CAP * cell + high0;
    lo = Math.min(lo, h.az - says); hi = Math.max(hi, h.az + says); const spare = 1.06 + 0.7 * Math.max(0, Math.atan(wide) - 0.65); h.left = (h.az - lo) * spare; h.right = (hi - h.az) * spare; // (tipped as it goes along, a line is a little wider than at home, the more the farther it goes)
    // (a line shorter than its small word, or of one letter: the word's height is the end's too)
    const word = h.A[1] / h.A[2] + (h.lift + (tiny * 1.6 * h.A[2]) / LENS) / h.A[2]; if (says * 2 > (hi - lo) * 0.6 || g.count < 4) { b[0] = b[2] = Math.min(b[0], b[2]); b[1] = b[3] = Math.max(b[1], b[3], word); }
    stands = clear;
    return hi <= most && lo >= -most && Math.max(Math.abs(line.from[l]), Math.abs(line.to[l])) < REACH;
  }
  function fit(to: number, says = 1, lens = 1): void {
    wide = to; tiny = SMALL * says; room = ROOM + (tiny - SMALL) / LENS; stills = says > 1 ? says / lens : 1;
    for (let l = 0; l < many; l++) {
      const c = roundOf(l, many, says > 1), h = home[l], full = (c.cap * (MID[2] + DISC.e1[2] * c.r * Math.cos(c.a) + DISC.e2[2] * c.r * Math.sin(c.a))) / LENS / CAP;
      // (moved along first, as little as it takes, on a round where its middle stands as high as before; smaller only when that is not enough)
      const goes = (k: number): boolean => {
        for (let i = 0; i <= 24; i++) for (const s of i ? [-1, 1] : [1]) { const a = c.a + s * i * 2.5 * RAD; h.r = i ? Math.min(c.r, roundAt(heightAt(c.r, c.a), a)) : c.r; if (lay(l, a, full * k)) return stands; }
        return false;
      };
      if (goes(1)) continue;
      let lo = 0.04, hi = 1;
      for (let i = 0; i < 12; i++) { const m = (lo + hi) / 2; if (goes(m)) lo = m; else hi = m; }
      goes(lo);
    }
  }

  /* ---- his face */
  function sees(c: ArrayLike<number>): void {
    let lo = 9, hi = -9; top = -9;
    for (let l = 0; l < many; l++) { faceAt[l * 2] = overAt[l * 2] = 9; faceAt[l * 2 + 1] = overAt[l * 2 + 1] = -9; }
    for (let b = 0; b < 2; b++) {
      let there = true; for (let i = 0; i < 8; i++) if (c[(b * 8 + i) * 3 + 2] < 30) there = false;
      if (!there) continue; // (he goes by beside the lens, out of the picture)
      // (from each corner to each: whatever its outline is, it is among them)
      for (let i = 0; i < 7; i++) for (let j = i + 1; j < 8; j++) {
        const p = (b * 8 + i) * 3, r = (b * 8 + j) * 3, x0 = c[p] / c[p + 2], y0 = c[p + 1] / c[p + 2], x1 = c[r] / c[r + 2], y1 = c[r + 1] / c[r + 2];
        lo = Math.min(lo, x0, x1); hi = Math.max(hi, x0, x1); top = Math.max(top, y0, y1);
        for (let l = 0; l < many; l++) {
          const s = y1 - y0, B = home[l].bands;
          for (let end = 0; end < 2; end++) {
            // (to the left of his face it is their last letters that come near it, to its right the first)
            const d = B[end * 2] - 0.012;
            // (at its own height; and at every height over that, which is its way up and down again)
            for (let way = 0; way < 2; way++) {
              const h = way ? 9 : B[end * 2 + 1] + 0.05, X = way ? overAt : faceAt; if (Math.max(y0, y1) < d || Math.min(y0, y1) > h) continue;
              const a = Math.abs(s) < 1e-6 ? 0 : clamp(((s > 0 ? d : h) - y0) / s), e = Math.abs(s) < 1e-6 ? 1 : clamp(((s > 0 ? h : d) - y0) / s), xa = x0 + (x1 - x0) * a, xe = x0 + (x1 - x0) * e;
              if (end) X[l * 2] = Math.min(X[l * 2], xa, xe); else X[l * 2 + 1] = Math.max(X[l * 2 + 1], xa, xe);
            }
          }
        }
      }
    }
    centre = lo > hi ? 9 : (Math.atan(lo) + Math.atan(hi)) / 2;
  }
  const apart = LINES * Math.min(1, 2 / Math.max(1, many - 1));
  /** the two places of a line now: to the left of his face, and to its right */
  function slots(l: number): void {
    const h = home[l], most = Math.atan(wide) - EDGE, across = h.left + h.right, soon = 1 - ease((Math.abs(centre - l * apart) - (LEAP + ROW) / 2) / SOON), from = Math.atan(mix(faceAt[l * 2], overAt[l * 2], soon)) - GAP, to = Math.atan(mix(faceAt[l * 2 + 1], overAt[l * 2 + 1], soon)) + GAP;
    const kl = less(1, Math.max(LEAST, (from + most - SOFT / 4) / across), 0.12), kr = less(1, Math.max(LEAST, (most - to - SOFT / 4) / across), 0.12);
    slotK[l * 2] = kl; slotAz[l * 2] = less(h.az, from - h.right * kl, SOFT); slotK[l * 2 + 1] = kr; slotAz[l * 2 + 1] = -less(-h.az, -(to + h.left * kr), SOFT);
  }
  /** how far a letter of a line is on its leap: the topmost line goes first, the lowest, which needs the most room, as his face is in the middle; of a
   *  line the letter nearest his face */
  const leapt = (l: number, j: number): number => (past ? 1 : clamp((l * apart + (LEAP + ROW) / 2 - centre - (lines[l].count > 1 ? 1 - j / (lines[l].count - 1) : 0) * ROW) / LEAP)), begins = (many - 1) * apart + (LEAP + ROW) / 2, ends = -(LEAP + ROW) / 2;

  /* ---- the call and the way out */
  /** while his face is in the picture they come and go on its open side, and behind him */
  function choose(way: number): void {
    hides = Math.abs(centre) < 30 * RAD;
    hand = centre < -26 * RAD || centre > 60 * RAD ? way : centre > 0 && !past ? -1 : 1;
  }
  function step(dt: number, place: number, to: number): void {
    // (`off`: how much of the way is between them: on a leap from far, `place` is beside the stop it goes to from the first)
    const here = to === FACTS_AT, off = here ? Math.abs(place - to) : 1 - Math.min(1, Math.abs(place - to));
    if (u < 0) { if (here && off < CALLED) { u = 0; q = 0; past = centre < begins + 6.5 * RAD; choose(-1); } return; }
    if (past && (centre < ends || centre > 26 * RAD)) past = false; // (he is by)
    if (here) { if (q > 0) q = Math.max(0, q - dt / BACK_IN); else u += dt; return; }
    // (back is the way they came, on is on along the disc; those still coming turn on their own way)
    if (q === 0 && u > landsAt(many - 1) + 0.3) choose(to > FACTS_AT ? 1 : -1);
    q = Math.max(q + dt / OUT, (off - 0.04) / 0.4);
    if (q >= 1) { u = -1; q = 0; }
  }

  /* ---- where they are */
  /** turned about the lens: the way `az0` to the way `az1`, and up by `d` */
  function turnTo(az0: number, az1: number, d: number): void {
    const c0 = Math.cos(az0), s0 = Math.sin(az0), c1 = Math.cos(az1), s1 = Math.sin(az1), cd = Math.cos(d), sd = Math.sin(d);
    // (rows: right, up, ahead)
    M[0] = c1 * c0 + s1 * cd * s0; M[1] = -s1 * sd; M[2] = -c1 * s0 + s1 * cd * c0;
    M[3] = sd * s0; M[4] = cd; M[5] = sd * c0;
    M[6] = -s1 * c0 + c1 * cd * s0; M[7] = -c1 * sd; M[8] = s1 * s0 + c1 * cd * c0;
  }
  /** the turning that puts a line's middle at `az`, `up` radians over where it would be: at the same height of the picture as at home, a little higher
   *  farther out, as the disc rises there */
  const level = (l: number, az: number): number => { const h = home[l]; return Math.atan(((Math.tan(h.el) * Math.cos(az)) / Math.cos(h.az)) * (1 - 0.35 * Math.abs(az - h.az))) - h.el; };

  function pose(t: number, eye: ArrayLike<number>): void {
    for (let l = 0; l < many; l++) {
      const h = home[l], g = lines[l], s = clamp((u - FIRST - NEXT * l) / RIDE), gone_ = clamp(q * 1.25 - 0.12 * (many - 1 - l) * (2 / Math.max(2, many - 1))), e = u < 0 ? 0 : (1 - (1 - s) ** 3) * (1 - gone_ * gone_), k = 1 - e, there = ease((u - FIRST - NEXT * l - RIDE * 0.8) / 0.4) * (1 - ease(gone_ * 7));
      const r = h.r - (h.r - 6) * k, back = hand * 3 * k, sway = 0.004 * Math.sin(t * 0.7 + l), hid = hides && k > HIDDEN, K = hid ? BEHIND : 1 - 0.62 * ease(k * 5), size = 0.03 + 0.97 * e ** 0.7, give = ease(e * 1.15), off = alongWith(k);
      slots(l);
      let word = there, mid = 0;
      for (let i = g.first, j = 0; j < g.count; i++, j++) {
        const o = i * 16, a = h.a + ((rest[i] - h.a) * h.r * size) / Math.max(r, h.r * 0.2) + back + sway, f = clamp(a * mix(LOOKS, 1, k * 0.8), -TURN, TURN), p = leapt(l, j), x = ease((p - 0.28) / 0.44), over = ease(p / 0.36) * (1 - ease((p - 0.64) / 0.36));
        const kk = mix(1, mix(slotK[l * 2], slotK[l * 2 + 1], x), give), az = mix(h.az, mix(slotAz[l * 2], slotAz[l * 2 + 1], x), give), size1 = kk * size * h.cell;
        if (e > 0) {
          onDisc(v, r, a); face(f); mid += p;
          if (p > 0 && p < 1) word *= 1 - Math.min(1, 12 * p * (1 - p));
          const bob = 0.35 + 0.25 * Math.sin(t * 1.1 + i * 0.8), tall = (CAP / 2) * h.cell * size + bob;
          for (let c = 0; c < 3; c++) w[c] = h.A[c] + (v[c] + ways[3 + c] * tall - h.A[c]) * kk;
          // (over his head: so much higher than the top of it, whatever the letter's height)
          const out = Math.hypot(w[0], w[2]), apex = over > 0 ? Math.atan((top + 0.024 + ((CAP / 2 + glyphs[i].under) * h.cell * kk) / out) * Math.cos(az + Math.atan2(w[0], w[2]) - h.az)) - Math.atan2(w[1], out) : 0;
          turnTo(h.az, az, mix(level(l, az) * give, apex, over * give));
          for (let c = 0; c < 3; c++) {
            const m0 = M[c * 3], m1 = M[c * 3 + 1], m2 = M[c * 3 + 2];
            for (let d = 0; d < 3; d++) bones[o + c * 4 + d] = (m0 * ways[d * 3] + m1 * ways[d * 3 + 1] + m2 * ways[d * 3 + 2]) * size1 * K;
            bones[o + c * 4 + 3] = eye[c] + (m0 * w[0] + m1 * w[1] + m2 * w[2] + (off - 1) * eye[c]) * K;
          }
        } else for (let c = 0; c < 12; c++) bones[o + c] = 0;
        bones[o + 12] = e > 0 && e < 1 ? 0.55 * k + 0.25 * Math.min(1, k * 6) : 0.3 * over; bones[o + 13] = e < 0.985 || (p > 0 && p < 1) ? 1 : 0; bones[o + 14] = glyphs[i].w / 2; bones[o + 15] = l;
      }
      /* the line's own disc, small word and dark, turned as its middle is */
      const p = g.count ? mid / g.count : 0, x = ease((p - 0.28) / 0.44), kk = mix(1, mix(slotK[l * 2], slotK[l * 2 + 1], x), give), az = mix(h.az, mix(slotAz[l * 2], slotAz[l * 2 + 1], x), give);
      turnTo(h.az, az, level(l, az) * give);
      // (a line made narrow by his face is lower than its word was laid for: a word as large as a phone's stands a little higher over it then)
      const cap = (tiny * h.A[2]) / LENS, up = h.lift * kk + (stills > 1 ? (1 - kk) * 0.9 * cap : 0), half = (g.word * cap) / 2, looks = h.a * LOOKS; face(looks);
      for (let c = 0; c < 3; c++) {
        const m0 = M[c * 3], m1 = M[c * 3 + 1], m2 = M[c * 3 + 2], o = l * 3 + c; let at = 0, x_ = 0, y_ = 0;
        line.e1[o] = m0 * DISC.e1[0] + m1 * DISC.e1[1] + m2 * DISC.e1[2]; line.e2[o] = m0 * DISC.e2[0] + m1 * DISC.e2[1] + m2 * DISC.e2[2];
        line.mid[o] = eye[c] + (m0 * mix(h.A[0], MID[0], kk) + m1 * mix(h.A[1], MID[1], kk) + m2 * mix(h.A[2], MID[2], kk) + (off - 1) * eye[c]) * K;
        for (let d = 0; d < 3; d++) { const m = M[c * 3 + d]; x_ += m * ways[d]; y_ += m * DISC.up[d]; at += m * (h.A[d] + DISC.up[d] * up); }
        small.x[o] = x_ * cap; small.y[o] = y_ * cap; small.at[o] = at - x_ * half + off * eye[c];
      }
      // (a hair nearer than the letters under it, so that none of them stands in it)
      for (let c = 0; c < 3; c++) small.at[l * 3 + c] *= 0.975;
      line.e[l] = e;
      // (a small word keeps its size, and goes while its line is narrower than it)
      line.word[l] = u < 0 ? 0 : word * ease((((h.left + h.right) * kk * LENS) / (g.word * tiny) - 0.9) / 0.15); line.k[l] = kk * K; line.r[l] = r; line.near[l] = hid ? 0 : ease((e - 0.6) / 0.4) * (1 - Math.min(1, 12 * p * (1 - p)));
    }
  }

  fit(wide);
  return {
    many, bones, line, small, get stills() { return stills; }, get up() { return u >= 0; }, get u() { return u; }, get q() { return q; }, fit, sees, step, pose,
    get over() { return u < 0 || past || centre > 60 * RAD || centre < ends ? NaN : centre - (begins + ends) / 2; },
    speaks(out, eye) {
      let l = 0, e = 0; while (l < many && landsAt(l) + 0.3 < u) l++;
      const all = l >= many; out.fill(0);
      for (let i = all ? 0 : l; i < (all ? many : l + 1); i++) {
        if (!lines[i].count || line.e[i] <= 0) continue;
        const o = (lines[i].first + (lines[i].count >> 1)) * 16, x = bones[o + 3] - eye[0], y = bones[o + 7] - eye[1], z = bones[o + 11] - eye[2], r = Math.hypot(x, y, z) || 1;
        out[0] += x / r; out[1] += y / r; out[2] += z / r; e = Math.max(e, line.e[i]);
      }
      if (!e) out.set(TO_HOLE);
      return e;
    },
    stand(there) { u = there ? 1e3 : -1; q = 0; hides = past = false; },
    rim(out, l, r, a) { const c = Math.cos(a) * r * line.k[l], s = Math.sin(a) * r * line.k[l]; for (let i = 0; i < 3; i++) out[i] = line.mid[l * 3 + i] + line.e1[l * 3 + i] * c + line.e2[l * 3 + i] * s; },
  };
}
