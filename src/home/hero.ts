// PixiJS without eval, before any renderer starts: the site's Content-Security-Policy allows none (src/lib/csp.ts)
import 'pixi.js/unsafe-eval';
import { Application, Assets, Container, DisplacementFilter, Sprite, Texture } from 'pixi.js';
import { GlitchFilter, RGBSplitFilter } from 'pixi-filters';
import { imageLoopsWork, isRefusal, loopsAsImages, noteImageLoops, noteRefusal, onRefusal } from '../lib/autoplay';
import { homeLoopFiles, homeLoopUrl, loadLoopManifest } from '../lib/content';
import { ditherImageToCanvas } from '../lib/dither';
import { dprCap, reducedMotion } from '../lib/env';
import { maxFpsFor, quality, tickFps, type Tier } from '../lib/quality';
import { videoTexture } from '../lib/video-texture';
import { takeVideo } from '../shell/preload';
import { CLIP_MS, coverScale, loopCandidates, nextClip } from './loops';

/** The homepage hero. Two materials, one contract:
 *  - REEL: up to 8 short clips at /content/home/loop-N.(mp4|webm|gif) play
 *    full-bleed, one at a time, each holding for CLIP_MS before a datamosh
 *    cut to the next — endless. The page accent re-samples from every clip.
 *  - IMAGE: /content/home/hero.(jpg|jpeg|png|webp) is the first-paint poster
 *    and the fallback when no loops exist.
 *  Everything derives from whatever files are present at runtime — swap the
 *  media, the page adapts; no code or JSON edit. Missing both degrades to
 *  the void.
 *
 *  Register (after the Marceau pass): the reel IS the motion. The cursor gets
 *  a quiet answer — a soft chromatic lean and a slow displacement field that
 *  drifts after the pointer — and the glitch language lands as punctuation:
 *  the 3s cuts, rare ambient bursts, and clicks. No velocity shredder. */


export interface HeroInfo { accent: string; src: string }

let burstNow: () => void = () => {};
/** Fire one datamosh burst on demand (page binds this to background clicks).
 *  No-op until the full-motion hero is mounted; no-op forever in calm mode. */
export function triggerBurst(): void {
  burstNow();
}

/** Average a frame and push it toward a usable accent: the page literally
 *  takes its color from whatever media the owner drops in. */
function accentFromSource(src: CanvasImageSource): string {
  const c = document.createElement('canvas');
  c.width = c.height = 16;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  if (!ctx) return '#C8FF00';
  try {
    ctx.drawImage(src, 0, 0, 16, 16);
  } catch {
    return '#C8FF00';
  }
  const d = ctx.getImageData(0, 0, 16, 16).data;
  let r = 0, g = 0, b = 0;
  for (let i = 0; i < d.length; i += 4) { r += d[i]; g += d[i + 1]; b += d[i + 2]; }
  const n = d.length / 4;
  r /= n; g /= n; b /= n;
  const mx = Math.max(r, g, b) / 255, mn = Math.min(r, g, b) / 255;
  const l = (mx + mn) / 2;
  const dlt = mx - mn;
  let h = 0;
  const s = dlt === 0 ? 0 : dlt / (1 - Math.abs(2 * l - 1));
  if (dlt > 0) {
    if (mx === r / 255) h = (((g - b) / 255 / dlt) % 6) * 60;
    else if (mx === g / 255) h = (((b - r) / 255) / dlt + 2) * 60;
    else h = (((r - g) / 255) / dlt + 4) * 60;
    if (h < 0) h += 360;
  }
  const S = Math.min(1, s * 1.7 + 0.18);
  const L = Math.min(0.74, Math.max(0.58, l + 0.18));
  return `hsl(${Math.round(h)} ${Math.round(S * 100)}% ${Math.round(L * 100)}%)`;
}

/** Set the page accent (--accent is a registered property, so consumers tween)
 *  and tell the page chrome so live readouts can follow. */
function setAccent(accent: string): void {
  document.documentElement.style.setProperty('--accent', accent);
  window.dispatchEvent(new CustomEvent('rvl:accent', { detail: accent }));
}

/** A file exists iff HEAD succeeds with a non-HTML body (dev servers answer
 *  unknown paths with the SPA page). */
async function probe(url: string): Promise<boolean> {
  try {
    const r = await fetch(url, { method: 'HEAD' });
    return r.ok && !(r.headers.get('content-type') ?? '').includes('text/html');
  } catch {
    return false;
  }
}

interface Clip {
  url: string;
  sprite: Sprite;
  width: number;
  height: number;
  play(): void;
  pause(): void;
  /** Seek back to the first frame — a free jump to the file's first keyframe.
   *  Resuming a paused clip mid-GOP instead makes the decoder hold (duplicate)
   *  frames while it grinds forward from the previous keyframe. */
  rewind(): void;
  /** A same-origin frame source for accent sampling; null when only a WebGL
   *  read-back can see the pixels (gif). */
  sample(): CanvasImageSource | null;
}

/** A play() that a battery saver refuses (iOS Low Power Mode) says so: the reel turns to images (lib/autoplay.ts). */
const playOrNote = (v: HTMLVideoElement): void => {
  void v.play().catch((e) => { if (isRefusal(e)) noteRefusal(); /* (else: stays on its frame; a touch retries) */ });
};

function loadVideoClip(url: string, autostart: boolean, eager = true, probe = false): Promise<Clip | null> {
  return new Promise((resolve) => {
    // (the boot's preload may have started this clip already: shell/preload.ts. It is adopted as it stands; the
    // preload's play() already asked the battery saver, so an adopted clip is not probed again)
    const adopted = takeVideo(url);
    const v = adopted ?? document.createElement('video');
    v.muted = true;
    v.loop = true;
    v.playsInline = true;
    // eager clips buffer ahead (the one about to play); the rest fetch only
    // metadata now and stream when their window comes — seven loops fully
    // downloading in parallel was the blank-screen bandwidth stampede
    v.preload = eager ? 'auto' : 'metadata';
    // the attributes, not just the properties: the strictest mobile engines gate
    // inline muted autoplay on these being present before the first load
    v.setAttribute('muted', '');
    v.setAttribute('playsinline', '');
    const bail = setTimeout(() => { v.src = ''; v.load(); resolve(null); }, 10000);
    v.addEventListener('error', () => { clearTimeout(bail); resolve(null); }, { once: true });
    if (v.error) { clearTimeout(bail); resolve(null); return; } // (the preload met it before this listener was here)
    // Resolve at loadedmetadata, not canplay: mobile engines (iOS above all) never
    // buffer a paused video to canplay-readiness no matter what preload says — the
    // old canplay wait meant every clip hit the bail on phones and the reel never
    // mounted. Metadata is the one milestone every engine reaches, sizes included;
    // the play() kick right here is what actually starts the bytes flowing (same
    // reason the works tiles always played: they play() immediately).
    const onMeta = () => {
      clearTimeout(bail);
      const sprite = new Sprite(videoTexture(v));
      sprite.anchor.set(0.5);
      if (autostart) playOrNote(v);
      else v.pause();
      resolve({
        url,
        sprite,
        width: v.videoWidth,
        height: v.videoHeight,
        play: () => playOrNote(v),
        pause: () => v.pause(),
        rewind: () => { try { v.currentTime = 0; } catch { /* not seekable yet */ } },
        sample: () => v,
      });
    };
    if (v.readyState >= 1) onMeta();
    else v.addEventListener('loadedmetadata', onMeta, { once: true });
    if (v.getAttribute('src') !== url) v.src = url;
    // the first clip asks to play at once: a battery saver's refusal is then known before any metadata arrives (its
    // metadata may never come without a play); played early, it is paused at metadata and taken up by the reel
    if (probe && !adopted) playOrNote(v);
  });
}

async function loadGifClip(url: string, autostart: boolean): Promise<Clip | null> {
  try {
    // the import's side effect registers the gif loader with Assets
    const { GifSprite } = await import('pixi.js/gif');
    const source = await Assets.load(url);
    const sprite = new GifSprite({ source, loop: true, autoPlay: autostart });
    sprite.anchor.set(0.5);
    return {
      url,
      sprite,
      width: sprite.texture.width,
      height: sprite.texture.height,
      play: () => sprite.play(),
      pause: () => sprite.stop(),
      rewind: () => { try { sprite.currentFrame = 0; } catch { /* stays where it is */ } },
      sample: () => null,
    };
  } catch {
    return null;
  }
}

interface FoundLoop { url: string; ext: string }

/** Baked letterbox/pillarbox bars in a dropped loop: find the active picture
 *  by scanning a decoded frame's margins — the site trims them on its own, so
 *  the owner drops files exactly as they are.
 *  'clean' = confidently no bars; 'dark' = the frame is too dark to judge
 *  (a fade-in or night shot — try again on a later frame). */
type CropVerdict = { x: number; y: number; w: number; h: number } | 'clean' | 'dark';

function detectActiveRegion(v: HTMLVideoElement): CropVerdict {
  return detectRegion(v, v.videoWidth, v.videoHeight);
}

/** The same scan over any picture `vw` × `vh` — a video's frame, or the frame an image stands on. */
function detectRegion(v: CanvasImageSource, vw: number, vh: number): CropVerdict {
  if (!vw || !vh) return 'dark';
  const W = 96;
  const H = Math.max(6, Math.round((W * vh) / vw));
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  if (!ctx) return 'clean';
  try { ctx.drawImage(v, 0, 0, W, H); } catch { return 'dark'; }
  const d = ctx.getImageData(0, 0, W, H).data;
  const dark = (i: number) => 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2] < 24;
  const rowBar = (y: number) => { let n = 0; for (let x = 0; x < W; x++) if (dark((y * W + x) * 4)) n++; return n / W >= 0.97; };
  const colBar = (x: number) => { let n = 0; for (let y = 0; y < H; y++) if (dark((y * W + x) * 4)) n++; return n / H >= 0.97; };
  let top = 0; while (top < H / 3 && rowBar(top)) top++;
  let bot = 0; while (bot < H / 3 && rowBar(H - 1 - bot)) bot++;
  let left = 0; while (left < W / 3 && colBar(left)) left++;
  let right = 0; while (right < W / 3 && colBar(W - 1 - right)) right++;
  const sx = vw / W;
  const sy = vh / H;
  const x = Math.round(left * sx);
  const y = Math.round(top * sy);
  const w = vw - x - Math.round(right * sx);
  const h = vh - y - Math.round(bot * sy);
  if (w >= vw - 2 && h >= vh - 2) return 'clean'; // nothing worth trimming
  if (w < vw * 0.5 || h < vh * 0.5) return 'dark'; // a dark SHOT is not a bar
  return { x, y, w, h };
}

/** Crop verdicts persist per file (name + dims + duration), so on every visit
 *  after the first the trim applies BEFORE the clip is ever shown — the bars
 *  must never visibly snap away in front of the visitor. */
function cropCacheKey(url: string, v: HTMLVideoElement): string {
  return `rvl-crop:${url.split('/').pop()}:${v.videoWidth}x${v.videoHeight}:${Math.round((v.duration || 0) * 10)}`;
}
function readCropCache(key: string): { x: number; y: number; w: number; h: number } | 'clean' | null {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    if (raw === 'clean') return 'clean';
    const p = JSON.parse(raw) as { x: number; y: number; w: number; h: number };
    return typeof p.w === 'number' && p.w > 0 ? p : null;
  } catch { return null; }
}
function writeCropCache(key: string, verdict: CropVerdict): void {
  if (verdict === 'dark') return; // undecided — never persist
  try { localStorage.setItem(key, verdict === 'clean' ? 'clean' : JSON.stringify(verdict)); } catch { /* private mode */ }
}

/** Which loops did the owner drop? HEAD probes only — cheap and fast. */
async function discoverLoops(): Promise<FoundLoop[]> {
  // the manifest names every reel file outright — one small fetch (usually
  // already preloaded from the page head) instead of ~20 HEAD round-trips
  await loadLoopManifest();
  const listed = homeLoopFiles();
  if (listed) {
    return listed.map((f) => ({
      url: homeLoopUrl(f),
      ext: (f.split('.').pop() ?? 'mp4').toLowerCase(),
    }));
  }
  const found = await Promise.all(
    loopCandidates().map(async (slot) => {
      for (const c of slot) if (await probe(c.url)) return c;
      return null;
    }),
  );
  return found.filter((c): c is FoundLoop & { slot: number } => c !== null);
}

/** Load the discovered loops into renderable clips, in slot order. */
async function loadFound(found: FoundLoop[], autostart: boolean): Promise<Clip[]> {
  const clips = await Promise.all(
    found.map((c) => (c.ext === 'gif' ? loadGifClip(c.url, autostart) : loadVideoClip(c.url, autostart))),
  );
  return clips.filter((c): c is Clip => c !== null);
}

export async function mountHero(host: HTMLElement): Promise<HeroInfo | null> {
  // hero images are retired by owner decree: the homepage is loops only —
  // no poster probes, no fallback stills. The reel's first clip is the
  // first paint.
  const img: HTMLImageElement | null = null;
  const imgSrc = '';

  // discovery races Pixi's own boot — by the time the renderer exists the
  // manifest answer (and often the first clip's bytes) are already in flight
  const loopsPromise = discoverLoops();

  let accent = '#C8FF00';

  const app = new Application();
  await app.init({
    backgroundAlpha: 0,
    antialias: true,
    resolution: dprCap(),
    autoDensity: true,
    resizeTo: host,
  });
  host.append(app.canvas);
  (window as unknown as { rvlHero: Application }).rvlHero = app; // debug handle for verification
  // THE TIER (lib/quality.ts): the canvas opened at the tier's resolution (dprCap above); the ticker takes the tier's
  // cap; both follow a change live — a machine that measures slow mid-visit gets its frame back without a reload
  app.ticker.maxFPS = tickFps(maxFpsFor(quality.tier()));
  quality.on((t) => {
    app.renderer.resize(app.screen.width, app.screen.height, dprCap());
    app.ticker.maxFPS = tickFps(maxFpsFor(t));
  });

  // one root carries the material (image, then reel) and the filter chain
  const root = new Container();
  app.stage.addChild(root);

  const fits: (() => void)[] = [];
  const refit = () => fits.forEach((f) => f());
  app.renderer.on('resize', refit);
  const fitSprite = (sprite: Sprite, mw: number, mh: number) => {
    const f = () => {
      sprite.scale.set(coverScale(mw, mh, app.screen.width, app.screen.height));
      sprite.position.set(app.screen.width / 2, app.screen.height / 2);
    };
    f();
    fits.push(f);
  };

  let imageSprite: Sprite | null = null;
  if (img) {
    const tex = await Assets.load<Texture>(imgSrc);
    imageSprite = new Sprite(tex);
    imageSprite.anchor.set(0.5);
    fitSprite(imageSprite, tex.width, tex.height);
    root.addChild(imageSprite);
  }

  const calm = reducedMotion();
  const rgb = new RGBSplitFilter({ red: { x: 1.5, y: 0 }, green: { x: 0, y: 0 }, blue: { x: -1.5, y: 0 } });

  if (calm) {
    // calm mode: one still frame, one quiet static chromatic fringe — the
    // image if present, else the first frame of the first loop
    root.filters = [rgb];
    if (img) {
      revealVeil(host, img, accent);
      return { accent, src: imgSrc };
    }
    const found = await loopsPromise;
    const first = found.length > 0 ? (await loadFound([found[0]], false))[0] : undefined;
    if (!first) {
      console.warn('[revachol] missing media: /content/home/{loop-N.*|hero.*} — homepage stays on the void');
      return null;
    }
    fitSprite(first.sprite, first.width, first.height);
    root.addChild(first.sprite);
    const frame = first.sample();
    if (frame) accent = accentFromSource(frame);
    setAccent(accent);
    return { accent, src: first.url };
  }

  const glitch = new GlitchFilter({ slices: 10, offset: 0 });

  // the lens: a noise displacement field that DRIFTS after the pointer —
  // a slow lean, not a shredder
  const noise = document.createElement('canvas');
  noise.width = noise.height = 256;
  const nctx = noise.getContext('2d')!;
  const nimg = nctx.createImageData(256, 256);
  for (let i = 0; i < nimg.data.length; i += 4) {
    nimg.data[i] = (Math.random() * 255) | 0;
    nimg.data[i + 1] = (Math.random() * 255) | 0;
    nimg.data[i + 2] = 128;
    nimg.data[i + 3] = 255;
  }
  nctx.putImageData(nimg, 0, 0);
  const dispSprite = new Sprite(Texture.from(noise));
  dispSprite.anchor.set(0.5);
  dispSprite.scale.set(3);
  dispSprite.renderable = false; // sampled by the filter, never drawn
  dispSprite.position.set(app.screen.width / 2, app.screen.height / 2);
  app.stage.addChild(dispSprite);
  const disp = new DisplacementFilter({ sprite: dispSprite, scale: 3 });

  // THE CHAIN BY TIER (lib/quality.ts; measured on a software GPU, 2026-09-28: the three full-screen passes were the
  // homepage's whole cost — 20 fps with them, 36 without): FULL = split + lens + glitch; BALANCED drops the lens;
  // LITE keeps only the glitch, and only while a burst runs — a disabled filter costs no pass (Pixi skips it), so
  // the reel's cuts still tear and the frames between them are raw video
  let liteChain = false;
  const applyChain = (t: Tier) => {
    liteChain = t === 0;
    root.filters = t === 2 ? [rgb, disp, glitch] : t === 1 ? [rgb, glitch] : [glitch];
    glitch.enabled = !liteChain;
  };
  applyChain(quality.tier());
  quality.on(applyChain);

  // ---- the reel ----
  let clips: Clip[] = [];
  let active = 0;
  let clipClock = 0;
  let accentGen = 0;

  const sampleClipAccent = (clip: Clip) => {
    const gen = ++accentGen;
    // sample after the cut's burst settles so the glitch never tints the page
    setTimeout(() => {
      if (gen !== accentGen) return;
      const frame = clip.sample();
      if (frame) {
        setAccent(accentFromSource(frame));
        return;
      }
      try {
        const c = app.renderer.extract.canvas({
          target: clip.sprite,
          resolution: 24 / Math.max(clip.width, 1),
        });
        setAccent(accentFromSource(c as HTMLCanvasElement));
      } catch { /* keep the current accent */ }
    }, 360);
  };

  let pendingSwap = false;
  let swapIn = 0;
  const beginCut = () => {
    burstLeft = Math.max(burstLeft, 150 + Math.random() * 70);
    pendingSwap = true;
    swapIn = 80; // the switch lands mid-tear, like a hard film cut
  };
  const clipReady = (c: Clip) => {
    const el = c.sample();
    return !(el instanceof HTMLVideoElement) || el.readyState >= 2;
  };
  /** Run `fn` once the clip has PRESENTED a frame (requestVideoFrameCallback) — a sprite drawn before its video holds
   *  a frame uploads nothing and painted black for good until lib/video-texture.ts caught it (owner, 2026-09-28:
   *  "blackout loops"); now the switch itself waits for the frame, so no black lands on screen. At once for a gif or
   *  a browser without the callback; a deadline keeps a stalled clip from holding the reel. */
  const onFrame = (c: Clip | undefined, fn: () => void, maxMs = 600) => {
    const el = c?.sample();
    const rvfc = (el as { requestVideoFrameCallback?: (cb: () => void) => number } | null | undefined)?.requestVideoFrameCallback;
    if (!(el instanceof HTMLVideoElement) || typeof rvfc !== 'function') { fn(); return; }
    let done = false;
    const once = () => { if (done) return; done = true; fn(); };
    rvfc.call(el, once);
    window.setTimeout(once, maxMs);
  };
  const warm = (c: Clip | undefined) => {
    const el = c?.sample();
    if (!(el instanceof HTMLVideoElement)) return;
    if (el.preload !== 'auto') el.preload = 'auto';
    // phones ignore preload upgrades outright: a metadata clip never reaches
    // readyState 2 without actually PLAYING, so the ready-gate held one loop
    // forever on mobile. A muted off-screen play() is the one lever every
    // engine obeys — and it pauses itself the moment frames exist (the
    // decoded frames stay; doSwap rewinds to 0 anyway).
    if (el.readyState >= 2 || !el.paused) return;
    el.addEventListener(
      'loadeddata',
      () => { if (clips[active]?.sample() !== el) el.pause(); },
      { once: true },
    );
    void el.play().catch(() => { /* a later turn or gesture retries */ });
  };
  const doSwap = () => {
    // never cut to a frameless clip: metadata-preload arrivals may not have
    // decoded anything yet, and a frameless VideoSource paints PURE BLACK
    // for its whole window. Hop to the next clip holding a frame; if nobody
    // is ready, keep the current one for another window while they buffer.
    let next = nextClip(active, clips.length);
    let hops = 0;
    while (hops < clips.length && !clipReady(clips[next])) {
      warm(clips[next]);
      next = nextClip(next, clips.length);
      hops++;
    }
    if (next === active || hops >= clips.length) { clipClock = 0; return; }
    const prev = clips[active];
    active = next;
    const cur = clips[active];
    // settle the incoming clip's bar-trim NOW, while it is still off screen —
    // the ready-gate above guarantees a decoded frame to judge. A clip that
    // opens dark gets one mid-window retry (during darkness — invisible).
    ensureCropped(cur);
    window.setTimeout(() => ensureCropped(cur), 450);
    // every window replays its loop from the top — the first rotation was
    // clean because every clip began at 0; later rotations resumed mid-GOP
    // and opened on decoder-held duplicate frames
    cur.rewind();
    cur.play();
    // the cut lands when the incoming clip has presented a frame after its rewind (a seek empties the frame for a
    // moment; a sprite drawn in that moment used to stay black — see onFrame); the outgoing clip holds until then
    onFrame(cur, () => {
      prev.sprite.visible = false;
      prev.pause();
      cur.sprite.visible = true;
    });
    warm(clips[nextClip(active, clips.length)]); // buffer the next window ahead
    clipClock = 0;
    sampleClipAccent(cur);
  };

  const mountReel = (loaded: Clip[]) => {
    clips = loaded;
    clips.forEach((c, i) => {
      fitSprite(c.sprite, c.width, c.height);
      c.sprite.visible = false; // (the first clip shows once it has presented a frame: onFrame below)
      if (i === 0) c.play(); else c.pause();
      root.addChild(c.sprite);
    });
    // the opening clip resolves at loadedmetadata, frameless: drawn then, its texture uploaded nothing and stayed
    // black (owner, 2026-09-28) — it comes on with its first presented frame
    onFrame(clips[0], () => { clips[0].sprite.visible = true; }, 1500);
    if (imageSprite) {
      // the poster hands over to the reel inside a tear — but only once the first
      // clip has a real decoded frame to show. Clips resolve at loadedmetadata now,
      // which is frameless; on a slow cell connection the old fixed 90ms handoff
      // would flash black between poster and first frame.
      burstLeft = Math.max(burstLeft, 200);
      const poster = imageSprite;
      imageSprite = null;
      onFrame(clips[0], () => setTimeout(() => { poster.visible = false; }, 90), 1500);
    }
    sampleClipAccent(clips[0]);
    (window as unknown as { rvlReel: unknown }).rvlReel = {
      // live: clips keep attaching after the first mounts (progressive reel)
      get count() { return clips.length; },
      active: () => active,
      cut: beginCut,
      // texture frames per clip — a cropped loop shows y>0 / reduced height
      frames: () => clips.map((c) => {
        const f = c.sprite.texture.frame;
        return `${c.url.split('/').pop()}: ${f.x},${f.y} ${f.width}x${f.height}`;
      }),
    };
  };

  // veil the poster BEFORE the loop-discovery round-trips — the raw photo
  // must never sit unveiled while probes run (it read as a bright flash)
  if (img) revealVeil(host, img, accent);

  const foundLoops = await loopsPromise;
  if (!img && foundLoops.length === 0) {
    console.warn('[revachol] missing media: /content/home/{loop-N.*|hero.*} — homepage stays on the void');
    app.destroy(true);
    return null;
  }
  // progressive: the FIRST clip to reach metadata starts the reel — the old
  // Promise.all barrier held the whole page black until the slowest of seven
  // loops answered. Later arrivals slot into the rotation live.
  // any clip may carry baked bars — but the trim must NEVER visibly snap in
  // front of the visitor. Verdicts are cached per file, so refreshes apply
  // the crop before anything shows; fresh detections run pre-visibility
  // (doSwap's ready-gate guarantees a decoded frame at that moment).
  const cropSettled = new WeakSet<Clip>();
  const applyCrop = (c: Clip, r: { x: number; y: number; w: number; h: number }) => {
    const tex = c.sprite.texture;
    tex.frame.x = r.x;
    tex.frame.y = r.y;
    tex.frame.width = r.w;
    tex.frame.height = r.h;
    tex.updateUvs();
    c.width = r.w;
    c.height = r.h;
    fitSprite(c.sprite, r.w, r.h);
  };
  const ensureCropped = (c: Clip) => {
    if (cropSettled.has(c)) return;
    const el = c.sample();
    if (!(el instanceof HTMLVideoElement)) { cropSettled.add(c); return; }
    const key = cropCacheKey(c.url, el);
    const cached = readCropCache(key);
    if (cached) {
      if (cached !== 'clean') applyCrop(c, cached);
      cropSettled.add(c);
      return;
    }
    if (el.readyState < 2) return; // no frame to judge yet — a later call retries
    const verdict = detectActiveRegion(el);
    if (verdict === 'dark') return; // fade-in / night open — judge a later frame
    if (verdict !== 'clean') applyCrop(c, verdict);
    writeCropCache(key, verdict);
    cropSettled.add(c);
  };
  // the first clip paints immediately: settle its crop on its very first
  // decoded frame (one frame of exposure at most, then cached forever)
  const armFirstFrameCrop = (c: Clip) => {
    const el = c.sample();
    if (!(el instanceof HTMLVideoElement)) return;
    ensureCropped(c); // cache hit = settled before the first frame even shows
    if (cropSettled.has(c)) return;
    const retry = () => { ensureCropped(c); if (!cropSettled.has(c)) setTimeout(() => ensureCropped(c), 450); };
    const rvfc = (el as { requestVideoFrameCallback?: (cb: () => void) => void }).requestVideoFrameCallback;
    if (rvfc) rvfc.call(el, retry);
    else el.addEventListener('loadeddata', retry, { once: true });
  };
  const attachClip = (c: Clip) => {
    fitSprite(c.sprite, c.width, c.height);
    c.sprite.visible = false;
    c.pause();
    root.addChild(c.sprite);
    clips.push(c);
    ensureCropped(c); // cached verdicts apply here, long before first show
    if (clips.length === 2) warm(c); // the very next window — start buffering now
  };
  let reelUp = false, videoStarted = false;
  const startVideoReel = () => {
    if (videoStarted) return;
    videoStarted = true;
    foundLoops.forEach((fl, i) => {
      const load = fl.ext === 'gif' ? loadGifClip(fl.url, false) : loadVideoClip(fl.url, false, i < 2, i === 0);
      void load.then((c) => {
        if (!c) return;
        if (!reelUp) {
          reelUp = true;
          mountReel([c]);
          armFirstFrameCrop(c);
        } else {
          attachClip(c);
        }
      });
    });
  };

  // ---- the reel as images (lib/autoplay.ts; owner, 2026-10-20: "i dont care which power mode iphone is on, but I want
  // all the sections in both the homepage and work section to play all video right away"). A battery saver refuses the
  // videos' play(); Safari shows each loop in an <img> instead, outside the video rules, from the same files. The cuts
  // keep the reel's clock and the page still takes its colour from each loop; the datamosh and the lens need a video
  // and wait for one. An image that will not load (no MP4 in an image here) hands back to the videos and their touch.
  let imageReel: { at(): number } | null = null;
  const mountImageReel = () => {
    if (imageReel) return;
    app.ticker.stop();
    root.visible = false;
    for (const c of clips) c.pause();
    const layer = document.createElement('div');
    layer.className = 'hero-imgs';
    host.prepend(layer);
    const imgs: HTMLImageElement[] = [];
    let at = -1, timer = 0;
    const stop = () => {
      clearInterval(timer);
      layer.remove();
      imageReel = null;
      root.visible = true;
      app.ticker.start();
    };
    const trim = (im: HTMLImageElement) => { // (a loop's baked bars, cut as the video reel cuts them)
      const r = detectRegion(im, im.naturalWidth, im.naturalHeight);
      if (typeof r === 'object') im.style.transform = `scale(${Math.max(im.naturalWidth / r.w, im.naturalHeight / r.h)})`;
    };
    const load = (i: number): HTMLImageElement => {
      if (imgs[i]) return imgs[i];
      const im = new Image();
      im.className = 'hero-img';
      im.alt = '';
      im.decoding = 'async';
      im.addEventListener('load', () => { noteImageLoops(true); trim(im); }, { once: true });
      im.addEventListener('error', () => {
        if (!imageReel) return;
        noteImageLoops(false);
        stop();
        startVideoReel(); // (the videos again: a touch starts them)
        for (const c of clips) c.pause();
        clips[active]?.play();
      }, { once: true });
      im.src = foundLoops[i].url;
      layer.append(im);
      imgs[i] = im;
      return im;
    };
    const show = (i: number) => {
      const im = load(i);
      const cut = () => {
        if (!imageReel || at === i) return;
        if (at >= 0 && !reducedMotion()) { layer.classList.remove('is-cut'); void layer.offsetWidth; layer.classList.add('is-cut'); }
        imgs.forEach((x, k) => x?.classList.toggle('is-on', k === i));
        at = i;
        try { setAccent(accentFromSource(im)); } catch { /* keep the colour */ }
        if (foundLoops.length > 1) load((i + 1) % foundLoops.length); // (the next, on its way)
      };
      if (im.complete && im.naturalWidth) cut();
      else im.addEventListener('load', cut, { once: true });
    };
    imageReel = { at: () => at };
    show(0);
    if (foundLoops.length > 1) timer = window.setInterval(() => show((Math.max(0, at) + 1) % foundLoops.length), CLIP_MS);
  };
  if (loopsAsImages()) mountImageReel(); // (this visit was refused before: images at once)
  else startVideoReel();
  onRefusal(() => { if (imageLoopsWork() !== false) mountImageReel(); });
  (window as unknown as { rvlHeroImages: unknown }).rvlHeroImages = { on: () => !!imageReel, at: () => imageReel?.at() ?? -1 };

  // playback hygiene: browsers pause media on tab-hide and bfcache restore.
  // Coming back always restarts the window from the clip's top — resuming the
  // paused position mid-GOP opens on held frames, same as the swap case.
  const resumeActive = () => {
    if (clips.length === 0 || document.hidden || imageReel) return; // (the images roll by themselves)
    clips[active].rewind();
    clips[active].play();
    clipClock = 0;
  };
  document.addEventListener('visibilitychange', () => {
    if (clips.length === 0 || imageReel) return;
    if (document.hidden) clips[active].pause();
    else resumeActive();
  });
  window.addEventListener('pageshow', (e) => { if (e.persisted) resumeActive(); });
  // battery-saver policies (iOS Low Power Mode and kin) reject every play() that
  // does not come from a user gesture — so every touch quietly re-offers playback
  // to the active clip. A no-op when it is already rolling; the heal when not.
  const gestureKick = () => {
    if (clips.length === 0 || document.hidden || imageReel) return;
    clips[active].play();
    // battery-saver phones reject the warm-plays too — a real touch is the
    // one moment they allow it, so re-offer the upcoming clip as well
    warm(clips[nextClip(active, clips.length)]);
  };
  window.addEventListener('pointerdown', gestureKick, { passive: true });
  window.addEventListener('touchend', gestureKick, { passive: true });

  // ---- the drive: chromatic breathing, a quiet pointer lean, punctuated tears ----
  const split = { x: 1.5, y: 0 };
  const target = { x: 1.5, y: 0 };
  const lensTarget = { x: app.screen.width / 2, y: app.screen.height / 2 };
  let t = 0;
  let burstLeft = 0;
  let nextBurst = 7000 + Math.random() * 7000;
  burstNow = () => { burstLeft = Math.max(burstLeft, 150 + Math.random() * 160); };
  window.addEventListener('pointermove', (e) => {
    target.x = ((e.clientX - innerWidth / 2) / innerWidth) * 5;
    target.y = ((e.clientY - innerHeight / 2) / innerHeight) * 3;
    lensTarget.x = e.clientX;
    lensTarget.y = e.clientY;
  });
  app.ticker.add((tk) => {
    t += tk.deltaMS;
    split.x += (target.x - split.x) * 0.05;
    split.y += (target.y - split.y) * 0.05;
    const breathe = Math.sin(t / 1600) * 1.1;
    rgb.red = { x: split.x + breathe + 1.0, y: split.y };
    rgb.blue = { x: -(split.x + breathe + 1.0), y: -split.y };

    // the lens drifts after the pointer and slowly churns
    dispSprite.position.x += (lensTarget.x - dispSprite.position.x) * 0.02;
    dispSprite.position.y += (lensTarget.y - dispSprite.position.y) * 0.02;
    dispSprite.rotation += 0.00035 * tk.deltaMS;
    const k = 3 + Math.sin(t / 2400) * 0.8;
    disp.scale.x = k;
    disp.scale.y = k;

    // the reel holds, then cuts
    if (clips.length > 1) {
      clipClock += tk.deltaMS;
      if (clipClock >= CLIP_MS && !pendingSwap) beginCut();
    }
    if (pendingSwap) {
      swapIn -= tk.deltaMS;
      if (swapIn <= 0) {
        pendingSwap = false;
        doSwap();
      }
    }

    if (burstLeft > 0) {
      burstLeft -= tk.deltaMS;
      glitch.enabled = true; // (LITE: the pass runs for the burst only)
      glitch.seed = Math.random();
      glitch.offset = 18 + Math.random() * 34;
      glitch.slices = 6 + ((Math.random() * 7) | 0);
      if (burstLeft <= 0) { glitch.offset = 0; if (liteChain) glitch.enabled = false; } // the tear, then calm
    } else {
      nextBurst -= tk.deltaMS;
      if (nextBurst <= 0) {
        burstLeft = 110 + Math.random() * 110;
        nextBurst = 7000 + Math.random() * 7000;
      }
    }
  });

  return { accent, src: img ? imgSrc : foundLoops[0].url };
}

/** Same dither-resolve language as the project heroes: the image arrives as
 *  bayer texture, then resolves — attention earns clarity. */
function revealVeil(host: HTMLElement, img: HTMLImageElement, accent: string): void {
  const d = ditherImageToCanvas(img, img.naturalWidth, img.naturalHeight, 320, '#060606', accent);
  const veil = document.createElement('canvas');
  veil.className = 'hero-veil';
  veil.width = d.width;
  veil.height = d.height;
  veil.getContext('2d')?.drawImage(d, 0, 0);
  host.append(veil);
  setTimeout(() => {
    veil.style.transition = 'opacity 1.2s';
    veil.style.opacity = '0';
    setTimeout(() => veil.remove(), 1400);
  }, reducedMotion() ? 60 : 420);
}
