// PixiJS without eval, before any renderer starts: the site's Content-Security-Policy allows none (src/lib/csp.ts)
import 'pixi.js/unsafe-eval';
import { ColorMatrixFilter, Container, Text, Texture, type Application, type TextureSource, type Ticker } from 'pixi.js';
import gsap from 'gsap';
import { GlitchFilter, RGBSplitFilter } from 'pixi-filters';
import type { FloorItem, Project } from '../lib/content';
import { isBlank, wallFor } from '../lib/content';
import { dprCap, finePointer, isMobile } from '../lib/env';
import { textureBytes } from '../lib/meter';
import { posterZoom } from '../lib/poster-lock';
import {
  floorMode, maxFpsFor, modeAfterTierChange, ownLoopCap, quality, tickFps, type FloorFacts, type FloorMode,
} from '../lib/quality';
import type { Tier } from '../lib/quality';
import { offerFloorReadings, type FloorReadings } from '../lib/readout';
import type { WallEntry } from '../lib/wall-files';
import { fillCrossed } from '../lib/cross';
import { directedLine, houseLine } from '../lib/roles';
import { softBreaks } from '../lib/escape';
import { fillTitle, settleLockup } from '../lib/title';
import { scrambleEl } from '../lib/scramble';
import { sound } from '../lib/sound';
import { leaveTo } from '../lib/transitions';
import { breath, inTurn } from '../lib/turns';
import { setCursorHand, setCursorLabel } from '../shell/cursor';
import { captionSpot } from './caption';
import { captionMeta, markFloorOpened } from './legend';
import { atHome, openingFor, reopens, type Box } from './opening';
import {
  CARD_H, CARD_W, floorToWorld, HOVER_LIFT, HOVER_M, ISO, WORLD_PAD, hoverFit, hoverFitIn, onRestingPane, previewBox, previewLift, previewNudge, tabsOver,
} from './constants';
import { buildDebris } from './debris';
import { designsCome, readyDesigns } from './designs';
import { clearEngine, dropEngine, takeEngine } from './engine';
import { buildFields, SLAB_LABEL } from './fields';
import { mountMeadow, type Meadow } from './meadow/view';
import { floorLight } from './overseer/light';
import { grey, restsOf, seatOf, type Seat } from './overseer/plan';
import { mountOverseer, type Overseer, type Sight } from './overseer/view';
import { mountTeddy, type FloorTeddy } from './teddy/view';
import { endFilter, endFilters, GRAIN, joltCamera, misregister, streakBurst, type Burst, type Misreg } from './flipfx';
import { paneToWake } from './hover';
import { PanController } from './input';
import { BlankPane } from './blank';
import { floorStream } from './open-floor';
import { floorLayout, wallBox, wallSheets, type Berth } from './layout';

import { mountLife, type FloorLife } from './life';
import { castDot, castLight, FEW, USUAL } from './life-cast';
import { paneBox, type Senses } from './life-plan';
import { slabBox, type Carpet } from './slab';
import { LoopHealth, type HealthReading, type LoopSample } from './loop-health';
import { PlaybackManager, releaseAfterMs } from './playback';
import { inTime } from './in-time';
import { loadPosterCanvas, type PosterResult } from './poster';
import type { TileRect, ViewRect } from './priority';
import { FloorRest } from './rest';
import { dropSpare, dropSpareSoon } from './spare';
import { nearestPane, strayed } from './stray';
import { ProjectTile } from './tile';
import { WallVideo } from './wall';
import { readWallMemory, sessionStore, writeWallMemory, type WallMemory } from './wall-watch';

export interface WorldHooks {
  onCoords(x: number, y: number): void;
  /** the graphics card was taken away and has not come back: this floor will not be seen again (watchCard) */
  onLost(): void;
}

/** How long a lost graphics card is waited for, ms: a browser that gives it back does so within a second or two. */
const LOST_MS = 3000;

/** Every text from here down is written again at the next frame. */
function freshTexts(c: Container): void {
  if (c instanceof Text) c.unload();
  for (const child of c.children) freshTexts(child);
}

/** How long the floor waits for its chapter's posters before it stands with the ones it has, ms. */
const POSTER_WAIT = 2500;

const WAITING_W = 16;

/** What a pane rests on while its poster is still on its way: the floor's dark, inside the pane's own frame and name.
 *  Marked degraded, so the pane also asks again when it wakes (tile.ts healMedia). */
function waitingPoster(): PosterResult {
  const canvas = document.createElement('canvas');
  canvas.width = WAITING_W;
  canvas.height = 9;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#0A0A12';
  ctx.fillRect(0, 0, WAITING_W, 9);
  return { canvas, degraded: true };
}

/** The overseer's eyes stay on a pointer this long after it last moved, ms; then they go back to the house. */
const EYED = 6000;
/** How long the films' loops leave the line to the floor's own designs, ms. */
const LOOPS_WAIT = 6000;
/** so many panes at once fetch their whole loop beside the small copy they play (lib/small-loops.ts) */
const FINER_AT_ONCE = 3;
/** ...and the shade over him reaches this far past the page's words, screen px. */
const PAST = 44;

/** What the header takes at the top of the floor, and the readouts at its foot, screen px: no figure idles there. */
const HEAD = 96, FOOT = 40, SHADE = 72;

export { dropEngine, readyDesigns }; // (the page asks for the designs with the floor's own module, under the loading screen; the engine's end where its card is gone)
export { readyPosters } from './poster'; // (...and for the other tabs' posters once its first floor stands)

export class WorksWorld {
  tiles = new Map<string, ProjectTile>();
  /** the page's one engine and its camera (works/engine.ts): this floor's while it stands, never its to destroy */
  protected app!: Application;
  protected worldC!: Container;
  protected tilesLayer = new Container();
  protected fxLayer = new Container();
  protected fieldsC!: Container;
  protected debrisC!: Container;
  private misreg: Misreg | null = null;
  private bursts: Burst[] = [];
  private exiting = false;
  protected pan!: PanController;
  protected hooks!: WorldHooks;
  hoveredSlug: string | null = null;
  playback!: PlaybackManager;
  private desat = new ColorMatrixFilter();
  private labelEl = document.getElementById('tile-label');
  private entering = false;
  /** the film whose hidden link (#sr-projects, pages/works.ts) holds the keyboard's focus; null once the focus has left
   *  the list (blurProject), so a glide still on its way wakes nothing */
  private focusSlug: string | null = null;
  /** the pane the keyboard's glide woke, while it is still the one awake: the focus leaving puts it back to sleep. Any
   *  sleep ends it (unhover), and so does the pointer moving onto it (followPointer), so a pane the pointer has woken
   *  or come onto since is never taken for the keyboard's */
  private keySlug: string | null = null;
  /** a mouse's or a pen's press, of any button, is under way on the pane the keyboard woke (watchPress), and its own
   *  mousedown has not yet taken the focus (blurProject); its release, or the pane put down, ends it */
  private keyPressed = false;
  /** the quality subscription (lib/quality.ts) — dropped in destroy(), or a dead world would keep re-tuning */
  private offQuality: (() => void) | null = null;
  /** the page's lifecycle listeners (watchPage) — dropped in destroy() */
  private offPage: (() => void) | null = null;
  /** enter()'s Back-restore listener and its 4 s failsafe — disarmed in destroy(): a chapter flip can tear the floor
   *  down while its film is opening, and a dead floor's restore threw on the Back (Pixi has let go of its ticker) */
  private offEnter: Array<() => void> = [];
  /** the floor has been taken down, whole or half built */
  private gone = false;
  /** what the floor has put on the engine (its ticker, its renderer, its canvas), each with its way off again */
  private offEngine: Array<() => void> = [];
  /** the page's last lifecycle event, for the readout (`?stats=1`) */
  private pageEvent: { name: string; at: number } | null = null;

  /** the floor stands still while the page shows its list of films (pause/resume) */
  private paused = false;
  /** ...and while the page lies in the browser's back cache (goAway/comeBack) */
  private away = false;
  /** ...and while the graphics card is gone (watchCard) */
  private blind = false;

  /** WHAT THE FLOOR PLAYS (lib/quality.ts floorMode; owner 2026-11-24: one combined video per chapter "for weak
   *  machines only"): each pane's own loop, or the chapter's wall video as tiles, or neither. Worked out when the
   *  floor is built (a load, a chapter flip, the return from THE LIST) and at once when the tier steps down or the
   *  wall's own watch gives a verdict. A step up changes no video until the next build. */
  mode: FloorMode = 'own';
  /** the floor's designs are still coming: the films leave them the line (works/designs.ts) */
  private yields = false;
  /** the chapter this floor shows: its wall's key in the manifest (`human`, `machine`) */
  private chapter = '';
  private wall: WallVideo | null = null;
  /** the films with a tile in the wall that is playing or about to: their panes need no loop of their own */
  private tiled = new Set<string>();
  /** what the wall's watch found this session, and the wall files that failed in it (works/wall-watch.ts) */
  private wallMem: WallMemory = { verdict: 'ok', failed: [] };
  /** THE LOOPS' HEALTH (works/loop-health.ts): read once a second and shown on the readout (`?stats=1`). Ship A acts
   *  on no reading: the numbers are set after the old laptop has been read. */
  private health = new LoopHealth();
  private healthNow: HealthReading = { counted: 0, presented: null, due: null, judged: false, failed: false };
  private healthClock = 0;
  /** the awake pane's lift: the scale its preview stands at (hoverFit, hoverFitIn) */
  private lift = 1;
  /** how far the awake pane's card stands from where its pane lies, screen px (nudgeAt) */
  private nudge = { x: 0, y: 0 };
  /** the keyboard's focus woke the awake pane */
  private wokenByKey = false;
  /** where the awake pane's caption stands from its card's centre (plate px), and the zoom it was placed at */
  private caption: { dx: number; dy: number; zs: number; left: number; top: number } | null = null;
  /** ms before the floor may be judged strayed (a chapter's panes are still flying in) */
  private strayHold = 0;
  /** a weak device draws less often while nothing is touched (works/rest.ts) */
  private rest = new FloorRest();

  /** the floor's held places — unlit screens keeping spots for films to come */
  protected blanks: BlankPane[] = [];
  life: FloorLife | null = null;
  /** the living scene on the floor's slab (works/meadow/) */
  meadow: Meadow | null = null;
  /** the teddy (works/teddy/view.ts); null on a floor that has none yet */
  teddy: FloorTeddy | null = null;
  /** the giant beyond the house (works/overseer/), and where he sits */
  overseer: Overseer | null = null;
  private seat: { carpet: Carpet; at: Seat } | null = null;
  /** where the pointer, or a finger, was last seen, screen px, and when */
  private seen: { x: number; y: number; at: number } | null = null;
  /** how much light is left on the cast and the meadow, on the teddy's own layer, on the overseer */
  private lit = { ground: 1, front: 1, god: 1 };
  /** the film he has hold of and where it lies; how far the ground is dimmed for a film awake; his lights-out */
  private tugged: { tile: ProjectTile; x: number; y: number } | null = null;
  private ground = 1;
  private dark = false;
  /** the floor's open gaps — measured like held places, never put on the floor: nothing drawn, nothing to hover */
  protected gaps: BlankPane[] = [];

  /** where a mouse's pointer is on the floor's canvas, screen px; null when it is off it */
  private pointerAt: { x: number; y: number } | null = null;
  /** ...and where no film lies under it: the mouse on the bare floor, or on whoever stands there */
  private handAt: { x: number; y: number } | null = null;

  /** what the category tabs stand higher than one row, screen px (constants.tabsOver): the preview, its caption and the
   *  cast keep clear of the tabs as they really stand */
  private over = 0;
  /** measured when the floor is built, on a resize, at a hover and when THE LIST closes; never per frame */
  private measureTabs(): number {
    const tabs = document.getElementById('ch-switch');
    const row = tabs?.querySelector('button')?.getBoundingClientRect().height ?? 0;
    this.over = tabsOver(tabs?.getBoundingClientRect().height ?? 0, row) ?? this.over;
    return this.over;
  }

  /** the page's chrome that stands over the floor, as it is drawn now, in the canvas's px: the brand, the header's links
   *  and switches, the legend's words, the list button, the tabs. The opening keeps every pane clear of it
   *  (opening.ts wholeOpening): of `all` on a tablet, of the header's corners alone on a PC, whose wall fills the window
   *  behind the rest (a soft shade lies under those words: components.css). Hidden pieces are left out. */
  private chrome(all: boolean): Box[] { return this.boxesOf(all ? '.brand, .nav-links, .hud-tr, .floor-hint .fh-text, .view-toggle, #ch-switch' : '.brand, .nav-links, .hud-tr'); }
  private boxesOf(which: string): Box[] {
    const at = this.app.canvas.getBoundingClientRect();
    const out: Box[] = [];
    for (const el of document.querySelectorAll<HTMLElement>(which)) {
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) continue;
      // (the list button has no words until the page has named its view, after the floor is built: 112 x 36 with them)
      const w = el.className === 'view-toggle' ? Math.max(r.width, r.height * 3.2) : r.width;
      out.push({ x: r.left + r.width / 2 - w / 2 - at.left, y: r.top - at.top, w, h: r.height });
    }
    return out;
  }

  /** ...and where they stood when they were last looked at, for the cast: every two seconds at most, never per frame */
  private words: Box[] = [];
  /** ...and the foot's two readouts */
  private readouts: Box[] = [];
  private wordsAt = -Infinity;

  /** How deep the page's words reach over the overseer from the window's top and foot, screen px (looked at with the cast's
   *  words; the list button brings a ground of its own). */
  private reach = { top: 0, foot: 0 };
  private measureReach(): void {
    const at = this.app.canvas.getBoundingClientRect(), foot = document.getElementById('ch-switch')?.getBoundingClientRect();
    const tops = [...document.querySelectorAll('.nav-links, .hud-tr, .floor-hint .fh-text')].map((el) => el.getBoundingClientRect()).filter((b) => b.height);
    this.reach = { top: Math.max(0, ...tops.map((b) => b.bottom - at.top)) + PAST, foot: (foot?.height ? at.bottom - foot.top : 0) + PAST };
  }
  /** What the overseer sees. */
  private sight(): Sight {
    const s = this.worldC.scale.x || 1, film = this.hoveredSlug ? this.tiles.get(this.hoveredSlug) : undefined;
    const eyed = this.seen && performance.now() - this.seen.at < EYED ? this.seen : null;
    return {
      view: this.viewRect(),
      at: film ? { x: film.x, y: film.y } : eyed && { x: (eyed.x - this.worldC.x) / s, y: (eyed.y - this.worldC.y) / s },
      words: this.reach,
      dark: this.dark,
      film: film !== undefined,
    };
  }

  /** The screen changed under the floor: set by create() once the floor has opened */
  private refit: (() => void) | null = null;

  /** What the cast can tell of the floor (works/life-plan.ts): the pointer, the film that is awake, what is in view. The teddy (`his`) is
   *  up to four tenths of a window tall: down to the foot he has all of it, the readouts and the tabs apart. (The header lies on a shade: where that
   *  leaves a third of what is under it and less, `SHADE` px, is closed to him; on a touch screen, where it is deeper, all of it.) */
  private senses(his = false): Senses {
    const s = this.worldC.scale.x || 1;
    const tile = this.hoveredSlug ? this.tiles.get(this.hoveredSlug) : undefined;
    // (what is in view AND clear of the page's chrome: under the header, over the foot's readouts, and off the words
    // between, each where it stands. Until 2026-12-29 the legend and the tabs closed the whole width beside them, and
    // the wall that fills the window leaves the cast the corners there)
    const v = this.viewRect(), top = HEAD / s, foot = FOOT / s, now = performance.now();
    if (now - this.wordsAt > 2000) { this.wordsAt = now; this.words = this.chrome(true); this.readouts = this.boxesOf('.hud-bl, .hud-br'); this.measureReach(); }
    const x = this.worldC.x, y = this.worldC.y;
    return {
      pointer: this.pointerAt && !this.pan.dragging
        ? { x: (this.pointerAt.x - this.worldC.x) / s, y: (this.pointerAt.y - this.worldC.y) / s } : null,
      awake: tile ? paneBox(tile.x, tile.y, tile.cw, tile.ch, tile.sizeMul) : null,
      view: his ? v : { x: v.x, y: v.y + top, w: v.w, h: Math.max(0, v.h - top - foot) },
      avoid: [
        { x: v.x, y: v.y, w: v.w, h: his && finePointer() ? SHADE / s : top }, ...(his ? [] : [{ x: v.x, y: v.y + v.h - foot, w: v.w, h: foot }]),
        ...(his ? [...this.words, ...this.readouts] : this.words).map((b) => ({ x: (b.x - 10 - x) / s, y: (b.y - 10 - y) / s, w: (b.w + 20) / s, h: (b.h + 20) / s })),
      ],
    };
  }

  /** A poster that came after the floor stood: the pane's resting picture alone changes, under whatever plays over it.
   *  (A file that failed brings the generated fallback, which at least carries the film's colour: only onto a pane still
   *  waiting, never over a poster the pane has fetched for itself since.) */
  takePoster(tile: ProjectTile, r: PosterResult): void {
    if (tile.destroyed) return; // (its floor has gone at a chapter flip)
    const s = tile.posterSprite, old = s.texture;
    if (r.degraded && old.width !== WAITING_W) return;
    s.texture = Texture.from(r.canvas);
    s.width = tile.cw;
    s.height = tile.ch;
    old.destroy(true);
  }

  /** every pane on the floor, lit or not — what the flights and the bounds move over */
  protected panes(): Array<Container & { placed: Berth; extentX(): number; extentY(): number }> {
    return [...this.tiles.values(), ...this.blanks];
  }

  /** A floor on the page's engine. One that fails half-way takes itself down again, and the engine with it: the next try
   *  starts from nothing. */
  static async create(host: HTMLElement, items: FloorItem[], hooks: WorldHooks, chapter: string): Promise<WorksWorld> {
    const w = new WorksWorld();
    w.hooks = hooks;
    w.chapter = chapter;
    w.wallMem = readWallMemory(sessionStore());
    try {
      await w.build(host, items);
      return w;
    } catch (e) {
      if (w.app) w.destroy();
      dropEngine();
      throw e;
    }
  }

  private async build(host: HTMLElement, items: FloorItem[]): Promise<void> {
    const w = this;
    /** a category with nothing in it yet: its wall is measured and not drawn (works/open-floor.ts) */
    const bare = !items.length, stream = floorStream(items);
    quality.floorBuilt(); // (the long frames of a build are its own work, not stalls: lib/quality.ts)

    const { app, camera } = await takeEngine(host);
    w.app = app;
    w.worldC = camera;
    w.watchCard();
    app.ticker.maxFPS = tickFps(maxFpsFor(quality.tier())); // (lib/quality.ts: the display's rate at FULL, 60 at BALANCED, 30 at LITE)

    // the layout runs on the whole stream (held places and open gaps keep their spots); only films get posters
    const projects = stream.filter((it): it is Project => !isBlank(it));
    // ONE POSTER THAT NEVER ANSWERS KEEPS NOTHING BACK (it kept the whole floor black, after the loading screen had
    // closed): past POSTER_WAIT the floor stands, and a late poster goes onto its pane the moment it comes
    const loads = projects.map((p) => loadPosterCanvas(p));
    const posters = await Promise.all(loads.map((l) => inTime(l, POSTER_WAIT)));
    const placed = floorLayout(stream);
    const placedBySlug = new Map(placed.map((pl) => [pl.slug, pl]));

    // THE FLOOR IS BUILT IN SLICES (lib/turns.ts): in one piece it stopped a slow laptop's page, and the static over it, for
    // more than a second at every change of tab. The panes come as many a frame as fit, each poster handed to the card in its
    // pane's own turn; then the furniture, the cast, the meadow, the teddy and the overseer, a frame to breathe after each.
    // The camera stays off the stage meanwhile and the stage hears nobody, so a floor half built is neither seen nor touched.
    w.tilesLayer.sortableChildren = true;
    await Promise.all(projects.map((p, i) => inTurn(() => {
      if (w.gone) return; // (another pane's turn failed, and took the floor down)
      const pl = placedBySlug.get(p.slug)!;
      const tile = new ProjectTile(p, pl, posters[i] ?? waitingPoster());
      if (!posters[i]) void loads[i].then((r) => w.takePoster(tile, r));
      w.tiles.set(p.slug, tile);
      w.tilesLayer.addChild(tile);
      app.renderer.texture.initSource(tile.posterSprite.texture.source);
    })));
    for (const it of stream) {
      if (!isBlank(it)) continue;
      const pane = new BlankPane(placedBySlug.get(it.slug)!);
      // an open gap (owner 2026-09-27: "remove the pane where MISTCHILD once stood") is measured but never put on the
      // floor — the cell grid shows through, as all around the carpet; measured, because a corner of the band is an
      // extreme of the carpet: unmeasured, the carpet shrank and the furniture ringing it slid in toward the corner
      if (it.gap) { w.gaps.push(pane); continue; }
      w.blanks.push(pane);
      w.tilesLayer.addChild(pane);
    }
    // the floor's mode rations the panes' own loops: how many, which panes, never under THE LIST, and how long a
    // sleeping pane keeps its video (the floor's panes are its chapter's films: a desktop plays a chapter whole)
    w.playback = new PlaybackManager(w.tiles, {
      cap: () => ownLoopCap(w.mode, quality.tier(), isMobile(), w.tiles.size),
      mayPlay: (slug) => w.mode === 'own' || w.mode === 'posters' || (w.mode !== 'starved' && !w.tiled.has(slug)),
      paused: () => w.paused,
      releaseAfter: () => releaseAfterMs(w.mode),
    });
    // ...and on a floor of own loops each pane opens with the small copy that fills it (lib/small-loops.ts)
    const dense = () => (w.mode === 'own' || w.mode === 'posters' ? (w.worldC.scale.x || 1) * app.renderer.resolution : 0);
    for (const tile of w.tiles.values()) tile.dense = dense;

    // THE TIER, LIVE (lib/quality.ts; owner 2026-09-28: "the website automatically adapts to any computer strength"):
    // on a change the canvas re-sizes at the tier's resolution, the ticker takes its cap, the carpet's hover filter
    // comes or goes, the glows follow, and the loops re-count on the next playback pass. Nothing reloads.
    let tierWas = quality.tier();
    const onTier = (t: Tier): void => {
      app.renderer.resize(app.screen.width, app.screen.height, dprCap());
      app.ticker.maxFPS = tickFps(maxFpsFor(t));
      if (w.hoveredSlug) w.tilesLayer.filters = t > 0 ? [w.desat] : [];
      for (const tile of w.tiles.values()) tile.retune();
      // THE FLOOR'S VIDEO: a step down switches at once; a step up waits for the next build, so no machine downloads
      // the wall and then a chapter of loops in one view. (Under THE LIST nothing plays: resume() works the mode out.)
      const mode = w.paused ? w.mode : modeAfterTierChange(w.mode, tierWas, t, w.facts());
      tierWas = t;
      if (mode !== w.mode) w.takeMode(mode);
      else w.playback.update(w.viewRect(), w.hoveredSlug);
    };

    w.desat.saturate(-0.35, false);
    for (const tile of w.tiles.values()) {
      const slug = tile.project.slug;
      tile.on('pointertap', (e) => {
        // Pixi sends this tap for every mouse button, after its rightclick or click. A middle click opens the film in a
        // new tab (a canvas has no link of its own) and does nothing else: no burst, and this page stays as it stands (a
        // call made on the owner's behalf; a mouse's only)
        if (e.button === 1 && finePointer()) {
          window.open(`/project.html?p=${encodeURIComponent(slug)}`, '_blank', 'noopener');
          return;
        }
        // any other button but the main one is the browser's (a right click its menu), as on the homepage (pages/index.ts)
        if (e.button !== 0) return;
        if (w.pan.lastGestureDist > 8) return; // that was a drag, not a tap
        if (finePointer()) { w.enter(slug); return; }
        if (w.hoveredSlug === slug) w.enter(slug);
        else w.hover(slug);
      });
      w.watchPress(tile, slug);
    }
    const onSize = () => { app.stage.hitArea = app.screen; w.measureTabs(); w.refit?.(); };
    w.measureTabs();
    app.stage.on('pointertap', (e) => {
      // (the main button only: a right or a middle click on the dark floor is the browser's, as on a pane)
      if (e.target !== app.stage || e.button !== 0 || w.pan.lastGestureDist > 8) return;
      // a press on the floor's dark: the figure standing there does its trick
      const zs = w.worldC.scale.x || 1;
      const px = (e.global.x - w.worldC.x) / zs, py = (e.global.y - w.worldC.y) / zs;
      if (!w.teddy?.poke(px, py)) w.life?.poke(px, py);
      w.unhover();
    });
    // hover follows the pointer: on every move, the pane under it is the one awake (paneToWake says why the panes'
    // own pointerover/pointerout could not be trusted)
    const see = (e: { global: { x: number; y: number } }): void => { w.seen = { x: e.global.x, y: e.global.y, at: performance.now() }; };
    app.stage.on('pointerdown', see); // (a tablet's finger is seen where it lands and while it drags)
    app.stage.on('globalpointermove', (e) => {
      see(e);
      if (!finePointer()) return;
      const over = document.elementFromPoint(e.clientX, e.clientY) === app.canvas; // (asked once a move)
      w.pointerAt = over ? { x: e.global.x, y: e.global.y } : null;
      w.handAt = over && e.target === app.stage ? w.pointerAt : null;
      let hit: string | null = null;
      for (let o = e.target as Container | null; o; o = o.parent) if (o instanceof ProjectTile) { hit = o.project.slug; break; }
      // only the floor itself wakes a pane: Pixi hit-tests every pointer move on the whole document, so a pane lying
      // under the page's chrome woke — lifted, looped, and took the cursor's label as ENTER ▸ — while the pointer was
      // on a chapter tab (found fixing the owner's stuck SWITCH ▸, 2026-09-27)
      const onFloor = hit !== null && over;
      const next = paneToWake(hit, onFloor, w.hoveredSlug, w.pan.dragging);
      w.followPointer(next);
    });
    // the pointer left the floor's canvas, for the page's chrome or out of the window: no pane stays awake
    const onLeave = () => {
      if (finePointer()) w.unhover();
      w.pointerAt = w.handAt = null; // (and the cast loses sight of it)
    };

    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (const t of [...w.panes(), ...w.gaps]) {
      minX = Math.min(minX, t.x - t.extentX());
      maxX = Math.max(maxX, t.x + t.extentX());
      minY = Math.min(minY, t.y - t.extentY());
      maxY = Math.max(maxY, t.y + t.extentY());
    }
    const carpet: Carpet = { minX, maxX, minY, maxY, wall: wallBox(placed) };
    // the graphic furniture rings the carpet, so the pannable region has to reach
    // past it — but only far enough to frame it, never far enough to get lost in
    // black
    const halo = Math.max(WORLD_PAD, (maxX - minX) * 0.3, (maxY - minY) * 0.45);
    minX -= halo; maxX += halo; minY -= halo; maxY += halo;

    const seat = seatOf(carpet);
    w.fieldsC = buildFields(carpet, seat);
    w.debrisC = buildDebris(placed, seat);
    w.worldC.addChild(w.fieldsC, w.debrisC, w.tilesLayer, w.fxLayer);
    await breath();
    w.seat = { carpet, at: seat };
    /** how far out the wall may go, and the scale this window opens it at (the opening, just below) */
    let openedAt = Infinity, opensAt = 0;
    // full pinch-out on any device reveals what a ~1920px desktop sees —
    // a phone reaches ~0.2, a tablet ~0.4, a wide screen keeps 0.5
    const minZoom = () => Math.max(0.16, Math.min(0.5, app.screen.width / 1920));
    // the opening shows the whole chapter (works/opening.ts `tabletOpening`; a PC's `wholeOpening`), which may lie
    // further out than that floor: the pinch and the wheel can always get back out to where the floor opened, no further
    // (a PC opens fully zoomed out: owner, 2026-11-25; on a wide screen that is nearer than 0.5 since 2026-12-29)
    const zoomFloor = () => (finePointer() && openedAt < Infinity ? openedAt : Math.min(minZoom(), openedAt));
    w.pan = new PanController(
      host,
      { minX: -Math.max(maxX, w.seat.at.far), maxX: -minX, minY: -maxY, maxY: -minY }, // (as far right as the overseer needs)
      // pinch-to-zoom drives the world container's scale; the controller keeps the
      // point under the fingers fixed and scales the pan bounds to match
      {
        get: () => w.worldC.scale.x || 1,
        set: (s) => w.worldC.scale.set(s),
        center: () => ({ x: app.screen.width / 2, y: app.screen.height / 2 }),
        min: zoomFloor,
      },
      // the visitor's hand on the wall stops whatever glides it (the return from empty floor, a tapped pane coming to
      // the middle, the keyboard's focus): never the move onto a film that is opening
      () => { if (!w.entering) gsap.killTweensOf(w.pan.pos); },
    );

    // a press that begins on the teddy is a hand on him: the wall stays (a second finger still pinches)
    w.pan.keeps = (x, y) => w.onTeddy(x, y);

    // THE FIRST FRAME (works/opening.ts), decided as the floor is built, like the rest: a mouse opens FULLY ZOOMED
    // OUT on the whole category (owner, 2026-11-25: "for PC's work section when first booting up, I want the view to
    // already be maxed zoomed out"), which fills the window since 2026-12-29 ("I want all panes' size bigger"); a tablet
    // on the whole category too, clear of every word (owner: "Zoom out on iPad"; "A: Whole wall on screen"); a
    // phone-shaped touch screen on one whole featured pane (owner's testers, 2026-09-27).
    // (the panes as they rest, measured before any is lifted: the same ones open the floor again when the screen turns)
    const rests = [...w.tiles.values()].map((t) => ({ x: t.x, y: t.y, halfW: t.extentX(), halfH: t.extentY(), card: { w: t.cw * t.sizeMul, h: t.ch * t.sizeMul }, featured: t.project.tileSize === 'large' }));
    if (bare) rests.push(...w.gaps.map((g) => ({ x: g.x, y: g.y, halfW: g.extentX(), halfH: g.extentY(), card: { w: CARD_W * g.sizeMul, h: CARD_H * g.sizeMul }, featured: false })));
    const opening = () => openingFor(
      rests,
      { w: app.screen.width, h: app.screen.height },
      finePointer(),
      minZoom(),
      w.chrome(!finePointer()),
    );
    const frame = opening();
    if (frame) {
      openedAt = frame.scale;
      opensAt = frame.scale;
      w.worldC.scale.set(frame.scale);
      w.pan.panTo(frame.x, frame.y);
    }
    // THE SCREEN TURNS (finding audit-tablet-1, 2026-12-23): a tablet opened on its side and turned upright kept the
    // sideways opening, its outer films off the screen, and the pinch could go no further out. A tablet's turn, and any
    // new size of a PC's window, works the opening out afresh: the zoom's floor follows it at once, and a wall still
    // standing where it opened opens again. A wall the visitor has moved, a film awake or opening, stays as it is.
    // Under THE LIST the page's chrome is not where the wall has it: the wall is fitted as it comes back (resume), a
    // floor built under the list too.
    const underList = () => document.getElementById('app')?.classList.contains('is-list') === true;
    let opened = frame, size = underList() ? { w: 0, h: 0 } : { w: app.screen.width, h: app.screen.height };
    w.refit = () => {
      if (w.paused) return;
      const now = { w: app.screen.width, h: app.screen.height }, was = size;
      if (w.exiting || !reopens(was, now, finePointer())) return; // (a tier change re-sizes too, to the same size)
      size = now;
      const next = opening(), s = w.worldC.scale.x;
      if (!next || !opened) return;
      const asOpened = Math.abs(s - opened.scale) < 1e-6
        && (!finePointer() || Math.hypot(w.pan.pos.x - opened.x, w.pan.pos.y - opened.y) < 1);
      opened = next;
      opensAt = next.scale;
      if (asOpened && !w.hoveredSlug && !w.entering && !w.pan.dragging) {
        openedAt = next.scale;
        gsap.killTweensOf(w.pan.pos);
        w.worldC.scale.set(next.scale);
        w.pan.panTo(next.x, next.y);
      } else openedAt = Math.min(next.scale, s); // (never a floor over where the wall stands: the next pinch would jump)
    };

    // THE FLOOR'S LIFE (works/life.ts; owner 2026-11-29: "more of those 3D pixel animated elements ... floating around
    // in the Work section in the dark space"): the cast, on one layer over the furniture and under every pane, so
    // nothing of it can stand over a film. A held place counts as a film; an open gap is free ground. The owner chose
    // "The usual · 18" of three shown; a floor built at LITE takes the few (works/life-cast.ts).
    const ground = {
      panes: [
        ...[...w.tiles.values()].map((t) => paneBox(t.x, t.y, t.cw, t.ch, t.sizeMul)),
        ...w.blanks.map((b) => paneBox(b.x, b.y, CARD_W, CARD_H, b.sizeMul)),
      ],
      closed: [slabBox(carpet)],
      world: { minX, maxX, minY, maxY },
    };
    w.life = mountLife(app, w.worldC, {
      ...ground,
      carpet,
      seed: (Math.random() * 0xffffffff) >>> 0,
      density: quality.tier() > 0 ? USUAL : FEW,
      light: (x, y) => castLight(floorLight(seat, x, y)),
      senses: () => w.senses(),
      dot: () => castDot(opensAt || 0.5, finePointer()),
    });
    w.worldC.addChildAt(w.life.layer, 2);
    await breath();
    // THE MEADOW (works/meadow/; owner 2026-12-27: a steampunk house, a meadow and a lake with a robot who fishes, where
    // the flat slab was): over the furniture and the cast, whose figures never stand on it and pass behind its trees,
    // and under every pane.
    w.meadow = mountMeadow(app, w.worldC, carpet, w.fieldsC.getChildByLabel(SLAB_LABEL)!);
    w.worldC.addChildAt(w.meadow.layer, 3);
    await breath();
    // THE TEDDY (works/teddy/; owner 2026-12-28: "super cute, curious like a baby bear cub", "a kinda small giant"): he
    // stands among the cast, on its layer; `front`, over the meadow and still under every pane, is where he sits at the
    // water's edge and where his eyes show with the lights out.
    const home = atHome(rests);
    w.teddy = mountTeddy(app, w.worldC, {
      panes: ground.panes, round: bare ? w.gaps.map((g) => paneBox(g.x, g.y, CARD_W, CARD_H, g.sizeMul)) : ground.panes, films: w.tiles.size, closed: ground.closed, carpet, world: ground.world, life: w.life,
      seed: (Math.random() * 0xffffffff) >>> 0,
      senses: () => w.senses(true),
      hand: () => w.hand(),
      tug: (i, by) => w.tug(i, by),
      lights: (on) => { w.dark = !on; w.lightGround(on ? 0.3 : 0.09); },
      home,
    });
    w.worldC.addChildAt(w.teddy.front, 4);
    await breath();
    // THE OVERSEER (works/overseer/; owner 2026-12-29: "an impossible giant ... looking down on the panes and everything
    // we've built"): far beyond the house in a deep of his own, over the furniture and under all who live here; the shade under the page's words
    // over him alone; a dark plate right under the films, as far as there are films. With none he has no plate over him, and the focus.
    const wall = carpet.wall!, IN = 6; // (a little inside the films' own edge)
    const sheets = (bare ? [] : wallSheets(placed)).map(({ u0, u1, v0, v1 }) => [floorToWorld(u0 + IN, v0 + IN), floorToWorld(u1 - IN, v0 + IN), floorToWorld(u1 - IN, v1 - IN), floorToWorld(u0 + IN, v1 - IN)]);
    w.overseer = mountOverseer(app, w.worldC, w.seat.at, bare ? null : floorToWorld((wall.u0 + wall.u1) / 2, (wall.v0 + wall.v1) / 2).x, sheets, () => opensAt || w.worldC.scale.x || 1);
    w.worldC.addChildAt(w.overseer.space, 2);
    w.worldC.addChildAt(w.overseer.shade, 3);
    w.worldC.addChildAt(w.overseer.plate, w.worldC.getChildIndex(w.tilesLayer));
    await breath();

    // FROM HERE IN ONE PIECE: the floor goes onto the stage whole, and from now on it moves, plays and answers. Whoever asked
    // for it flies it in before the next frame is drawn (pages/works.ts).
    app.stage.addChild(w.worldC);
    app.stage.eventMode = 'static';
    app.stage.hitArea = app.screen;
    app.canvas.addEventListener('pointerleave', onLeave);
    app.renderer.on('resize', onSize);
    w.offEngine.push(() => {
      app.canvas.removeEventListener('pointerleave', onLeave);
      app.renderer.off('resize', onSize);
    });
    if (!underList()) onSize(); // (the window may have changed, or THE LIST closed, since the opening was measured)

    let coordsClock = 0;
    const tick = (tk: Ticker): void => {
      w.pan.tick(tk.deltaMS);
      w.worldC.position.set(app.screen.width / 2 + w.pan.pos.x, app.screen.height / 2 + w.pan.pos.y);
      coordsClock += tk.deltaMS;
      if (coordsClock > 100) {
        coordsClock = 0;
        w.hooks.onCoords(-w.pan.pos.x, -w.pan.pos.y);
      }
      w.life?.tick(tk.deltaMS);
      w.meadow?.tick(tk.deltaMS, w.viewRect());
      w.teddy?.tick(tk.deltaMS);
      w.overseer?.tick(tk.deltaMS, w.sight());
      if (finePointer()) setCursorHand(w.handAt !== null && (!w.pan.dragging || w.pan.held !== null) && w.onTeddy(w.handAt.x, w.handAt.y)); // (he moves under a resting mouse too)
      w.afterTick(tk.deltaMS);
      w.rest.tick(app.ticker, { x: w.worldC.x, y: w.worldC.y, scale: w.worldC.scale.x, seen: w.seen, busy: w.pan.dragging || w.hoveredSlug !== null || w.entering || w.exiting || w.strayHold > 0 });
    };
    app.ticker.add(tick);
    w.offEngine.push(() => app.ticker.remove(tick));
    // THE FLOOR'S VIDEO, from the machine's class and the tier (lib/quality.ts). Where the loading screen's ceiling came
    // before the floor's designs, the films leave them the line a little longer (works/designs.ts)
    if (!designsCome()) {
      w.yields = true;
      void inTime(readyDesigns(), LOOPS_WAIT).then(() => {
        w.yields = false;
        if (w.offQuality && !w.paused && !w.exiting) w.takeMode(w.modeNow()); // (not a floor that has gone)
      });
    }
    w.takeMode(w.modeNow());
    w.offQuality = quality.on(onTier);
    if (quality.tier() !== tierWas) onTier(quality.tier()); // (it changed while the floor was being built)
    quality.floorBuilt();
    w.watchPage();
    offerFloorReadings(() => w.readings()); // (the readout, ?stats=1: lib/readout.ts)
  }

  /** THE PAGE SHOWS AGAIN (owner, on the iPad: "after a while on tablet, the work section got frozen (no panes playing
   *  stuff)"). A floor restored from the browser's back cache (Back from a film page) comes back with its wall video
   *  paused, and a browser may pause a hidden page's video: the wall plays again the moment the page shows
   *  (works/wall.ts resume; its own watch catches any other pause within 2 s). So do the panes' own loops that the
   *  floor has awake (replayLoops): Chrome paused them all on the way into the back cache, and nothing played them
   *  again until each was panned out of the view and back. Each event is kept for the readout. */
  private watchPage(): void {
    const seen = (name: string) => { this.pageEvent = { name, at: performance.now() }; };
    const onVisibility = () => {
      seen(document.hidden ? 'hidden' : 'shown');
      if (!document.hidden) {
        this.wall?.resume();
        this.replayLoops();
      }
    };
    const onShow = (e: PageTransitionEvent) => {
      if (!e.persisted) return;
      seen('shown from the back cache');
      this.comeBack();
      this.wall?.resume();
      this.replayLoops();
    };
    const onHide = (e: PageTransitionEvent) => {
      seen(e.persisted ? 'left into the back cache' : 'left');
      if (e.persisted) this.goAway();
    };
    const onFreeze = () => seen('frozen');
    const onResume = () => seen('resumed');
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pageshow', onShow);
    window.addEventListener('pagehide', onHide);
    document.addEventListener('freeze', onFreeze);
    document.addEventListener('resume', onResume);
    this.offPage = () => {
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pageshow', onShow);
      window.removeEventListener('pagehide', onHide);
      document.removeEventListener('freeze', onFreeze);
      document.removeEventListener('resume', onResume);
    };
  }

  /** THE PAGE GOES INTO THE BACK CACHE, where the browser may keep it for ten minutes behind the film the visitor opened, with
   *  everything the card holds for it. What the card can have again from the page at once is given back: the posters, the
   *  films' frames, the idle buffers. Nothing is drawn meanwhile, or the next frame would ask for it all again; the canvas
   *  keeps its last picture. The sheets of the cast, the teddy and the overseer stay (95 MB): sent to the card again they
   *  held the first frame after a Back for a quarter of a second on a slow laptop, and Back must be instant. */
  private goAway(): void {
    this.away = true;
    this.app.stop();
    for (const s of this.lent()) s.unload();
    dropSpare();
  }

  /** ...and back out of it: each picture goes onto the card again with the first frame that needs it. A film the browser took
   *  the frames from shows its poster until it has one (it would come back black). */
  private comeBack(): void {
    if (!this.away) return;
    this.away = false;
    this.coverFilms(false);
    this.drawOn();
  }

  /** The panes' pictures, which the page can hand the card again. Never a text's: Pixi draws the next text on its canvas. */
  private lent(): Set<TextureSource> {
    const out = new Set<TextureSource>();
    for (const tile of this.tiles.values()) {
      out.add(tile.posterSprite.texture.source);
      if (tile.videoSprite) out.add(tile.videoSprite.texture.source);
      const wall = this.wall?.textureFor(tile.project.slug);
      if (wall) out.add(wall.source);
    }
    return out;
  }

  /** THE GRAPHICS CARD MAY BE TAKEN AWAY under the page: its driver starts again, a laptop changes cards, too many pages want
   *  it. Pixi takes it back when the browser offers it and sends it each picture again as that is drawn. Not a text's, whose
   *  canvas has gone to other texts since: every text is set afresh. The posters stand over the films until each has a new
   *  frame. Nothing is drawn meanwhile. A card that has not come back after LOST_MS will not: the page is told, and builds
   *  the floor on a new engine (pages/works.ts). A floor half built waits until it stands, a hidden page until it shows. */
  private watchCard(): void {
    const { canvas } = this.app;
    let wait: ReturnType<typeof setTimeout> | undefined;
    const hold = () => {
      clearTimeout(wait);
      wait = setTimeout(() => (this.offPage && !document.hidden ? this.hooks.onLost() : hold()), LOST_MS);
    };
    const onLost = () => {
      this.blind = true;
      this.app.stop();
      hold();
    };
    const onBack = () => {
      clearTimeout(wait);
      this.blind = false;
      freshTexts(this.worldC);
      this.coverFilms(true);
      this.drawOn();
    };
    canvas.addEventListener('webglcontextlost', onLost);
    canvas.addEventListener('webglcontextrestored', onBack);
    this.offEngine.push(() => {
      clearTimeout(wait);
      canvas.removeEventListener('webglcontextlost', onLost);
      canvas.removeEventListener('webglcontextrestored', onBack);
    });
  }

  /** The posters stand over the films until each has a new frame (tile.ts, the frame gate; a wall is built afresh under its
   *  posters): over all of them, or over those alone that have no frame to show. */
  private coverFilms(all: boolean): void {
    const bare = (readyState: number) => all || readyState < 2; // (HAVE_CURRENT_DATA)
    for (const tile of this.tiles.values()) if (tile.video && bare(tile.video.readyState)) tile['armFrameGate'](tile.video);
    if (!this.wall || this.exiting || !bare(this.wall.reading().readyState)) return;
    this.dropWall();
    this.takeMode(this.mode);
  }

  /** The ticker runs again, unless something else holds the floor still. */
  private drawOn(): void {
    if (!this.paused && !this.away && !this.blind) this.app.start();
  }

  /** Every awake pane's own loop that the browser paused plays again (tile.ts replay). Nothing plays under THE LIST
   *  (the floor gave its videos back there), on a floor leaving at a chapter flip, or on a page still hidden. A burst
   *  into a film may still stand at a persisted pageshow: its own restore (armRestore) runs after this listener and
   *  puts the floor back, and the play plan's next pass sleeps or wakes the panes for the view it leaves. */
  private replayLoops(): void {
    if (this.paused || this.exiting || document.hidden) return;
    for (const tile of this.tiles.values()) tile.replay();
  }

  private playClock = 0;
  private finerClock = 0;
  private shimmerClock = 0;
  private strayClock = 0;
  private lastPlayPos = { x: NaN, y: NaN };
  private lastRestPos = { x: NaN, y: NaN };

  protected afterTick(dtMs: number): void {
    // a world on its way out must not churn: no playback wakes (each one can
    // spin up a fresh video decoder mid-flip), no shimmer ticks
    if (this.exiting) return;
    this.followCaption();
    this.returnIfStrayed(dtMs);
    this.playClock += dtMs;
    const moved = Math.hypot(this.pan.pos.x - this.lastPlayPos.x, this.pan.pos.y - this.lastPlayPos.y);
    if (this.playClock > 300 || moved > 60 || Number.isNaN(moved)) {
      this.playClock = 0;
      this.lastPlayPos = { x: this.pan.pos.x, y: this.pan.pos.y };
      this.playback.update(this.viewRect(), this.hoveredSlug);
    }
    this.finerClock += dtMs;
    if (this.finerClock >= 100 && !this.entering) {
      this.finerClock = 0;
      this.refineFilms();
    }
    this.healthClock += dtMs;
    if (this.healthClock >= 1000) {
      this.healthClock = 0;
      this.readHealth();
    }
    // sleeping posters get occasional glitch ticks — the floor never looks frozen
    this.shimmerClock += dtMs;
    if (this.shimmerClock > 380 && quality.tier() > 0) { // (LITE: the loops are the life)
      this.shimmerClock = 0;
      // (a pane showing its tile of the wall is moving already: the tick is for a pane resting on its poster)
      const sleeping = [...this.tiles.values()].filter((t) => t.mode === 'sleep' && !t.hasWall());
      if (sleeping.length) {
        sleeping[Math.floor(Math.random() * sleeping.length)].shimmer();
      }
    }
  }

  /** The panes drawn larger than their small copies fetch their loops (tile.ts refine), the pointed one first, a few at a
   *  time: each has two videos until its loop has caught up. */
  private refineFilms(): void {
    const now = performance.now(), first = this.hoveredSlug ? this.tiles.get(this.hoveredSlug) : undefined;
    let coming = first?.refine(now, true, true) ? 1 : 0;
    for (const tile of this.tiles.values()) if (tile !== first && tile.refine(now, coming < FINER_AT_ONCE)) coming++;
  }

  /** One reading of the panes' own loops: each video's frames presented against the frames due at its loop's frame
   *  rate (the manifest's, from the wall's map; 24 where it lists none). A hidden page and a paused floor are not
   *  read. */
  private readHealth(): void {
    const now = performance.now();
    const listed = wallFor(this.chapter)?.tiles ?? {};
    const samples: LoopSample[] = [];
    for (const [slug, tile] of this.tiles) {
      const s = tile.loopSample(now, listed[slug]?.fps ?? 24);
      if (s) samples.push(s);
    }
    this.healthNow = this.health.read(now, samples, document.hidden || this.paused);
  }

  /** What the readout shows of the floor (lib/readout.ts): the mode, the wall's reading, the own loops playing and
   *  their health, and the meter: the textures Pixi holds against the budget for this canvas, with every live video's
   *  picture size listed beside it. Read when asked; nothing here runs unless the readout is open. */
  readings(): FloorReadings {
    const canvas = this.app.canvas;
    const entry = this.wall ? wallFor(this.chapter) : null;
    const videos: string[] = [];
    if (entry && this.wall) {
      const k = this.wall.which === 'small' ? 0.5 : 1;
      videos.push(`${entry.width * k}×${entry.height * k}`);
    }
    let playing = 0;
    for (const t of this.tiles.values()) {
      if (t.video) videos.push(`${t.video.videoWidth}×${t.video.videoHeight}`);
      if (t.mode !== 'sleep' && t.hasVideo()) playing++;
    }
    return {
      mode: this.mode,
      wall: this.wall ? this.wall.reading() : null,
      playing,
      health: this.healthNow,
      textures: textureBytes(this.app.renderer),
      videos,
      budget: quality.budget(canvas.width * canvas.height),
      page: this.pageEvent,
      verdict: this.wallMem.verdict,
      contextLost: (this.app.renderer as { gl?: WebGLRenderingContext }).gl?.isContextLost() ?? false,
    };
  }

  /** NEVER LOST IN EMPTY FLOOR (stray.ts; the review's walkthroughs, 2026-09-30): four times a second, once the floor has come
   *  to rest, if the middle of the screen holds no film the floor glides back to the nearest one. Nothing moves under
   *  a finger or a drag, during a fling, or while another glide runs. */
  private returnIfStrayed(dtMs: number): void {
    if (this.strayHold > 0) this.strayHold -= dtMs;
    this.strayClock += dtMs;
    if (this.strayClock < 250) return;
    this.strayClock = 0;
    const still = Math.hypot(this.pan.pos.x - this.lastRestPos.x, this.pan.pos.y - this.lastRestPos.y) < 1;
    this.lastRestPos = { x: this.pan.pos.x, y: this.pan.pos.y };
    if (!still || this.strayHold > 0 || this.entering || this.pan.dragging || this.pan.coasting) return;
    if (gsap.isTweening(this.pan.pos)) return;
    const rects: TileRect[] = [...this.tiles.values()].map((t) => ({
      slug: t.project.slug, cx: t.x, cy: t.y, hw: t.extentX(), hh: t.extentY(),
    }));
    // (the lake and the overseer are places to be, not empty floor)
    const rests = this.seat ? restsOf(this.seat.carpet, this.seat.at, this.viewRect()).slice(0, this.overseer?.state().stands ? 2 : 1) : [];
    if (!strayed(this.viewRect(), [...rects, ...rests])) return;
    const home = nearestPane(this.viewRect(), rects);
    if (!home) return;
    const zs = this.worldC.scale.x || 1;
    gsap.to(this.pan.pos, { x: -home.cx * zs, y: -home.cy * zs, duration: 0.7, ease: 'power2.out' });
  }

  /** The floor stands still while the page shows its list: no pane awake, the ticker stopped, and every video given
   *  back: each pane's own loop and the wall. (Asleep, they kept their decoders and textures under the list for as
   *  long as it showed; and a tier change woke them all: 11 videos playing behind the list, measured 2026-11-24.) */
  pause(): void {
    if (this.paused) return;
    this.unhover();
    this.quietTeddy();
    this.paused = true;
    this.playback.releaseAll();
    this.dropWall();
    this.app.stop();
    dropSpare(); // (what the last film awake was dimmed in, and the overseer's blur: a hundred MB on a large screen)
  }

  /** Back from the list: a build like any other. The mode is worked out anew and the videos come back under the
   *  posters. */
  resume(): void {
    if (!this.paused) return;
    this.paused = false;
    this.measureTabs(); // (under THE LIST the tabs are hidden and cannot be measured: the screen may have turned)
    this.drawOn();
    this.refit?.(); // (the window may have changed under the list)
    quality.floorBuilt();
    this.takeMode(this.modeNow());
  }

  /** The floor's facts: the ladder's half (the tier, the class, the pin, Save-Data) and the wall's (which files may
   *  be tried, and what its watch found this session). */
  private facts(): FloorFacts {
    const e = wallFor(this.chapter);
    const failed = this.wallMem.failed;
    return quality.floorFacts({
      wall: e !== null && !failed.includes(e.file),
      small: e !== null && e.small !== null && !failed.includes(e.small),
      verdict: this.wallMem.verdict,
    });
  }

  private modeNow(): FloorMode {
    return this.yields ? 'starved' : floorMode(this.facts()); // (only the pointed pane plays)
  }

  /** Take a mode up. Every switch happens under the posters: the own loops that are leaving are given back, each
   *  pane rests on its poster, the new video starts, and the panes take their tiles once its frame gate has opened
   *  (works/wall.ts). The pointed pane keeps its own loop through it. A change of file is a new wall unit: nothing is
   *  resized in place. */
  private takeMode(mode: FloorMode): void {
    const which = mode === 'wall' ? 'full' : mode === 'wall-small' ? 'small' : null;
    if (this.wall && this.wall.which !== which) this.dropWall();
    const entry = which ? wallFor(this.chapter) : null;
    this.mode = mode;
    this.tiled = new Set(entry ? Object.keys(entry.tiles) : []);
    this.playback.update(this.viewRect(), this.hoveredSlug);
    this.playback.releaseIdle();
    if (entry && which && !this.wall && !this.paused) this.startWall(entry, which);
  }

  private startWall(entry: WallEntry, which: 'full' | 'small'): void {
    const wall: WallVideo = new WallVideo(entry, which, {
      onReady: () => {
        if (this.wall !== wall) return;
        for (const [slug, tile] of this.tiles) tile.setWall(wall.textureFor(slug));
      },
      // the file will not play: remembered for the session, and the floor falls to what is left
      onFail: () => {
        if (this.wall !== wall || this.exiting) return;
        this.wallMem.failed.push(wall.file);
        writeWallMemory(sessionStore(), this.wallMem);
        this.takeMode(this.modeNow());
      },
      // the wall's own watch: the full-size video gives way to its half-size copy, the copy to `starved`; remembered
      // for the session, so the next page does not try again. (A pinned page shows the watch's reading on the
      // readout and obeys nothing.)
      onVerdict: () => {
        if (this.wall !== wall || this.exiting || quality.pinned() !== null) return;
        this.wallMem.verdict = which === 'full' ? 'small' : 'starved';
        writeWallMemory(sessionStore(), this.wallMem);
        this.takeMode(this.modeNow());
      },
    });
    this.wall = wall;
  }

  /** Stop the wall: every pane gives its tile back first, then the unit destroys the one shared source. */
  private dropWall(): void {
    if (!this.wall) return;
    for (const tile of this.tiles.values()) tile.setWall(null);
    this.wall.destroy();
    this.wall = null;
  }

  viewRect(): ViewRect {
    // pan.pos is a screen offset; the visible WORLD rect shrinks as the pinch zooms in
    const s = this.worldC.scale.x || 1;
    return {
      x: (-this.pan.pos.x - this.app.screen.width / 2) / s,
      y: (-this.pan.pos.y - this.app.screen.height / 2) / s,
      w: this.app.screen.width / s,
      h: this.app.screen.height / s,
    };
  }

  panBy(dx: number, dy: number): void {
    this.pan.panBy(dx, dy);
  }

  /** The visitor's hand on the bare floor, world px: a press that began on the teddy, or the mouse where no film lies. */
  private hand(): { x: number; y: number } | null {
    const at = this.pan.held ?? (this.pan.dragging ? null : this.handAt), s = this.worldC.scale.x || 1;
    return at && { x: (at.x - this.worldC.x) / s, y: (at.y - this.worldC.y) / s };
  }
  /** Does this screen point lie on the teddy, and on no film? Then a press there is his (owner, 2026-12-29: "they can pet the
   *  bear"), and the cursor over him is a small hand. */
  private onTeddy(x: number, y: number): boolean {
    const s = this.worldC.scale.x || 1;
    if (this.entering || this.exiting || !this.teddy?.under((x - this.worldC.x) / s, (y - this.worldC.y) / s)) return false;
    const under = this.app.renderer.events.rootBoundary;
    under.rootTarget = this.app.stage; // (Pixi sets it at its first event: a tablet's first touch may come before that)
    return under.hitTest(x, y) === (this.app.stage as unknown);
  }

  /** What lives on the ground, dimmer while a film is awake. */
  private dimGround(alpha: number, duration: number): void {
    this.ground = alpha;
    this.lightGround(duration);
  }
  /** ...and all of it next to dark while the teddy has the lights out: the films alone stay lit. */
  private lightGround(duration: number): void {
    const on = this.dark ? 0.1 : 1;
    // (by colour, never by letting light through: the overseer sits behind them, and he is as bright in the dark as ever)
    gsap.to(this.lit, {
      ground: this.ground * on, front: this.ground, god: this.ground, duration, overwrite: true,
      onUpdate: () => {
        const { ground, front, god } = this.lit;
        for (const o of [this.life?.layer, this.meadow?.layer]) if (o) o.tint = grey(ground);
        if (this.teddy) this.teddy.front.tint = grey(front);
        this.overseer?.light(god);
      },
    });
    for (const o of [this.fieldsC, this.debrisC]) if (o) gsap.to(o, { alpha: on, duration, overwrite: 'auto' });
  }

  /** His paws off the films, the lights on. */
  private quietTeddy(): void { this.tug(-1, null); this.teddy?.letGo(); setCursorHand(false); }

  /** The teddy has hold of a film's edge: it stands `by` world px from its place, in whole screen pixels; null puts it
   *  back exactly. Never a film that is awake, and nothing while the floor is leaving. */
  private tug(i: number, by: { x: number; y: number } | null): void {
    const had = this.tugged;
    if (had && !by) { had.tile.position.set(had.x, had.y); this.tugged = null; return; }
    const tile = had?.tile ?? [...this.tiles.values()][i];
    if (!by || !tile || this.entering || this.exiting || this.paused || tile.project.slug === this.hoveredSlug) return;
    this.tugged = had ?? { tile, x: tile.x, y: tile.y };
    const dev = (this.worldC.scale.x || 1) * this.app.renderer.resolution;
    tile.position.set(this.tugged.x + Math.round(by.x * dev) / dev, this.tugged.y + Math.round(by.y * dev) / dev);
  }

  /** May the posters go undrawn under their films (tile.ts `cover`)? Not while the films' layer is dimmed or fading. */
  private cover(on: boolean): void { if (!on || (!this.hoveredSlug && !this.entering && !this.exiting)) for (const t of this.tiles.values()) t.cover(on); }

  /** `byKey`: the keyboard's focus woke it, not the pointer */
  hover(slug: string, byKey = false): void {
    if (this.entering || this.exiting || this.paused) return; // panes flying out under a still pointer must not wake
    if (this.hoveredSlug === slug) return;
    this.unhover();
    const tile = this.tiles.get(slug);
    if (!tile) return;
    this.quietTeddy(); // (his paws off the films and the lights on, before one of them wakes)
    this.hoveredSlug = slug;
    sound.hover();
    this.fxLayer.addChild(tile); // lift out of the dimmed/desaturated layer
    // LITE (lib/quality.ts): the alpha dim below is the whole cue — a colour-matrix pass over the carpet is a
    // full-screen filter a weak GPU pays for on every frame of the hover
    this.tilesLayer.filters = quality.tier() > 0 ? [this.desat] : [];
    gsap.killTweensOf(this.tilesLayer);
    this.cover(false);
    gsap.to(this.tilesLayer, { alpha: 0.62, duration: 0.35 });
    this.dimGround(0.62, 0.35); // (the cast and the meadow stand back with the carpet)
    tile.wake();
    tile.swapToMontage();
    // THE PREVIEW FITS THE SCREEN. A tall pane (a vertical film's) stands up twice a landscape pane's height: its hover
    // fits the screen's height at the floor's zoom, so the whole frame shows. And no preview is wider or taller than
    // its box (constants.previewBox; the review's walkthroughs, 2026-09-30: pinched in, a phone's preview stood wider than its
    // screen): at the floor's own zoom a landscape pane keeps the plain lift.
    const zs = this.worldC.scale.x || 1;
    const sw = this.app.screen.width;
    const sh = this.app.screen.height;
    const coarse = !finePointer();
    const box = previewBox(sw, sh, coarse, this.measureTabs());
    this.lift = this.liftAt(tile, zs, box);
    tile.enterHover(this.lift);
    // where the lifted card's centre will stand on the screen: where the pane lies…
    let cx = sw / 2 + this.pan.pos.x + tile.x * zs;
    let cy = sh / 2 + this.pan.pos.y + (tile.y - HOVER_LIFT) * zs;
    this.nudge = this.nudgeAt(tile, zs, cx, cy);
    this.wokenByKey = byKey;
    this.standOff(tile, zs);
    cx += this.nudge.x;
    cy += this.nudge.y;
    if (coarse) {
      // …but a touch screen has no pointer to follow, and a tapped pane stood up where it lay: half off the screen, or
      // a sliver at its edge (the review's walkthroughs). The first tap now brings the pane to the middle of its box.
      cx = box.x + box.w / 2;
      cy = box.y + box.h / 2;
      gsap.killTweensOf(this.pan.pos);
      gsap.to(this.pan.pos, {
        x: cx - sw / 2 - tile.x * zs, y: cy - sh / 2 - (tile.y - HOVER_LIFT) * zs,
        duration: 0.45, ease: 'power2.out',
      });
    }
    document.getElementById('app')?.classList.add('is-awake'); // (a phone's legend stands down: components.css)
    setCursorLabel('OPEN ▸'); // (the legend says "click it to open": the cursor says the same word)
    this.showLabel(tile, cx, cy);
    this.playback.update(this.viewRect(), this.hoveredSlug);
  }

  /** The scale a pane's preview stands at, at the floor's zoom `zs`, inside its box. */
  private liftAt(tile: ProjectTile, zs: number, box: { w: number; h: number }): number {
    const most = previewLift(zs, !finePointer());
    return Math.min(
      tile.placed.tall ? hoverFit(tile.ch, tile.sizeMul, zs, this.app.screen.height, most) : most,
      hoverFitIn(tile.cw, tile.ch, tile.sizeMul, zs, box.w, box.h, most),
    );
  }

  /** How far a card lifted past the plain lift moves to stand whole on the screen, clear of the header and the tabs while
   *  there is room (`cx`, `cy`: its centre where its pane lies). A plain lift stands where its pane lies, as ever. */
  private nudgeAt(tile: ProjectTile, zs: number, cx: number, cy: number): { x: number; y: number } {
    if (this.lift <= 1) return { x: 0, y: 0 };
    const k = tile.sizeMul * this.lift * zs, z = posterZoom(), v = this.captionRoom(false);
    const box = previewBox(this.app.screen.width, this.app.screen.height, false);
    return previewNudge(cx, cy, tile.cw * HOVER_M.a * k, tile.ch * HOVER_M.d * k, { x: box.x, y: v.y * z, w: box.w, h: v.h * z }, box);
  }

  /** Move the awake card by its nudge (the pane's pivot: its place on the floor stays its own); null: back home.
   *  A preview lifted past the plain lift lies over several neighbours, and as the pointer's target it would hide them
   *  from the mouse: until it is home again it answers where its pane RESTS, so the pane under the pointer is always the
   *  one awake. (One the keyboard woke keeps its whole card: a press on it, the mouse lying still, opens that film.) */
  private standOff(tile: ProjectTile, zs: number | null): void {
    const { pivot } = tile;
    const x = zs === null ? 0 : 0 - this.nudge.x / zs, y = zs === null ? 0 : 0 - this.nudge.y / zs;
    gsap.killTweensOf(pivot);
    if (zs !== null) {
      const w = tile.cw * tile.sizeMul, h = tile.ch * tile.sizeMul;
      tile.hitArea = this.lift > 1 && !this.wokenByKey
        ? { contains: (px: number, py: number) => onRestingPane(px - pivot.x, py - pivot.y, w, h) } : null;
    }
    if (pivot.x === x && pivot.y === y && !tile.hitArea) return;
    gsap.to(pivot, {
      x, y, duration: zs === null ? 0.4 : 0.5, ease: 'expo.out',
      onComplete: () => { if (zs === null) tile.hitArea = null; },
    });
  }

  unhover(): void {
    if (this.entering) return;
    const slug = this.hoveredSlug;
    if (!slug) return;
    this.hoveredSlug = null;
    this.keySlug = null; // (the keyboard's wake, if this was it, is over)
    this.keyPressed = false; // (and a press on it, whose release Pixi may no longer bring to a pane put down mid-press)
    const tile = this.tiles.get(slug);
    document.getElementById('app')?.classList.remove('is-awake');
    setCursorLabel(null);
    this.hideLabel();
    this.tilesLayer.filters = [];
    dropSpareSoon(); // (what the dimming was drawn into; the next film awake at once keeps it: it draws with it again)
    gsap.killTweensOf(this.tilesLayer);
    gsap.to(this.tilesLayer, { alpha: 1, duration: 0.3, onComplete: () => this.cover(true) });
    this.dimGround(1, 0.3);
    if (tile) {
      tile.restorePreview();
      tile.exitHover();
      this.standOff(tile, null);
      this.tilesLayer.addChild(tile);
    }
    this.playback.update(this.viewRect(), null);
  }

  /** Arm a one-shot bfcache-restore listener. Fires only for a `persisted` pageshow (a Back
   *  restore of this exact tab) and self-removes before running `restore`, so a restore that
   *  itself triggers navigation can never leave a stale listener behind. */
  private armRestore(restore: () => void): void {
    const onShow = (e: PageTransitionEvent) => {
      window.removeEventListener('pageshow', onShow);
      if (e.persisted) restore();
    };
    window.addEventListener('pageshow', onShow);
    this.offEnter.push(() => window.removeEventListener('pageshow', onShow));
  }

  enter(slug: string): void {
    if (this.entering) return;
    const tile = this.tiles.get(slug);
    if (!tile) return;
    this.quietTeddy();
    this.entering = true;
    sound.click();
    // the legend has done its first job (owner's testers, 2026-09-27): remembered, and dimmed from here on
    try { markFloorOpened(localStorage); } catch { /* no storage */ }
    document.getElementById('floor-hint')?.classList.remove('is-fresh');
    const dest = `/project.html?p=${encodeURIComponent(slug)}`;
    // failsafe: if navigation stalls (dev-server hiccup, network), a latched
    // `entering` would deaden every hover until a manual reload — self-heal
    const armFailsafe = (reset: () => void) => {
      const t = window.setTimeout(() => { if (!document.hidden) reset(); }, 4000);
      const gone = () => clearTimeout(t);
      window.addEventListener('pagehide', gone, { once: true });
      this.offEnter.push(() => { gone(); window.removeEventListener('pagehide', gone); });
    };
    setCursorLabel(null);
    this.hideLabel();
    const glitch = new GlitchFilter({ slices: 12, offset: 60 });
    const rgb = new RGBSplitFilter({ red: { x: 4, y: 0 }, green: { x: 0, y: 0 }, blue: { x: -4, y: 0 } });
    this.worldC.filters = [glitch, rgb];
    this.fxLayer.addChild(tile);
    // under pinch zoom the tile is already rendered zs times larger and sits at a
    // zs-scaled screen offset — both the cover target and the camera target follow
    const zs = this.worldC.scale.x || 1;
    const cover =
      (Math.max(this.app.screen.width / (tile.cw * zs), this.app.screen.height / (tile.ch * zs)) * 1.12) /
      tile.sizeMul;
    gsap.killTweensOf(tile.m);
    gsap.killTweensOf(this.pan.pos);
    // where the visitor stood when they pressed: the burst moves the camera onto the film, and a page the browser
    // restores on Back must come back as it was left, not on the burst's close-up (resetBurst)
    const stood = { x: this.pan.pos.x, y: this.pan.pos.y };
    gsap.to(this.pan.pos, { x: -tile.x * zs, y: -tile.y * zs, duration: 0.42, ease: 'power2.in' });
    gsap.killTweensOf(tile.pivot);
    gsap.to(tile.pivot, { x: 0, y: 0, duration: 0.42, ease: 'power2.in' }); // (a preview that stood off its pane)
    gsap.to(tile.m, {
      a: cover, b: 0, c: 0, d: cover,
      duration: 0.46, ease: 'power3.in',
      onUpdate: () => tile.applyMatrix(),
    });
    this.cover(false);
    gsap.to(this.tilesLayer, { alpha: 0, duration: 0.3 });
    const jitter = () => {
      glitch.seed = Math.random();
      glitch.offset = 30 + Math.random() * 90;
    };
    this.app.ticker.add(jitter);
    this.offEnter.push(() => {
      this.app.ticker.remove(jitter);
      endFilters(this.worldC);
      // (a change of tab may have put its own in their place before the page left: these two are ended by name)
      endFilter(glitch);
      endFilter(rgb);
    });
    // bfcache restore (Back from the project page) resumes this exact tab with `entering`
    // still true and the burst never torn down — undo it so the floor comes back sane.
    this.armRestore(() => this.resetBurst(tile, stood));
    armFailsafe(() => this.resetBurst(tile, stood));
    window.setTimeout(() => leaveTo(dest), 500);
  }

  /** What enter() armed and put on the engine, off again: the restore, the failsafe, the burst's filters and their jitter. */
  private disarm(): void {
    for (const off of this.offEnter.splice(0)) off();
  }

  /** Undo enter()'s burst (filters, jitter ticker, camera/tile/layer tweens, reparent; the camera back where it
   *  stood before the burst moved it) and
   *  any pre-burst hover residue (desat filter, hovered slug, glow, montage src) — only
   *  reachable via bfcache restore, since a fresh load never has a burst in flight. */
  private resetBurst(tile: ProjectTile, stood: { x: number; y: number }): void {
    this.disarm();
    gsap.killTweensOf(this.pan.pos);
    this.pan.panTo(stood.x, stood.y); // (the wall as the visitor left it: whole, if it stood fully zoomed out)
    gsap.killTweensOf(tile.m);
    gsap.killTweensOf(tile.pivot);
    tile.pivot.set(0, 0);
    gsap.killTweensOf(this.tilesLayer);
    // force the erupted tile home even if it was entered without a preceding hover
    Object.assign(tile.m, ISO);
    tile.applyMatrix();
    this.tilesLayer.addChild(tile);
    tile.zIndex = tile.placed.col + tile.placed.row;
    this.tilesLayer.alpha = 1;
    this.entering = false;
    this.unhover(); // clears desat filter, hoveredSlug, label, cursor, glow, montage src
    this.cover(true);
  }

  focusProject(slug: string): void {
    this.focusSlug = slug;
    if (this.entering || this.paused) return;
    const tile = this.tiles.get(slug);
    if (!tile) return;
    const mySlug = slug;
    const zs = this.worldC.scale.x || 1; // (the pane's screen offset scales with the floor's zoom: unscaled, the focus missed)
    gsap.killTweensOf(this.pan.pos);
    gsap.to(this.pan.pos, {
      x: -tile.x * zs, y: -tile.y * zs,
      duration: 0.5, ease: 'power2.out',
      // (a glide whose focus has gone wakes nothing; a pane awake already, the pointer's, stays the pointer's)
      onComplete: () => {
        if (this.entering || this.focusSlug !== mySlug || this.hoveredSlug === mySlug) return;
        this.hover(mySlug, true);
        if (this.hoveredSlug === mySlug) this.keySlug = mySlug;
      },
    });
  }

  /** The keyboard's focus left the floor's hidden list of films from this film's link (pages/works.ts): a Tab past the
   *  last film, a Shift+Tab above the first, a press elsewhere, another window. Its glide, if still on its way, wakes
   *  nothing, and the pane the keyboard woke sleeps again, as when the pointer leaves the floor. A pane the pointer has
   *  woken, or has come onto since, is the pointer's and stays awake. */
  blurProject(slug: string): void {
    if (this.focusSlug === slug) this.focusSlug = null;
    const keyPressed = this.keyPressed;
    this.keyPressed = false; // (this blur is that press's own: its mousedown's)
    // A press on the floor is under way: its own mousedown took the focus (the canvas takes none). The press decides,
    // as the pointer's always has: a tap on the pane opens it, a drag lets it go, a tap on the dark puts it down.
    // Putting the pane down here would move it out of the layer Pixi saw it pressed in, and the tap would never reach it.
    // The main button's press, anywhere, is the floor's drag; another button's counts on the keyboard's pane alone (a
    // middle click there opens the film in a new tab). Pressed on the dark, it would keep the pane awake for good: the
    // floor leaves a middle or a right tap there to the browser.
    if (this.pan.dragging || keyPressed) { this.keySlug = null; return; }
    if (this.keySlug !== null && this.hoveredSlug === this.keySlug) this.unhover();
    this.keySlug = null;
  }

  /** The pointer moved (the floor's globalpointermove): `next` is the pane that should be awake now, as paneToWake
   *  found it from what lies under the pointer. */
  followPointer(next: string | null): void {
    if (next === this.hoveredSlug) {
      // the pointer on the pane awake makes it the pointer's, whoever woke it: a pane the keyboard woke that the mouse
      // has come onto stays awake under the resting mouse when the focus leaves the list (blurProject), as any pane the
      // pointer woke (before, a Shift+Tab out put it to sleep under the cursor, and the next move woke it again)
      if (next !== null) this.keySlug = null;
      return;
    }
    if (next) this.hover(next);
    else this.unhover();
  }

  /** A press on this film's pane, of any button, from its pointerdown to its release: noted, never acted on here (the
   *  pane's own pointerover/pointerout stay unused: the pointer's moves alone wake a pane, works/hover.ts). */
  watchPress(tile: Container, slug: string): void {
    tile.on('pointerdown', (e) => {
      // (a mouse's or a pen's press takes the focus with its mousedown, mid-press; a finger's only after its release)
      this.keyPressed = e.pointerType !== 'touch' && slug === this.keySlug;
    });
    const over = () => { this.keyPressed = false; };
    tile.on('pointerup', over);
    tile.on('pointerupoutside', over);
  }

  enterHovered(): void {
    if (this.hoveredSlug) this.enter(this.hoveredSlug);
  }

  /** Channel flip, phase out: the whole world pulls itself apart — alternating
   *  lattice rows jolt then slide off along the floor's own iso grain, the
   *  furniture and the lattice tear away in opposite directions, speed lines
   *  rip through the void and the signal misregisters harder the faster it
   *  all moves. A third of the panes leave on stepped frames. Resolves once
   *  every mover has left the frame. */
  exit(): Promise<void> {
    this.quietTeddy();
    this.exiting = true;
    this.overseer?.leave();
    // world-unit travel: divide by the pinch scale so the screen distance covered
    // stays the same however far the visitor is zoomed in or out
    const span = (Math.max(this.app.screen.width, this.app.screen.height) * 1.7) / (this.worldC.scale.x || 1);
    if (quality.tier() > 0) { // LITE (lib/quality.ts): the panes slide, nothing else — no kick, no misregistration, no streaks
      joltCamera(this.app.stage, 1.3);
      this.misreg?.dispose();
      // ramps for longer than the exit lasts — destroy() disposes it mid-climb
      this.misreg = misregister(this.app, this.worldC, 3, 30, 0.7);
      this.bursts.push(streakBurst(this.worldC, 2, this.viewRect(), 1));
    }
    const pull = (o: Container, dir: number, delay: number, ease: string, dist: number) =>
      new Promise<void>((res) => {
        gsap.killTweensOf(o, 'x,y'); // (its light may still be on its way back up: works/teddy/, the lights out)
        gsap
          .timeline({ onComplete: res, delay })
          .to(o, { x: o.x + dir * 16, duration: 0.05, ease: 'steps(1)' })
          .to(o, { x: o.x - dir * 12, duration: 0.05, ease: 'steps(1)' })
          .to(o, { x: o.x + dir * dist * GRAIN.x, y: o.y + dir * dist * GRAIN.y, duration: 0.34, ease });
      });
    const tweens: Promise<void>[] = [];
    for (const tile of this.panes()) {
      const band = tile.placed.row; // (row by row, to and fro)
      const dir = band % 2 === 0 ? 1 : -1;
      const ease = Math.random() < 0.35 ? 'steps(6)' : 'power2.in'; // some panes leave "on 2s"
      tweens.push(pull(tile, dir, (Math.abs(band) % 3) * 0.035 + Math.random() * 0.04, ease, span));
    }
    tweens.push(pull(this.fieldsC, 1, 0.02, 'power2.in', span * 1.9));
    if (this.teddy) tweens.push(pull(this.teddy.front, 1, 0.02, 'power2.in', span * 1.9));
    if (this.life) tweens.push(pull(this.life.layer, 1, 0.02, 'power2.in', span * 1.9)); // (the cast leaves with the furniture it stands on)
    if (this.meadow) tweens.push(pull(this.meadow.layer, 1, 0.02, 'power2.in', span * 1.9));
    tweens.push(pull(this.debrisC, -1, 0.05, 'power2.in', span * 1.9));
    return Promise.all(tweens).then(() => undefined);
  }

  /** Channel flip, phase in: the new world flies in along the same grain,
   *  mirrored — panes, furniture and lattice together — arriving misregistered
   *  and snapping into register as everything lands. */
  arrive(): void {
    this.strayHold = 1200; // (the panes are in flight: the floor is judged once they have landed)
    const span = Math.max(this.app.screen.width, this.app.screen.height) * 1.5;
    if (quality.tier() > 0) { // (LITE: the plain slide, as in exit())
      this.misreg?.dispose();
      this.misreg = misregister(this.app, this.worldC, 24, 0, 0.6, () => joltCamera(this.app.stage, 0.6));
      this.bursts.push(streakBurst(this.worldC, 2, this.viewRect(), -1));
    }
    const drop = (o: Container, dir: number, delay: number, ease: string, dist: number) => {
      const hx = o.x;
      const hy = o.y;
      o.x = hx + dir * dist * GRAIN.x;
      o.y = hy + dir * dist * GRAIN.y;
      gsap.to(o, { x: hx, y: hy, duration: 0.44, ease, delay });
    };
    for (const tile of this.panes()) {
      const band = tile.placed.row;
      const dir = band % 2 === 0 ? -1 : 1;
      const ease = Math.random() < 0.25 ? 'steps(5)' : 'power3.out'; // a few land in chunks
      drop(tile, dir, (Math.abs(band) % 3) * 0.045 + Math.random() * 0.05, ease, span);
    }
    drop(this.fieldsC, -1, 0.03, 'power3.out', span * 1.6);
    if (this.life) drop(this.life.layer, -1, 0.03, 'power3.out', span * 1.6);
    if (this.teddy) drop(this.teddy.front, -1, 0.03, 'power3.out', span * 1.6);
    if (this.meadow) drop(this.meadow.layer, -1, 0.03, 'power3.out', span * 1.6);
    drop(this.debrisC, 1, 0.06, 'power3.out', span * 1.6);
    this.cover(false); // (in flight the panes keep their posters, and give them up together once they have landed)
    gsap.to(this.tilesLayer, { alpha: 1, duration: 0.6, onComplete: () => this.cover(true) });
  }

  /** Full teardown, so that another floor can take the engine (a change of tab): every listener, tween and video of this one
   *  gone, the label hidden, then the engine emptied (works/engine.ts), which destroys the scene that stood on the camera.
   *  A floor whose building failed half-way goes the same way: it has no pan yet, or no furniture. */
  destroy(): void {
    offerFloorReadings(null);
    this.gone = true;
    this.offQuality?.();
    this.offQuality = null;
    this.offPage?.();
    this.offPage = null;
    this.disarm(); // (a film opening as the floor goes: no Back restores it, no failsafe resets it)
    for (const off of this.offEngine.splice(0)) off();
    this.misreg?.dispose();
    this.misreg = null;
    for (const b of this.bursts) b.kill();
    this.bursts = [];
    if (this.pan) gsap.killTweensOf(this.pan.pos);
    gsap.killTweensOf(this.app.stage.position);
    gsap.killTweensOf([this.tilesLayer, this.fieldsC, this.debrisC, ...this.blanks, this.life?.layer, this.meadow?.layer, this.teddy?.front].filter(Boolean));
    gsap.killTweensOf(this.lit);
    this.overseer?.destroy();
    this.meadow?.destroy();
    this.dropWall();
    for (const tile of this.tiles.values()) {
      gsap.killTweensOf(tile.pivot);
      tile.killTweens(); // no tween may outlive the scene graph it writes into
      tile.releaseVideo();
      tile.destroyPoster(); // (the engine's clearing below leaves textures: works/tile.ts)
    }
    this.pan?.dispose();
    this.hideLabel();
    document.getElementById('app')?.classList.remove('is-awake');
    for (const g of this.gaps) g.destroy({ children: true, context: true }); // (never on the scene graph: the clearing misses them)
    this.tilesLayer.filters = [];
    this.desat?.destroy();
    clearEngine();
  }

  /** The awake pane's caption: its words, then its place (`cx`, `cy`: where the lifted card's centre will stand on the
   *  screen; on a touch screen the floor is still travelling there). */
  private showLabel(tile: ProjectTile, cx: number, cy: number): void {
    const el = this.labelEl;
    if (!el) return;
    const p = tile.project;
    const title = el.querySelector('.tl-title') as HTMLElement;
    const meta = el.querySelector('.tl-meta') as HTMLElement;
    const shout = (s: string) => softBreaks(s.toUpperCase());
    fillCrossed(meta, captionMeta(p, finePointer())); // …ending with the verb that opens the pane
    meta.style.color = p.accent;
    // who directed: a small line in the credit colour between the name and the facts (owner, 2026-11-25: "Directed by
    // REVACHOL, placed above ROLE", "On panes too"); none when nobody is on record (lib/roles.ts). Written afresh for
    // every pane, before the caption is measured and placed. The production house directly under it, in the same gold
    // (owner, 2026-12-17: "Everywhere DIRECTED BY is"): the two lines are made together, so they always stand in that
    // order whichever film is woken first
    let dir = el.querySelector<HTMLElement>('.tl-dir');
    let house = el.querySelector<HTMLElement>('.tl-house');
    const directed = directedLine(p);
    const housed = houseLine(p);
    if ((directed || housed) && !dir) {
      dir = document.createElement('p');
      dir.className = 'tl-dir micro';
      house = document.createElement('p');
      house.className = 'tl-house micro';
      meta.before(dir, house);
    }
    if (dir) {
      fillCrossed(dir, directed);
      dir.hidden = !directed;
    }
    if (house) {
      fillCrossed(house, housed);
      house.hidden = !housed;
    }
    // (placed by its real words; the scramble then runs over them. A two-language name stands as its lockup, each line
    // scrambling in its own span: lib/title.ts)
    fillTitle(title, p.short || p.title, shout);
    title.style.setProperty('--tt-acc', p.accent);
    el.hidden = false;
    settleLockup(title);
    this.placeCaption(tile, cx, cy);
    this.followCaption(); // (a touch screen: the card has yet to travel to where its caption was placed)
    const main = title.querySelector<HTMLElement>('.tt-main');
    if (!main) { void scrambleEl(title, title.textContent ?? '', 420); return; }
    void scrambleEl(title.querySelector<HTMLElement>('.tt-main')!, main.textContent ?? '', 420);
    void scrambleEl(title.querySelector<HTMLElement>('.tt-alt')!, title.querySelector('.tt-alt')!.textContent ?? '', 420);
  }

  /** The room captions may use, plate px: under the header, the legend and the list button; over the chapter tabs */
  private captionRoom(coarse: boolean): Box {
    const z = posterZoom(), head = coarse ? 132 : 172;
    return { x: 16, y: head, w: window.innerWidth / z - 32, h: window.innerHeight / z - head - (coarse ? 104 : 96) - this.over / z };
  }

  /** The caption stands by the lifted card, never on the picture while there is room, never off the screen
   *  (caption.ts). Canvas coords are viewport px (the floor is lock-exempt); the label is plate chrome: the card's box
   *  and the screen are converted into plate px. */
  private placeCaption(tile: ProjectTile, cx: number, cy: number): void {
    const el = this.labelEl;
    if (!el) return;
    const z = posterZoom();
    const zs = this.worldC.scale.x || 1;
    const coarse = !finePointer();
    const w = (tile.cw * tile.sizeMul * HOVER_M.a * this.lift * zs) / z;
    const h = (tile.ch * tile.sizeMul * HOVER_M.d * this.lift * zs) / z;
    const view = this.captionRoom(coarse);
    const spot = captionSpot({ x: cx / z - w / 2, y: cy / z - h / 2, w, h }, view, (max) => {
      el.style.maxWidth = `${max}px`;
      return { w: el.offsetWidth, h: el.offsetHeight };
    });
    el.style.maxWidth = `${spot.maxWidth}px`;
    const left = Math.round(spot.left);
    const top = Math.round(spot.top);
    el.style.left = `${left}px`;
    el.style.top = `${top}px`;
    this.caption = { dx: left - cx / z, dy: top - cy / z, zs, left, top };
  }

  /** The caption travels with its card: while a touch screen brings the pane to the middle, while a wheel moves the
   *  floor under a still pointer; and it is placed afresh when the zoom changes the card's size. */
  private followCaption(): void {
    const c = this.caption;
    const el = this.labelEl;
    if (!c || !el || !this.hoveredSlug) return;
    const tile = this.tiles.get(this.hoveredSlug);
    if (!tile) return;
    const zs = this.worldC.scale.x || 1;
    let cx = this.app.screen.width / 2 + this.pan.pos.x + tile.x * zs;
    let cy = this.app.screen.height / 2 + this.pan.pos.y + (tile.y - HOVER_LIFT) * zs;
    if (zs !== c.zs) {
      // the zoom changed under the awake pane: its preview is fitted afresh (it grew with the zoom, past the screen),
      // then its caption
      const lift = this.liftAt(tile, zs, previewBox(this.app.screen.width, this.app.screen.height, !finePointer(), this.over));
      if (Math.abs(lift - this.lift) > 0.001) {
        this.lift = lift;
        tile.enterHover(lift);
      }
      this.nudge = this.nudgeAt(tile, zs, cx, cy);
      this.standOff(tile, zs);
      this.placeCaption(tile, cx + this.nudge.x, cy + this.nudge.y);
      return;
    }
    cx += this.nudge.x;
    cy += this.nudge.y;
    const z = posterZoom();
    const left = Math.round(cx / z + c.dx);
    const top = Math.round(cy / z + c.dy);
    if (left === c.left && top === c.top) return;
    c.left = left;
    c.top = top;
    el.style.left = `${left}px`;
    el.style.top = `${top}px`;
  }

  private hideLabel(): void {
    this.caption = null;
    if (this.labelEl) this.labelEl.hidden = true;
  }
}

// poster loading + fallback live in ./poster — shared with the tile's
// self-heal path, which retries degraded posters on wake
