import { aspectRatio, FilmRef, getSlugFromSearch, isPlaceholder, loadLoopManifest, loadProjects, loopSrcChain, manifestStills, Project, projectAssetUrl, stillSize, threadFrames } from '../lib/content';
import { ditherImageToCanvas } from '../lib/dither';
import { embedSrc } from '../lib/embeds';
import { mulberry32 } from '../lib/rng';
import { crossedHtml } from '../lib/cross';
import { DIRECTED_BY, directorOf, houseOf, PRODUCTION_HOUSE, rolesShown } from '../lib/roles';
import { escapeHtml, softBreaks } from '../lib/escape';
import { reducedMotion } from '../lib/env';
import { within } from '../lib/list-wait';
import { armPosterLock, posterZoom } from '../lib/poster-lock';
import { scrambleEl } from '../lib/scramble';
import { filmAddress } from '../lib/sitemap';
import { baselineOf, fillTitle, heroLockupSize, lockupHtml, runningTitle, settleLockup, splitTitle, zoomOf } from '../lib/title';
import { music } from '../lib/music';
import { sound } from '../lib/sound';
import { hashSlug, narrowStills, stillSlotRatio, stillSlotUrls, wallRows, wideStills } from '../project/dossier';
import { frameTarget, fullscreenApi, plainReason } from '../project/frame-size';
import { holePad, holeProps, holeRect } from '../project/holes';
import { linkParts, startedByFocus } from '../project/parts';
import { armBar, BigFilm, mountBig } from '../project/player-bar';
import { playerRecords, recordPlayer } from '../lib/player-record';
import { stillParts } from '../project/pillars';
import { mountThread } from '../project/thread';
import { stillCode } from '../lib/thread-files';
import { inView, Size, turned, turnScroll } from '../project/turn';
import { meets, playerRatio, watchKind } from '../project/watch';
import { wayBack } from '../project/way-back';
import { armStamps } from '../lib/stamps';
import { autoplayRefused, imageLoopsWork, isRefusal, noteImageLoops, noteRefusal, onRefusal } from '../lib/autoplay';
import { heroMode, imageNext, LOOP_AGAIN_MS, loopNext, playsAgain, veilLifted } from '../project/hero-loop';
import { armScrollCue } from '../lib/swipe-nav';
import { cueBottom } from '../project/cue-place';
import { keepPlace } from '../lib/keep-place';
import { CAP_MS, FINALE_MS } from '../shell/boot-plan';
import { startPage } from '../shell/page';
import { preloadTask } from '../shell/preload';
import { filmPreload } from '../project/preload-list';
import { dataSaverNow } from '../lib/quality';
import '../styles/project.css';

// the visitor's place after a reload or Back (lib/keep-place.ts): armed before the boot builds the page
keepPlace();

/** The media list (lib/content.ts), asked for once: by the preload, the page, its stills and its thread. */
let listing: Promise<void> | null = null;
const mediaList = () => (listing ??= loadLoopManifest());

/** The time left before the loading screen's ceiling, as WORK counts it (pages/works.ts). */
const timeLeft = (): number => {
  const start = (window as unknown as { rvlBoot?: { start: number } }).rvlBoot?.start ?? performance.now();
  return Math.max(0, CAP_MS - FINALE_MS - (performance.now() - start));
};

startPage(
  'project',
  // no count in the HUD here — the dossier's own P·NN/NN stamp carries it,
  // and two counters in the same corner read as clutter
  async () => {
    // the dossier is a fixed 1440px plate like the rest of the site — zoom
    // and window width scale it as one document, they never reflow it
    armPosterLock({ narrow: true });
    const projects = await loadProjects();
    // the hero walks the manifest-led chain; past the loading screen's ceiling the page opens without it (the review's
    // scan, 2026-12-23: a list that never answered kept the page black), its loop by the accepted names. The stills and
    // the thread go on waiting, each in its own place
    await within(mediaList(), timeLeft());
    const slug = getSlugFromSearch(location.search);
    const idx = projects.findIndex((p) => p.slug === slug);
    if (idx < 0) {
      renderNotFound();
      return;
    }
    render(projects[idx], projects, idx);
  },
  [
    { label: 'LOAD PROJECT INDEX', run: () => loadProjects() },
    // THE PRELOAD (owner, 2026-12-09): the film's poster, top loop, thread and stills under the screen
    // (project/preload-list.ts); the top loop in the page's own #p-hero-video, which mountHero adopts as it stands
    preloadTask('PRELOAD PAGE MEDIA', async () => {
      const slug = getSlugFromSearch(location.search);
      const p = (await loadProjects()).find((x) => x.slug === slug);
      if (!p) return [];
      dressHero(p); // (under the loading screen, so an odd-ratio picture is never seen jumping to its shape)
      await mediaList();
      const players = p.films
        .map((f) => embedSrc(f))
        .filter((s): s is string => !!s)
        .map((s) => new URL(s, location.href).origin);
      return filmPreload({
        poster: projectAssetUrl(p.slug, 'poster.jpg'),
        loop: loopSrcChain(p.slug)[0] ?? null,
        stills: listedStills(p) ?? [],
        thread: threadFrames(p.slug).map((f) => f.url),
        players,
      }, dataSaverNow(), document.getElementById('p-hero-video') as HTMLVideoElement | null);
    }, { firstScreenOnly: dataSaverNow() }),
  ],
);

const pad2 = (n: number) => String(n).padStart(2, '0');

/** A search engine's two notes on a film page: the film's own address (one file serves every film, so without it
 *  `?p=x&stats=1` and `?p=x` read as two pages; lib/sitemap.ts lists the same address), and on SIGNAL LOST that the
 *  page is not one to keep (the server answers 200 for any `?p=`). */
function headNote(tag: 'link' | 'meta', attrs: Record<string, string>): void {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  document.head.append(el);
}

function renderNotFound(): void {
  document.title = 'SIGNAL LOST — REVACHOL';
  headNote('meta', { name: 'robots', content: 'noindex' });
  document.getElementById('app')!.innerHTML = `
    <div class="p-notfound">
      <h1 class="statement">SIGNAL LOST</h1>
      <p class="micro">SPECIMEN NOT IN THE INDEX</p>
      <p><a class="btn" href="/works.html" data-internal>BACK TO ALL FILMS ▸</a></p>
    </div>`;
}

/** The whole dossier presents in the film's own ratio: the hero fits the picture as a centered band/column, the stills
 *  wall matches. --pratio is the one number everything derives from. Run twice on a new page: by the preload, under the
 *  loading screen (the overnight audit, 2026-12-23: the hero took its shape while the screen was fading, and jumped),
 *  and by render, for Back, Forward and ?boot=quick, which run no preload. */
function dressHero(p: Project): void {
  if (p.aspect === '16:9') return;
  const ratio = aspectRatio(p.aspect);
  const heroSec = document.getElementById('p-hero')!;
  heroSec.classList.add('p-hero--fit');
  heroSec.style.setProperty('--pratio', String(ratio));
  // side rack panels + ring; a 3:2 picture is pillarboxed too, only narrower (owner 2026-11-24: "Keep 3:2, add that
  // pane"), so its ring is the right panel's instrument the same way rather than the 16:9 hero's, across the picture
  if (p.aspect === '4:3' || p.aspect === '3:2') heroSec.classList.add('p-hero--43');
  (document.querySelector('.project-main') as HTMLElement).style.setProperty('--pratio', String(ratio));
}

function render(p: Project, all: Project[], idx: number): void {
  document.title = `${runningTitle(p.title).toUpperCase()} — REVACHOL`; // (a two-language name with its dot: lib/title.ts)
  headNote('link', { rel: 'canonical', href: filmAddress(p.slug) });
  dressHero(p);
  // The page chrome commits to the fixed acid quartet (--signal/--alert/
  // --field/--flourish). The project's own accent survives as a recorded
  // property of the specimen: the dither veils.
  const stamp = `P·${pad2(idx + 1)}/${pad2(all.length)}`;

  mountHero(p, stamp);
  mountSpec(p);
  mountFilmSection(p, stamp);
  mountTicker(p, stamp);
  void mountWall(p);
  // the site's own way back leads to the tab the visitor came from (project/way-back.ts)
  const back = wayBack(document.referrer, location.origin, p);
  document.querySelector('.p-up')?.setAttribute('href', back);
  mountEndNav(all, idx, back);
  // THE FIRST SCREEN SAYS THERE IS MORE BELOW (owner, 2026-11-25: "SCROLL DOWN cue: show the same small SCROLL DOWN cue
  // that ABOUT already has at the foot of the screen. No new words."): first-time visitors waited on the picture and the
  // title for the film to play (the review's walkthroughs). ABOUT's cue in its hint state; never NEXT PAGE
  placeCue(armScrollCue());

  document.getElementById('p-eof')!.innerHTML =
    `<span>EOF ▪ ${stamp} ▪ REVACHOL — ${p.year}</span>`;

  armStamps();
}

/** The cue stands where ABOUT's does, at the screen's foot, except where the intake sheet's first row would stand there
 *  too: a tall touch screen (a portrait Android tablet, 800 x 1152) caps the hero at 980 px and the sheet starts in view
 *  (its first row under the mark, measured; it fades in as the page moves, and stands at once in CALM). There the cue
 *  stands midway between the hero's foot and the sheet (project/cue-place.ts). Read as the page stands at its top, at
 *  arming, on a resize and once the display face is in. */
function placeCue(cue: HTMLElement): void {
  const place = () => {
    cue.style.removeProperty('bottom');
    const spec = document.getElementById('p-spec'), hero = document.getElementById('p-hero');
    if (!spec || !hero) return;
    const y = window.scrollY, c = cue.getBoundingClientRect(), s = spec.getBoundingClientRect();
    const bottom = cueBottom(
      { top: c.top, bottom: c.bottom, left: c.left, right: c.right },
      { top: s.top + y, left: s.left, right: s.right },
      hero.getBoundingClientRect().bottom + y,
      window.innerHeight,
    );
    if (bottom !== null) cue.style.bottom = `${Math.round(bottom / posterZoom())}px`;
  };
  place();
  window.addEventListener('resize', place);
  void document.fonts?.ready?.then(place);
}

/* ---------------------------------------------------------------- hero -- */

function mountHero(p: Project, stamp: string): void {
  const hero = document.getElementById('p-hero-video') as HTMLVideoElement;
  const veil = document.getElementById('p-hero-veil') as HTMLCanvasElement;
  // NO SCAN LINES AND NO GRAIN OVER THE TOP SECTION (owner, 2026-12-18: "remove this CRT filter from this part in all work
  // pages"; then "yes the grain too"): both layers carry a hole over the whole section, on every screen; the section is
  // always there, its loop may not be
  armEffectHole('hero', document.getElementById('p-hero')!);

  if (p.aspect !== '16:9') {
    // no dead space around an odd-ratio picture: the side fields are rack
    // panels (gate hairline, inner-edge rail, vertical format stamp, hazard
    // strip) and the letterbox strips are film-gate bands (sprockets, an
    // outlined ratio stamp, a timecode ruler). Whichever leftover exists at
    // the current viewport gets dressed; the other collapses to zero.
    const heroSec = document.getElementById('p-hero')!;
    for (const [side, label] of [
      ['l', `FMT :: ${p.aspect} ▪ ${p.slug.toUpperCase()}`],
      ['r', `MONITOR ▸ ${stamp} ▪ REVACHOL`],
    ] as const) {
      const d = document.createElement('div');
      d.className = `p-pillar p-pillar-${side}`;
      d.setAttribute('aria-hidden', 'true');
      d.innerHTML = `<span class="p-pillar-tag micro">${escapeHtml(label)}</span>`;
      heroSec.append(d);
    }
    for (const side of ['t', 'b'] as const) {
      const b = document.createElement('div');
      b.className = `p-band p-band-${side}`;
      b.dataset.ratio = p.aspect;
      b.setAttribute('aria-hidden', 'true');
      heroSec.append(b);
    }
  }

  // The dither veil only lifts once BOTH the poster has loaded (with its
  // 350ms minimum dwell) AND a moving picture carries the loop. If the hero
  // video errors out, the veil must never lift — the dithered poster is the
  // correct degraded hero, not a blank element underneath a hidden canvas.
  // THE LOOP WHERE PLAY() IS REFUSED (owner, 2026-11-25, an iPhone in Low Power Mode: "I dont like the play button on
  // the top previewer in the film's page. Remove it. I want the preview loop to automatically already play at the
  // start"): iOS refused the video and drew its own start glyph on it. As on the homepage and WORK's phone strip
  // (lib/autoplay.ts), the loop then stands as an MP4 inside an <img> in the video's own box (Safari plays it as a silent
  // looping picture); where a browser cannot draw one, the dithered poster stands and the visitor's first touch starts
  // the video. The decisions are project/hero-loop.ts.
  let posterReady = false;
  let videoReady = false;
  let heroDead = false;
  let playing = false;
  let lifted = false;
  const heroBox = document.getElementById('p-hero')!;
  // the hero walks the same accepted loop names as the floor pane, so one
  // clip drives both — swap the file in the project folder, refresh, done
  const chain = loopSrcChain(p.slug);
  let chainIdx = 0;
  // THE IMAGE: made on a refusal, let go (no src) while the hero is off the screen, given back when it returns
  let img: HTMLImageElement | null = null;
  let imgIdx = 0;
  let imgShown = false;
  let onScreen = true;
  const ensureImage = () => {
    if (!img) {
      const im = document.createElement('img');
      im.id = 'p-hero-img';
      im.alt = '';
      im.decoding = 'async';
      im.draggable = false;
      im.setAttribute('aria-hidden', 'true');
      im.addEventListener('load', () => {
        noteImageLoops(true);
        imgShown = true;
        apply();
        heroBox.dispatchEvent(new Event('rvl-hero-frame')); // (the film's frames may be sent for: mountFilmSection)
      });
      im.addEventListener('error', () => {
        if (img !== im || !im.getAttribute('src')) return; // (let go on purpose)
        const next = imageNext(imgIdx, chain.length, imgIdx === chainIdx && hero.readyState >= 1);
        if (next === null) { noteImageLoops(false); apply(); return; } // (no MP4 in an image here: the poster, a touch)
        imgIdx = next;
        im.src = chain[imgIdx];
      });
      imgIdx = chainIdx; // (the name the video stands on)
      hero.after(im); // (over the video, under the veil)
      img = im;
    }
    if (onScreen && !img.getAttribute('src')) img.src = chain[imgIdx];
  };
  // the video playing again takes over: the image stays until the video has painted a frame or two, then goes
  const dropImage = () => {
    const out = img;
    if (!out) return;
    img = null;
    imgShown = false;
    requestAnimationFrame(() => requestAnimationFrame(() => { out.removeAttribute('src'); out.remove(); }));
  };
  const apply = () => {
    const mode = heroMode({ playing, refused: autoplayRefused(), imageLoops: imageLoopsWork() });
    if (mode === 'image' && !heroDead) ensureImage();
    else dropImage();
    const up = veilLifted({ mode, poster: posterReady, dead: heroDead, videoReady, imageShown: imgShown });
    if (up === lifted) return;
    lifted = up;
    // (lifts slowly, as it always has; covers again at once: a refusal, or the image let go off the screen)
    veil.style.transition = up ? 'opacity 1.1s' : 'none';
    veil.style.opacity = up ? '0' : '1';
  };
  // OFF THE SCREEN THE LOOP IS HELD (the overnight audit, 2026-12-23): it went on decoding out of sight, beside the film's
  // own player, for the whole film. `parked`: the page held it, and starts it again as the hero returns. The hold leaves
  // `playing` false, so a start refused on return hands the loop to the image or the poster, and a touch tries again.
  let parked = false;
  const park = () => {
    parked = true;
    playing = false;
    hero.pause();
    armRetry();
  };
  const comeBack = () => {
    if (!playsAgain({ dead: heroDead, onScreen, paused: hero.paused, parked, refused: autoplayRefused() })) return;
    parked = false;
    tryPlay();
  };
  const tryPlay = () => {
    if (!onScreen) { parked = true; return; } // (it starts when the hero is on the screen)
    void hero.play().catch((e) => { if (isRefusal(e)) noteRefusal(); /* (else: a load cut short; canplay tries again) */ });
  };
  onRefusal(apply);
  // (the boot's preload may have started this very element on the chain's first name: shell/preload.ts. It is adopted
  // as it stands: its address kept, its ready step run at once, an error it already met heard below)
  if (hero.getAttribute('src') !== chain[0]) hero.src = chain[0];
  // the early play() below can fire before data exists — canplay is the moment
  // playback is actually possible, so nudge again here or the hero can sit
  // frozen on its first frame
  const onCanPlay = () => {
    videoReady = true;
    tryPlay();
    apply();
  };
  if (hero.readyState >= 3) onCanPlay();
  else hero.addEventListener('canplay', onCanPlay, { once: true });
  hero.addEventListener('playing', () => {
    playing = true;
    apply();
    window.removeEventListener('pointerdown', retry);
    window.removeEventListener('touchend', retry);
    if (!onScreen) park(); // (its own autoplay, or a start asked for just before the hero left)
  });
  // the video stopped after it took over (iOS pauses a muted video off the screen, and may refuse its resume): the image
  // or the poster carries the loop again, and a touch tries the video again (where nothing was refused, nothing changes)
  hero.addEventListener('pause', () => {
    if (!playing || hero.ended) return;
    playing = false;
    apply();
    armRetry();
  });
  // ONE DROPPED REQUEST IS NOT THE END OF THE LOOP (the overnight audit, 2026-12-23): when every name has failed, the page
  // walks them once more a moment later, as a still is asked for twice. A loop that had shown is covered until it can play
  let wentRound = false;
  hero.addEventListener('error', () => {
    if (videoReady) {
      videoReady = false;
      playing = false;
      armRetry();
      hero.addEventListener('canplay', onCanPlay, { once: true });
      apply();
    }
    const next = loopNext(chainIdx, chain.length, wentRound);
    if (next === 'again') {
      wentRound = true;
      chainIdx = 0;
      setTimeout(() => { hero.src = chain[0]; tryPlay(); }, LOOP_AGAIN_MS);
      return;
    }
    if (next !== null) {
      chainIdx = next;
      hero.src = chain[chainIdx];
      tryPlay();
      return;
    }
    heroDead = true;
    console.warn(`[revachol] missing media: ${chain[0]} (or an accepted loop name) — hero stays on the dithered poster`);
    hero.remove();
    apply();
  });
  // A TOUCH IS THE MOMENT a refusing browser allows a video: at the visitor's first touch anywhere (and every later one
  // until it plays) the real video is tried again inside that gesture, and on `playing` it takes over from the image or
  // the poster. Passive, nothing stopped: the hero's own press still brings the film into view and plays it.
  const retry = () => {
    if (playing || heroDead || !autoplayRefused()) return;
    tryPlay();
  };
  const armRetry = () => {
    window.addEventListener('pointerdown', retry, { passive: true });
    window.addEventListener('touchend', retry, { passive: true });
  };
  armRetry();
  if (hero.error) hero.dispatchEvent(new Event('error')); // (the preload met it before this listener was here)
  // an animated picture is drawn by the page, not by the video chip: off the screen, the image is let go
  if (typeof IntersectionObserver !== 'undefined') {
    new IntersectionObserver((es) => {
      onScreen = es[es.length - 1].isIntersecting;
      if (!onScreen && img) { img.removeAttribute('src'); imgShown = false; }
      if (!onScreen && !hero.paused) park();
      else comeBack();
      apply();
    }).observe(heroBox);
  }
  // Back to this page from the browser's back cache: Chrome pauses every video on the way in and plays none again
  // (works/tile.ts, replay), so the top picture stood still on one frame until a reload
  window.addEventListener('pageshow', (e) => { if (e.persisted) comeBack(); });
  if (!hero.paused) hero.dispatchEvent(new Event('playing')); // (its own autoplay may have started it after the preload let it go)
  tryPlay();
  apply(); // (a visit refused before starts on the image at once)

  const posterImg = new Image();
  posterImg.onload = () => {
    const d = ditherImageToCanvas(posterImg, posterImg.naturalWidth, posterImg.naturalHeight, 320, '#060606', p.accent);
    veil.width = d.width;
    veil.height = d.height;
    veil.getContext('2d')?.drawImage(d, 0, 0);
    setTimeout(() => {
      posterReady = true;
      apply();
    }, 350);
  };
  posterImg.onerror = () => veil.remove();
  posterImg.src = projectAssetUrl(p.slug, 'poster.jpg');

  // a stand-in's dossier says so from its first line (owner's testers, 2026-09-27)
  void scrambleEl(document.getElementById('p-status-line')!, `PROCEDURE :: ${p.slug.toUpperCase()} // ${isPlaceholder(p) ? 'PLACEHOLDER' : 'ONLINE'}`, 900);

  document.getElementById('p-index')!.innerHTML = `<span>${stamp}</span>`;

  // (who directed stands above ROLE, the roles A to Z without Director: owner, 2026-11-25, lib/roles.ts; the production
  //  house directly under who directed, in the same gold: owner, 2026-12-17, "Everywhere DIRECTED BY is")
  const rows: [string, string][] = [
    [DIRECTED_BY, directorOf(p)],
    [PRODUCTION_HOUSE, houseOf(p)],
    ['ROLE', rolesShown(p)],
    ['YR', String(p.year)],
  ]; // (no running time: owner, 2026-11-24, "Remove runtime from all sections on the website")
  document.getElementById('p-callouts')!.innerHTML = rows
    .filter(([, v]) => v)
    .map(
      ([k, v], i) =>
        `<div class="p-callout${k === DIRECTED_BY || k === PRODUCTION_HOUSE ? ' p-callout--dir' : ''}" style="--d:${i * 90}ms"><span class="pc-line"></span><span>${k} :: ${crossedHtml(v.toUpperCase())}</span></div>`, // (a list's slashes stand as the red cross: lib/cross.ts)
    )
    .join('');

  const title = p.title.toUpperCase();
  const stack = document.querySelector<HTMLElement>('.p-title-stack')!;
  const ghost = document.getElementById('p-title-ghost')!;
  const titleEl = document.getElementById('p-title')!;
  const shout = (s: string) => s.toUpperCase();
  fillTitle(ghost, p.title, shout);
  const two = splitTitle(p.title).alt !== null;
  // the title never breaks: measure the name (via the ghost — it carries the
  // full text at once, the visible copy is still scrambling in) and scale the
  // shared font-size so any length holds exactly one line at any viewport
  const fitTitle = () => {
    stack.style.removeProperty('--tfs');
    const w = stack.clientWidth;
    const sw = ghost.scrollWidth;
    if (sw > w && w > 0) {
      const base = parseFloat(getComputedStyle(ghost).fontSize);
      stack.style.setProperty('--tfs', `${Math.max(12, Math.floor(base * (w / sw) * 98) / 100)}px`);
    }
  };
  // A TWO-LANGUAGE TITLE (lib/title.ts) stands as two lines, one column: fitted on each line's width (the English sets
  // it), and on a share of the hero's height. The viewfinder is an overlay and yields: its bottom edge rises to stand
  // FRAME_GAP clear of line 1's ink, never lower than its own (a one-part page never sets it)
  const heroSec = document.getElementById('p-hero')!;
  const FRAME_GAP = 18;
  const fitLockup = () => {
    stack.style.removeProperty('--tfs');
    heroSec.style.removeProperty('--p-frame-b');
    const a = ghost.querySelector<HTMLElement>('.tt-main')!, b = ghost.querySelector<HTMLElement>('.tt-alt')!;
    const z = zoomOf(heroSec); // (screen px to the hero's own: the poster lock zooms the page)
    const width = (e: HTMLElement) => { e.style.display = 'inline-block'; const r = e.getBoundingClientRect().width / z; e.style.display = ''; return r; };
    const base = parseFloat(getComputedStyle(ghost).fontSize);
    const c = document.createElement('canvas').getContext('2d');
    let cap = 0.67;
    if (c) { c.font = `700 1000px ${getComputedStyle(ghost).fontFamily}`; cap = c.measureText('H').actualBoundingBoxAscent / 1000 || cap; }
    stack.style.setProperty('--tfs', `${heroLockupSize(base, stack.clientWidth, width(a), width(b), heroSec.clientHeight, cap)}px`);
    for (const e of [ghost, titleEl]) settleLockup(e);
    const frame = heroSec.querySelector<HTMLElement>('.p-scanframe');
    if (!frame) return;
    const own = (heroSec.getBoundingClientRect().bottom - frame.getBoundingClientRect().bottom) / z;
    const main = titleEl.querySelector<HTMLElement>('.tt-main')!;
    const capTop = baselineOf(main) / z - cap * parseFloat(getComputedStyle(main).fontSize); // (line 1's cap top: its ink)
    const need = heroSec.getBoundingClientRect().bottom / z - capTop + FRAME_GAP;
    if (need > own) heroSec.style.setProperty('--p-frame-b', `${Math.ceil(need)}px`);
  };
  const fit = two ? fitLockup : fitTitle;
  if (two) stack.style.setProperty('--tt-acc', p.accent);
  if (two) fillTitle(titleEl, p.title, shout); // (its words in place for the measure; the scramble then runs over them)
  fit();
  // a fallback-font measurement lies — refit once the display face is in
  void document.fonts?.ready?.then(fit);
  window.addEventListener('resize', fit);
  if (!two) { void scrambleEl(titleEl, title, 650); return; }
  void scrambleEl(titleEl.querySelector<HTMLElement>('.tt-main')!, shout(splitTitle(p.title).main), 650);
  void scrambleEl(titleEl.querySelector<HTMLElement>('.tt-alt')!, shout(splitTitle(p.title).alt!), 650);
}

/* ---------------------------------------------------------- spec sheet -- */

// The rows stand in the owner's order (2026-11-24: "the order shouldve been ARTIST - DIRECTOR - PRODUCTION HOUSE - GENRE -
// ROLE", then "Website-wide: YEAR go under ROLE, Genre go above ROLE"; since 2026-12-17: CLIENT, ARTIST, GENRE, DIRECTED
// BY, PRODUCTION HOUSE, ROLE, YEAR), each only when its film carries it; CLIENT, which
// they did not name, keeps the top. No running time stands here, nor anywhere on the site ("Remove runtime from all
// sections on the website").
function mountSpec(p: Project): void {
  const rows: [label: string, value: string, mark?: string][] = [];
  if (p.client) rows.push(['CLIENT', `<span>${crossedHtml(p.client.toUpperCase())}</span>`]);
  if (p.artist) rows.push(['ARTIST', `<span>${crossedHtml(p.artist.toUpperCase())}</span>`]);
  if (p.tags.length)
    rows.push(['GENRE', p.tags.map((t) => `<span class="p-pill">${escapeHtml(t.toUpperCase())}</span>`).join('')]);
  // WHO DIRECTED, DIRECTLY ABOVE ROLE (owner, 2026-11-25: "As for DIRECTOR, I dont want it to be in ROLE anymore ... I
  // want this sentence: Directed by REVACHOL, placed above ROLE"; from three placements they chose "Row above ROLE";
  // "must have a special color to make it stand out"; and of the films someone else directed: "give them the same
  // treatment as ours too"). One row for every direction; the roles under it stand A to Z without Director.
  const director = directorOf(p);
  if (director) rows.push([DIRECTED_BY, `<span>${crossedHtml(director.toUpperCase())}</span>`, 'p-spec-dir']);
  // THE PRODUCTION HOUSE, DIRECTLY UNDER WHO DIRECTED, IN THE SAME GOLD (owner, 2026-12-17: "I also want a new row:
  // PRODUCTION HOUSE, under Directed by. it will also be painted in the same yellow"). It stood between ARTIST and GENRE.
  const house = houseOf(p);
  if (house) rows.push([PRODUCTION_HOUSE, `<span>${crossedHtml(house.toUpperCase())}</span>`, 'p-spec-dir']);
  const roles = rolesShown(p);
  if (roles) rows.push(['ROLE', `<span>${crossedHtml(roles.toUpperCase())}</span>`]);
  rows.push(['YEAR', `<span>${p.year}</span>`]);

  document.getElementById('p-spec')!.innerHTML = rows
    .map(([k, v, mark]) => (mark ? `<dt class="${mark}">${k}</dt><dd class="${mark}">${v}</dd>` : `<dt>${k}</dt><dd>${v}</dd>`))
    .join('');
}

/* ------------------------------------------------- the film: thread + player -- */

function mountFilmSection(p: Project, stamp: string): void {
  // (the synopsis stood here until the owner took it off every film page, 2026-11-25; the film's thread stands in its
  //  row now, and the marks below are the same marks, where they always were)
  // two plus-glyphs seeded off the slug — same film, same constellation
  const rand = mulberry32(hashSlug(p.slug) ^ 0x9e3779b9);
  // (they go into the page before the thread's band, so the thread is drawn over a mark it meets, as the synopsis was)
  for (const tone of ['sig', 'alr'] as const) {
    const s = document.createElement('span');
    s.className = `p-plus p-plus-${tone}`;
    s.textContent = '✚';
    s.setAttribute('aria-hidden', 'true');
    s.style.left = `${52 + Math.floor(rand() * 40)}%`;
    s.style.top = `${8 + Math.floor(rand() * 70)}%`;
    document.getElementById('p-thread')!.before(s);
  }

  const player = document.getElementById('p-player') as HTMLDivElement;
  const kind = watchKind(p);
  if (kind !== 'watch') {
    const note = document.createElement('p');
    if (kind === 'private') {
      // PRIVATE (owner 2026-09-28, MIEN VIEN: the link "will never arrive"): no player, and where it would stand, what
      // a visitor can and cannot do in one line (the reason stays off the site), set as a notice, not a footnote (owner,
      // 2026-11-25: "Same words, clearer: keep your words, set larger and brighter so they read as a notice")
      note.className = 'p-private micro';
      note.textContent = 'PRIVATE FILM ▪ NOT AVAILABLE TO WATCH ONLINE';
    } else if (kind === 'pending') {
      // the film exists but isn't linkable yet: one quiet line where the player will stand (it was a greyed WATCH
      // button until the owner abolished the button, 2026-11-24)
      note.className = 'p-pending micro';
      note.textContent = 'FILM LINK COMING SOON';
    } else {
      // PLACEHOLDER (owner's testers, 2026-09-27: a full dossier for a film that does not exist read as a broken
      // site): where the player would stand, the truth in one line
      note.className = 'p-placeholder micro';
      note.textContent = 'PLACEHOLDER ▪ NO FILM HERE YET';
    }
    player.after(note);
    armThread(p, stamp, null); // (no player: the film's thread ends inside its band)
    return;
  }
  // THE FILM STANDS READY (owner 2026-11-24: "I want to abolish the WATCH button. Instead, I want the video to be
  // already there ready to play, with its thumbnail displaying"): the real player stands under the film's thread from the
  // start, not started, showing the platform's own thumbnail and play control, so ONE press plays it everywhere (a
  // frame made by a press cannot start with sound on an iPhone or an iPad: a second tap). It is as wide as the page
  // allows, in its own shape (vertical footage stands vertical: the review's walkthroughs, 2026-09-30, had it open
  // 245 x 138 px), its place kept from the first paint by that shape; the frame itself loads lazily, after the hero.
  player.style.setProperty('--player-ratio', String(playerRatio(aspectRatio(p.aspect))));
  player.classList.toggle('p-player--tall', aspectRatio(p.aspect) < 1); // (vertical footage: its own size on a phone on its side)
  player.hidden = false;
  const multi = p.films.length > 1;
  const { frames, talking, videos, bigs } = multi ? mountParts(p, player) : mountFilm(p, player);
  const stage = multi ? player.querySelector<HTMLElement>('.p-parts') ?? player : player; // (a film in parts: its stage)
  armEffectHole('player', stage);
  armThread(p, stamp, stage);

  // THE MUSIC GIVES WAY when the film starts, and stays stopped until the next section or page, as WATCH had it. The
  // press lands inside the frame, where the page hears nothing: the player says when it plays (YouTube's messages), a
  // file says so itself, and a frame that never talks is known pressed when the window hands it the focus.
  let started = false;
  const start = () => {
    if (started) return;
    started = true;
    music.hold();
  };
  const programme = linkParts(talking, { onPlay: start });
  for (const b of bigs) armBar(b, programme); // (the site's own bar speaks to its player over the programme's link)
  // a turn of the device brings a player in view, or playing, back whole under the header (project/turn.ts)
  armTurn(player, () => talking.some((f) => { const s = programme.info(f).state; return s === 1 || s === 3; }) || videos.some((v) => !v.paused));
  // which player stands and why, for a check (the readout's PLAYER line reads the same records: `?stats=1`)
  (window as unknown as { rvlPlayer: unknown }).rvlPlayer = { state: () => playerRecords().map((r) => ({ ...r })) };
  // THE HERO FIRST: the frames' place stands from the start, but a platform's player (a megabyte of its own script) is
  // sent for only once the hero's loop shows its first frame (or fails), the player nears the screen, the hero is
  // pressed, or four seconds have passed. Measured: with the browser's own lazy loading alone, the frames were asked
  // for 150-250 ms BEFORE the hero's first frame on every screen (the row stands within the browser's lazy distance).
  const wake = () => wakeFrames(frames);
  const heroVideo = document.getElementById('p-hero-video') as HTMLVideoElement | null;
  if (!heroVideo || heroVideo.readyState >= 3) wake();
  else for (const ev of ['playing', 'error']) heroVideo.addEventListener(ev, wake, { once: true });
  document.getElementById('p-hero')?.addEventListener('rvl-hero-frame', wake, { once: true }); // (the loop as an image: its first frame)
  setTimeout(wake, 4000);
  if (typeof IntersectionObserver !== 'undefined') {
    const near = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { wake(); near.disconnect(); } }, { rootMargin: '25% 0px' });
    near.observe(player);
  }
  for (const v of videos) v.addEventListener('play', start);
  window.addEventListener('blur', () => {
    setTimeout(() => {
      if (startedByFocus(document.activeElement as HTMLIFrameElement | null, frames, programme.talks)) start();
    }, 0);
  });

  // THE PICTURE PLAYS THE FILM: a framed moving picture with a ruler under it reads as a player, and both walkthroughs
  // pressed it first and got nothing. A click or a tap on it brings the player into view and asks it to play (its links
  // keep their own jobs; never a button over the picture: owner, 2026-09-30, "remove the WATCH on this"). Where the
  // platform refuses a start the page asks for, the visitor's press on the player itself plays it.
  const open = () => {
    sound.zap();
    for (const f of frames) f.loading = 'eager'; // (a lazy frame not yet near the screen starts loading now)
    wake();
    player.scrollIntoView({ block: 'center', behavior: reducedMotion() ? 'auto' : 'smooth' });
    if (videos[0]) void videos[0].play().catch(() => {});
    else programme.play();
  };
  const hero = document.getElementById('p-hero')!;
  hero.classList.add('p-hero--plays');
  hero.dataset.cursor = 'PLAY ▸';
  hero.addEventListener('click', (e) => {
    if (!(e.target as Element).closest('a, button')) open();
  });
}

/** THE FILM'S THREAD (owner, 2026-11-25: "Completely remove the synopsis from all film's pages", its place filled with
 *  "artwork designs that align with our art direction", "muted, subtle"): a still line drawing of the film's path in
 *  the row where the synopsis stood, carrying a few dim frames of the film's own stills, and beside the player where
 *  there is room (project/thread.ts). Its band's place stands in the styles, so nothing moves when it is drawn; it is
 *  drawn once the manifest has named its pictures and the section is within a screen of the visitor (its small
 *  pictures never race the hero's loop). `stage`: the player's box, or null for a film with none. */
function armThread(p: Project, stamp: string, stage: HTMLElement | null): void {
  const band = document.getElementById('p-thread')!;
  const body = document.querySelector<HTMLElement>('.p-film-sec .p-sec-body')!;
  const go = () =>
    void mediaList().then(() =>
      mountThread({
        band, side: document.getElementById('p-thread-side')!, body, rail: document.querySelector<HTMLElement>('.p-film-sec .p-rail')!,
        stage, film: { name: p.title, year: p.year, place: stamp }, accent: p.accent, pics: threadFrames(p.slug),
      }),
    );
  if (typeof IntersectionObserver === 'undefined') return go();
  const near = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { near.disconnect(); go(); } }, { rootMargin: '100% 0px' });
  near.observe(body);
}

/** What a film's player is made of: every frame, the frames whose player talks (YouTube), the owner's own files, and the
 *  YouTube films in the big frame with the site's own bar (project/player-bar.ts). */
interface Mounted {
  frames: HTMLIFrameElement[];
  talking: HTMLIFrameElement[];
  videos: HTMLVideoElement[];
  bigs: BigFilm[];
}

/** THE BIG FRAME (owner, 2026-11-24: "force all video players on the website to start at 2160p when watch"; of the
 *  ways shown, "2160p + site's own controls"): a YouTube film, on a screen that can take an element fullscreen (an
 *  iPhone keeps YouTube's own player and its own fullscreen). Android has the site's player too since 2026-11-25
 *  (owner: "Android only"), its frame fitted by the same rule to a smaller target (frame-size.ts, frameTarget).
 *  Nothing else decides it: not the site's quality tier, not the box's size (frame-size.ts, plainReason). Returns why
 *  a film keeps its platform's own player, with what the browser said of fullscreen; null when it gets the site's. */
function plainWhy(film: FilmRef): string | null {
  const d = document as Document & { webkitFullscreenEnabled?: boolean };
  const why = plainReason({
    youtube: film.type === 'youtube',
    fullscreen: fullscreenApi(d),
    userAgent: navigator.userAgent,
  });
  return why === 'NO ELEMENT FULLSCREEN HERE'
    ? `${why} (FULLSCREEN ${String(d.fullscreenEnabled).toUpperCase()}, WEBKIT ${String(d.webkitFullscreenEnabled).toUpperCase()})`
    : why;
}

/** A YouTube film's player in `host`: the big frame with the site's bar, or, where the gates say so, the plain frame
 *  with YouTube's own controls. Either way it leaves its record (`name`: FILM, PART 1 …; lib/player-record.ts). */
function youTubeIn(host: HTMLElement, film: FilmRef, title: string, p: Project, out: Mounted, name: string): HTMLIFrameElement {
  const plainSrc = embedSrc(film, { autoplay: false, origin: location.origin })!;
  const why = plainWhy(film);
  if (why === null) {
    const record = recordPlayer(name, 'site', 'WAITING FOR ITS FRAME');
    const big = mountBig(host, frameFor(embedSrc(film, { autoplay: false, origin: location.origin, controls: false })!, title), {
      plainSrc, accent: p.accent, ratio: aspectRatio(p.aspect), record,
      // the big frame's target, or Android's smaller one (frame-size.ts, frameTarget)
      target: frameTarget(navigator.userAgent),
      // the hold's cover (project/hold.ts): the film's own poster; a film in parts has one poster for all, so none
      poster: name === 'FILM' ? projectAssetUrl(p.slug, 'poster.jpg') : undefined,
    });
    out.bigs.push(big);
    return big.frame;
  }
  recordPlayer(name, 'platform', why);
  const f = frameFor(plainSrc, title);
  host.append(f);
  return f;
}

/** A platform's player, not started: its place in the row at once, its address held until wakeFrames. */
function frameFor(src: string, title: string): HTMLIFrameElement {
  const f = document.createElement('iframe');
  f.title = title;
  f.allow = 'autoplay; fullscreen; picture-in-picture';
  f.allowFullscreen = true;
  f.dataset.src = src;
  return f;
}

/** The frames are sent for, lazily: `loading` goes before `src` (a frame given its src first starts loading at once),
 *  so one still far below the screen waits for it. */
function wakeFrames(frames: HTMLIFrameElement[]): void {
  for (const f of frames) {
    const src = f.dataset.src;
    if (!src) continue;
    delete f.dataset.src;
    if (f.loading !== 'eager') f.loading = 'lazy';
    f.src = src;
  }
}

/** The owner's own file: its poster showing, its controls ready, not started. */
function videoFor(p: Project, src: string, label: string): HTMLVideoElement {
  const v = document.createElement('video');
  v.controls = true;
  v.playsInline = true;
  v.preload = 'metadata';
  v.poster = projectAssetUrl(p.slug, 'poster.jpg');
  v.src = projectAssetUrl(p.slug, src);
  v.setAttribute('aria-label', label);
  return v;
}

/** A film in one part: its player, in the row. */
function mountFilm(p: Project, player: HTMLElement): Mounted {
  const film = p.film!;
  if (film.type === 'local') {
    const v = videoFor(p, film.src, p.title);
    player.append(v);
    recordPlayer('FILM', 'platform', "THE OWNER'S OWN FILE");
    return { frames: [], talking: [], videos: [v], bigs: [] };
  }
  const out: Mounted = { frames: [], talking: [], videos: [], bigs: [] };
  if (film.type === 'youtube' && embedSrc(film)) {
    const f = youTubeIn(player, film, p.title, p, out, 'FILM');
    return { ...out, frames: [f], talking: [f] };
  }
  const src = embedSrc(film, { autoplay: false, origin: location.origin });
  if (!src) return out;
  const f = frameFor(src, p.title);
  player.append(f);
  recordPlayer('FILM', 'platform', 'NOT A YOUTUBE FILM');
  return { ...out, frames: [f] };
}

/** A film in parts (owner 2026-09-28, GALAXY Z FOLD 8 ULTRA: "one watch will spawn two embed YouTube videos at once,
 *  on the same row together. So make special design for this"): one stage, every part at once, left to right in the
 *  project's own shape, a hinge between two, each numbered and labeled underneath. None starts by itself; one plays at
 *  a time, and the next starts when one ends (project/parts.ts). */
function mountParts(p: Project, player: HTMLElement): Mounted {
  player.classList.add('p-player--multi');
  const parts = p.films.filter((f) => f.type === 'local' || embedSrc(f) !== null);
  const stage = document.createElement('div');
  stage.className = 'p-parts';
  stage.dataset.uplink = `UPLINK ▸ ${parts.length} TRANSMISSIONS`;
  stage.style.setProperty('--parts', String(parts.length));
  // vertical footage stands vertical; any other film's parts stand 16:9, like its single player
  const ratio = aspectRatio(p.aspect);
  stage.style.setProperty('--part-ratio', String(ratio < 1 ? ratio : 16 / 9));
  const out: Mounted = { frames: [], talking: [], videos: [], bigs: [] };
  player.append(stage); // (in the page first: a part's big frame is sized on its box as it mounts)
  parts.forEach((film, i) => {
    if (i > 0) {
      const hinge = document.createElement('span');
      hinge.className = 'p-hinge';
      hinge.setAttribute('aria-hidden', 'true');
      stage.append(hinge);
    }
    const label = (film.label ?? `PART ${i + 1}`).toUpperCase();
    const fig = document.createElement('figure');
    fig.className = 'p-part';
    stage.append(fig);
    if (film.type === 'local') {
      const v = videoFor(p, film.src, `${p.title}: ${label}`);
      fig.append(v);
      out.videos.push(v);
      recordPlayer(`PART ${i + 1}`, 'platform', "THE OWNER'S OWN FILE");
    } else if (film.type === 'youtube') {
      // each part has its own player and its own bar
      const f = youTubeIn(fig, film, `${p.title}: ${label}`, p, out, `PART ${i + 1}`);
      out.frames.push(f);
      out.talking.push(f);
    } else {
      const f = frameFor(embedSrc(film, { autoplay: false, origin: location.origin })!, `${p.title}: ${label}`);
      fig.append(f);
      out.frames.push(f);
      recordPlayer(`PART ${i + 1}`, 'platform', 'NOT A YOUTUBE FILM');
    }
    const cap = document.createElement('figcaption');
    cap.innerHTML = `<span class="p-part-num" aria-hidden="true">${pad2(i + 1)}</span><span class="p-part-label micro">${escapeHtml(label)}</span>`;
    fig.append(cap);
  });
  return out;
}

/** The site's film layers (grain + scanlines) must never land on an open
 *  player or on the footage wall: punch a hole per region in both layers,
 *  tracking each rect on scroll and resize. The rest of the page keeps its
 *  texture. Two named slots ('player', 'wall') map to the two mask holes.
 *  A third, 'hero', is the whole top section (owner, 2026-12-18, of the film page's top picture on their phone: "remove
 *  this CRT filter from this part in all work pages"; then, asked whether the grain should go too: "yes the grain too"):
 *  neither scan lines nor grain over it. */
const holeTargets: { player?: HTMLElement; wall?: HTMLElement; hero?: HTMLElement } = {};
let holesWired = false;
/** What each layer's mask was last given (a scroll that moves no hole writes nothing). */
const holesWritten = new WeakMap<HTMLElement, string>();

function syncHoles(): void {
  const layers = [
    document.getElementById('grain'),
    document.querySelector<HTMLElement>('.scan-layer'),
  ].filter((el): el is HTMLElement => el !== null);
  // rects arrive in viewport px; the mask vars land on the zoomed film
  // layers, which lay out in plate px — divide or the holes drift off
  // their windows under the poster lock
  const z = posterZoom();
  // every box is read before anything is written (owner, 2026-11-25: "I am using phone. The performance when scrolling
  // the Work section is super laggy"): a write between two reads made the browser work the page's styles out again for
  // the next read, three times on every scroll event (measured on a phone profile). Each hole is clamped to the screen
  // (project/holes.ts), and a layer whose values did not change is not written, so a scroll inside the stills wall, or
  // with both regions off the screen, paints neither layer again.
  // (the layers fill the layout viewport: the larger of it and the window, so a pinch-zoomed phone clamps nothing it shows)
  const de = document.documentElement;
  const vw = Math.max(window.innerWidth, de.clientWidth), vh = Math.max(window.innerHeight, de.clientHeight), pad = holePad(vh, z);
  const boxOf = (t?: HTMLElement) => (t && t.isConnected ? t.getBoundingClientRect() : null);
  const pl = boxOf(holeTargets.player), wl = boxOf(holeTargets.wall), hr = boxOf(holeTargets.hero);
  const huds = [...document.querySelectorAll<HTMLElement>('.hud-bl, .hud-br')].map((h) => [h, h.getBoundingClientRect()] as const);
  const props = holeProps([
    ['--hole', pl && holeRect(pl, z, vw, vh, pad)],
    ['--hole2', wl && holeRect(wl, z, vw, vh, pad)],
    ['--hole3', hr && holeRect(hr, z, vw, vh, pad)],
  ]);
  const key = props.map(([k, v]) => `${k}:${v}`).join(';');
  for (const el of layers) {
    if (holesWritten.get(el) === key) continue;
    holesWritten.set(el, key);
    el.classList.add('has-hole');
    for (const [k, v] of props) el.style.setProperty(k, v);
  }
  // the HUD's foot readouts (fixed, above the page) step aside while they meet the player: on a short screen a centred
  // player reaches the screen's foot, and the timecode stood over the picture's corner (measured, Android 1280 x 672)
  for (const [h, r] of huds) h.classList.toggle('hud-yield', meets(pl ?? { left: 0, top: 0, right: 0, bottom: 0 }, r));
}

let holesRO: ResizeObserver | null = null;

function armEffectHole(slot: 'player' | 'wall' | 'hero', target: HTMLElement): void {
  holeTargets[slot] = target;
  syncHoles();
  if (!holesWired) {
    holesWired = true;
    window.addEventListener('scroll', syncHoles, { passive: true });
    window.addEventListener('resize', syncHoles);
    // scroll/resize can't see a region GROWING — the wall gains height with
    // every still that finishes loading — so the regions watch themselves
    holesRO = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => syncHoles()) : null;
    // …nor one MOVING without a scroll: the display face landing reflows the sections above the player
    void document.fonts?.ready?.then(syncHoles);
    window.addEventListener('load', syncHoles);
  }
  holesRO?.observe(target);
}

/* ---------------------------------------------------------------- turn -- */

/** A TURN OF THE DEVICE (project/turn.ts): touch screens only, so a window resized on a PC never moves the page. Whether
 *  the player was in view is read as the page scrolls and kept while the screen keeps its size: at a turn the layout
 *  has already changed when the page hears of it. After the turn (once the layout has settled, and once more a little
 *  later), a player that was in view or playing is brought whole under the header, unless the visitor's finger is on
 *  the page first or something is fullscreen. */
function armTurn(player: HTMLElement, playing: () => boolean): void {
  if (!window.matchMedia('(pointer: coarse)').matches) return;
  // the header: the lowest of its words (the menu, the switches) standing in the top half of the screen above the player
  // (a row off to the side of it hides none of it: measured on a phone on its side, the switches stand right of the film)
  const header = () => {
    const p = player.getBoundingClientRect();
    let b = 0;
    for (const e of document.querySelectorAll<HTMLElement>('.brand, .nav-links, .hud-tr')) {
      const r = e.getBoundingClientRect();
      if (r.height > 0 && r.top < window.innerHeight / 2 && r.right > p.left && r.left < p.right) b = Math.max(b, r.bottom);
    }
    return Math.ceil(b) + 10;
  };
  let size: Size = { w: window.innerWidth, h: window.innerHeight };
  let seen = false;
  const sample = () => { seen = inView(player.getBoundingClientRect(), window.innerHeight, header()); };
  const same = () => window.innerWidth === size.w && window.innerHeight === size.h;
  window.addEventListener('scroll', () => { if (same()) sample(); }, { passive: true });
  window.addEventListener('load', sample);
  sample();
  let turnNo = 0;
  const onSize = () => {
    const now: Size = { w: window.innerWidth, h: window.innerHeight };
    if (now.w === size.w && now.h === size.h) return;
    const was = turned(size, now) && (seen || playing());
    size = now;
    const d = document as Document & { webkitFullscreenElement?: Element | null };
    if (!was || document.fullscreenElement || d.webkitFullscreenElement) { sample(); return; }
    const mine = ++turnNo;
    let touched = false;
    const hands = () => { touched = true; };
    window.addEventListener('touchstart', hands, { once: true, passive: true });
    const bring = () => {
      if (touched || mine !== turnNo) return;
      const r = player.getBoundingClientRect();
      const to = turnScroll({ y: window.scrollY, top: r.top, height: r.height, vh: window.innerHeight, header: header() });
      if (to !== null) window.scrollTo({ top: to, behavior: 'instant' });
      sample();
    };
    window.setTimeout(bring, 350);
    window.setTimeout(() => { bring(); window.removeEventListener('touchstart', hands); }, 1100);
  };
  window.addEventListener('resize', onSize);
}

/* -------------------------------------------------------------- ticker -- */

function mountTicker(p: Project, stamp: string): void {
  const items = [runningTitle(p.title), ...p.tags, 'REVACHOL', stamp];
  const spanFor = (t: string, i: number) =>
    `<span class="tk tk-${(i % 4) + 1}">${escapeHtml(t.toUpperCase())}</span><span class="tk-sep">${i % 2 ? '▪' : '✚'}</span>`;
  const track = document.getElementById('p-ticker-track')!;
  const half = (reps: number) => {
    let out = '';
    for (let k = 0; k < reps * items.length; k++) out += spanFor(items[k % items.length], k);
    return out;
  };
  const mount = (reps: number) => {
    const h = half(reps);
    track.innerHTML = `<span class="p-ticker-half">${h}</span><span class="p-ticker-half">${h}</span>`;
  };
  // the pipe must never show blank: repeat the sequence until one half
  // outspans the widest this screen can get, then pin the scroll speed so a
  // longer track doesn't play back faster (the keyframe travels -50% of it)
  mount(1);
  const w1 = (track.querySelector('.p-ticker-half') as HTMLElement).getBoundingClientRect().width;
  if (w1 > 0) {
    const target = Math.max(window.innerWidth, screen.width) * 1.2;
    const reps = Math.max(1, Math.ceil(target / w1));
    if (reps > 1) mount(reps);
    const halfW = (track.querySelector('.p-ticker-half') as HTMLElement).getBoundingClientRect().width;
    track.style.animationDuration = `${Math.round(halfW / 44)}s`;
  }
}

/* -------------------------------------------------------- footage wall -- */

/** HEAD-probe a list of urls; first real hit wins. Dev servers answer missing
 *  files with the SPA's index.html, so a text/html body is a miss. */
async function probeFirst(urls: string[]): Promise<string | null> {
  for (const url of urls) {
    try {
      const res = await fetch(url, { method: 'HEAD' });
      if (res.ok && !(res.headers.get('content-type') ?? '').includes('text/html')) return url;
    } catch { /* next */ }
  }
  return null;
}

const STILL_CAP = 60;

/** The wall's stills as the content or the manifest lists them (wall order), or null where only probing can find them
 *  (the preload asks this too: it never probes). */
function listedStills(p: Project): string[] | null {
  if (p.stills.length) return p.stills.map((s) => projectAssetUrl(p.slug, `stills/${s}`));
  return manifestStills(p.slug)?.slice(0, STILL_CAP) ?? null;
}

/** The wall's frames: an explicit `stills` list in projects.json wins, then
 *  the build manifest's listing (zero network probes — a flaky phone
 *  connection used to drop one HEAD, read as "numbering gap", and strand
 *  the wall at a single still until a refresh); the probe walk over
 *  numbered files (01.jpg, 02.gif, … contiguous from 01, capped at 60) is
 *  only the no-manifest fallback. The layout adapts to whatever is found. */
async function resolveStills(p: Project): Promise<string[]> {
  const listed = listedStills(p);
  if (listed) return listed;
  const found: string[] = [];
  for (let base = 1; base <= STILL_CAP; base += 6) {
    const chunk = await Promise.all(
      Array.from({ length: Math.min(6, STILL_CAP - base + 1) }, (_, k) =>
        probeFirst(stillSlotUrls(p.slug, base + k)),
      ),
    );
    for (const url of chunk) {
      if (!url) return found; // a numbering gap ends the reel
      found.push(url);
    }
  }
  return found;
}

async function mountWall(p: Project): Promise<void> {
  const sec = document.getElementById('p-rec-sec')!;
  sec.hidden = true; // no empty REC: rail while the reel is still resolving
  await mediaList(); // (it may still be out: the stills are then laid when it comes, never guessed at name by name)
  const urls = await resolveStills(p);
  if (urls.length === 0) return;
  sec.hidden = false;
  const wall = document.getElementById('p-stills')!;
  // the footage itself is raw glass: the film layers carve the wall out, so
  // no grain or scanlines ever land on the stills
  armEffectHole('wall', wall);

  let cursor = 0;
  const figureFor = (
    url: string,
    n: number,
    caption = `STL·${stillCode(0, n)} // ${p.slug.toUpperCase()}`,
    alt = `${p.title} — still ${n}`,
    own: number | null = null,
  ): HTMLElement => {
    const wrap = document.createElement('figure');
    wrap.className = 'p-still';
    // a still wider than its film stands whole in its own shape, known before it loads (project/dossier.ts)
    if (own) {
      wrap.classList.add('p-still--own');
      wrap.style.setProperty('--sratio', String(own));
    }
    const im = new Image();
    im.loading = 'lazy';
    im.alt = alt;
    im.src = url;
    im.addEventListener('error', () => {
      // one honest retry first: transient drops are routine on phone
      // networks, and a removed still never comes back without a refresh
      if (!im.dataset.retried) {
        im.dataset.retried = '1';
        setTimeout(() => { im.removeAttribute('src'); im.src = url; }, 900);
        return;
      }
      console.warn(`[revachol] missing media: ${im.src} — still removed from the gallery`);
      wrap.remove();
      // a wall of dead frames must not leave empty rhythm rows behind
      for (const row of wall.querySelectorAll('.p-row')) {
        if (!row.querySelector('.p-still')) row.remove();
      }
      if (!wall.querySelector('.p-still')) sec.hidden = true;
    });
    const num = document.createElement('span');
    num.className = 'p-still-num';
    num.setAttribute('aria-hidden', 'true');
    num.textContent = pad2(n);
    const cap = document.createElement('figcaption');
    cap.className = 'micro';
    cap.textContent = caption;
    wrap.append(im, num, cap);
    return wrap;
  };

  if (aspectRatio(p.aspect) < 1) {
    // a vertical film's wall (owner 2026-09-28: "design vertical stills for all vertical projects"): portrait cells,
    // 4 across (3 on a tablet, 2 on a phone), gapless and full-bleed like every wall. Stills named by part (1-01,
    // 2-01, …) stand in pillars, part 1 on the left: "left pillar being ad #1, and right pillar being ad #2"
    wall.classList.add('p-wall--vertical');
    const parts = stillParts(urls);
    if (parts.length > 1 && parts.every((g) => g.part > 0)) {
      // one column count for every pillar (project.css; owner 2026-09-28, of pillars 2 and 3 across: "the two columns
      // must be equal-sized, not mismatch like this"), so every still is the same size: the shorter pillar ends in the
      // hatch, and each pillar's first empty cell carries its end mark
      const pillars = document.createElement('div');
      pillars.className = 'p-pillars';
      parts.forEach((g) => {
        const label = (p.films[g.part - 1]?.label ?? `PART ${g.part}`).toUpperCase();
        const col = document.createElement('div');
        col.className = 'p-stillcol';
        col.innerHTML =
          `<div class="p-stillcol-head"><span class="p-stillcol-num" aria-hidden="true">${pad2(g.part)}</span>` +
          `<span class="p-stillcol-label micro">${escapeHtml(label)}</span>` +
          `<span class="p-stillcol-count micro">${pad2(g.urls.length)} STILLS</span></div>`;
        const grid = document.createElement('div');
        grid.className = 'p-vgrid';
        grid.dataset.eof = `EOF ▪ ${label}`;
        g.urls.forEach((url, i) =>
          grid.append(figureFor(url, i + 1, `STL·${stillCode(g.part, i + 1)}`, `${p.title}: ${label}, still ${i + 1}`)),
        );
        col.append(grid);
        pillars.append(col);
      });
      wall.append(pillars);
    } else {
      const grid = document.createElement('div');
      grid.className = 'p-vgrid';
      urls.forEach((url, i) => grid.append(figureFor(url, i + 1, `STL·${stillCode(0, i + 1)}`)));
      wall.append(grid);
    }
    return;
  }

  // A STILL WIDER THAN ITS FILM STANDS WHOLE ON A ROW OF ITS OWN (owner, 2026-12-17, of a 4:3 film with three wide
  // scope stills: "Whole, own row"): each still's own size comes from the build (the media manifest), so a wide one's
  // full row and its own shape are laid before any picture arrives; a still of unknown size keeps the film's shape
  const ratio = aspectRatio(p.aspect);
  const sizes = urls.map((u) => stillSize(p.slug, u));
  // ONLY A WIDE STILL STANDS ALONE ON A FULL ROW (owner, 2026-12-17: "for aspect ratio other than 16:9, 21:9 (mostly the
  // wide aspect ratios), do not force them to become whole, wide rows"): a still narrower than 16:9 pairs up, and one left
  // alone stands at a pair's size in the middle of its row ('solo'); a film's named big stills keep their full rows
  for (const kind of wallRows(urls.length, p.bigStills, wideStills(sizes, ratio), narrowStills(sizes, ratio))) {
    const row = document.createElement('div');
    row.className = `p-row p-row-${kind}`;
    const take = kind === 'pair' ? 2 : 1;
    for (let i = 0; i < take && cursor < urls.length; i++, cursor++) {
      row.append(figureFor(urls[cursor], cursor + 1, undefined, undefined, stillSlotRatio(sizes[cursor], ratio)));
    }
    wall.append(row);
  }
}

/* ------------------------------------------------------------ end nav -- */

function mountEndNav(all: Project[], idx: number, back: string): void {
  const next = all[(idx + 1) % all.length];
  const solo = all.length < 2;
  document.getElementById('p-confirm')!.innerHTML = `
    <div class="p-endnav" data-stamp>
      <a class="p-back" href="${back}" data-internal data-cursor="BACK ◂">◂ BACK TO ALL FILMS</a>
      ${solo ? '' : `<a class="p-nextlink" href="/project.html?p=${next.slug}" data-internal data-cursor="NEXT ▸" style="--tt-acc: ${escapeHtml(next.accent)}">NEXT FILM ▸ ${lockupHtml(next.title.toUpperCase(), softBreaks)}</a>`}
    </div>`;
  // (a two-language name stands as its lockup, lib/title.ts: settled now and once the display face is in)
  const lock = document.querySelector<HTMLElement>('.p-nextlink .tt-lock');
  if (lock) { settleLockup(lock); void document.fonts?.ready?.then(() => settleLockup(lock)); }
}
