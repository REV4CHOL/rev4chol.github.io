/** ABOUT AS A FILM: the page round the picture (spec: docs/superpowers/specs/2026-12-30-about-film-design.md). It owns the
 *  scroll, the words, the photo, the building's signal and the press on it; the picture is the stage's (stage.ts, by the
 *  contract in contract.ts), and the way into CONTACT is the hand-over's (handover.ts).
 *  - The scroll gives the story's place and a spring takes the camera there; after every frame drawn, what stands on the
 *    picture is put where the stage says it is, so the words and the building never part.
 *  - The film counts as open once a frame has been drawn. Until then any failure is thrown and the page as it was before
 *    the film is put up instead (src/pages/about.ts). Graphics lost later leave the last picture, the words and the link. */
import '../../styles/film.css';
import type { AboutContent, SiteContent } from '../../lib/content';
import { reducedMotion } from '../../lib/env';
import { onPageEnd, pageSignal } from '../../lib/page-end';
import { armPosterLock, NARROW_EVENT, posterZoom } from '../../lib/poster-lock';
import { sound } from '../../lib/sound';
import { armGlideNav, armScrollCue, navNeighbors } from '../../lib/swipe-nav';
import { leaveTo } from '../../lib/transitions';
import { FILM_AT_KEY } from '../../shell/address';
import type { FilmStage } from './contract';
import { beams, facts, photo, restMarks, signal } from './lights';
import { FACE_EDGE, faceShift, faceWidth, filmFrame, follow, keyStop, LAST, placeOf, scrollOf, signalSize, stopsAt, within, wordsAt, type Frame, type Motion } from './plan';
import { filmWords } from './words';

const CONTACT = '/contact.html';
/** the engine has this long to come and open, and this long for its first frame, before the other page is put up */
const OPEN_MS = 15000, FIRST_MS = 6000;
/** the bars' opening, and the longest the flight is waited for */
const BARS_MS = 1100, FLY_MS = 9000, WAY_MS = 5000;
const SCROLLS = /^( |Arrow(Up|Down)|Page(Up|Down)|Home|End)$/;
/** from this place on CONTACT is fetched, so that the press waits for nothing */
const NEAR_END = 7.9;

const id = <T extends HTMLElement = HTMLElement>(name: string): T => document.getElementById(name) as T;
const de = document.documentElement;
const scroller = () => document.scrollingElement ?? de;
const farthest = () => Math.max(1, scroller().scrollHeight - window.innerHeight);
const scrolled = () => stopsAt(window.scrollY, farthest());

/** Rejects if `p` takes longer than `ms`, a hidden tab's time not counted (nothing is drawn in one). */
function inTime<T>(p: Promise<T>, ms: number, what: string): Promise<T> {
  return new Promise((ok, no) => {
    let left = ms;
    const t = setInterval(() => { if (!document.hidden && (left -= 100) <= 0) { clearInterval(t); no(new Error(`${what}: ${ms} ms`)); } }, 100);
    p.then(ok, no).finally(() => clearInterval(t));
  });
}

/* ------------------------------------------------------------------------------------------------ the frame -- */

let frame: Frame = filmFrame(1920, 1080, 100);
let size = '';
/** the picture has the whole window (the flight) */
let wide = false;

/** Reads the window, writes the frame. True when the canvas's box is another than before. */
function layout(): boolean {
  const film = id('film'), w = de.clientWidth, h = window.innerHeight, k = posterZoom();
  const row = document.querySelector('.hud-tr')?.getBoundingClientRect(), head = row && row.height > 0 ? row.bottom + 8 * k : 100 * k;
  frame = filmFrame(w, h, head, k);
  const box = wide ? { y: 0, h } : frame, u = frame.u;
  const vars: Record<string, string> = {
    '--f-y': `${frame.y}px`, '--f-h': `${frame.h}px`, '--f-low': `${h - frame.y - frame.h}px`, '--f-by': `${box.y}px`, '--f-bh': `${box.h}px`, '--f-u': u.toFixed(4), '--f-t': frame.facts.toFixed(4), '--f-k': k.toFixed(4),
    '--f-subs': `${frame.sub.toFixed(2)}px`, '--f-subw': `${Math.floor(frame.subW)}px`,
    // (the hand's dots are whole px of the screen, so that they are all of one size)
    '--dot': `${Math.max(2, Math.round(4 * u * devicePixelRatio)) / devicePixelRatio}px`,
  };
  for (const [n, v] of Object.entries(vars)) if (film.style.getPropertyValue(n) !== v) film.style.setProperty(n, v);
  const now = `${w} ${box.h} ${devicePixelRatio}`, changed = now !== size;
  size = now;
  return changed;
}

/* ----------------------------------------------------------------------------------------------- the engine -- */

let opening: Promise<FilmStage> | null = null;
let gone = false;
let lost: () => void = () => { gone = true; };

/** Opens the engine, once: under the loading screen if there is one (src/pages/about.ts), or as the page is put up. */
export function warmFilm(): Promise<FilmStage> {
  return (opening ??= (async () => {
    layout();
    const came = import('./stage').then((m) => m.openStage(id<HTMLCanvasElement>('f-canvas'), { calm: reducedMotion() }));
    let late = false;
    void came.then((s) => { if (late) s.destroy(); }, () => {});
    try {
      const stage = await inTime(came, OPEN_MS, 'the film');
      stage.onLost = () => lost();
      return stage;
    } catch (e) { late = true; throw e; }
  })());
}

/* ------------------------------------------------------------------------------------------------- the page -- */

export async function mountFilm(site: SiteContent, about: AboutContent): Promise<void> {
  const calm = reducedMotion(), film = id('film'), words = filmWords(site.name, about);
  id('f-name').textContent = words.name;
  id('f-statement').textContent = words.statement;
  id('f-bio').innerHTML = words.bio;
  id('f-creative').innerHTML = words.creative;
  id('f-technical').innerHTML = words.technical;
  id('f-facts').innerHTML = words.facts;

  const stage = await warmFilm();
  armPosterLock({ narrow: true, exempt: '#film' });
  if (layout()) stage.resize();
  const face = photo(site), call = signal(), lights = beams(), told = facts(), life = pageSignal();
  const subs = [...film.querySelectorAll<HTMLElement>('.f-sub')];

  let cam: Motion = { x: 0, v: 0 }, asked = NaN, at = -1, last = performance.now(), leaving = false, near = false;
  // until the visitor moves the page themselves the camera is where the scroll is: a place put back is no journey
  let theirs = false;
  const opened = last;

  /** Goes to a stop; the spring makes it a camera's move. */
  const goTo = (n: number) => { theirs = true; window.scrollTo({ top: scrollOf(n, farthest()), behavior: 'instant' }); };

  const step = () => {
    const now = performance.now(), r = scrolled(), to = calm ? Math.round(r) : placeOf(r);
    cam = calm || (!theirs && now - opened < 1500) ? { x: to, v: 0 } : follow(cam, to, (now - last) / 1000);
    last = now;
    if (cam.x !== asked) stage.go((asked = cam.x)); // (MOTION OFF: a frame is drawn for every asking)
    if (cam.x >= NEAR_END && !near && !calm) { near = true; atIdle(() => void import('./handover').then((m) => m.prepareContact()).catch(() => {})); } // (once: the press asks for it again)
    return r;
  };

  /** Everything that stands on the picture, where the building has it now. */
  const dress = () => {
    const r = scrolled(), up = leaving ? -1 : wordsAt(calm ? Math.round(r) : r, cam.x), u = frame.u, W = de.clientWidth, m = gone ? restMarks(cam.x, W, frame) : stage.marks;
    if (up !== at) { at = up; for (const s of subs) s.classList.toggle('is-up', Number(s.dataset.at) === up); }

    const f = m.face, [right, down] = faceShift(cam.x), foot = Math.min(f.y + down * f.k, frame.h - (FACE_EDGE + 6) * u), w = faceWidth(f.k, foot, u), edge = FACE_EDGE * u, half = w / 2 + edge;
    const fx = within(f.x + right * f.k, half, 0, W);
    face.put(fx, foot, w, f.on, Math.abs(cam.v) < 0.002);
    lights.put(0, m.roofFace, { l: fx - half, r: fx + half, t: foot - w * 1.25 - edge, b: foot + edge }, Math.min(f.on, m.roofFace.on));

    const g = m.signal, s = signalSize(g.k, u), box = call.size(s, u), y = Math.max(g.y, box.h / 2 + 10 * u);
    // (beside the photo, never on it)
    const x = within(Math.max(g.x, f.on > 0 ? fx + half + 22 * u + box.w / 2 : 0), box.w / 2, 10 * u, W - 10 * u);
    call.put(x, y, g.on);
    lights.put(1, m.roofSignal, { l: x - box.w / 2, r: x + box.w / 2, t: y - box.h / 2, b: y + box.h / 2 }, Math.min(g.on, m.roofSignal.on));

    told.put(m.facts.x - frame.back, m.facts.y, m.facts.on);
  };

  /* ---- the last picture kept, for graphics lost with the film running: once a stop, as the camera comes to rest */
  const kept = document.createElement('canvas');
  kept.className = 'f-still';
  let keptAt = -1, restedAt = 0;
  const keep = () => {
    if (cam.v !== 0 || cam.x === keptAt || !Number.isInteger(cam.x)) { restedAt = last; return; }
    if (last - restedAt < 300) return;
    keptAt = cam.x;
    kept.width = 960;
    kept.height = Math.max(1, Math.round((960 * frame.h) / Math.max(1, de.clientWidth)));
    // (in the machine's own memory: the graphics card's goes with the graphics)
    kept.getContext('2d', { willReadFrequently: true })?.drawImage(stage.canvas, 0, 0, kept.width, kept.height);
  };

  /* ---- open: the first frame drawn is the film's beginning */
  try {
    if (gone) throw new Error('the graphics are gone');
    await inTime(new Promise<void>((ok, no) => {
      lost = () => { gone = true; no(new Error('the graphics are gone')); };
      stage.onFrame = ok;
      openAt();
      step();
      stage.run(true);
    }), FIRST_MS, 'the first frame');
  } catch (e) { stage.onFrame = null; stage.destroy(); throw e; }

  // Back from CONTACT opens the film where it was left: at its last stop (shell/address.ts leaves the note)
  function openAt(): void {
    let note: string | null = null;
    try { note = sessionStorage.getItem(FILM_AT_KEY); sessionStorage.removeItem(FILM_AT_KEY); } catch { /* from the start */ }
    const n = note === null ? NaN : Number(note);
    if (Number.isInteger(n) && n > 0 && n <= LAST) window.scrollTo({ top: scrollOf(n, farthest()), behavior: 'instant' });
  }

  stage.onFrame = () => { if (leaving) return; dress(); keep(); step(); };
  lost = () => {
    gone = true;
    if (leaving) { leaveTo(CONTACT); return; }
    stage.run(false);
    id('f-box').append(kept);
    film.classList.add('is-lost');
    // (no frame calls any more: the words follow the scroll itself)
    const follows = () => { if (leaving) return; cam = { x: Math.round(scrolled()), v: 0 }; dress(); };
    window.addEventListener('scroll', follows, { passive: true, signal: life });
    window.addEventListener('resize', follows, { signal: life });
    follows();
  };
  dress();
  film.classList.add('is-live');
  // (what CONTACT's patterns need of the browser is made now, where a held frame is seen by nobody, not in the flight)
  if (!calm) void import('./warm').then((m) => m.warmPatterns()).catch(() => {});

  /* ---- the window, the tab, the visitor's hands ---- */
  let due = 0;
  const relay = () => { due ||= requestAnimationFrame(() => { due = 0; if (layout() && !gone) stage.resize(); if (calm && !gone) step(); }); };
  window.addEventListener('resize', relay, { signal: life });
  window.addEventListener(NARROW_EVENT, relay, { signal: life });
  void document.fonts?.ready?.then(() => { call.again(); relay(); });
  const seen = () => { if (!gone) { last = performance.now(); stage.run(!document.hidden); } };
  document.addEventListener('visibilitychange', seen, { signal: life });
  window.addEventListener('pageshow', (e) => { if (!e.persisted) return; if (leaving) location.reload(); else seen(); }, { signal: life });
  for (const ev of ['wheel', 'pointerdown', 'touchstart', 'keydown']) window.addEventListener(ev, () => { theirs = true; }, { passive: true, signal: life });
  // (MOTION OFF: a stop is a cut, and no frame is drawn until another stop is asked for)
  if (calm) window.addEventListener('scroll', () => { if (!leaving && !gone) step(); }, { passive: true, signal: life });

  // THE KEYS go from stop to stop. A button keeps its own, and a key held with Ctrl, Alt or Cmd is the browser's
  window.addEventListener('keydown', (e) => {
    if (e.defaultPrevented || e.ctrlKey || e.altKey || e.metaKey || leaving) return;
    if ((e.target as Element | null)?.closest?.('button, input, textarea, select, [contenteditable]')) return;
    const n = keyStop(e.key, e.shiftKey, scrolled());
    if (n === null) return;
    e.preventDefault();
    if (e.repeat && Math.abs(placeOf(scrolled()) - cam.x) > 0.5) return; // (held down: a stop, then the next)
    goTo(n);
  }, { signal: life });

  // the last page before this one is a scroll up from its top; the end leads nowhere by itself: the signal is the way on
  armGlideNav({ next: null, prev: navNeighbors(site.nav, location.pathname).prev, allow: (dir) => dir < 0 && window.scrollY <= 6, enabled: () => !leaving });
  const cue = armScrollCue();
  film.append(cue);
  cue.addEventListener('click', (e) => { e.preventDefault(); e.stopImmediatePropagation(); goTo(1); }, { capture: true });

  /* ---- the press ---- */
  const link = call.link;
  // (Tab reaches the link from anywhere in the story: the story goes to it)
  link.addEventListener('focus', () => { if (!leaving && Math.round(scrolled()) !== LAST) goTo(LAST); });
  link.addEventListener('click', (e) => {
    if (e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return; // (a new tab, a new window: the browser's)
    e.preventDefault();
    if (leaving) return;
    if (calm || gone) { sound.click(); leaveTo(CONTACT); return; }
    void leave();
  });

  async function leave(): Promise<void> {
    leaving = true;
    dress();
    film.classList.add('is-leaving');
    sound.whoosh();
    // the page stands still under the flight; its scroll bar stays, so that nothing moves by its width
    const held = new AbortController();
    // (the keys that scroll, and no other: a reload, Back and Tab are the browser's)
    const stop = (e: Event) => { const k = e as KeyboardEvent; if (!k.ctrlKey && !k.altKey && !k.metaKey && (e.type !== 'keydown' || SCROLLS.test(k.key))) e.preventDefault(); };
    for (const ev of ['wheel', 'touchmove', 'keydown']) window.addEventListener(ev, stop, { passive: false, signal: held.signal });
    try {
      const way = import('./handover');
      way.catch(() => {});
      // THE BARS OPEN: the canvas has the whole window at once (one new size for the engine, which keeps the building's size
      // on it: `fly`), and what was black is cut from it and let go
      const box = id('f-box'), low = window.innerHeight - frame.y - frame.h, cut = `inset(${frame.y}px 0 ${low}px 0)`;
      wide = true;
      layout();
      const flown = stage.fly();
      box.animate([{ clipPath: cut }, { clipPath: 'inset(0px 0 0px 0)' }], { duration: BARS_MS, easing: 'cubic-bezier(0.5, 0, 0.2, 1)' });
      await inTime(flown, FLY_MS, 'the flight');
      await (await inTime(way, WAY_MS, 'the way into CONTACT')).handOver(stage, site);
    } catch (e) {
      console.warn('[revachol] the way into the hole', e);
      if (!gone) leaveTo(CONTACT);
    } finally { held.abort(); }
  }

  onPageEnd(() => { cancelAnimationFrame(due); de.classList.remove('rvl-film'); opening = null; lost = () => {}; });
}

const atIdle = (run: () => void): void => { if (typeof requestIdleCallback === 'function') requestIdleCallback(run, { timeout: 1500 }); else setTimeout(run, 200); };
