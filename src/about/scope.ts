/** ABOUT'S SCOPE: the portrait read as a colourist reads a picture (owner, 2026-12-23: "Make it more artsy, with more
 *  animated motions and stuff"). The photo is drawn ONCE into a hidden 128 x 160 canvas and its pixels are counted
 *  (`./scope-data.ts`); the screen shows a waveform, an RGB parade and a vectorscope in turn, seven seconds each, each
 *  scanning in from the left over the one before. A wide band has no vectorscope: it is square.
 *  It reads the photo and draws nothing on it. A photo that cannot be read: a seeded stand-in, so the panel is never empty.
 *  Every picture is made ready outside the loop, two of each (the trace's grain flickers between them); a frame of the
 *  loop only copies one or two of them to the screen. */
import { aboutPortrait, loadLoopManifest } from '../lib/content';
import { mountPixelStage, type PixelFrame } from '../lib/pixel-stage';
import { C, D, sq, step } from '../shell/loader/engine';
import { ABOUT_ART_HOSTS } from './art-contract';
import { deviceScale, gridFor } from './art-grid';
import { parade, standIn, TARGETS, vector, vectorCell, waveform, type Px } from './scope-data';

const PW = 128, PH = 160;
/** a mode's time on the screen (s), and the steps its trace takes to scan in */
export const MODE_S = 7;
const SCAN = 18;
export type Mode = 'WFM' | 'RGB PARADE' | 'VECTOR';
/** The modes a screen has room for. */
export const modesFor = (w: number, h: number): readonly Mode[] => (w > 2.2 * h ? ['WFM', 'RGB PARADE'] : ['WFM', 'RGB PARADE', 'VECTOR']);

type Rgb = readonly [number, number, number];
const rgb = (h: string): Rgb => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const mix = (a: Rgb, b: Rgb, k: number): Rgb => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const BONE = rgb(C.bone), LIME = rgb(C.lime);
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

/** The hue a place on the vectorscope stands for (u blue to the right, v red to the top), light enough to read. */
function hueAt(u: number, v: number): Rgb {
  const k = 200 / Math.max(0.18, Math.hypot(u, v));
  const c = (n: number): number => Math.max(0, Math.min(255, 170 + n * k));
  return [c(v), c(-0.47 * v - 0.19 * u), c(u)];
}

/** One mode's picture, w x h art px: the graticule and the trace over it. */
export function paintMode(mode: Mode, px: Px, w: number, h: number, grain: 0 | 1, out: Uint8ClampedArray): void {
  out.fill(0);
  const dot = (x: number, y: number, c: Rgb, a = 255): void => {
    if (x < 0 || y < 0 || x >= w || y >= h) return;
    const i = (y * w + x) * 4;
    out[i] = c[0]; out[i + 1] = c[1]; out[i + 2] = c[2]; out[i + 3] = a;
  };
  /** a trace's cells: the faint ones a dither of the dim ink, the busy ones the ink itself, the busiest near white */
  const trace = (v: Uint8Array, x0: number, y0: number, tw: number, th: number, ink: (x: number, y: number) => Rgb): void => {
    for (let y = 0; y < th; y++) for (let x = 0; x < tw; x++) {
      const n = v[y * tw + x] / 255;
      if (!n || n * 1.9 + 0.12 < (BAYER[((y + grain * 2) & 3) * 4 + ((x + grain) & 3)] + 0.5) / 16) continue;
      const c = ink(x, y);
      dot(x0 + x, y0 + y, n > 0.8 ? mix(c, BONE, 0.7) : n > 0.45 ? c : mix([0, 0, 0], c, 0.6));
    }
  };
  const M = 5, gw = w - M * 2, gh = h - M * 2; // (the graticule's margin, and its field)
  const lineY = (y: number, x0: number, x1: number, gap: number, a: number): void => { for (let x = x0; x <= x1; x += gap) dot(x, y, LIME, a); };
  const lineX = (x: number, y0: number, y1: number, gap: number, a: number): void => { for (let y = y0; y <= y1; y += gap) dot(x, y, LIME, a); };

  if (mode === 'VECTOR') {
    const s = Math.min(gw, gh) | 1, x0 = Math.floor((w - s) / 2), y0 = Math.floor((h - s) / 2), r = (s - 1) / 2, cx = x0 + r, cy = y0 + r;
    for (const [k, gap, a] of [[1, 3, 130], [0.5, 4, 80]] as const) for (let i = 0, n = Math.floor((r * k * 6.283) / gap); i < n; i++) dot(Math.round(cx + r * k * Math.cos((i / n) * 6.283)), Math.round(cy + r * k * Math.sin((i / n) * 6.283)), LIME, a);
    lineX(cx, y0, y0 + s, 3, 95); lineY(cy, x0, x0 + s, 3, 95);
    for (let i = -r; i <= r; i += 5) { dot(cx - 1, cy + i, LIME, 95); dot(cx + 1, cy + i, LIME, 95); dot(cx + i, cy - 1, LIME, 95); dot(cx + i, cy + 1, LIME, 95); }
    // the calibration band again, as a key down the two sides
    TARGETS.forEach((t, i) => { const kx = i < 3 ? M : w - M - 5, ky = y0 + Math.round(s * [0.2, 0.44, 0.68][i % 3]); if (x0 > 14) for (let y = 0; y < 7; y++) for (let x = 0; x < 5; x++) dot(kx + x, ky + y, t, x === 0 || y === 0 || x === 4 || y === 6 ? 255 : 120); });
    // (the trace is magnified twice, as a colourist does for a dark, muted picture; the targets keep their true places)
    trace(vector(px, PW, PH, s, 2), x0, y0, s, s, (x, y) => hueAt((x - r) / r, (r - y) / r));
    for (const t of TARGETS) { // each target a box in its own colour (the darkest one in the graticule's)
      const [tx, ty] = vectorCell(t[0], t[1], t[2], s), c = t[0] + t[1] + t[2] < 60 ? mix([0, 0, 0], LIME, 0.45) : t;
      const bx = Math.max(x0 + 3, Math.min(x0 + s - 4, x0 + tx)), by = Math.max(y0 + 3, Math.min(y0 + s - 4, y0 + ty));
      for (let i = -3; i <= 3; i++) { dot(bx + i, by - 3, c); dot(bx + i, by + 3, c); dot(bx - 3, by + i, c); dot(bx + 3, by + i, c); }
    }
    return;
  }
  for (let i = 0; i <= 4; i++) lineY(M + Math.round(((gh - 1) * i) / 4), M, w - M - 1, i % 4 ? 4 : 2, i % 4 ? 90 : 130);
  for (let i = 0; i <= 20; i++) { const y = M + Math.round(((gh - 1) * i) / 20); for (let k = 0; k < (i % 5 ? 2 : 4); k++) { dot(k, y, LIME, 110); dot(w - 1 - k, y, LIME, 110); } }
  if (mode === 'WFM') {
    trace(waveform(px, PW, PH, gw, gh), M, M, gw, gh, () => LIME);
    return;
  }
  const each = Math.floor((gw - 8) / 3), x1 = M + Math.floor((gw - each * 3 - 8) / 2);
  parade(px, PW, PH, each, gh).forEach((v, i) => {
    const x0 = x1 + i * (each + 4), c = rgb([C.pink, C.lime, C.blue][i]), ink = i === 2 ? mix(c, BONE, 0.22) : c; // (the house blue lifted: on black it is nearly unseen a pixel at a time)
    if (i) lineX(x0 - 3, M, M + gh - 1, 3, 90);
    trace(v, x0, M, each, gh, () => ink);
  });
}

interface Pics { w: number; h: number; modes: readonly Mode[]; of: HTMLCanvasElement[][] }
export function makePics(px: Px, w: number, h: number, modes: readonly Mode[]): Pics {
  const of = modes.map((m) => ([0, 1] as const).map((grain) => {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const g = c.getContext('2d')!, im = g.createImageData(w, h);
    paintMode(m, px, w, h, grain, im.data);
    g.putImageData(im, 0, 0);
    return c;
  }));
  return { w, h, modes, of };
}

/** One frame, t seconds since the first trace began. Returns the mode in view. */
export function drawScope(f: PixelFrame, P: Pics, t: number): Mode {
  const { g, L } = f, U = L.U, w = P.w, h = P.h;
  const turn = Math.floor(t / MODE_S), m = turn % P.modes.length, grain = (f.n >> 1) & 1;
  const s = step(t - turn * MODE_S), cut = f.still ? w : Math.min(w, Math.round(((s + 1) / SCAN) * w));
  if (cut < w && turn > 0) { // the trace before stands until the scan has passed it
    const was = P.of[(m + P.modes.length - 1) % P.modes.length][grain];
    g.drawImage(was, cut, 0, w - cut, h, L.ox + cut * U, L.oy, (w - cut) * U, h * U);
  }
  g.drawImage(P.of[m][grain], 0, 0, cut, h, L.ox, L.oy, cut * U, h * U);
  if (f.still) return P.modes[m];
  if (cut < w) { // the beam
    for (let y = 0; y < h; y += 2) sq(g, L, cut, y, 1, C.lime);
    for (let y = 1; y < h; y += 3) sq(g, L, cut - 2, y, 1, D.lime);
  } else { // at rest: a faint refresh goes across every two seconds
    const x = (s % 24) * (w / 24);
    for (let y = 0; y < h; y += 4) sq(g, L, x, y, 1, D.lime, 0.8);
  }
  return P.modes[m];
}

const idle = (f: () => void): void => { if ('requestIdleCallback' in window) window.requestIdleCallback(f, { timeout: 1200 }); else setTimeout(f, 200); };

/** The photo's pixels, cut as its frame cuts it (4:5, a little over the middle), or the stand-in's. */
async function readPhoto(): Promise<Px> {
  try {
    await loadLoopManifest();
    const url = aboutPortrait();
    if (!url) throw new Error('no portrait');
    const img = new Image();
    img.src = url;
    await img.decode();
    await new Promise<void>((go) => idle(go));
    const c = document.createElement('canvas');
    c.width = PW; c.height = PH;
    const g = c.getContext('2d', { willReadFrequently: true })!;
    const k = Math.max(PW / img.naturalWidth, PH / img.naturalHeight), iw = PW / k, ih = PH / k;
    g.drawImage(img, (img.naturalWidth - iw) / 2, (img.naturalHeight - ih) * 0.4, iw, ih, 0, 0, PW, PH);
    return g.getImageData(0, 0, PW, PH).data;
  } catch {
    return standIn(2025, PW, PH);
  }
}

export function mountScope(host: HTMLElement): { destroy(): void } {
  const word = document.getElementById(ABOUT_ART_HOSTS.scopeMode);
  let px: Px | null = null, pics: Pics | null = null, from = -1, shown: Mode | '' = '', dead = false, ask = 0;
  const make = (): void => {
    const L = stage.L;
    if (dead || !px || !L) return;
    const modes = modesFor(L.vw, L.vh);
    if (!pics || pics.w !== L.aw || pics.h !== L.ah || pics.modes.length !== modes.length) pics = makePics(px, L.aw, L.ah, modes);
    stage.redraw();
  };
  const stage = mountPixelStage(host, {
    spec(w, h) {
      if (!ask && !dead) ask = requestAnimationFrame(() => { ask = 0; make(); }); // (a new size: its pictures are made in the next frame)
      return gridFor(w, h, deviceScale(), 2, 'contain');
    },
    draw(f) {
      if (!pics || pics.w !== f.L.aw || pics.h !== f.L.ah) return;
      if (from < 0 && !f.still) from = f.t; // (the first trace scans in when there is one, not while the photo loads)
      const mode = drawScope(f, pics, f.still ? 0 : f.t - from);
      if (word && mode !== shown) { shown = mode; word.textContent = mode; }
    },
  });
  void readPhoto().then((p) => { px = p; make(); });
  return { destroy() { dead = true; cancelAnimationFrame(ask); stage.destroy(); } };
}
