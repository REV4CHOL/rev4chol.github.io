/** CONTACT'S RADAR: a square instrument drawn in art pixels beside the address. Dotted range rings and a graticule, an
 *  arm that turns once in six seconds with its wake, one blip per channel (the address lime, the others lilac), the eye
 *  at the hub, the sheep running the rim and jumping the arm. The numbers are `radar-plan.ts`.
 *
 *  IN THE DRAWING: no layout is read and nothing is made; the dots that never move are written into typed arrays when
 *  the picture's size changes (`build`). The cast is the dimmed sheet: the blips and the labels lead. */
import { mountPixelStage, type PixelFrame } from '../lib/pixel-stage';
import { posterZoom } from '../lib/poster-lock';
import { quality } from '../lib/quality';
import { reducedMotion } from '../lib/env';
import { C, D, fig, figAnchor, figSize, hash, sq, type FigOpts, type G2, type Ink } from '../shell/loader/engine';
import type { Stage } from '../shell/loader/layout';
import { FREQ_KEY, type ContactChannel } from './art-contract';
import { INNER, MIDDLE, TURN, armDeg, armStep, blipAt, dialOf, litAt, placeLabels, planBlips, type Box, type Pt } from './radar-plan';

/** the fewest art px across: the most the figures may fill of the square */
const LEAST = 146;
/** the ring that answers a COPY: its life in steps, and how far it grows in one */
const PING = 14, GROW = 6;
/** the runner's lap in steps (14 seconds), against the arm */
const LAP = 168;
const HOP = [0, -2, -3, -3, -2, 0];
/** the wake: rays 2.5 degrees apart behind the arm */
const WAKE = 18, FINE = TURN * 2;

/* The micro numerals: 3 x 5 bits a sign, the top row first. */
const SIGN: Record<string, number> = {
  0: 0b111101101101111, 1: 0b010110010010111, 2: 0b111001111100111, 3: 0b111001111001111, 4: 0b101101111001001,
  5: 0b111100111001111, 6: 0b111100111101111, 7: 0b111001001001001, 8: 0b111101111101111, 9: 0b111101111001111,
  B: 0b110101110101110, E: 0b111100110100111, A: 0b010101111101101, R: 0b110101110101101, I: 0b111010010010111,
  N: 0b110101101101101, G: 0b011100101101011,
};
const DIGIT = Array.from({ length: 10 }, (_, i) => SIGN[i]);
function sign(g: G2, L: Stage, x: number, y: number, bits: number, c: string, a: number): void {
  for (let i = 0; i < 15; i++) if (bits & (1 << (14 - i))) sq(g, L, x + (i % 3), y + ((i / 3) | 0), 1, c, a);
}

/* The dots that never move: x, y, ink, light. */
const INKS: Ink[] = ['lilac', 'blue', 'lime', 'bone'];
const MOST = 2400;

export interface Radar { hot(key: string | null): void; ping(): void; resync(): void; destroy(): void }

export function mountRadar(host: HTMLElement, labelHost: HTMLElement | null, channels: ContactChannel[]): Radar {
  const blips = planBlips(channels), n = blips.length, freq = blips.findIndex((b) => b.key === FREQ_KEY);
  const bx = new Int16Array(n), by = new Int16Array(n);
  const sin = new Float32Array(FINE), cos = new Float32Array(FINE);
  for (let i = 0; i < FINE; i++) { sin[i] = Math.sin((i / FINE) * 2 * Math.PI); cos[i] = -Math.cos((i / FINE) * 2 * Math.PI); }
  const px = new Int16Array(MOST), py = new Int16Array(MOST), pi = new Uint8Array(MOST), pa = new Float32Array(MOST);
  let dots = 0, side = 0, cx = 0, cy = 0, R = 0;
  let hotAt = -1, asked = -1, from = -1; // (asked: when a ping was called for, ms; from: the step its ring began)

  const dot = (x: number, y: number, ink: number, a: number): void => {
    if (dots >= MOST) return;
    px[dots] = Math.round(x); py[dots] = Math.round(y); pi[dots] = ink; pa[dots] = a; dots++;
  };
  const ring = (r: number, gap: number, ink: number, a: number): void => {
    const k = Math.round((2 * Math.PI * r) / gap);
    for (let i = 0; i < k; i++) { const u = (i / k) * 2 * Math.PI; dot(cx + Math.sin(u) * r, cy - Math.cos(u) * r, ink, a); }
  };
  const words = (s: string, x: number, y: number, ink: number, a: number): void => {
    for (let k = 0; k < s.length; k++) for (let i = 0; i < 15; i++) if (SIGN[s[k]] & (1 << (14 - i))) dot(x + k * 4 + (i % 3), y + ((i / 3) | 0), ink, a);
  };
  const build = (a: number): void => {
    side = a; dots = 0;
    const d = dialOf(a); cx = d.cx; cy = d.cy; R = d.R;
    ring(R * INNER, 4, 0, 0.75); ring(R * MIDDLE, 3.5, 1, 1); ring(R, 3, 0, 1);
    for (let deg = 0; deg < 360; deg += 5) { // the bezel's ticks: long on the eight winds, inside the rim
      const long = deg % 45 === 0 ? 5 : deg % 15 === 0 ? 3 : 1, u = (deg * Math.PI) / 180;
      for (let k = 2; k < 2 + long; k++) dot(cx + Math.sin(u) * (R - k), cy - Math.cos(u) * (R - k), 3, long > 1 ? 0.8 : 0.45);
    }
    for (let deg = 0; deg < 360; deg += 45) { // the cross and its diagonals, from outside the hub
      const u = (deg * Math.PI) / 180;
      for (let r = R * INNER + 3; r < R - 8; r += deg % 90 ? 6 : 3) dot(cx + Math.sin(u) * r, cy - Math.cos(u) * r, 0, deg % 90 ? 0.45 : 0.6);
    }
    words('000', cx + 3, cy - R + 4, 3, 0.6); words('090', cx + R - 19, cy + 3, 3, 0.6);
    words('180', cx + 3, cy + R - 9, 3, 0.6); words('270', cx - R + 9, cy + 3, 3, 0.6);
    words('BEARING', 2, 2, 3, 0.75);
    for (let i = 0; i < 26; i++) { // dust in the square's corners, off the dial
      const x = hash(i, 5) * a, y = hash(i, 9) * a;
      if (Math.hypot(x - cx, y - cy) > R + 6 && (y > 18 || (x > 34 && x < a - 30))) dot(x, y, i % 3 ? 0 : 3, 0.5);
    }
    for (let i = 0; i < n; i++) { const p = blipAt(d, blips[i].deg, blips[i].r); bx[i] = p.x; by[i] = p.y; }
  };

  const [SX, SY] = figAnchor('sheep'), [SW] = figSize('sheep'), [EW, EH] = figSize('set-eye');
  const opt: FigOpts = { t: 0, clip: 'run', flip: false }, eye: FigOpts = { t: 0 }, moon: FigOpts = { alpha: 0.75 };
  const inks = INKS.map((k) => D[k]);

  const draw = (f: PixelFrame): void => {
    const { g, L, t } = f, s = armStep(t), now = armDeg(s);
    if (asked >= 0) { if (!f.still && performance.now() - asked < 1500) from = s; asked = -1; }
    const age = from < 0 || f.still ? PING : s - from, wide = 3 + age * GROW;
    if (age >= PING) from = -1;

    for (let i = 0; i < dots; i++) sq(g, L, px[i], py[i], 1, inks[pi[i]], pa[i]);
    if (side > 60) fig(g, L, 'moon', side - 26, 3, moon);

    // the runner: against the arm, over the tip of it with a leap
    const lap = 1 - (s % LAP) / LAP, u = lap * 2 * Math.PI, rx = cx + Math.sin(u) * R, ry = cy - Math.cos(u) * R;
    const off = Math.abs(((lap * 360 - now + 540) % 360) - 180), leap = off < 20 ? 8 * (1 - (off / 20) * (off / 20)) : 0;
    opt.t = t; opt.flip = Math.cos(u) < 0; // (drawn facing left: it runs anticlockwise, right along the foot)
    fig(g, L, 'sheep', Math.round(rx) - (opt.flip ? SW - 1 - SX : SX), Math.round(ry) - SY + HOP[s % 6] - Math.round(leap), opt);

    // the wake, then the arm
    const at = (s % TURN) * 2;
    for (let k = WAKE; k > 0; k--) {
      const i = (at - k + FINE) % FINE, a = 0.5 * (1 - k / (WAKE + 1));
      for (let r = 22 + ((k * 2) % 5); r < R - 1; r += 5) sq(g, L, cx + sin[i] * r, cy + cos[i] * r, 1, C.lime, a);
    }
    for (let r = 16; r < R; r += 1) sq(g, L, cx + sin[at] * r, cy + cos[at] * r, 1, r % 3 ? D.lime : C.lime, r % 3 ? 0.9 : 1);
    sq(g, L, cx + sin[at] * R - 1, cy + cos[at] * R - 1, 3, C.lime);

    // the answer to a COPY: one ring from the address's blip, inside the dial
    if (age < PING && freq >= 0) for (let i = 0; i < FINE; i += age < 3 ? 6 : age < 8 ? 3 : 2) {
      const x = bx[freq] + sin[i] * wide, y = by[freq] + cos[i] * wide;
      if ((x - cx) * (x - cx) + (y - cy) * (y - cy) < R * R) sq(g, L, x, y, 1, C.lime, 1 - age / (PING + 4));
    }

    eye.t = t;
    fig(g, L, 'set-eye', cx - EW / 2, cy - EH / 2 - 2, eye);

    for (let i = 0; i < n; i++) {
      const x = bx[i], y = by[i], own = i === freq, held = i === hotAt, full = own ? C.lime : C.lilac;
      let lit = held ? 1 : litAt(s, blips[i].deg);
      if (own && lit < 0.7) lit = 0.7; // (the address leads, between two passes too)
      if (age < PING && freq >= 0 && Math.abs(Math.hypot(x - bx[freq], y - by[freq]) - wide) < GROW) lit = 1;
      sq(g, L, x - 1, y - 1, 3, C.void);
      sq(g, L, x - 1, y - 1, 3, full, lit);
      const arm = own ? lit : lit * lit; // (the address is always a cross, a channel mostly as it lights)
      { sq(g, L, x, y - 3, 1, full, arm); sq(g, L, x, y + 3, 1, full, arm); sq(g, L, x - 3, y, 1, full, arm); sq(g, L, x + 3, y, 1, full, arm); }
      if (held) for (let k = 0; k < FINE; k += 12) sq(g, L, x + sin[k] * 7, y + cos[k] * 7, 1, full, ((k / 12 + s) & 3) === 0 && !f.still ? 0.35 : 1);
    }

    const deg = Math.round(now); // the arm's bearing, read out under its word
    sign(g, L, 2, 9, DIGIT[(deg / 100) | 0], C.lime, 0.9); sign(g, L, 6, 9, DIGIT[((deg / 10) | 0) % 10], C.lime, 0.9); sign(g, L, 10, 9, DIGIT[deg % 10], C.lime, 0.9);
  };

  /* The labels (outside the loop): placed once the picture has its size, and again when it or the type changes. */
  const tags = blips.map((b) => {
    const el = document.createElement('span');
    el.className = b.key === FREQ_KEY ? 'c-blip is-freq' : 'c-blip';
    el.textContent = b.label;
    return el;
  });
  labelHost?.append(...tags);
  let dead = false, waiting = false;
  const label = (): void => {
    waiting = false;
    const L = stage.L, W = labelHost?.clientWidth ?? 0, H = labelHost?.clientHeight ?? 0;
    if (dead || !L || !W || !H) return;
    const X = (x: number): number => ((L.ox + x * L.U) / L.dw) * W, Y = (y: number): number => ((L.oy + y * L.U) / L.dh) * H;
    const box = (x: number, y: number, w: number, h: number): Box => ({ x: X(x), y: Y(y), w: X(x + w) - X(x), h: Y(y + h) - Y(y) });
    const at: Pt[] = blips.map((_, i) => ({ x: X(bx[i] + 0.5), y: Y(by[i] + 0.5) }));
    const size = tags.map((el) => ({ w: el.offsetWidth, h: el.offsetHeight }));
    const avoid = [box(cx - EW / 2, cy - EH / 2 - 2, EW, EH), box(0, 0, 31, 16)];
    placeLabels(at, size, W, H, avoid, X(8.5) - X(0)).forEach((p, i) => {
      const css = tags[i].style;
      css.visibility = p ? 'visible' : 'hidden';
      if (p) { css.left = `${((p.x / W) * 100).toFixed(2)}%`; css.top = `${((p.y / H) * 100).toFixed(2)}%`; }
    });
  };
  const askLabel = (): void => { if (!waiting && !dead) { waiting = true; queueMicrotask(label); } };

  /** A square of whole art px that fills its box: as many as fit at the largest px that still shows the whole dial. */
  const spec = (w: number, h: number): { w: number; h: number } => {
    const dev = Math.min(w, h) * posterZoom() * Math.min(window.devicePixelRatio || 1, quality.tier() === 0 ? 1.5 : 2);
    const a = Math.max(LEAST, Math.floor(dev / Math.max(1, Math.floor(dev / LEAST)) + 1e-3));
    if (a !== side) build(a);
    askLabel();
    return { w: a, h: a };
  };
  // the still picture: the arm just past the address, the runner on the free rim between it and north (its place four turns in)
  const pass = freq < 0 ? 0 : Math.ceil(blips[freq].deg / (360 / TURN)) + 1;
  const stage = mountPixelStage(host, { spec, draw, cast: true, stillAt: (pass + 4 * TURN) / 12 });
  document.fonts?.ready.then(askLabel).catch(() => {});

  return {
    hot(key) {
      const i = key == null ? -1 : blips.findIndex((b) => b.key === key);
      if (i === hotAt) return;
      hotAt = i;
      tags.forEach((el, k) => el.classList.toggle('is-lit', k === i));
      stage.redraw();
    },
    ping() { if (!reducedMotion()) asked = performance.now(); },
    resync() { askLabel(); stage.redraw(); },
    destroy() { dead = true; stage.destroy(); tags.forEach((el) => el.remove()); },
  };
}
