import type { Project } from '../lib/content';
import { aspectRatio, projectAssetUrl } from '../lib/content';
import { ditherImageToCanvas } from '../lib/dither';
import { finePointer } from '../lib/env';
import { mulberry32 } from '../lib/rng';
import { inTurn } from '../lib/turns';
import { CARD_W, cardSize } from './constants';

export interface PosterResult {
  canvas: HTMLCanvasElement;
  /** true when this is the generated fallback, not the real poster — the
   *  tile keeps retrying degraded posters on wake (see ProjectTile.healMedia) */
  degraded: boolean;
}

/** Deterministic per-slug treatment. A third of the floor stays hard 1-bit
 *  duotone; the rest keeps progressively more of the original image, so the
 *  carpet has rhythm instead of one uniform texture. Featured larges always
 *  read photographic — the richest material sits at the centre. */
export function posterMix(p: Project): number {
  if (p.tileSize === 'large') return 0.72;
  let h = 0;
  for (let i = 0; i < p.slug.length; i++) h = (h * 31 + p.slug.charCodeAt(i)) >>> 0;
  return [0, 0, 0.5, 0.72][h % 4];
}

/** The dithered poster's width. 640: a 400pt card at ~1.6x, so the Bayer pattern stays a fine screen instead of
 *  upscaling into a visible mosaic. Every landscape card keeps its 640; a portrait card's poster scales with its tall
 *  card (413 for 9:16's 258, 586 for 4:5's 366), the same 1.6 poster pixels per card unit. */
export function posterWidthFor(p: Pick<Project, 'aspect'>): number {
  const ratio = aspectRatio(p.aspect);
  return ratio < 1 ? Math.round((640 * cardSize(ratio, true).cw) / CARD_W) : 640;
}

/** THE POSTERS ALREADY DITHERED, for as long as the page lives: a chapter flip builds its floor anew, and every build
 *  dithered every film again on the main thread. A computer only: a poster is about 0.9 MB, and a touch screen's floor
 *  gives its posters back at each flip (tile.ts destroyPoster) to keep its memory. */
const dithered = new Map<string, HTMLCanvasElement>();
/** ...and those on their way there: a floor that asks for the one the resting page is making gets that one. */
const making = new Map<string, Promise<HTMLCanvasElement>>();

/** The film's poster, dithered in a turn of its own (lib/turns.ts): a chapter's in one piece stopped a slow laptop's page
 *  for half a second. */
async function dither(p: Project): Promise<HTMLCanvasElement> {
  const img = await loadImage(posterUrl(p));
  return inTurn(() => ditherImageToCanvas(img, img.naturalWidth, img.naturalHeight, posterWidthFor(p), '#060606', p.accent, posterMix(p)));
}
const posterUrl = (p: Project): string => projectAssetUrl(p.slug, 'poster.jpg');

/** The canvas kept for this film, made now if there is none. One that fails is not kept: the next to ask tries again. */
function kept(p: Project): Promise<HTMLCanvasElement> {
  const key = `${p.slug}|${posterWidthFor(p)}|${p.accent}|${posterMix(p)}`;
  const have = dithered.get(key);
  if (have) return Promise.resolve(have);
  let made = making.get(key);
  if (!made) {
    made = dither(p).then((c) => { dithered.set(key, c); return c; }).finally(() => making.delete(key));
    making.set(key, made);
  }
  return made;
}

/** A floor gets a copy, never the kept canvas: Pixi keeps ONE texture per canvas (tests/poster-texture.test.ts), so two
 *  floors on the same canvas would share it, and the first one torn down would take the other's poster with it. */
function copyOf(from: HTMLCanvasElement): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = from.width;
  c.height = from.height;
  c.getContext('2d', { willReadFrequently: true })!.drawImage(from, 0, 0); // (on the CPU, as the dither's own canvas)
  return c;
}

export async function loadPosterCanvas(p: Project): Promise<PosterResult> {
  try {
    if (!finePointer()) return { canvas: await dither(p), degraded: false };
    const have = await kept(p);
    return { canvas: await inTurn(() => copyOf(have)), degraded: false };
  } catch {
    console.warn(`[revachol] missing media: ${posterUrl(p)} — using generated fallback poster`);
    return { canvas: fallbackPoster(p), degraded: true };
  }
}

/** The page rests once no hand has stirred it for this long, ms. */
const REST_MS = 600;
const HAND = ['pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'wheel', 'keydown'] as const;
const soon: Project[] = [];
let readying = false;

/** THE POSTERS OF THE TABS NOT YET OPENED, dithered while the page rests, so that their floors find them ready. A computer
 *  only, as above. One film at a time, in the browser's idle time; none under a hand (a poster takes a slow laptop
 *  a frame or two, which a drag would show), none while the page is hidden. */
export function readyPosters(films: Project[]): void {
  if (!finePointer()) return;
  soon.push(...films);
  if (!readying) void readyInTurn();
}

async function readyInTurn(): Promise<void> {
  readying = true;
  let held = false, stirred = -Infinity;
  const stir = (e: Event): void => { held = (e as MouseEvent).buttons > 0; stirred = performance.now(); };
  for (const name of HAND) window.addEventListener(name, stir, { capture: true, passive: true });
  while (soon.length) {
    if (document.hidden) { await shown(); continue; }
    await idle();
    if (document.hidden) continue;
    if (held || performance.now() - stirred < REST_MS) { await new Promise((go) => setTimeout(go, REST_MS)); continue; }
    await kept(soon.shift()!).catch(() => { /* (its own floor asks again, and says so) */ });
  }
  for (const name of HAND) window.removeEventListener(name, stir, { capture: true });
  readying = false;
}
const shown = (): Promise<void> => new Promise((go) => document.addEventListener('visibilitychange', () => go(), { once: true }));
const idle = (): Promise<void> => new Promise((go) => {
  if ('requestIdleCallback' in window) window.requestIdleCallback(() => go());
  else setTimeout(go, 200);
});

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((res, rej) => {
    const im = new Image();
    im.onload = () => res(im);
    im.onerror = rej;
    im.src = url;
  });
}

/** The generated fallback's size: a landscape film's 240 x 135, a vertical film's 240 high in its own shape, like its
 *  pane (135 for 9:16, 192 for 4:5: owner 2026-12-17, "A: 4:5 whole"). */
export function fallbackSize(p: Pick<Project, 'aspect'>): { w: number; h: number } {
  const ratio = aspectRatio(p.aspect);
  return ratio < 1 ? { w: Math.round(240 * ratio), h: 240 } : { w: 240, h: 135 };
}

function fallbackPoster(p: Project): HTMLCanvasElement {
  // a vertical film's fallback stands portrait, like its pane
  const { w, h } = fallbackSize(p);
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#0A0A12';
  ctx.fillRect(0, 0, w, h);
  const rand = mulberry32(p.slug.length * 7919);
  ctx.fillStyle = p.accent;
  for (let i = 0; i < 260; i++) {
    ctx.fillRect(Math.floor(rand() * w), Math.floor(rand() * h), 2, 2);
  }
  return c;
}
