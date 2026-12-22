/** THE COURIER on the rule over ABOUT's finale: the sheep waits at the left; when its lane first comes into view it trots
 *  to the right end, once, and idles there (the way to CONTACT, where it carries the letter). MOTION OFF: it stands. */
import { D, fig, sq, step, type FigOpts } from '../shell/loader/engine';
import { mountPixelStage, type PixelFrame } from '../lib/pixel-stage';
import { deviceScale } from './art-grid';
import { INK } from './orrery-plan';

/** the lane's height in art px: the baked sheep without its black outline, which black ground does not show */
const ROWS = 22, EDGE = 6;
/** how long the crossing takes (s), short lanes a little less */
const crossing = (way: number): number => Math.min(6, Math.max(2, way / 45));

/** The sheep's place (0 at the left end, 1 at the right) s seconds after it set out. */
export const courierAt = (s: number, way: number): number => (s <= 0 ? 0 : Math.min(1, s / crossing(way)));

const o: FigOpts = {};
export function drawCourier(f: PixelFrame, out: number): void {
  const { g, L, t } = f, ink = INK.sheep, way = Math.max(0, L.aw - ink.w - EDGE * 2), n = step(t);
  const u = f.still ? 0 : courierAt(out, way), runs = u > 0 && u < 1;
  const x = EDGE + Math.round(way * u), y = L.ah - ink.h + 1;
  if (runs) for (let i = 1; i <= 6; i++) { // blocks thrown up behind it
    const bx = x - i * 5 - (n % 2);
    if (bx > 0) sq(g, L, bx, L.ah - 2 - ((n + i) % 3) * 2, i < 3 ? 2 : 1, i % 3 === 0 ? D.lilac : i % 2 ? D.lime : D.bone, 1 - i * 0.13);
  }
  // (the baked sheep looks left: mirrored, it looks the way it goes)
  o.t = t; o.flip = true; o.clip = runs ? 'run' : 'idle';
  fig(g, L, 'sheep', x - (ink.cw - ink.x - ink.w), y - ink.y, o);
}

export function mountCourier(host: HTMLElement): { destroy(): void } {
  let go = false, from = -1;
  const stage = mountPixelStage(host, {
    cast: true,
    spec(w, h) {
      const k = deviceScale(), U = Math.max(1, Math.floor((h * k + 0.5) / ROWS));
      return { w: Math.max(1, Math.floor((w * k) / U)), h: Math.max(1, Math.floor((h * k + 0.5) / U)) };
    },
    draw(f) {
      if (go && from < 0) from = f.t;
      drawCourier(f, from < 0 ? 0 : f.t - from);
    },
  });
  const sight = new IntersectionObserver((es) => {
    if (!es.some((e) => e.isIntersecting)) return;
    go = true;
    sight.disconnect();
  }, { threshold: 0.6 });
  sight.observe(host);
  return { destroy() { sight.disconnect(); stage.destroy(); } };
}
