/** THE PLAN OF THE BREAK-THROUGH from ABOUT's film into CONTACT (owner, 2026-12-31: "The transition from ABOUT TO Contact should be more of a combination between
 *  glitching, datamosh, gaussian splat and pixelated."). One movement of 2.6 s, its four parts running into one another:
 *    0    to 0.7   the last picture tears in rows and is dragged in blocks out of the hole and round it
 *    0.45 to 1.7   it comes apart, region by region, into soft splats, that dive into the hole, swirl round it and come out past the lens
 *    1.2  to 2.4   they land as pixels of the new page: coarse squares, that split into finer ones and then clear, so that the page itself shows
 *    2.6           nothing is left on the glass
 *  Everything is worked out here, once, from a seed: when each block is let go, where each splat comes from, where it lands and when, and how coarse the page is
 *  shown at each place at each moment. WHAT IS UNDER THE SPLATS IS ALWAYS WHOLE: the old picture (dark where its splats have left), a square of the new one, or the
 *  page itself at rest. Pure; no DOM. The drawing is mosh-draw.ts's. */
import { mulberry32 } from '../../lib/rng';

/** the whole of it, s; the splats' first and last leaving; the first square; the moment CONTACT can be read (the sound lands on it); all squares gone */
export const SECS = 2.6, LIFTS = [0.45, 0.95] as const, LANDS = 1.2, STANDS = 2.2, RESTS = 2.5;
/** the tearing is over, and nothing is dragged any more */
export const TEARS = 1.15, STILL = 1.4;
/** steps a second of what is dragged: a video's own, whatever the screen's */
export const STEPS = 30;
/** the drag's whole length, in steps at full speed */
const REACH = 23;
/** the finest squares stand this long before the page itself is seen through them, s; the least time a splat is in the air */
export const LAST_LOOK = 0.07, AIR = 0.6;

/** How the four parts are mixed: three mixtures, for the owner to choose from (`film-break=a|b|c`). */
export interface Recipe {
  /** the blocks' drag and the rows' slip */ drag: number; tear: number;
  /** the splats: how many of the machine's most, how large, how far they are drawn along their way, how far round they go (turns, the innermost), how deep they dive, how many pass close by the lens */
  share: number; size: number; stretch: number; swirl: number; deep: number; close: number;
  /** the share of them that fly as squares, not as soft ones */ pixels: number;
  /** a coarse square, px at 1080; how long each fineness stays; the last clusters land by, s */
  cell: number; hold: number; by: number;
}
export const RECIPES: Record<'a' | 'b' | 'c', Recipe> = {
  /* all four in balance */ a: { drag: 1, tear: 1, share: 1, size: 1, stretch: 1, swirl: 0.85, deep: 3.4, close: 0.05, pixels: 0.16, cell: 64, hold: 1, by: 1.72 },
  /* the splats lead */ b: { drag: 0.45, tear: 0.5, share: 1, size: 1.35, stretch: 1.5, swirl: 1.35, deep: 5, close: 0.09, pixels: 0.03, cell: 32, hold: 0.75, by: 1.85 },
  /* pixels and tearing lead */ c: { drag: 1.5, tear: 1.9, share: 0.5, size: 0.8, stretch: 0.8, swirl: 0.6, deep: 2.6, close: 0.03, pixels: 0.5, cell: 96, hold: 1.4, by: 1.5 },
};
export const recipeOf = (query: string): Recipe => RECIPES[(/[?&]film-break=([abc])\b/.exec(query)?.[1] ?? 'a') as 'a' | 'b' | 'c'];

/** a splat's numbers in the plan, three texels: from x y, to x y (px from the top left) | leaves, lands (s), its radius, half the square it becomes (px) | its way round
 *  (radians), how deep it dives, how near it comes (both in heights of the picture's half), a number of its own 0..1 */
export const EACH = 12;
export interface MoshPlan {
  w: number; h: number;
  /** a block of the drag, px; the blocks; four numbers each: its pull across and down (px a step at full speed), when its splats leave (s), how far it falls to coarse colour (0..1) */
  block: number; bw: number; bh: number; blocks: Float32Array;
  /** the finest square, px (a coarse one is eight of them); how many; four numbers each: when the page stands there in squares of 8, 4, 2 and 1 of them (s) */
  dot: number; cw: number; ch: number; cells: Float32Array;
  /** for each coarse square the splat it is made of: where that came from (px) and its radius, so that the square glows in that one's own colour as it lands */
  made: Float32Array;
  splats: number; plan: Float32Array;
  /** the hole's middle, px */ mid: readonly [number, number];
}

/** A block's side on a picture `h` px high: 16 at 1080, the same share of any other. */
export const blockSize = (h: number): number => Math.max(10, Math.round((16 * h) / 1080));
/** the finest square's side, `cell` being the coarse one's at 1080 */
export const dotSize = (h: number, cell: number): number => Math.max(2, Math.round((cell * h) / 1080 / 8));

const clamp = (v: number, a = 0, b = 1): number => Math.min(b, Math.max(a, v)), smooth = (v: number): number => { const t = clamp(v); return t * t * (3 - 2 * t); };
/** one number for every patch of c x c of `across` x `down` things */
function patches(across: number, down: number, c: number, seed: number): (x: number, y: number) => number {
  const next = mulberry32(seed), n = Math.ceil(across / c), q = Float32Array.from({ length: n * Math.ceil(down / c) }, next);
  return (x, y) => q[((y / c) | 0) * n + ((x / c) | 0)];
}

export function moshPlan(w: number, h: number, most: number, r: Recipe, seed = 11): MoshPlan {
  const salt = (n: number): number => seed * 7919 + n, unit = h / 1080, mid = [w / 2, h * 0.47] as const;
  /* ---- the blocks of the old picture: out from the middle and round it, as the light on the hole's walls was going; a patch of them pulls as one */
  const block = blockSize(h), bw = Math.ceil(w / block), bh = Math.ceil(h / block), blocks = new Float32Array(bw * bh * 4);
  const pull = patches(bw, bh, 5, salt(6)), pull2 = patches(bw, bh, 2, salt(7)), fall = patches(bw, bh, 3, salt(8)), wide = patches(bw, bh, 9, salt(1)), some = patches(bw, bh, 4, salt(2));
  const widest = Math.hypot(w / 2, h * 0.53);
  /** when what stands there leaves: whole regions, those round the middle first */
  const leaves = (x: number, y: number): number => { const bx = clamp(Math.floor(x / block), 0, bw - 1), by = clamp(Math.floor(y / block), 0, bh - 1); return LIFTS[0] + (LIFTS[1] - LIFTS[0]) * (0.42 * wide(bx, by) + 0.22 * some(bx, by) + 0.36 * clamp(Math.hypot(x - mid[0], y - mid[1]) / widest)); };
  for (let y = 0, i = 0; y < bh; y++) for (let x = 0; x < bw; x++, i += 4) {
    const px = (x + 0.5) * block, py = (y + 0.5) * block, dx = px - mid[0], dy = py - mid[1], d = Math.hypot(dx, dy) + 1e-3, far = d / unit;
    const g = (0.35 + 1.3 * pull(x, y) * pull2(x, y)) * r.drag, out = (4 + far * 0.022) * g * unit, round = (5 + far * 0.008) * g * unit;
    blocks[i] = (dx / d) * out - (dy / d) * round;
    blocks[i + 1] = (dy / d) * out + (dx / d) * round;
    blocks[i + 2] = leaves(px, py);
    blocks[i + 3] = fall(x, y) > 0.62 ? 0.6 : 0;
  }
  /* ---- the squares of the new page: whole clusters first, the odd ones last; each splits by itself */
  const dot = dotSize(h, r.cell), gw = Math.ceil(w / (dot * 8)), gh = Math.ceil(h / (dot * 8)), cw = gw * 8, ch = gh * 8, cells = new Float32Array(cw * ch * 4);
  const large = patches(gw, gh, 5, salt(11)), group = patches(gw, gh, 2, salt(12)), own = patches(gw, gh, 1, salt(13)), odd = patches(gw, gh, 1, salt(14));
  const two = patches(cw, ch, 4, salt(15)), three = patches(cw, ch, 2, salt(16)), four = patches(cw, ch, 1, salt(17)), order = new Float32Array(gw * gh);
  let lo = Infinity, hi = -Infinity;
  for (let y = 0, i = 0; y < gh; y++) for (let x = 0; x < gw; x++, i++) { const o = (order[i] = 0.55 * large(x, y) + 0.33 * group(x, y) + 0.12 * own(x, y)); lo = Math.min(lo, o); hi = Math.max(hi, o); }
  for (let y = 0, i = 0; y < ch; y++) for (let x = 0; x < cw; x++, i += 4) {
    const gx = x >> 3, gy = y >> 3, u = (order[gy * gw + gx] - lo) / (hi - lo || 1), lost = odd(gx, gy) < 0.06;
    const t = lost ? r.by + 0.05 + 0.13 * own(gx, gy) : LANDS + (r.by - LANDS) * u, span = Math.min((lost ? 0.36 : 0.52) * r.hold, RESTS - LAST_LOOK - t);
    const a = span * (0.16 + 0.24 * two(x, y)), b = a + span * (0.12 + 0.2 * three(x, y));
    cells[i] = t; cells[i + 1] = t + a; cells[i + 2] = t + b; cells[i + 3] = t + b + span * (0.08 + 0.18 * four(x, y));
  }
  /* ---- the splats: one for every square of the coarser two kinds, and for as many of the finer as the machine is given */
  const dice = mulberry32(salt(21)), full = Math.max(64, Math.round(most * r.share)), to: [x: number, y: number, half: number, lands: number][] = [];
  for (let level = 0; level < 4 && to.length < full; level++) {
    const c = 8 >> level, across = cw / c, all = across * (ch / c), room = full - to.length, keep = Math.min(1, room / all);
    for (let i = 0; i < all && to.length < full; i++) {
      if (keep < 1 && dice() >= keep) continue;
      const x = (i % across) * c, y = Math.floor(i / across) * c;
      if (x * dot >= w || y * dot >= h) continue;
      to.push([(x + c / 2) * dot, (y + c / 2) * dot, (c / 2) * dot, cells[(y * cw + x) * 4 + level]]);
    }
  }
  const n = to.length, nx = Math.max(1, Math.round(Math.sqrt((n * w) / h))), ny = Math.ceil(n / nx), from: [x: number, y: number][] = [];
  for (let i = 0; i < n; i++) { const x = i % nx, y = (i / nx) | 0; from.push([((x + 0.1 + 0.8 * dice()) * w) / nx, ((y + 0.1 + 0.8 * dice()) * h) / ny]); }
  /* WHO GOES WHERE: ring by ring round the hole's middle and in their order round it, so that neighbours stay neighbours: a stream, never a swarm of flies */
  const polar = (p: readonly number[]): [number, number] => [Math.hypot(p[0] - mid[0], p[1] - mid[1]), Math.atan2(p[1] - mid[1], p[0] - mid[0])];
  const ranked = (list: readonly (readonly number[])[]): number[][] => {
    const at = list.map(polar), ids = at.map((_, i) => i).sort((a, b) => at[a][0] - at[b][0]), rings = Math.max(1, Math.round(Math.sqrt(n) / 5)), out: number[][] = [];
    for (let k = 0; k < rings; k++) out.push(ids.slice(Math.floor((k * n) / rings), Math.floor(((k + 1) * n) / rings)).sort((a, b) => at[a][1] - at[b][1]));
    return out;
  };
  const A = ranked(from), B = ranked(to), plan = new Float32Array(n * EACH), made = new Float32Array(gw * gh * 4), radius = 1.62 * r.size * Math.sqrt((w * h) / n), TAU = Math.PI * 2;
  let o = 0;
  for (let k = 0; k < A.length; k++) {
    const m = A[k].length, turn = TAU * r.swirl * (1.15 - 0.6 * (k / A.length)), shift = Math.round((turn / TAU) * m);
    for (let j = 0; j < m; j++, o += EACH) {
      const s = from[A[k][j]], e = to[B[k][(((j + shift) % m) + m) % m]], [, sa] = polar(s), [, ea] = polar(e), way = ea - sa - turn;
      const near = dice() < r.close, t = e[3], size = 0.72 + 0.9 * dice() ** 2;
      if (e[2] === dot * 4) made.set([s[0], s[1], radius * size, 0], (Math.floor(e[1] / (dot * 8)) * gw + Math.floor(e[0] / (dot * 8))) * 4);
      plan.set([s[0], s[1], e[0], e[1], Math.min(leaves(s[0], s[1]) + 0.06 * dice(), t - AIR), t, radius * size * (near ? 1.5 : 1), e[2], turn + way - Math.round(way / TAU) * TAU, r.deep * (0.25 + 0.75 * dice()), near ? 1.15 + 0.35 * dice() : 0.7 * dice() ** 1.6, dice()], o);
    }
  }
  return { w, h, block, bw, bh, blocks, dot, cw, ch, cells, made, splats: n, plan, mid };
}

/* ------------------------------------------------------------------------------------------------ the movement */

/** The drag's speed `t` s after the start: full at first, then dying away; nothing from STILL on. */
export function pace(t: number): number { const u = clamp(t / STILL); return (1 - u) * (1 - u) * (1 + 2 * u); }
/** The way gone by then, in steps at full speed: `pace` summed. (The sum of (1 - u)^2 (1 + 2u) is u - u^3 + u^4 / 2, one half at the end.) */
export function reach(t: number): number { const u = clamp(t / STILL); return REACH * 2 * (u - u ** 3 + u ** 4 / 2); }

/** How far the lens is from the glass, in heights of the picture's half. */
export const LENS = 2;
const bump = (u: number, a: number, b: number): number => { const s = Math.sin(Math.PI * clamp((u - a) / (b - a))); return s * s; };
/** How near a splat is at `u` (0..1) of its way: 0 the glass, less than 0 in the hole, LENS at the lens. It dives first and comes out after. (mosh-shaders.ts says the same.) */
export const depthAt = (u: number, deep: number, near: number): number => near * bump(u, 0.42, 1) - deep * bump(u, 0, 0.72);

/** WHO IS SEEN, THE FARTHEST FIRST: they lie over one another as glass does, so their order is what makes a cloud of them out of a heap. Writes the numbers of the
 *  splats in the air at `t` into `out` and says how many. A count by depth, not a sort by comparing: 22 000 of them take a fraction of a ms. */
export interface Order { of(t: number, out: Uint32Array): number }
export function openOrder(p: MoshPlan): Order {
  const BINS = 2048, count = new Uint32Array(BINS + 1), bin = new Uint16Array(p.splats), { plan } = p;
  let deepest = 0.01;
  for (let i = 0; i < p.splats; i++) deepest = Math.max(deepest, plan[i * EACH + 9]);
  return {
    of(t, out) {
      count.fill(0);
      let n = 0;
      for (let i = 0, o = 0; i < p.splats; i++, o += EACH) {
        const a = plan[o + 4], b = plan[o + 5];
        if (t < a - FADE || t >= b) { bin[i] = 65535; continue; }
        const k = clamp((depthAt((t - a) / (b - a), plan[o + 9], plan[o + 10]) + deepest) / (deepest + LENS)), q = (k * (BINS - 1)) | 0;
        bin[i] = q; count[q + 1]++; n++;
      }
      for (let i = 0; i < BINS; i++) count[i + 1] += count[i];
      for (let i = 0; i < p.splats; i++) if (bin[i] !== 65535) out[count[bin[i]]++] = i;
      return n;
    },
  };
}
/** a splat comes up over its own place in the picture this long before it leaves, s */
export const FADE = 0.12;

/** WHAT IS ON THE GLASS UNDER THE SPLATS at a place (px from the top left) `t` s after the start: 'old' the last picture (darker once its splats have left), a square of the
 *  new page so many px wide, or 'page', the page itself. There is no fourth. */
export function standsAt(p: MoshPlan, x: number, y: number, t: number): 'old' | 'page' | number {
  const i = (clamp(Math.floor(y / p.dot), 0, p.ch - 1) * p.cw + clamp(Math.floor(x / p.dot), 0, p.cw - 1)) * 4, c = p.cells;
  if (t >= c[i + 3] + LAST_LOOK) return 'page';
  if (t < c[i]) return 'old';
  return p.dot * (t < c[i + 1] ? 8 : t < c[i + 2] ? 4 : t < c[i + 3] ? 2 : 1);
}
export { smooth };
