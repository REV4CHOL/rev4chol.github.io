import { Container, Graphics, Matrix, Sprite, Text, Texture } from 'pixi.js';
import gsap from 'gsap';
import type { Project } from '../lib/content';
import { aspectRatio, hasHoverClip, isPlaceholder, loopSrcChain, projectAssetUrl, smallLoops } from '../lib/content';
import { quality } from '../lib/quality';
import { copyFor, outgrown, type SmallCopy } from '../lib/small-loops';
import { videoTexture } from '../lib/video-texture';
import { catchUp } from './catch-up';
import { HOVER_LIFT, HOVER_M, ISO, cardSize, floorToWorld } from './constants';
import { PaneGlow } from './glow';
import type { LoopSample } from './loop-health';
import type { Berth } from './layout';
import { stripName } from './legend';
import { micro } from './look';
import { loadPosterCanvas, type PosterResult } from './poster';
import { PosterCover } from './poster-cover';
import { spineFit } from './spine';

/** A vertical pane's spine: the id strip turned up its left edge */
const SPINE = 20;

/** a pane is drawn larger than its small copy for this long before the whole loop is fetched: a pointer crossing the wall
 *  fetches nothing */
const OUTGROWN_MS = 200;
/** a whole loop that failed beside its playing copy is not asked for again sooner */
const FINER_AGAIN_MS = 30000;

export type TileMode = 'sleep' | 'live' | 'hover';

export class ProjectTile extends Container {
  readonly project: Project;
  readonly placed: Berth;
  readonly card = new Container();
  readonly m = { ...ISO }; // live matrix state — tweened for hover/enter
  readonly sizeMul: number;
  /** card dimensions (constants.cardSize) — height is the carpet's 225, or 458 for a tall (vertical) pane, two rows
   *  and their seam; width follows the film's true ratio (400 for 16:9, 300 for 4:3, 538 for scope, 258 for 9:16, 366 for 4:5);
   *  the packed carpet (layout.packRows) pulls neighbors tight against whatever the width is */
  readonly cw: number;
  readonly ch: number;
  mode: TileMode = 'sleep';
  posterSprite: Sprite;

  video?: HTMLVideoElement;
  videoSprite?: Sprite;
  /** this pane's tile of the chapter's wall video (works/wall.ts): above the poster, under the pane's own loop */
  private wallSprite?: Sprite;
  private mediaFailed = false;
  private posterDegraded: boolean;
  private healAt = 0;
  private healingPoster = false;
  /** true once the CURRENT source has actually presented a frame — the video
   *  sprite stays hidden (poster showing) until then, so a stalled decoder
   *  can never park a black rectangle over a good poster. */
  private frameSeen = false;
  /** the floor's light is full, so a film hides the poster it lies on (`cover`) */
  private lit = true;
  private readonly posterCover = new PosterCover((on) => { this.posterSprite.visible = on; });
  /** when this pane was last told to play its own loop (the page's clock) */
  private playSince = 0;
  /** hover.mp4 confirmed absent — stop re-attempting it on every hover, which
   *  restarted the loop (404 → fallback → reload → first-frame wait) and read
   *  as a stall each time the pointer touched the tile. */
  private hoverMissing = false;
  private glow?: PaneGlow;
  /** Featured tiles keep a faint resting underglow; hover raises it, exit returns here. */
  private baseGlowAlpha = 0;

  /** Accepted loop names in probe order; the resolved winner is remembered
   *  so hover-restores never re-walk the misses. */
  private srcChain: string[];
  private baseSrc: string | null = null;
  /** SMALL LOOPS (lib/small-loops.ts). How many of the screen's pixels one pixel of this pane's world takes up right now (the
   *  floor sets it: its zoom times the canvas's resolution); 0 beside a wall, where a pane's own loop is the pointed pane's
   *  and always the whole file. */
  dense: () => number = () => 0;
  /** the small copy that `video` plays; null: the film's loop itself (or its hover clip) */
  private copy: SmallCopy | null = null;
  private copyFailed = false;
  /** the whole loop on its way to take the copy's place, which plays on until then */
  private finer: { stop(): void; v: HTMLVideoElement } | null = null;
  private outgrownAt = 0;
  private finerAfter = 0;
  private hoverUrl(): string { return projectAssetUrl(this.project.slug, 'hover.mp4'); }

  wake(): void {
    if (this.mode !== 'sleep') return;
    this.healMedia();
    if (!this.video) this.createVideo();
    if (!this.video) return; // creation failed
    this.mode = 'live';
    this.playSince = performance.now();
    this.show();
    void this.video.play().catch(() => { /* poster remains visible underneath */ });
  }

  /** The page owns play and pause: an awake pane whose loop stands paused was paused by the browser (Chrome pauses
   *  every video as it puts the page in the back cache, and plays none of them again on Back), and plays again. Only
   *  the element is asked: the sprite stays as the frame gate left it, so nothing shows before a frame has. A sleeping
   *  pane is the play plan's (works/playback.ts) and is left alone. */
  replay(): void {
    const v = this.video;
    if (this.mode === 'sleep' || !v || !v.paused || v.ended) return;
    void v.play().catch(() => { /* the poster, or the last frame, stands; the next tab shown or Back asks again, or the pane's next wake */ });
  }

  /** Transient failures must not latch for the life of the page: a floor
   *  session lives long, and one blip (server restart mid-dev, a flaky
   *  network on the road) used to blacken a tile forever. The playback
   *  budget wakes tiles again and again, so each wake retries whatever is
   *  degraded — behind a cooldown, never a storm. */
  private healMedia(): void {
    const now = performance.now();
    if (now < this.healAt || (!this.mediaFailed && !this.posterDegraded)) return;
    this.healAt = now + 30000;
    if (this.mediaFailed) {
      this.mediaFailed = false; // createVideo() walks the loop chain again
      this.baseSrc = null; // the file may have changed since the failure
    }
    if (this.posterDegraded && !this.healingPoster) {
      this.healingPoster = true;
      void loadPosterCanvas(this.project).then((r) => {
        this.healingPoster = false;
        if (r.degraded || this.destroyed) return;
        const old = this.posterSprite.texture;
        this.posterSprite.texture = Texture.from(r.canvas);
        this.posterSprite.width = this.cw;
        this.posterSprite.height = this.ch;
        this.giveBack(old);
        this.posterDegraded = false;
      });
    }
  }

  sleep(): void {
    if (this.mode === 'sleep') return;
    this.mode = 'sleep';
    this.dropFiner();
    this.video?.pause();
    this.show();
  }

  /** WHAT THE PANE SHOWS: its own loop, awake and with a frame seen, over its tile of the wall, over its poster, which is
   *  not drawn under a film that hides it (poster-cover.ts). Every change of the three ends here. */
  private show(): void {
    if (this.videoSprite) this.videoSprite.visible = this.mode !== 'sleep' && this.frameSeen;
    const film = this.videoSprite?.visible ? this.videoSprite : this.wallSprite;
    this.posterCover.under(this.lit && film ? film.texture.source : null);
  }

  /** May the poster be left undrawn under its film? Not on a floor whose films are dimmed, fading or in flight: the dimming
   *  is multiplied into the poster and the film alike, and the one shows through the other (world.ts `cover`). */
  cover(on: boolean): void {
    this.lit = on;
    this.show();
  }

  hasVideo(): boolean {
    return !!this.video;
  }

  /** The height this pane's picture is drawn at, in the screen's own rows: as it lies on the wall, or `up`, as it stands while
   *  it is pointed at. (One put down again is on its way back to the wall, and counts as lying there already.) */
  private drawnRows(up = false): number {
    const { a, b, c, d } = up ? this.m : ISO;
    return this.ch * this.sizeMul * Math.max(Math.hypot(a, b), Math.hypot(c, d)) * this.dense();
  }

  /** What this pane plays from a fresh start: the lightest small copy that fills it, or its loop. */
  private firstSrc(): string {
    const want = this.copyFailed ? 0 : this.drawnRows();
    this.copy = want > 0 ? copyFor(smallLoops(this.project.slug), want) : null;
    return this.copy?.url ?? this.baseSrc ?? this.srcChain[0];
  }

  /** THE STEP UP, asked by the floor's clock: a pane that has stood larger than its copy can show for a moment (pointed at,
   *  zoomed in on) fetches the loop itself. The copy plays on until the loop plays the same moment (works/catch-up.ts), then
   *  the loop is drawn in its place. Never back down: the file is here. True while a loop is on its way. */
  refine(now: number, may: boolean, up = false): boolean {
    if (!this.copy || this.mode === 'sleep' || !this.videoSprite || !this.frameSeen || !outgrown(this.copy.rows, this.drawnRows(up))) {
      this.outgrownAt = 0;
      this.dropFiner(); // (the pointer has left, or the zoom: what has not arrived is called off)
      return false;
    }
    if (this.finer) return true;
    if (!this.outgrownAt) this.outgrownAt = now;
    if (!may || now - this.outgrownAt < OUTGROWN_MS || now < this.finerAfter) return false;
    const v = this.newVideo();
    const stop = catchUp(this.video!, v, () => this.takeFiner(), () => {
      this.finerAfter = now + FINER_AGAIN_MS;
      this.dropFiner();
    });
    this.finer = { stop, v };
    v.src = this.baseSrc ?? this.srcChain[0];
    return true;
  }

  private takeFiner(): void {
    const next = this.finer?.v, old = this.video, was = this.videoSprite;
    if (!next || !old || !was) return;
    this.finer = null;
    this.copy = null;
    this.outgrownAt = 0;
    this.video = next;
    this.baseSrc = next.src;
    this.videoSprite = undefined;
    this.playSince = performance.now(); // (the loops' health counts the new element from its own first second)
    this.attachVideoSprite(); // (it lies where the copy's lay, which goes in the same breath)
    old.pause(); // (first: Pixi lets go of a video only when it finds it paused)
    was.destroy({ texture: true, textureSource: true });
  }

  private dropFiner(): void {
    const f = this.finer;
    if (!f) return;
    this.finer = null;
    f.stop();
    f.v.pause();
    f.v.removeAttribute('src');
    f.v.load();
  }

  /** This pane's own loop as the loops' health reading takes it (works/loop-health.ts): how long it has been told to
   *  play, the frames it has presented so far (the element's own totals), and whether its data reaches a second past
   *  the play position or the file's end. `fps` is the loop's frame rate, which the caller knows. Null while the pane
   *  sleeps or has no video, and in a browser that gives no totals: there the reading counts nothing. */
  loopSample(now: number, fps: number): LoopSample | null {
    const v = this.video;
    if (!v || this.mode === 'sleep' || typeof v.getVideoPlaybackQuality !== 'function') return null;
    const q = v.getVideoPlaybackQuality();
    let ahead = 0;
    for (let i = 0; i < v.buffered.length; i++) {
      if (v.buffered.start(i) <= v.currentTime && v.currentTime <= v.buffered.end(i)) ahead = v.buffered.end(i);
    }
    return {
      slug: this.project.slug,
      playingFor: now - this.playSince,
      presented: q.totalVideoFrames - q.droppedVideoFrames,
      buffered: ahead >= Math.min(v.currentTime + 1, (v.duration || Infinity) - 0.05),
      fps,
    };
  }

  releaseVideo(): void {
    this.sleep();
    this.copy = null;
    if (this.videoSprite) {
      // element is being discarded — safe to also tear down the TextureSource here;
      // VideoSource.destroy() will itself pause/src=''/load() the same element, and
      // TextureSource.destroy() calls removeAllListeners(), so the 'resize' subscription
      // from attachVideoSprite() is dropped with it — no explicit off() needed.
      this.videoSprite.destroy({ texture: true, textureSource: true });
      this.videoSprite = undefined;
    }
    if (this.video) {
      this.video.src = '';
      this.video.load();
      this.video = undefined;
    }
  }

  /** Take a tile of the wall video, or give it back (`null`). The tile shows whenever the pane's own loop does not:
   *  it lies above the poster and under the loop's sprite. The texture is the wall unit's, and so is the one source
   *  behind every pane's tile: the pane destroys its own sprite and nothing else. */
  setWall(tex: Texture | null): void {
    if (this.wallSprite) {
      this.wallSprite.destroy();
      this.wallSprite = undefined;
      this.show();
    }
    if (!tex) return;
    const s = new Sprite(tex);
    s.anchor.set(0.5);
    s.width = this.cw;
    s.height = this.ch;
    this.wallSprite = s;
    this.card.addChildAt(s, this.card.getChildIndex(this.posterSprite) + 1);
    this.show();
  }

  hasWall(): boolean {
    return !!this.wallSprite;
  }

  swapToMontage(): void {
    // keep the loop rolling when no montage exists: the manifest lists none for this film (no request is made), or
    // one was listed and failed
    if (!hasHoverClip(this.project.slug) || this.hoverMissing) return;
    if (!this.video) this.createVideo();
    const v = this.video;
    if (!v) return;
    if (!v.src.endsWith('hover.mp4')) {
      this.copy = null;
      v.src = this.hoverUrl(); // the error handler falls back to the loop
      void v.play().catch(() => {});
    }
  }

  restorePreview(): void {
    const v = this.video;
    if (!v || this.copy) return;
    const base = this.baseSrc ?? this.srcChain[0];
    if (v.src === base || v.src.endsWith(base)) return;
    v.src = base;
    if (this.mode !== 'sleep') void v.play().catch(() => {});
  }

  /** The poster's texture and its canvas, given back when the floor is torn down. (The app's teardown destroys the
   *  sprites and leaves their textures, and Texture.from(canvas) keeps a texture in Pixi's cache until the texture
   *  itself is destroyed: every chapter flip left a chapter's posters behind. tests/poster-texture.test.ts) */
  destroyPoster(): void {
    const tex = this.posterSprite.texture;
    if (tex === Texture.EMPTY) return; // (given back already; the empty texture is every sprite's)
    this.posterSprite.texture = Texture.EMPTY;
    this.giveBack(tex);
  }

  /** ...and the canvas is emptied at once: 0.9 MB each, which the browser otherwise holds until it next collects. (The
   *  pane's own copy; the kept posters, poster.ts, are never a texture.) */
  private giveBack(tex: Texture): void {
    const canvas = tex.source.resource as HTMLCanvasElement;
    tex.destroy(true);
    canvas.width = canvas.height = 0;
  }

  /** One brief glitch tick on the dithered poster — sleeping tiles stay alive. */
  shimmer(): void {
    const s = this.posterSprite;
    const ox = (Math.random() - 0.5) * 10;
    s.position.x += ox;
    s.alpha = 0.72;
    setTimeout(() => {
      if (s.destroyed) return; // the world may have been torn down mid-tick (channel flip)
      s.position.x -= ox;
      s.alpha = 1;
    }, 70);
  }

  /** Arm the first-frame gate for the element's CURRENT source: the sprite
   *  goes visible only once a frame has really been presented. A browser
   *  without requestVideoFrameCallback cannot say when: there it goes visible
   *  once the element holds a frame it can draw. */
  private armFrameGate(v: HTMLVideoElement): void {
    this.frameSeen = false;
    this.show();
    const seen = (): void => {
      if (this.video !== v) return; // stale element
      this.frameSeen = true;
      this.show();
    };
    if ('requestVideoFrameCallback' in v) v.requestVideoFrameCallback(seen);
    else if ((v as HTMLVideoElement).readyState >= 2) seen(); // (HAVE_CURRENT_DATA)
    else (v as HTMLVideoElement).addEventListener('canplay', seen, { once: true });
  }

  private createVideo(): void {
    if (this.mediaFailed) return;
    const v = this.newVideo();
    this.video = v;
    this.armFrameGate(v);
    v.src = this.firstSrc();
  }

  /** A video for this pane. What it listens for counts only while it is the pane's own (`this.video`). */
  private newVideo(): HTMLVideoElement {
    const v = document.createElement('video');
    v.muted = true;
    v.loop = true;
    v.playsInline = true;
    v.preload = 'auto';
    // every new resource (initial, chain walk, hover swap) re-arms the gate
    v.addEventListener('loadstart', () => {
      if (this.video === v) this.armFrameGate(v);
    });
    v.addEventListener('error', () => {
      if (this.video !== v) return; // stale element — releaseVideo() already moved on
      if (v.src.endsWith('hover.mp4')) {
        // failed montage — remember, and back to the tile's resolved loop
        this.hoverMissing = true;
        v.src = this.baseSrc ?? this.srcChain[0];
        if (this.mode !== 'sleep') void v.play().catch(() => {});
        return;
      }
      if (this.copy) { // (a copy that will not come: the loop itself, as before there were copies)
        this.copy = null;
        this.copyFailed = true;
        v.src = this.baseSrc ?? this.srcChain[0];
        if (this.mode !== 'sleep') void v.play().catch(() => {});
        return;
      }
      if (this.baseSrc && v.src === this.baseSrc) this.baseSrc = null; // remembered winner vanished
      // walk the accepted loop names before giving up
      const cur = this.srcChain.findIndex((u) => v.src.endsWith(u));
      const next = cur < 0 ? this.srcChain.length : cur + 1;
      if (next < this.srcChain.length) {
        v.src = this.srcChain[next];
        if (this.mode !== 'sleep') void v.play().catch(() => {});
        return;
      }
      this.mediaFailed = true;
      console.warn(`[revachol] missing media for "${this.project.slug}" (${v.src}) — tile stays on its poster`);
      this.releaseVideo();
    });
    v.addEventListener('loadedmetadata', () => {
      if (this.video !== v) return; // stale element — releaseVideo() already moved on
      if (!this.copy && !v.src.endsWith('hover.mp4')) this.baseSrc = v.src; // the chain's winner
      this.attachVideoSprite();
    });
    return v;
  }

  private attachVideoSprite(): void {
    if (!this.video) return;
    if (this.videoSprite) {
      this.show();
      return;
    }
    const s = new Sprite(videoTexture(this.video));
    s.anchor.set(0.5);
    const fit = () => {
      const tex = s.texture;
      s.texture = Texture.EMPTY; // force the texture setter to re-run —
      s.texture = tex;           // a source resize alone never rebuilds the sprite's quad
      s.width = this.cw;
      s.height = this.ch;
    };
    fit();
    s.texture.source.on('resize', fit); // montage swaps change resolution; re-fit when it lands
    this.videoSprite = s;
    // above the poster and the wall's tile, below the labels
    this.card.addChildAt(s, this.card.getChildIndex(this.wallSprite ?? this.posterSprite) + 1);
    this.show();
  }

  private ensureGlow(): PaneGlow {
    if (!this.glow) {
      const acc = parseInt(this.project.accent.slice(1), 16);
      this.glow = new PaneGlow(acc, this.cw * 1.18, this.ch * 1.3, this.baseGlowAlpha);
      this.card.addChildAt(this.glow.sprite, 0); // behind the poster
    }
    return this.glow;
  }

  /** `fit` scales the lift (constants.hoverFit): a tall pane's upright card must not overrun the screen's height */
  enterHover(fit = 1): void {
    gsap.killTweensOf(this.m);
    gsap.killTweensOf(this.card);
    const d = 0.5;
    const m = { a: HOVER_M.a * fit, b: HOVER_M.b, c: HOVER_M.c, d: HOVER_M.d * fit };
    gsap.to(this.m, { ...m, duration: d, ease: 'expo.out', onUpdate: () => this.applyMatrix() });
    gsap.to(this.card, { y: -HOVER_LIFT, duration: d, ease: 'expo.out' });
    // the glow is a blurred sprite the size of the pane — LITE (lib/quality.ts) lifts the pane without it
    if (quality.tier() > 0) this.ensureGlow().fadeTo(0.4, d);
    else this.glow?.fadeTo(0, d);
    this.zIndex = 10000;
  }

  exitHover(): void {
    gsap.killTweensOf(this.m);
    gsap.killTweensOf(this.card);
    const d = 0.4;
    gsap.to(this.m, { ...ISO, duration: d, ease: 'expo.out', onUpdate: () => this.applyMatrix() });
    gsap.to(this.card, { y: 0, duration: d, ease: 'expo.out' });
    this.glow?.fadeTo(quality.tier() > 0 ? this.baseGlowAlpha : 0, d);
    this.zIndex = this.placed.col + this.placed.row;
  }

  /** The tier changed under the floor (lib/quality.ts): at LITE any glow fades out; above it a featured pane's
   *  resting glow returns (a hovered pane picks its glow up at its next hover). */
  retune(): void {
    if (quality.tier() > 0) { if (this.baseGlowAlpha > 0) this.ensureGlow().fadeTo(this.baseGlowAlpha, 0.5); }
    else this.glow?.fadeTo(0, 0.3);
  }

  /** Stop every tween this pane owns — its world is about to be torn down, and a
   *  tween outliving the scene graph writes into destroyed transforms. */
  killTweens(): void {
    gsap.killTweensOf(this);
    gsap.killTweensOf(this.m);
    gsap.killTweensOf(this.card);
    this.glow?.kill();
  }

  constructor(project: Project, placed: Berth, poster: PosterResult) {
    super();
    this.project = project;
    this.placed = placed;
    const { cw, ch } = cardSize(aspectRatio(project.aspect), placed.tall);
    this.cw = cw;
    this.ch = ch;
    this.srcChain = loopSrcChain(project.slug);
    this.posterDegraded = poster.degraded;
    this.sizeMul = placed.mul;
    const { x, y } = floorToWorld(placed.u, placed.v);
    this.position.set(x, y);
    this.zIndex = placed.col + placed.row;

    this.posterSprite = new Sprite(Texture.from(poster.canvas));
    this.posterSprite.anchor.set(0.5);
    this.posterSprite.width = this.cw;
    this.posterSprite.height = this.ch;
    this.card.addChild(this.posterSprite);

    // --- panel furniture. without a hard edge a tile is a swatch, not a screen.
    const featured = project.tileSize === 'large';
    // a vertical film's pane (owner 2026-09-28: "whenever I bring you vertical footage, you gonna make a special
    // vertical pane"): the strip turns into a spine up the left edge, the marks move off it, the ticks fit the card
    const vertical = aspectRatio(project.aspect) < 1;
    const hw = this.cw / 2;
    const hh = this.ch / 2;
    const acc = parseInt(project.accent.slice(1), 16);
    const frame = new Graphics();
    frame.rect(-hw, -hh, this.cw, this.ch).stroke({ color: acc, alpha: 0.42, width: 1 });
    const L = Math.min(featured ? 38 : 30, vertical ? Math.round(this.cw * 0.22) : Infinity);
    for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) {
      frame.moveTo(sx * hw, sy * hh).lineTo(sx * hw - sx * L, sy * hh);
      frame.moveTo(sx * hw, sy * hh).lineTo(sx * hw, sy * hh - sy * L);
    }
    frame.stroke({ color: acc, alpha: 0.95, width: 2 });
    if (featured) {
      // the featured dress: a second inset rule — print-language "selected",
      // not a badge shout
      frame
        .rect(-hw + 7, -hh + 7, this.cw - 14, this.ch - 14)
        .stroke({ color: acc, alpha: 0.5, width: 1 });
    }
    // slug plate + index tab, so the mono type has something to sit on
    if (vertical) {
      // the spine, its index tab at the foot where the id starts, the accent bar just right of it
      frame.rect(-hw, -hh, SPINE, this.ch).fill({ color: 0x060606, alpha: 0.6 });
      frame.rect(-hw, hh - 4, SPINE, 4).fill({ color: acc, alpha: 1 });
      frame.rect(-hw + SPINE + 8, -hh + 8, 30, 8).fill({ color: acc, alpha: 0.9 });
    } else {
      frame.rect(-hw, hh - 20, this.cw, 20).fill({ color: 0x060606, alpha: 0.6 });
      frame.rect(-hw, hh - 20, 4, 20).fill({ color: acc, alpha: 1 });
      frame.rect(-hw + 8, -hh + 8, 30, 8).fill({ color: acc, alpha: 0.9 });
    }
    this.card.addChild(frame);

    if (featured) {
      // micro tag riding the top-right edge, inverted on the accent
      const tag = new Text({
        text: 'FEATURED',
        style: micro(7, 0x060606, 2),
      });
      const tagW = tag.width + 12;
      frame.rect(hw - tagW - 8, -hh + 8, tagW, 12).fill({ color: acc, alpha: 0.95 });
      tag.position.set(hw - tagW - 2, -hh + 10.5);
      this.card.addChild(tag);
    }

    const id = new Text({
      // a `short` name IS the pane's whole strip (the owner's exact text —
      // APL 2026 TEASER already carries its year); otherwise year · slug, in words (legend.stripName)
      text: stripName(project),
      style: micro(10, project.accent, 2),
    });
    id.alpha = 0.92;

    // PLACEHOLDER (owner's testers, 2026-09-27): a pane standing in for a film to come says so on its strip,
    // right-aligned after the year · slug (on a spine: at its top end), so nobody takes the specimen for the work
    const ph = isPlaceholder(project)
      ? new Text({ text: 'PLACEHOLDER', style: micro(8, 0xedede6, 2) })
      : null;
    if (vertical) {
      // up the spine, bottom to top from just above its foot, clear of the top corner; scaled down only if it
      // would overrun the room
      const room = this.ch - 40 - (ph ? ph.width + 10 : 0);
      id.scale.set(spineFit(id.width, room));
      id.rotation = -Math.PI / 2;
      id.position.set(-hw + (SPINE - id.height) / 2, hh - 12);
      if (ph) {
        ph.rotation = -Math.PI / 2;
        ph.position.set(-hw + (SPINE - ph.height) / 2, -hh + 28 + ph.width);
      }
    } else {
      // inside the card's bottom edge — on a contiguous carpet there is no floor
      // between tiles for a label to sit on
      id.position.set(-this.cw / 2 + 12, this.ch / 2 - 18);
      if (ph) ph.position.set(this.cw / 2 - ph.width - 12, this.ch / 2 - 17);
    }
    this.card.addChild(id);
    if (ph) {
      ph.alpha = 0.7;
      this.card.addChild(ph);
    }

    const code = new Text({
      text: `RVL/${String(Math.abs(placed.col * 7 + placed.row * 13) % 9000 + 1000)}`,
      style: micro(8, 0xedede6, 1.5),
    });
    code.alpha = 0.5;
    // (a vertical pane's top is the accent bar's and the FEATURED tag's: the code stands at its foot, right)
    if (vertical) code.position.set(hw - code.width - 12, hh - 20);
    else code.position.set(-this.cw / 2 + 44, -this.ch / 2 + 6);
    this.card.addChild(code);

    this.addChild(this.card);
    if (featured) {
      this.baseGlowAlpha = 0.14;
      if (quality.tier() > 0) this.ensureGlow(); // rests at baseGlowAlpha (LITE: no glow at all — retune() adds it on a step up)
    }
    this.applyMatrix();
    this.eventMode = 'static';
    this.cursor = 'pointer';
  }

  applyMatrix(): void {
    const s = this.sizeMul;
    this.card.setFromMatrix(new Matrix(this.m.a * s, this.m.b * s, this.m.c * s, this.m.d * s, 0, 0));
  }

  extentX(): number {
    return ((Math.abs(this.m.a) * this.cw + Math.abs(this.m.c) * this.ch) / 2) * this.sizeMul;
  }

  extentY(): number {
    return ((Math.abs(this.m.b) * this.cw + Math.abs(this.m.d) * this.ch) / 2) * this.sizeMul;
  }
}
