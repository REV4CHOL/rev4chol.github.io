/** ABOUT AS A FILM: the page round the picture (spec: docs/superpowers/specs/2026-12-30-about-film-design.md). It owns the
 *  travel, the words, the photo, the building's signal and the press on it; the picture is the stage's (stage.ts, by the
 *  contract in contract.ts), and the way into CONTACT is the hand-over's (handover.ts).
 *  - A CLICK TRAVELS (owner, 2026-12-30: "Clicking auto travel the camera to the next point where text appear"). The page is one
 *    window and nothing in it scrolls: a click, a key, a turn of the wheel or a mark at the foot sets the camera out for a stop
 *    (plan.ts). The train rides on by its own clock whatever the camera does. After every frame drawn, what stands on the
 *    picture is put where the stage says it is, so the words and the building never part.
 *  - The film counts as open once a frame has been drawn. Until then any failure is thrown and the page as it was before
 *    the film is put up instead (src/pages/about.ts). Graphics lost later leave the last picture, the words and the link. */
import '../../styles/film.css';
import { loadAbout, loadLoopManifest, loadSite, type AboutContent, type SiteContent } from '../../lib/content';
import { finePointer, reducedMotion } from '../../lib/env';
import { onPageEnd, pageSignal } from '../../lib/page-end';
import { pageZoomed } from '../../lib/page-zoom';
import { armPosterLock, NARROW_EVENT, posterZoom } from '../../lib/poster-lock';
import { sound } from '../../lib/sound';
import { wheelIsZoom } from '../../lib/swipe-nav';
import { isLeaving, leaveTo } from '../../lib/transitions';
import { FILM_AT_KEY } from '../../shell/address';
import { setCursorLabel } from '../../shell/cursor';
import type { FilmStage } from './contract';
import { FACTS_AT } from './facts-ride';
import { CUE, fitOn, fitsFor, handFrame, hangsOn, TALL, rowOf, saysFor, type Fit, type Rim } from './framing';
import { beams, cue, hologram, photo, restMarks, signal, type Holograms, type Stand } from './lights';
import { paintedWords } from './painted';
import { advance, asked, BOARD, cueAfter, FACE_EDGE, FACE_MOST, faceWidth, filmFrame, footRests, hurry, LAST, leftAt, LONGEST, resting, secsLeft, setOut, signalSize, SOON, still, stopFor, stopIn, turnWheel, WHEEL, within, withStop, wordsAt, type Ask, type Frame, type Way } from './plan';
import { filmSound, openSound } from './sound';
import { leapSecs, legSecs, shotOn, STORY } from './story';
import { openHands, smallScreen, tire, windowNow } from './tablet';
import { trail } from './trail';
import { filmWords } from './words';

const CONTACT = '/contact.html';
/** the engine has this long to come and open, and this long for its first frame, before the other page is put up */
const OPEN_MS = 15000, FIRST_MS = 6000;
/** the longest the flight and the way into CONTACT are waited for */
const FLY_MS = 13000, WAY_MS = 5000;
/** from this place on CONTACT is fetched, so that the press waits for nothing; and from this one on the press is a flight */
const NEAR_END = 7.9, IN_SIGHT = LAST - 0.35;

const id = <T extends HTMLElement = HTMLElement>(name: string): T => document.getElementById(name) as T;
const de = document.documentElement;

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
/** a tablet or a phone: its frame, its lens and its hands (framing.ts, tablet.ts). Asked once: a mouse joined to it later changes nothing */
const tablet = !finePointer();
/** a phone, whichever way it is held: the rooms' names have plates of their own there (painted.ts) */
const small = tablet && smallScreen();
/** the stops' lenses for the window as `layout` last read it (a tablet's; page and stage have the same); what is read at each stop, px high (a phone's) */
let fits: readonly Fit[] = [], said: readonly number[] = [];
const reframe = (stage: FilmStage): void => { if (tablet) stage.frame((fits = fitsFor(de.clientWidth, frame.h, frame, said)), saysFor(fits, frame, FACTS_AT)); };
/** What a phone's glass takes of the window: film.css writes it where a script can read it. */
const rim = (film: HTMLElement): Rim => { const s = getComputedStyle(film), n = (v: string): number => parseFloat(v) || 0; return { ends: Math.max(n(s.scrollPaddingLeft), n(s.scrollPaddingRight)), bar: n(s.scrollPaddingBottom) }; };

/** Reads the window, writes the frame. True when the canvas's box is another than before. */
function layout(): boolean {
  const film = id('film'), [w, h] = tablet ? windowNow() : [de.clientWidth, window.innerHeight], k = posterZoom(), d = devicePixelRatio;
  // (a phone on its side has the switches in the menu's own line, before it: film.css)
  if (small) de.style.setProperty('--f-links', `${Math.ceil(document.querySelector('.nav-links')?.getBoundingClientRect().width ?? 0)}px`);
  const row = document.querySelector('.hud-tr')?.getBoundingClientRect();
  const head = row && row.height > 0 ? row.bottom + 8 * k : 100 * k;
  frame = tablet ? handFrame(w, h, head, small, rim(film)) : filmFrame(w, h, head, k);
  const u = frame.u;
  const vars: Record<string, string> = {
    '--f-w': `${w}px`, '--f-h': `${h}px`, '--f-head': `${frame.head.toFixed(2)}px`, '--f-foot': `${frame.foot}px`, '--f-u': u.toFixed(4), '--f-k': k.toFixed(4), '--f-b': (BOARD * u).toFixed(4),
    '--f-subs': `${frame.sub.toFixed(2)}px`, '--f-subw': `${Math.floor(frame.subW)}px`,
    // (the hands' dots are whole px of the screen, so that they are all of one size)
    '--dot': `${Math.max(2, Math.round(4 * BOARD * u * d)) / d}px`, '--dot-s': `${Math.max(1, Math.round(2.2 * Math.max(u, 0.8 * k) * d)) / d}px`,
  };
  if (frame.phone && !frame.phone.side) { const q = rowOf(w, d); vars['--f-row-dot'] = `${q.dot}px`; vars['--f-row-press'] = `${q.press}px`; vars['--f-row-left'] = `${q.left}px`; }
  for (const [n, v] of Object.entries(vars)) if (film.style.getPropertyValue(n) !== v) film.style.setProperty(n, v);
  // (how many lines the words have there is the browser's to say)
  if (frame.phone) { const all: number[] = [frame.phone.side ? 0 : CUE]; for (const s of film.querySelectorAll<HTMLElement>('.f-sub')) all[Number(s.dataset.at)] = s.offsetHeight; said = Array.from(all, (v) => v ?? 0); } else said = [];
  const now = `${w} ${h} ${d} ${said.join()}`, changed = now !== size;
  size = now;
  return changed;
}

/* ----------------------------------------------------------------------------------------------- the engine -- */

let opening: Promise<FilmStage> | null = null;
let gone = false;
let lost: () => void = () => { gone = true; };
/** the photo and the board as light (lights.ts), made beside the engine and gone with the page, or before it: at the press, and with the graphics */
let holo: Holograms | null = null, relit: () => void = () => {};
const unlight = (): void => { holo?.end(); holo = null; };

/** Opens the engine, once: under the loading screen if there is one (src/pages/about.ts), or as the page is put up. */
export function warmFilm(): Promise<FilmStage> {
  return (opening ??= (async () => {
    layout();
    let late = false, drawn: FilmStage | null = null, seen: () => void = () => {};
    const pictures = new Promise<void>((ok) => { seen = ok; });
    // (its sound is made ready under the loading screen too, as soon as its pictures have come: it is there as the film appears)
    const heard = openSound(() => (drawn && (stands || (drawn.heard.rooms.length && drawn.heard.place === opensAt())) ? drawn.heard : null), { calm: reducedMotion(), light: tablet, at: opensAt(), after: pictures });
    void loadLoopManifest().then(() => { if (!late && !gone) holo ??= hologram(() => relit()); }, () => {}); // (it names the photo)
    const came = Promise.all([import('./stage'), loadSite(), loadAbout()])
      .then(([m, site, about]) => m.openStage(id<HTMLCanvasElement>('f-canvas'), { calm: reducedMotion(), words: paintedWords(site.name, about, small), facts: about.facts, tablet, pictured: seen }));
    void came.then((s) => { if (late) s.destroy(); }, () => {});
    try {
      const stage = await inTime(came, OPEN_MS, 'the film');
      stage.onLost = () => lost();
      return (drawn = stage);
    } catch (e) { late = true; unlight(); heard.destroy(); throw e; }
  })());
}
/** What the film opens with, ready to be heard: the loading screen waits for it as for the pictures (src/pages/about.ts). A film that does not open is not waited for. */
export async function warmHearing(): Promise<void> {
  warmFilm().catch(() => {});
  await filmSound()?.ready;
}

/** Back from CONTACT opens the film where it was left: at its last stop (shell/address.ts leaves the note). A reload, and Back
 *  from any other page, at the stop its own entry of the history holds; a new visit at the start. Read once: the note is gone then. */
let first: number | null = null;
/** The page's own first picture is drawn. Before that the sound goes by the one drawn under the loading screen, if the film opens where that was taken. */
let stands = false;
function opensAt(): number {
  if (first !== null) return first;
  let note: string | null = null;
  try { note = sessionStorage.getItem(FILM_AT_KEY); sessionStorage.removeItem(FILM_AT_KEY); } catch { /* from the start */ }
  return (first = (note === null ? null : stopIn(withStop(null, Number(note)))) ?? stopIn(history.state) ?? 0);
}

/* ------------------------------------------------------------------------------------------------- the page -- */

/** The loading screen still stands over the film: until it goes the train waits where it starts (story.ts, STARTS). */
const covered = (): boolean => { const el = document.getElementById('boot'); return !!el && !el.classList.contains('hidden'); };

export async function mountFilm(site: SiteContent, about: AboutContent): Promise<void> {
  const calm = reducedMotion(), film = id('film'), words = filmWords(site.name, about);
  /** the site's cursor over the film says that a click goes on (src/shell/cursor.ts) */
  const TAG = `${words.next} ▸`;
  id('f-name').textContent = words.name;
  id('f-statement').textContent = words.statement;
  id('f-bio').innerHTML = words.bio;
  id('f-creative-name').textContent = words.banks.creative;
  id('f-creative').innerHTML = words.creative;
  id('f-technical-name').textContent = words.banks.technical;
  id('f-technical').innerHTML = words.technical;
  id('f-facts').innerHTML = words.facts;
  /** the facts stand in the picture; without it, or without its letters, in plain text (film.css) */
  const plainFacts = (seen: boolean) => { id('f-facts').className = seen ? 'f-facts' : 'visually-hidden f-at'; };

  const stage = await warmFilm();
  /** the film heard; the page's own click is for as long as it is not */
  const heard = filmSound();
  heard?.lift();
  plainFacts(!stage.told);
  armPosterLock({ narrow: true, exempt: '#film' });
  const turned = layout();
  reframe(stage);
  if (turned) stage.resize();
  const face = photo(site), call = signal(words.signal), lights = beams(), sign = cue(tablet ? words.tap : words.cue), life = pageSignal();
  const click = () => { if (!heard?.awake) sound.click(); };
  const row = trail((n) => { click(); goTo(n); }, () => press('back'), words.back);
  const subs = [...film.querySelectorAll<HTMLElement>('.f-sub')];
  // (what lies under the header is the header's: a press there that misses a link is no press on the film)
  const head = document.createElement('i');
  head.className = 'f-head';
  head.dataset.cursor = '';
  head.setAttribute('aria-hidden', 'true');
  film.append(head);

  let way: Way = still(opensAt()), sent = NaN, bound = -1, up = -2, last = performance.now(), restedAt = last, travelled = false, leaving = false, near = false;
  /** no camera to travel: MOTION OFF, or the graphics are gone */
  const cuts = () => calm || gone;
  /** on its way, or only just come: a press now is a hurry, and leads nowhere else */
  const under = () => !resting(way) || (travelled && !cuts() && performance.now() - restedAt < SOON);

  /* ---- the travel */
  let waits = 0;
  /** The camera has come to rest: the cue is due, and at the last stop a click goes nowhere. */
  const arrive = () => {
    restedAt = performance.now();
    heard?.arrive(way.to);
    delete film.dataset.moving;
    tag(way.to === LAST ? null : TAG);
    const c = cueAfter(way.to, travelled);
    clearTimeout(waits);
    if (c) waits = window.setTimeout(() => sign.show(c.words), c.ms);
  };
  const depart = () => {
    travelled = true;
    clearTimeout(waits);
    sign.hide();
    film.dataset.moving = '';
    tag(TAG);
    if (way.to !== LAST && document.activeElement === call.link) call.link.blur();
  };
  /** The stop the film is at, or goes to: the row's mark, and the history entry's own memory of it (a reload opens the film there). */
  const settle = () => {
    film.dataset.stop = String(way.to);
    if (small) film.style.setProperty('--f-said', `${said[way.to] ?? 0}px`);
    row.at(way.to);
    try { if (stopIn(history.state) !== way.to) history.replaceState(withStop(history.state, way.to), ''); } catch { /* a reload starts at the start */ }
  };
  /** The film's tag on the cursor, also under a pointer that does not move. */
  function tag(says: string | null): void {
    if (film.dataset.cursor === (says ?? '')) return;
    film.dataset.cursor = says ?? '';
    if (film.matches(':hover') && !film.querySelector(':is(a, .f-trail, .f-head):hover')) setCursorLabel(says);
  }
  function goTo(n: number, fast = false): void {
    if (leaving || (resting(way) && way.to === n)) return;
    way = cuts() ? still(n) : setOut(way, n, leapSecs(shotOn(way), STORY[n], stage.turned));
    if (fast) way = hurry(way);
    heard?.go(leftAt(way), way.to, secsLeft(way, legSecs));
    depart();
    settle();
    if (resting(way)) arrive();
    // (no frames are drawn by themselves: one is asked for, or the words change over the picture that is left)
    if (gone) dress(); else if (calm) stage.go((sent = way.at), way.to);
  }
  /** What the visitor asks for by a click, a key or the wheel; on the way to that very stop it is a hurry. */
  function press(ask: Ask): void {
    const n = stopFor(ask, way);
    if (leaving || (resting(way) && (n === way.to || (ask === 'on' && under())))) return;
    click();
    goTo(n);
  }
  /** A click on the way: there sooner, and heard so. */
  function rush(): void {
    if (way.fast || resting(way)) return;
    way = hurry(way);
    heard?.go(leftAt(way), way.to, secsLeft(way, legSecs));
  }

  const step = () => {
    const now = performance.now();
    if (!resting(way)) { way = advance(way, Math.min(LONGEST, (now - last) / 1000), legSecs); if (resting(way)) arrive(); }
    last = now;
    if (way.at !== sent || way.to !== bound) stage.go((sent = way.at), (bound = way.to), way.leap ? shotOn(way) : undefined, tablet && way.leap ? fitOn(fits, way) : undefined);
    if (way.at >= NEAR_END && !near && !calm) { near = true; atIdle(() => void import('./handover').then((m) => m.prepareContact()).catch(() => {})); } // (once: the press asks for it again)
  };

  /** Where the two holograms stand by the marks of this frame: the photo, and the board beside it, never on it. The stage asks before it paints, so that
   *  their light is where they are. */
  const stand: Stand & { foot: number; half: number } = { x: 0, y: 0, w: 0, foot: 0, half: 0, bx: 0, by: 0, bw: 0, bh: 0 };
  const place = (m: FilmStage['marks']) => {
    const u = frame.u, W = de.clientWidth, ends = frame.phone?.ends ?? 0, top = frame.top, low = frame.h - frame.low, f = m.face, g = m.signal, [right, down, end] = hangsOn(way, W < TALL * frame.h, frame.phone, W / frame.h), edge = FACE_EDGE * u;
    const foot = footRests(f.y + down * f.k, low - edge, 40 * u), w = faceWidth(f.k, foot - top, u, frame.phone?.dots), half = w / 2 + edge, x = within(f.x + right * f.k + end * half, half, ends, W - ends), box = call.size(signalSize(g.k, u), u);
    stand.x = x; stand.y = foot - w * 0.625; stand.w = w; stand.foot = foot; stand.half = half; stand.bw = box.w; stand.bh = box.h;
    stand.bx = within(Math.max(g.x, f.on > 0 ? x + half + 22 * u + box.w / 2 : 0), box.w / 2, ends + (small ? 10 : 10 * u), W - ends - (small ? 10 : 10 * u)); stand.by = within(g.y, box.h / 2, top, low);
  };
  stage.place = () => { place(stage.marks); stage.glow = holo?.shine(stand, stage.marks, stage.sky) ?? null; };
  relit = () => { if (calm && !gone) { keptAt = -1; stage.go(way.at); } };

  /** Everything that stands on the picture, where the building has it now: under the header and over the words' foot. */
  const dress = () => {
    const now = leaving ? -1 : wordsAt(way), u = frame.u, W = de.clientWidth, m = gone ? restMarks(way.at, W, frame) : stage.marks;
    if (now !== up) { up = now; for (const s of subs) s.classList.toggle('is-up', Number(s.dataset.at) === up); if (up >= 0) heard?.words(); }

    // (the photo and both cones as light; where that cannot be drawn, the plain photo and the plain beams)
    place(m);
    const { x: fx, foot, w, half, bx: x, by: y, bw, bh } = stand, edge = FACE_EDGE * u, plain = gone || !stage.glow ? 1 : 0;
    face.put(fx, foot, w, plain * m.face.on, resting(way));
    lights.put(0, m.roofFace, { l: fx - half, r: fx + half, t: foot - w * 1.25 - edge, b: foot + edge }, plain * Math.min(m.face.on, m.roofFace.on));
    if (!plain) holo?.put(stand, FACE_MOST * u, stage.sky);
    call.put(x, y, m.signal.on);
    lights.put(1, m.roofSignal, { l: x - bw / 2, r: x + bw / 2, t: y - bh / 2, b: y + bh / 2 }, plain * Math.min(m.signal.on, m.roofSignal.on));
  };

  /* ---- the last picture kept, for graphics lost with the film running: once a stop, as the camera comes to rest, and again when the photo stands whole in it */
  const kept = document.createElement('canvas');
  kept.className = 'f-still';
  let keptAt = -1;
  const keep = () => {
    const now = way.at + (!calm && holo && stage.marks.face.on > 0 && last - restedAt > 1200 ? 0.5 : 0);
    if (!resting(way) || now === keptAt || (!calm && last - restedAt < 300)) return;
    keptAt = now;
    kept.width = tablet ? Math.min(960, Math.round(1.5 * de.clientWidth)) : 960; // (a phone's: a third of the memory)
    kept.height = Math.max(1, Math.round((kept.width * frame.h) / Math.max(1, de.clientWidth)));
    // (in the machine's own memory: the graphics card's goes with the graphics)
    const g = kept.getContext('2d', { willReadFrequently: true });
    if (g) { g.drawImage(stage.canvas, 0, 0, kept.width, kept.height); holo?.onto(g, kept.width / Math.max(1, de.clientWidth)); }
  };

  /* ---- open: the first frame drawn is the film's beginning */
  try {
    if (gone) throw new Error('the graphics are gone');
    stage.held = covered();
    await inTime(new Promise<void>((ok, no) => {
      lost = () => { gone = true; no(new Error('the graphics are gone')); };
      stage.onFrame = ok;
      step();
      stage.run(true);
    }), FIRST_MS, 'the first frame');
  } catch (e) { stage.onFrame = null; stage.destroy(); unlight(); heard?.destroy(); throw e; }
  stands = true;

  stage.onFrame = () => { if (leaving) return; stage.held &&= covered(); dress(); keep(); step(); };
  lost = () => {
    gone = true;
    if (leaving) { leaveTo(CONTACT); return; }
    stage.run(false);
    unlight();
    id('f-box').append(kept);
    film.classList.add('is-lost');
    plainFacts(true);
    heard?.quiet(true);
    // (no frame calls any more: the film stands at the stop it was going to, and goes on by cuts)
    way = still(way.to);
    arrive();
    dress();
  };
  dress();
  film.classList.add('is-live');
  settle();
  arrive();
  // (what CONTACT's patterns need of the browser is made now, where a held frame is seen by nobody, not in the flight)
  if (!calm) void import('./warm').then((m) => m.warmPatterns()).catch(() => {});

  /* ---- the window, the tab, the visitor's hands ---- */
  let due = 0;
  const relay = () => { due ||= requestAnimationFrame(() => { due = 0; const other = layout(); if (other) reframe(stage); if (gone) dress(); else if (other) stage.resize(); else if (calm) dress(); }); };
  window.addEventListener('resize', relay, { signal: life });
  window.addEventListener(NARROW_EVENT, relay, { signal: life });
  void document.fonts?.ready?.then(() => { call.again(); relay(); });
  const seen = () => { if (!gone) { last = performance.now(); stage.run(!document.hidden); } };
  document.addEventListener('visibilitychange', seen, { signal: life });
  window.addEventListener('pageshow', (e) => { if (!e.persisted) return; if (leaving) location.reload(); else seen(); }, { signal: life });

  // THE CLICK: anywhere but on a link, a button and the header. On the way it is a hurry to that same stop, so no text is skipped
  film.addEventListener('click', (e) => {
    if (leaving || e.defaultPrevented || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    if ((e.target as Element).closest('a, button, .f-trail, .f-head')) return;
    if (resting(way)) press('on');
    else { click(); rush(); }
  }, { signal: life });

  // A FINGER: a tap is the click above; a swipe is the way the picture is pushed. One that began on the signal or a mark is a swipe too
  if (tablet) {
    openHands(film, life, (dir) => press(dir > 0 ? 'on' : 'back'));
    // (it crawls at the least it can draw: this visit has the page as it was, which comes up in its place)
    stage.onTired = () => { if (!leaving && !document.hidden && tire()) location.reload(); };
  }

  // THE KEYS go from stop to stop. A field keeps its own, Enter and Space are a button's where one has the focus (a link's:
  // Enter), and a key held with Ctrl, Alt or Cmd is the browser's
  window.addEventListener('keydown', (e) => {
    if (e.defaultPrevented || e.ctrlKey || e.altKey || e.metaKey || leaving) return;
    const on = (e.target as Element | null)?.closest?.('a, button, input, textarea, select, [contenteditable]');
    if (on && (!on.matches('a, button') || e.key === 'Enter' || (e.key === ' ' && on.matches('button')))) return;
    const ask = asked(e.key, e.shiftKey);
    if (!ask) return;
    e.preventDefault();
    if (!e.repeat) press(ask); // (held down it is one press: the next stop's words are read first)
  }, { signal: life });

  // THE WHEEL: one turn of it, one stop
  let wheel = WHEEL;
  window.addEventListener('wheel', (e) => {
    if (leaving || !e.deltaY || wheelIsZoom(e) || pageZoomed()) return;
    // (three lines are a notch; in the poster's own px, so that browser zoom makes no step smaller)
    const t = turnWheel(wheel, performance.now(), (e.deltaY * (e.deltaMode ? 33 : 1)) / posterZoom(), !resting(way));
    wheel = t.wheel;
    if (t.go) press(t.go > 0 ? 'on' : 'back');
  }, { passive: true, signal: life });

  // (a turn of the wheel up at the first stop leads nowhere: owner, 2026-12-30, "Abolish the scroll up to revert back to WORK")

  /* ---- the press ---- */
  const link = call.link;
  // (Tab reaches the link from anywhere in the story: the story goes to it)
  link.addEventListener('focus', () => { if (way.to !== LAST) goTo(LAST, true); });
  link.addEventListener('click', (e) => {
    if (e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return; // (a new tab, a new window: the browser's)
    e.preventDefault();
    if (leaving) return;
    // (one of a row of clicks that hurried here, and the signal has come up under the pointer: it is not pressed yet)
    if (e.detail > 0 && under()) { rush(); return; }
    // (pressed by a key before it is in sight, it is a link like any other)
    if (cuts() || way.at < IN_SIGHT) { click(); leaveTo(CONTACT); return; }
    void leave();
  });

  async function leave(): Promise<void> {
    leaving = true;
    clearTimeout(waits);
    tag(null);
    dress();
    film.classList.add('is-leaving');
    // (they go with the words, and what drew them with them: the card is the flight's)
    stage.place = stage.glow = null;
    setTimeout(unlight, 400);
    if (heard?.awake) heard.press(); else { heard?.press(); sound.whoosh(); }
    try {
      const over = import('./handover');
      over.catch(() => {});
      await inTime(stage.fly(), FLY_MS, 'the flight');
      // (a link of the header pressed on the way: the visitor goes there, and CONTACT comes only if that comes to nothing)
      while (isLeaving()) await new Promise((r) => setTimeout(r, 200));
      await (await inTime(over, WAY_MS, 'the way into CONTACT')).handOver(stage, site);
    } catch (e) {
      console.warn('[revachol] the way into the hole', e);
      if (!gone) leaveTo(CONTACT);
      // (a navigation that is stopped would leave the film held for ever; one that succeeds ends the page before this, on a very slow line too: a
      // reload ends a navigation still under way, so it waits long. The header's links work all the while)
      setTimeout(() => location.reload(), 45000);
    }
  }

  onPageEnd(() => { cancelAnimationFrame(due); clearTimeout(waits); de.classList.remove('rvl-film'); opening = first = null; stands = false; lost = relit = () => {}; stage.place = stage.glow = null; unlight(); kept.width = kept.height = 0; });
}

const atIdle = (run: () => void): void => { if (typeof requestIdleCallback === 'function') requestIdleCallback(run, { timeout: 1500 }); else setTimeout(run, 200); };
