import { dataUrlBytes } from '../lib/data-url';
import { reducedMotion } from '../lib/env';
import { grainIntervalFor, quality } from '../lib/quality';

const TILE = 96;
const FRAMES = 4;

/** One 1:1 noise tile. Values centre on 128 so that under `mix-blend-mode:
 *  overlay` a mid-grey texel is a no-op — and, more importantly, overlay over a
 *  black base stays black whatever the blend value. The grain therefore lives
 *  only on the posters and the colour fields and disappears completely on the
 *  void, instead of crawling across it as a stretched grey mosaic. */
function noiseTile(spread: number): string {
  const c = document.createElement('canvas');
  // bake at device resolution: CSS pins background-size to TILE px, so a
  // TILE×dpr source maps 1:1 to device pixels on any panel — at DPR 2 the
  // texels stay single device pixels instead of upscaling into 2×2 blocks
  const px = Math.round(TILE * (window.devicePixelRatio || 1));
  c.width = c.height = px;
  const ctx = c.getContext('2d')!;
  const img = ctx.createImageData(px, px);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const v = (128 + (Math.random() * 2 - 1) * spread) | 0;
    d[i] = d[i + 1] = d[i + 2] = v;
    d[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  return c.toDataURL('image/png');
}

export function mountAtmosphere(): void {
  // NO GRAIN AND NO SCAN LINES ON WORK (owner, 2026-12-19, after the film pages' top section went clean: "remove all
  // the grain and CRT effects from the primary work section too"): the page makes neither layer, so nothing re-deals
  // there either. The film wall, THE LIST and the phone's strip are all this page.
  if (document.body.classList.contains('page-work')) return;
  const grain = document.createElement('div');
  grain.id = 'grain';

  // Pre-bake a short loop instead of regenerating ImageData every tick: the
  // texture never scales, so a frame costs one background swap. Each frame is
  // named by a short blob: URL, the same PNG behind it (owner, 2026-11-25: "I am
  // using phone. The performance when scrolling the Work section is super
  // laggy"): as data: URLs, about 100 KB of text were parsed at every re-deal,
  // some 3 ms a time on a slowed phone profile (measured).
  // A frame keeps its data: URL until its blob: URL has loaded, so no re-deal
  // ever waits on a load (and the first frame stands at once, as before).
  const frames = Array.from({ length: FRAMES }, () => noiseTile(60));
  frames.forEach((data, i) => {
    const { type, bytes } = dataUrlBytes(data);
    if (!bytes.length) return;
    try {
      const url = URL.createObjectURL(new Blob([bytes], { type }));
      const im = new Image();
      im.onload = () => { frames[i] = url; };
      im.src = url;
    } catch { /* the data: URL stays */ }
  });
  let f = 0;
  const apply = () => {
    grain.style.backgroundImage = `url(${frames[f]})`;
    grain.style.backgroundPosition = `${(Math.random() * TILE) | 0}px ${(Math.random() * TILE) | 0}px`;
  };
  apply();

  const scan = document.createElement('div');
  scan.className = 'scan-layer';
  document.body.append(grain, scan);

  // THE RE-DEAL BY TIER (lib/quality.ts): every 90 ms at FULL, 180 at BALANCED; at LITE the layer is hidden by the
  // stylesheet (.rvl-lite #grain) and nothing re-deals — a full-viewport blend layer repainted eleven times a second
  // is a cost a weak machine can feel. Calm mode holds one frame at any tier. Re-tuned live when the tier changes.
  let timer = 0;
  const tune = () => {
    if (timer) { clearInterval(timer); timer = 0; }
    const ms = grainIntervalFor(quality.tier());
    if (reducedMotion() || ms === 0) return;
    timer = window.setInterval(() => {
      if (document.hidden) return;
      f = (f + 1) % FRAMES;
      apply();
    }, ms);
  };
  tune();
  quality.on(tune);
}
