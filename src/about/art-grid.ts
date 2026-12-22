/** How many art pixels a picture of ABOUT's has, for a host and a wanted size of one art px (CSS px): one art px is a
 *  whole number of device px, and the picture is as large as the host allows at that size, so nothing of the host is
 *  left empty (`contain`) or stretched (`cover`). The device's ratio is capped as the stage caps it. */
import { posterZoom } from '../lib/poster-lock';
import { quality } from '../lib/quality';
import type { PixelSpec } from '../lib/pixel-stage';

/** Pure: `scale` is device px a CSS px of the page (the poster lock's zoom times the pixel ratio). */
export function gridFor(cssW: number, cssH: number, scale: number, artCss: number, fit: 'contain' | 'cover'): PixelSpec {
  const U = Math.max(1, Math.round(artCss * scale));
  const n = (css: number): number => { const d = Math.round(css * scale) / U; return Math.max(1, fit === 'cover' ? Math.ceil(d) : Math.floor(d)); };
  return { w: n(cssW), h: n(cssH) };
}

/** Device px a CSS px, now. */
export const deviceScale = (): number => posterZoom() * Math.min(window.devicePixelRatio || 1, quality.tier() === 0 ? 1.5 : 2);
