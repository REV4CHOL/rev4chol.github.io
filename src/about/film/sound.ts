/** THE FILM HEARD (owner, 2026-12-30: "this entire about section to have cinematic SFX Hollywood sound design, environmental too").
 *  The page says what happens (it sets off, it stands, a line of words comes, the hand presses), the stage says where everything
 *  is (heard.ts); how it is mixed is sound-mix.ts's, where each thing stands sound-space.ts's, and what plays it sound-desk.ts's. Here: when it is
 *  fetched, when it may sound, and that all of it is let go.
 *  - IT IS THERE AS THE FILM APPEARS (owner, 2026-12-31: "the moment our About page spring up, i want SFX playing immediately"): what the film opens with is
 *    fetched, unpacked and laid out under the loading screen, which waits for it (src/pages/about.ts; 10 s at the most, as for everything); `lift` is the film's
 *    first picture, and the first sound. The rest comes one file after the other. Nothing for a visitor who saves data, nothing with SFX off.
 *  - It leaves through the site's own bus (lib/sound.ts). A browser lets it run at once where the visitor came by a click on the site (Chrome); opened by
 *    its address, reloaded, or in Safari, it sleeps until the first click, tap or key, one during the loading screen too, and then the film is there as
 *    quickly. SFX off is a fade, and a hidden tab costs nothing.
 *  - CONTACT comes in the same document: `mosh` is the film's last sound; it fades over CONTACT for ten seconds, and all the rest is freed as it begins. SFX off, a hidden page or
 *    a way on from CONTACT ends it within a third of a second, softly; nothing else does. */
import { onPageEnd } from '../../lib/page-end';
import { dataSaver, quality } from '../../lib/quality';
import { sound } from '../../lib/sound';
import { isLeaving } from '../../lib/transitions';
import type { Heard } from './heard';
import { Desk } from './sound-desk';
import { SET, SOUNDS } from './sound-map';
import { FLIGHT, heldAt, LINES, mayLoad, nextFor, opensWith, rateFor, SHORTEST, type Cue, type Loop } from './sound-mix';
import { makeSpace, PIECES, RINGS } from './sound-space';

export interface FilmSound {
  /** whether the film is heard now: the page's own clicks are not needed then */
  readonly awake: boolean;
  /** What the film opens with is unpacked and laid out, or is not to be had. It never fails. */
  readonly ready: Promise<void>;
  /** THE FILM APPEARS: it is heard from now on, if the browser lets it. */
  lift(): void;
  /** The camera sets off, is hurried or turned back: where it is, where it goes, and in how many s it stands there. */
  go(from: number, to: number, secs: number): void;
  /** It stands at `stop`. */
  arrive(stop: number): void;
  /** A line of words comes. */
  words(): void;
  /** The hand presses, and the flight begins. */
  press(): void;
  /** The picture breaks up into CONTACT: the last sound. After it everything is let go by itself. */
  mosh(): void;
  /** Silent for as long as it is on (the graphics are gone). A hidden tab is seen to here. */
  quiet(on: boolean): void;
  destroy(): void;
}

const FROM = '/content/film/sound/';
/** how often the mix follows the picture, ms, and how often while the camera travels: things go by us then; and how often it only looks whether SFX is on
 *  again */
const TICK = 66, FAST = 33, LOOK = 300;
/** so many files at once of what the film opens with: soon there on a quick line, and on a slow one the first of them is heard long before the last has come */
const TOGETHER = 4;
/** how long it takes to come up, s: as long as the loading screen takes to fade */
const RISE = 0.3;
/** hidden, or switched off, this long it lets the unpacked sound go, ms */
const LONG_OFF = 90000;
/** the way into CONTACT has this long after ABOUT's end to say `mosh`, s */
const WAITS = 8;

let now: FilmSound | null = null;
/** The film's sound while it is open: for the way into CONTACT, which the page does not see (handover.ts). */
export const filmSound = (): FilmSound | null => now;

const saves = (): boolean => dataSaver({ connection: (navigator as Partial<Pick<Device, 'connection'>>).connection } as Device);
type Device = Parameters<typeof dataSaver>[0];

/** Opened under the loading screen, before the film itself; not heard before `lift`. `heard`: null for as long as nothing is drawn; `at`: the stop the film opens at. */
export function openSound(heard: () => Heard | null, { calm, light = false, at = 0, after }: { calm: boolean; /** a tablet: unpacked as on a weak machine */ light?: boolean; at?: number; /** the film's own pictures have come: no sound is asked for before that */ after?: Promise<void> }): FilmSound {
  now?.destroy();
  let read: (() => Heard | null) | null = heard, desk: Desk | null = null, ended = false, hushed = false, away = false, left = 0, tail = 0, goes = 0;
  let timer = 0, pace = 0, unplugs = 0, frees = 0, goneBy = 0, to = at;
  /** the loading screen still stands; and what the film opens with is still to be fetched, all of it together */
  let covered = true, first = true;
  let settle: () => void = () => {};
  const ready = new Promise<void>((ok) => { settle = ok; });
  /** a move or the press that came before the sound was awake: heard from where it is by then */
  let sent: { from: number; to: number; at: number; secs: number } | null = null, pressed = 0;
  /** A TABLET unpacks one step coarser, to be small; but it has the two ears and the open space (the owner listens on one, with headphones). Only a machine
   *  the site calls weak goes without them. */
  const plain = quality.expects() === 0, coarse = light || plain;
  const life = new AbortController(), bytes = new Map<string, ArrayBuffer>(), buffers = new Map<Loop | Cue, AudioBuffer>(), failed = new Set<string>();
  const secs = (): number => performance.now() / 1000;
  const asks = () => ({ sfx: sound.enabled, hidden: hushed || away || document.hidden || secs() < goes, saves: saves() });

  /* ---------------------------------------------------------------- the files */
  /** THE PICTURE COMES FIRST: one file at a time, none unpacked while the camera travels, and each in a moment the page has free. */
  const spare = (run: () => void): void => { if (typeof requestIdleCallback === 'function') requestIdleCallback(run, { timeout: 800 }); else setTimeout(run, 60); };
  const travels = (): boolean => secs() < goneBy;
  /** what is on its way: let go as the page is left, for a page with a file still coming is not kept for Back */
  let net = new AbortController();
  const hangUp = (): void => { net.abort(); net = new AbortController(); };
  const benches = new Map<number, OfflineAudioContext>();
  let loading = false;
  function load(): void {
    if (loading || ended) return;
    if (!mayLoad(asks())) { settle(); return; }
    if (!wanted()) return;
    loading = true;
    void (async () => {
      // (what is to be heard at once comes all together, and waits for no free moment. The site's sound context first, asleep: a long task, about 200 ms on a
      //  slowed machine, and made in the first click it would hold the picture)
      if (first) {
        first = false; sound.warm(); lay();
        // THE PICTURE COMES FIRST here too: on a slow line the sounds beside it held it up, on the slowest until the film was given up (2026-12-31)
        await after;
        if (!ended && !mayLoad(asks())) { first = true; return; }
        const all = opensWith(read?.()?.place ?? to, coarse, plain).filter((n) => !settled(n));
        await Promise.all(Array.from({ length: TOGETHER }, async () => { for (let n = all.shift(); n && !ended; n = all.shift()) if (!(await bring(n, false))) return; }));
        settle();
      }
      for (let next = wanted(); next && !ended && mayLoad(asks()); next = wanted()) if (!(await bring(next, true))) return;
    })().finally(() => { loading = false; settle(); });
  }
  /** Fetches one and unpacks it. False: it was called off, and nothing more is to come now. */
  async function bring(next: Loop | Cue, waits: boolean): Promise<boolean> {
    try {
      let raw = bytes.get(next);
      if (!raw) {
        const r = await fetch(`${FROM}${next}.m4a?v=${SET}`, { signal: net.signal, priority: 'low' } as RequestInit);
        if (!r.ok) throw new Error(`${next}: ${r.status}`);
        raw = await r.arrayBuffer();
        if (ended || away) return false;
        bytes.set(next, raw);
      }
      if (waits) await new Promise<void>(spare);
      if (waits && travels() && !FLIGHT.includes(next) && !LINES.includes(next)) return false; // (arrive() goes on with it; the flight's own and the letters' cannot wait: they are asked for first on the way there)
      if (ended || away) return false;
      // (unpacked at the rate its content needs, without a loudspeaker: it is ready before the first click. It eats what it is given)
      const rate = rateFor(SOUNDS[next]!.rate, coarse);
      let bench = benches.get(rate);
      if (!bench) benches.set(rate, (bench = new OfflineAudioContext(2, 1, rate)));
      const buffer = await bench.decodeAudioData(raw.slice(0));
      if (ended || away) return false;
      buffers.set(next, buffer);
      desk?.give(next, buffer);
    } catch (e) {
      if (ended || away || (e as Error).name === 'AbortError') return false;
      failed.add(next); // (one sound less, never a film less)
      console.warn('[revachol] the film\'s sound', e);
    }
    return true;
  }
  /** The desk, laid out while nobody hears it: it is a graph like any other, and the two ears need a moment after they are made. */
  function lay(): Desk | null {
    const bus = desk ? null : sound.bus(true);
    if (!bus) return desk;
    desk = new Desk(bus.ctx, bus.out, SOUNDS, { calm, plain });
    openSpace(desk, bus.ctx);
    for (const [n, b] of buffers) desk.give(n, b);
    return desk;
  }
  const settled = (n: Loop | Cue): boolean => !SOUNDS[n] || failed.has(n) || buffers.has(n);
  const wanted = (): Loop | Cue | null => tail ? null : nextFor(read?.()?.place ?? to, to, coarse, settled, plain);
  /** What cannot be heard from here is let go: a room two stops away. */
  function tidy(at: number): void {
    for (const n of buffers.keys()) if (!heldAt(n, at, to) && (!desk || desk.take(n))) buffers.delete(n);
  }

  /** THE OPEN SPACE'S ANSWER is made here, 1.8 MB of numbers: a slice at a time in moments the page has free, none while the camera travels. Until it is
   *  there the film sounds without it. */
  function openSpace(to: Desk, ctx: AudioContext): void {
    if (!to.wantsSpace) return;
    let answer: AudioBuffer | null = null, run: ReturnType<typeof makeSpace> | null = null, k = 0;
    const step = (): void => {
      if (ended || desk !== to) return;
      if (travels() || pressed) { setTimeout(() => spare(step), 500); return; }
      answer ??= ctx.createBuffer(2, Math.ceil(RINGS * ctx.sampleRate), ctx.sampleRate);
      run ??= makeSpace(answer.getChannelData(0), answer.getChannelData(1), ctx.sampleRate);
      if (run.next().done) to.opens(answer, k++);
      if (k < PIECES) spare(step);
    };
    setTimeout(() => spare(step), covered ? 0 : 700);
  }

  /* ---------------------------------------------------------------- the clock */
  function beat(ms: number): void {
    if (ms === pace) return;
    clearInterval(timer);
    pace = ms;
    timer = ms ? window.setInterval(tick, ms) : 0;
  }
  function tick(): void {
    if (covered) return;
    if (isLeaving() !== leaves) { leaves = !leaves; if (leaves) { if (tail) hush(); else parts(); } } // (once, as it begins: under the wipe, not when the page is already going)
    if (tail || left) {
      if (!sound.enabled) hush();
      if (tail ? secs() > tail : secs() - left > WAITS) { letGo(); return; }
      if (tail || !read) return;
    }
    if (!sound.enabled) { if (pace !== LOOK) { rest(0.35); beat(LOOK); frees = window.setTimeout(drop, LONG_OFF); } return; }
    if (pace === LOOK) { clearTimeout(frees); load(); }
    if (secs() < goes) return;
    const bus = sound.bus();
    if (!bus) { rest(0.1); beat(TICK); if (++ticks % 15 === 0) load(); return; } // (asleep: the first click or key wakes the site's sound)
    beat(travels() || pressed ? FAST : TICK);
    const h = read!();
    if (!h || !lay() || !desk) return;
    if (!self.awake) {
      clearTimeout(unplugs);
      desk.start(RISE);
      awake = true;
      if (h.flying >= 0 && pressed) desk.press(h.flying); // (where the picture is: it stands while the page is hidden)
      else if (sent && sent.at + sent.secs - secs() > SHORTEST) desk.go(h.place, sent.to, sent.at + sent.secs - secs());
      sent = null;
    }
    desk.tick(h);
    if (++ticks % 15 === 0) { tidy(h.place); load(); }
  }
  let ticks = 0, awake = false, leaves = false;
  /** The last sound goes now, softly, and all of it a moment later. */
  function hush(): void { if (!desk) return; desk.stop(0.3); tail = Math.min(tail || Infinity, secs() + 0.5); }
  /** now, not at the next look, if it is looked at all */
  const soon = (): void => { if (!ended && pace) tick(); };
  /** Fades out and stops every source. */
  function rest(fade: number): void {
    if (!awake || !desk) return;
    awake = false;
    desk.stop(fade);
    const was = desk;
    clearTimeout(unplugs);
    unplugs = window.setTimeout(() => was.unplug(), fade * 1300 + 200);
  }

  /* ---------------------------------------------------------------- seen, not seen, gone */
  function drop(): void {
    awake = false;
    clearTimeout(unplugs);
    desk?.free(); desk = null;
    buffers.clear(); benches.clear();
    first = true;
  }
  function letGo(): void {
    if (ended) return;
    ended = true;
    life.abort(); hangUp();
    beat(0);
    clearTimeout(frees);
    drop(); bytes.clear();
    settle();
    read = null; sent = null;
    if (now === self) now = null;
  }
  function look(): void {
    if (ended) return;
    clearTimeout(frees);
    if (hushed || away || document.hidden) {
      if (tail) { hush(); return; } // (its fade is long: nobody hears it out of a page that is not looked at)
      rest(0.12);
      beat(0);
      frees = window.setTimeout(drop, LONG_OFF);
    } else { if (!covered) beat(TICK); load(); }
  }
  const listen = (on: EventTarget, name: string, run: (e: Event) => void) => on.addEventListener(name, run, { signal: life.signal });
  listen(document, 'visibilitychange', look);
  // (a page kept for Back keeps nothing of it: 30 MB nobody hears; the files come again out of the browser's own store)
  listen(window, 'pagehide', () => { away = true; hangUp(); beat(0); clearTimeout(frees); drop(); bytes.clear(); });
  /** By a link it fades under the wipe; a navigation that never lands has it back after 4 s. */
  function parts(): void { goes = secs() + 4; hangUp(); rest(0.3); }
  const paths = (window as Window & { navigation?: EventTarget }).navigation;
  if (paths) listen(paths, 'navigate', (e) => {
    const { destination, downloadRequest } = e as Event & { destination?: { url?: string; sameDocument?: boolean }; downloadRequest?: string | null };
    if (!destination || destination.sameDocument || typeof downloadRequest === 'string' || !/^https?:/.test(destination.url ?? '')) return;
    if (tail) hush(); else parts();
  });
  listen(window, 'pageshow', (e) => { if ((e as PageTransitionEvent).persisted) { away = false; goes = 0; look(); } });

  const self: FilmSound = {
    get awake() { return awake && !tail; },
    ready,
    lift() { if (!covered || ended) return; covered = false; look(); soon(); },
    go(from, stop, s) { if (ended || tail) return; to = stop; goneBy = s > 0 ? secs() + s + 0.5 : 0; if (awake) desk!.go(from, stop, s); else sent = { from, to: stop, at: secs(), secs: s }; load(); },
    arrive() { goneBy = 0; if (awake && !tail) desk!.arrive(); sent = null; load(); },
    words() { if (awake && !tail) desk!.words(); },
    press() { if (ended || tail) return; pressed = secs(); goneBy = 0; if (awake && !desk!.press()) sound.whoosh(); load(); },
    mosh() {
      if (ended || tail) return;
      read = null; // (what it heard goes with the film)
      if (!awake) { letGo(); return; }
      tail = secs() + desk!.mosh();
      buffers.clear(); benches.clear(); bytes.clear(); hangUp(); // (40 MB nobody hears again: what still sounds holds its own)
      beat(TICK);
    },
    quiet(on) { hushed = on; look(); },
    destroy() {
      if (ended || tail) return;
      // (in the flight the last sound is still to come)
      if (pressed && awake) { left ||= secs(); return; }
      if (awake) { read = null; desk!.stop(0.12); tail = secs() + 0.4; beat(TICK); } else letGo();
    },
  };
  // ABOUT ends while the picture still falls: the last sound is yet to come. If it never does, all of it goes a little later
  onPageEnd(() => { if (!ended && !tail) { left = secs(); beat(TICK); } });

  sound.onUnlock(soon); // (as the browser lets it, not at the next look)
  load();
  return (now = self);
}
