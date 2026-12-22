/** THE COURIER: the sheep on CONTACT's hazard stripe. It waits at the left; when the address is copied it takes a pixel
 *  envelope, runs the stripe's length once and walks back in from the left. MOTION OFF: it stands. */
import { mountPixelStage, type PixelFrame } from '../lib/pixel-stage';
import { posterZoom } from '../lib/poster-lock';
import { quality } from '../lib/quality';
import { reducedMotion } from '../lib/env';
import { C, D, dimC, dust, fig, figAnchor, figSize, sq, step, type FigOpts, type G2 } from '../shell/loader/engine';
import type { Stage } from '../shell/loader/layout';

/** where it waits (art px), and the steps of its crouch */
export const HOME = 6, CROUCH = 3;
/** where it comes back in, and the px of a walking step */
const OUT = -34, WALK = 3;
/** the art px its lane must be high: the sheep with the bob its own frames carry (a hop is added where there is room) */
const TALL = 24;
const HOP = [0, -2, -3, -3, -2, 0];

export type Phase = 'idle' | 'crouch' | 'run' | 'back';
export interface Spot { phase: Phase; x: number; s: number }
/** how many steps the run takes: quick, but slow enough to be followed on a wide screen */
export const runSteps = (from: number, aw: number): number => Math.max(18, Math.min(44, Math.ceil((aw + 6 - from) / 18)));
/** Pure: where the courier is `s` steps after it was sent off from `from`, on a lane `aw` art px wide (into `out`). */
export function courierAt(s: number, from: number, aw: number, out: Spot): Spot {
  const run = runSteps(from, aw), back = Math.ceil((HOME - OUT) / WALK);
  if (s < 0 || s >= CROUCH + run + back) { out.phase = 'idle'; out.x = HOME; out.s = Math.max(0, s - CROUCH - run - back); }
  else if (s < CROUCH) { out.phase = 'crouch'; out.x = from; out.s = s; }
  else if (s < CROUCH + run) {
    const u = (s - CROUCH + 1) / run; // (it gathers speed)
    out.phase = 'run'; out.s = s - CROUCH; out.x = Math.round(from + (aw + 6 - from) * (0.35 * u * u + 0.65 * u));
  } else { out.phase = 'back'; out.s = s - CROUCH - run; out.x = Math.min(HOME, OUT + (out.s + 1) * WALK); }
  return out;
}

const PAPER = dimC(C.bone, 0.9);
/** The envelope, 13 x 9: a bone body, its flap, a lime seal. */
function envelope(g: G2, L: Stage, x: number, y: number): void {
  for (let j = 0; j < 9; j += 3) for (let i = 0; i < 12; i += 3) sq(g, L, x + i, y + j, 3, PAPER);
  for (let j = 0; j < 9; j += 3) sq(g, L, x + 10, y + j, 3, PAPER);
  for (let i = 0; i < 6; i++) { sq(g, L, x + i, y + Math.round(i * 0.7), 1, D.blue); sq(g, L, x + 12 - i, y + Math.round(i * 0.7), 1, D.blue); }
  sq(g, L, x + 5, y + 3, 3, C.void); sq(g, L, x + 5, y + 4, 3, C.lime);
}

export interface Courier { dash(): void; resync(): void; destroy(): void }

export function mountCourier(host: HTMLElement): Courier {
  const [, SY] = figAnchor('sheep'), [SW] = figSize('sheep');
  const at: Spot = { phase: 'idle', x: HOME, s: 0 }, opt: FigOpts = { t: 0, flip: true, clip: 'idle', squash: 0 };
  let sent = false, start = -1, from = HOME;

  const draw = (f: PixelFrame): void => {
    const { g, L, t } = f, s = step(t), ground = L.ah - 2;
    if (f.still) { sent = false; start = -1; } // (MOTION OFF: it stands, and nothing waits to be run later)
    else if (sent) {
      sent = false;
      if (start < 0 || at.phase === 'idle' || at.phase === 'back') { from = at.x; start = s; }
    }
    courierAt(start < 0 ? -1 : s - start, from, L.aw, at);
    if (at.phase === 'idle') start = -1;
    const { phase, x } = at, moving = phase === 'run' || phase === 'back', hop = moving ? Math.max(HOP[s % 6], TALL - L.ah) : 0;
    if (phase === 'run') {
      for (let i = 0; i < 12; i++) { // the blocks it leaves behind
        const far = 4 + i * 6;
        if (x - far > from) sq(g, L, x - far, ground - 5 - ((i * 7) % 15), i < 5 ? 2 : 1, i % 3 === 0 ? C.lime : i % 3 === 1 ? D.lilac : C.blue, 0.9 - i * 0.065);
      }
      if (at.s < 3) dust(g, L, from + 14, ground, 9, at.s);
    }
    opt.t = t; opt.clip = moving ? 'run' : 'idle'; opt.squash = phase === 'crouch' ? (at.s === 1 ? 3 : 2) : 0;
    fig(g, L, 'sheep', x, ground - SY + hop, opt);
    if (phase === 'crouch' || phase === 'run') envelope(g, L, x + SW - 3, ground - 15 + hop + (phase === 'crouch' ? -4 + at.s * 2 : 0));
  };

  /** the lane filled with whole art px, as large as the sheep's height allows */
  const spec = (w: number, h: number): { w: number; h: number } => {
    const k = posterZoom() * Math.min(window.devicePixelRatio || 1, quality.tier() === 0 ? 1.5 : 2);
    const U = Math.max(1, Math.floor((h * k + 0.5) / TALL));
    return { w: Math.max(40, Math.floor((w * k) / U)), h: Math.max(TALL, Math.floor((h * k) / U)) };
  };
  const stage = mountPixelStage(host, { spec, draw, cast: true });
  return {
    // (off screen the clock stands: a dash asked for then is run when the lane comes into view)
    dash() { if (!reducedMotion()) sent = true; },
    resync() { stage.redraw(); },
    destroy() { stage.destroy(); },
  };
}
