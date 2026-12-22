/** ABOUT'S ORRERY: the loading screen's cast at play round the portrait, under the hero's words (owner, 2026-12-23: "Make
 *  it more artsy, with more animated motions and stuff, in line with our overall art direction"). The places are worked
 *  out in `./orrery-plan.ts`; here they are measured off the page and drawn.
 *
 *  Boxes are read outside the loop only: at the mount, on a resize, on the narrow window's switch, when the stage's own
 *  size changes and when the page asks (`resync`). While a new size waits for its plan nothing is drawn.
 *  The figures are the dimmed ones: the type leads. The portrait's box is emptied last, so nothing is ever drawn there. */
import { C, D, fig, hash, sq, step, type FigOpts, type G2 } from '../shell/loader/engine';
import type { Stage } from '../shell/loader/layout';
import { mountPixelStage, type PixelFrame } from '../lib/pixel-stage';
import { NARROW_EVENT } from '../lib/poster-lock';
import { ART_KEEP } from './art-contract';
import { deviceScale, gridFor } from './art-grid';
import { HOP, INK, planOrrery, rideAt, type Box, type FigName, type Plan } from './orrery-plan';

/** a hop's height at each step of the sheep's run */
const HOPS = [0, 1, HOP, HOP, 1, 0];
const LEVEL = [0, 0.35, 0.7, 1];
const o: FigOpts = {}; // (one options object, reused: nothing is made anew in the loop)

function place(g: G2, L: Stage, name: FigName, x: number, y: number, t: number, flip: boolean, alpha: number, clip?: string): void {
  const ink = INK[name];
  o.t = t; o.flip = flip; o.alpha = alpha; o.clip = clip;
  fig(g, L, name, x - (flip ? ink.cw - ink.x - ink.w : ink.x), y - ink.y, o);
}

export function drawOrrery(f: PixelFrame, P: Plan): void {
  const { g, L, t } = f, n = step(t);
  const S = P.stars;
  for (let i = 0; i < S.n; i++) {
    if (S.b[i] && hash(i, Math.floor(n / 4)) > 0.7) continue;
    sq(g, L, S.x[i], S.y[i], 1, S.b[i] === 2 ? '#6a6a92' : S.b[i] === 1 ? '#3a3a52' : '#22222e');
  }
  for (let half = 1; half >= 0; half--) {
    // the orbits: a slow wave opens gaps along each ring and thickens it between them (the link picture's beat)
    for (let i = 0; i < P.dots.length; i++) {
      const d = P.dots[i], w = Math.floor(n / 2) * 0.05 * (i % 2 ? -1 : 1);
      for (let k = 0; k < d.n; k++) {
        if (d.far[k] !== half) continue;
        const b = d.beat[k], beat = Math.cos(2 * b - w) + 0.6 * Math.sin(5 * b + w);
        if (beat > -0.9) sq(g, L, d.x[k], d.y[k], beat > 0.75 ? 2 : 1, D[d.ink], half ? 0.7 : 0.95);
      }
    }
    for (let i = 0; i < P.rides.length; i++) {
      const { ride, speed, from } = P.rides[i], k = rideAt(ride.n, speed, from, t);
      if (!ride.lvl[k] || ride.far[k] !== half) continue;
      const sheep = ride.name === 'sheep';
      if (sheep && ride.lvl[k] === 3) for (let j = 1; j <= 5; j++) { // the blocks it leaves behind
        const b = (k - 13 - j * 6 + ride.n * 2) % ride.n;
        if (ride.lvl[b] === 3) sq(g, L, ride.x[b] + 15, ride.y[b] + 12 + (j % 2) * 3, j < 3 ? 2 : 1, j % 3 === 0 ? D.lilac : j % 2 ? D.lime : D.bone, 0.95 - j * 0.14);
      }
      // (the baked sheep looks to the left: mirrored when it runs right)
      place(g, L, ride.name, ride.x[k], ride.y[k] - (sheep ? HOPS[n % 6] : 0), t, sheep && !ride.left[k], LEVEL[ride.lvl[k]], sheep ? 'run' : undefined);
    }
    if (half) standing(f, P, n);
  }
  // nothing in the portrait's box, whatever passed behind it (whole art px, outward)
  const p = P.portrait, x0 = Math.floor(p.x), y0 = Math.floor(p.y), x1 = Math.ceil(p.x + p.w), y1 = Math.ceil(p.y + p.h);
  g.clearRect(L.ox + x0 * L.U, L.oy + y0 * L.U, (x1 - x0) * L.U, (y1 - y0) * L.U);
}

function standing(f: PixelFrame, P: Plan, n: number): void {
  const { g, L, t } = f;
  for (let i = 0; i < P.beams.length; i++) {
    const b = P.beams[i], head = (n + i * 9) % (b.n + 10);
    for (let k = 0; k < b.n; k++) {
      const lit = head - k; // a pulse of three blocks runs from the prism to the eye
      if (lit >= 0 && lit < 3) sq(g, L, b.x[k], b.y[k], 2, lit === 0 ? C[b.ink] : D[b.ink]);
      else if ((k + (n >> 2)) % 2) sq(g, L, b.x[k], b.y[k], 1, D[b.ink], 0.9);
    }
  }
  for (let i = 0; i < P.stands.length; i++) {
    const s = P.stands[i];
    if (s.name === 'plus') { if (f.still || hash(i, n >> 1) < 0.92) place(g, L, 'plus', s.x, s.y, t, false, 1); continue; }
    place(g, L, s.name, s.x, s.y + (s.name === 'moon' && (n >> 3) % 2 ? 1 : 0), t, false, 1);
  }
}

/** the boxes of the hero that stay clear, and the portrait's, in the stage's art px */
export function measure(host: HTMLElement, L: Stage): { portrait: Box; keep: Box[] } | null {
  const portrait = document.getElementById('a-portrait');
  if (!portrait) return null;
  const at = host.getBoundingClientRect(), k = L.dpr / L.U;
  const box = (r: DOMRect, dy = 0): Box => ({ x: ((r.left - at.left) * L.dpr - L.ox) / L.U, y: ((r.top - at.top + dy) * L.dpr - L.oy) / L.U, w: r.width * k, h: r.height * k });
  const hero = host.parentElement ?? document;
  const keep = [...hero.querySelectorAll<HTMLElement>(`[${ART_KEEP}]`)].map((el) => box(el.getBoundingClientRect()));
  // the header's words and the switches stand over the hero while the page is at its top (they are fixed there)
  const top = at.top + window.scrollY;
  const head = [...document.querySelectorAll<HTMLElement>('.nav a, .hud-tr')].map((el) => box(el.getBoundingClientRect(), at.top - top)).filter((b) => b.w > 0);
  keep.push(...head);
  // (on a phone the header is a crowded band with its own veil: nothing stands between its rows)
  if (L.ah > L.aw && head.length) keep.push({ x: 0, y: 0, w: L.aw, h: Math.max(...head.map((b) => b.y + b.h)) });
  return { portrait: box(portrait.getBoundingClientRect()), keep: keep.filter((b) => b.w > 0 && b.h > 0) };
}

export function mountOrrery(host: HTMLElement): { resync(): void; destroy(): void } {
  let plan: Plan | null = null, forL: Stage | null = null, ask = 0, dead = false;
  const same = (a: Stage | null, b: Stage): boolean => !!a && a.U === b.U && a.aw === b.aw && a.ah === b.ah && a.dw === b.dw && a.dh === b.dh;
  const later = (): void => { if (!ask && !dead) ask = requestAnimationFrame(() => { ask = 0; resync(); }); };
  const stage = mountPixelStage(host, {
    cast: true,
    fit: 'cover',
    stillAt: 5.34, // (the step at which both small sets show their faces)
    spec(w, h) { later(); return gridFor(w, h, deviceScale(), h > w ? 2 : 3, 'cover'); }, // (a new size: planned anew in the next frame)
    draw(f) { if (plan && same(forL, f.L)) drawOrrery(f, plan); },
  });
  const resync = (): void => {
    const L = stage.L;
    if (dead || !L) return;
    const m = measure(host, L);
    plan = m && planOrrery(L.aw, L.ah, m.portrait, m.keep);
    forL = L;
    stage.redraw();
  };
  window.addEventListener('resize', later);
  window.addEventListener(NARROW_EVENT, later);
  resync();
  return {
    resync,
    destroy() {
      dead = true;
      cancelAnimationFrame(ask);
      window.removeEventListener('resize', later);
      window.removeEventListener(NARROW_EVENT, later);
      stage.destroy();
    },
  };
}
