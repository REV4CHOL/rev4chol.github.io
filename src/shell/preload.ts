/** THE PRELOAD (owner, 2026-12-09: "while the loading screen is loading, the whole next page has already been preload
 *  with no lag, so when the loading screen finish, user will go to the next page and dont have to wait for anything to
 *  load"). A page hands the screen ONE preload task (`preloadTask`): its files are fetched under the screen and handed
 *  to the page when it mounts, at the close (the page itself still builds at the close: shell/page.ts). The task never
 *  rejects (a file that does not come is counted and skipped), the screen releases it at the cap (shell/boot.ts,
 *  boot-plan.ts), and it is not run at all on Back, Forward or `?boot=quick`.
 *  - A page puts its preload task LAST in its tasks: the screen's cap counts from the screen's own start, and a task after it would wait for it.
 *  - TWO PHASES, THE FIRST SCREEN FIRST. A picture marked `later` (a film's thread and stills: project/preload-list.ts)
 *    starts only once every counted item NOT marked later has answered; connections hold nothing back, and a list with
 *    nothing but later items starts them at once. The order of a list only sets the order its requests are made, not
 *    the order their bytes arrive: sixty stills started beside the top loop share the line with it, and on a slow line
 *    the one moving thing on the first screen may come last. The count names every counted item, the later ones too,
 *    from the moment the list comes (PRELOADING 1 / 8, climbing; never a total that jumps). Released or ended before the
 *    first phase has answered, no later item ever starts: the page's own lazy pictures take over.
 *  - A picture is an Image held here for the page's life, so the page's own <img> of the same address is served from the
 *    browser's memory cache. Only `decode: true` ones (the first screen's) are decoded up front: fifty stills decoded at
 *    once would sit in a phone's memory.
 *  - A video is a muted inline <video> started with play() (a phone fetches a video's bytes only once it plays) and
 *    paused at its first `playing`; the page adopts it: `takeVideo(url)`, or the page's own element given as `el` (the
 *    film's #p-hero-video, the one element of a page that loads under the screen). EVERY LISTENER THE PRELOAD PUTS ON A
 *    VIDEO COMES OFF AGAIN however it settles (it played, it failed, it was refused, or the screen let the page open
 *    first), so nothing of the preload ever pauses the page's own play later. A play() refused (iOS Low Power Mode) is
 *    noted as the page notes it (lib/autoplay.ts), and the file is fetched as an image instead: what the page's
 *    loops-as-images mode then asks for. A visit already refused goes straight to the image. A video the preload made
 *    that failed or was refused is never handed out (a refused one's download is stopped too).
 *  - A module is imported (a chunk the page awaits anyway). A connection is opened (`<link rel="preconnect">`) and not
 *    counted.
 *  - Once the task has ended (all answered, or released), nothing more is started and the count stands as it was. */
import type { BootTask } from './boot';
import { autoplayRefused, isRefusal, noteRefusal } from '../lib/autoplay';
import type { PreloadReading } from '../lib/readout';

export type PreloadItem =
  | { kind: 'image'; url: string; decode?: boolean; later?: boolean }
  | { kind: 'video'; url: string; el?: HTMLVideoElement | null }
  | { kind: 'module'; load: () => Promise<unknown> }
  | { kind: 'connect'; origin: string };

type LoopState = 'ready' | 'picture' | 'not-ready';

const images = new Map<string, HTMLImageElement>();
const videos = new Map<string, HTMLVideoElement>();
let reading: PreloadReading | null = null;

/** The page's warmed video for this address, once (null: none was warmed here, or it was already taken). */
export function takeVideo(url: string): HTMLVideoElement | null {
  const v = videos.get(url) ?? null;
  videos.delete(url);
  return v;
}

/** What the preload did, for the readout (null: this page has no preload task). */
export const preloadReading = (): PreloadReading | null => (reading ? { ...reading } : null);

const answered = (el: EventTarget, ok: string, bad: string): Promise<boolean> =>
  new Promise((res) => {
    el.addEventListener(ok, () => res(true), { once: true });
    el.addEventListener(bad, () => res(false), { once: true });
  });

function warmImage(url: string, decode: boolean): Promise<boolean> {
  const im = new Image();
  im.decoding = 'async';
  images.set(url, im);
  const came = decode ? null : answered(im, 'load', 'error');
  im.src = url;
  return decode ? im.decode().then(() => true, () => false) : (came as Promise<boolean>);
}

/** Start a video and pause it at its first frame. `stops` holds a way to end the wait from outside (the release): every
 *  path takes both listeners off. */
function warmVideo(url: string, el: HTMLVideoElement | null | undefined, stops: Set<() => void>): Promise<LoopState> {
  const asPicture = () => warmImage(url, false).then((ok): LoopState => (ok ? 'picture' : 'not-ready'));
  if (autoplayRefused()) return asPicture();
  const v = el ?? document.createElement('video');
  v.muted = true;
  v.playsInline = true;
  v.preload = 'auto';
  // (the attributes, not just the properties: the strictest mobile engines gate inline muted play on them: home/hero.ts)
  v.setAttribute('muted', '');
  v.setAttribute('playsinline', '');
  if (!el) videos.set(url, v);
  return new Promise<LoopState>((res) => {
    const off = () => {
      v.removeEventListener('playing', onPlaying);
      v.removeEventListener('error', onError);
      stops.delete(stop);
    };
    const settle = (s: LoopState) => { off(); res(s); };
    const onPlaying = () => { v.pause(); settle('ready'); };
    const onError = () => {
      if (!el && videos.get(url) === v) videos.delete(url); // (a failed video is not the page's warmed one)
      settle('not-ready');
    };
    const stop = () => settle('not-ready');
    stops.add(stop);
    v.addEventListener('playing', onPlaying);
    v.addEventListener('error', onError);
    if (v.getAttribute('src') !== url) v.src = url;
    void v.play().catch((e: unknown) => {
      if (!isRefusal(e)) return; // (a load cut short: `playing` or `error` answers)
      const waiting = stops.has(stop); // (false: the screen released the task first, so no fetch is started now)
      off();
      noteRefusal();
      // a refused video the preload made is let go as a failed one is, and its download stopped: the page then makes
      // its own and asks the battery saver itself (the homepage's reel turns to pictures; handed this element at
      // readyState 0 it would skip its own probe and might fetch the clip twice). The page's own `el` is never touched
      if (!el && videos.get(url) === v) {
        videos.delete(url);
        v.removeAttribute('src');
        v.load();
      }
      if (waiting) void asPicture().then(res);
    });
  });
}

function connect(origin: string): void {
  try {
    const l = document.createElement('link');
    l.rel = 'preconnect';
    l.href = origin;
    document.head.append(l);
  } catch { /* nothing to warm */ }
}

const warm = (i: PreloadItem, stops: Set<() => void>): Promise<unknown> => {
  if (i.kind === 'image') return warmImage(i.url, !!i.decode);
  if (i.kind === 'video') return warmVideo(i.url, i.el, stops).then((s) => { if (reading) reading.loop = s; });
  if (i.kind === 'module') return i.load().catch(() => undefined);
  return Promise.resolve();
};

/** The page's preload task for the screen (shell/boot.ts). `list` is asked when the task runs (after the page's own
 *  required tasks, so it may read the content they loaded). */
export function preloadTask(label: string, list: () => PreloadItem[] | Promise<PreloadItem[]>, opts: { firstScreenOnly?: boolean } = {}): BootTask {
  let done = 0, total = 0, released = false;
  let finish: (() => void) | null = null;
  const stops = new Set<() => void>();
  reading = { ran: false, done: 0, total: 0, endedAt: null, releasedAt: null, loop: null, firstScreenOnly: !!opts.firstScreenOnly };
  if (typeof window !== 'undefined') (window as unknown as { rvlPreload?: unknown }).rvlPreload = { state: preloadReading };
  const end = () => {
    const f = finish;
    if (!f) return;
    finish = null;
    if (reading) reading.endedAt = performance.now();
    f();
  };
  return {
    label,
    run: () => new Promise<void>((resolve) => {
      finish = resolve;
      if (reading) reading.ran = true;
      Promise.resolve().then(list).then((items) => {
        if (!finish) return; // (released before the list came: the page is opening, nothing is started under it now)
        const counted = items.filter((i) => i.kind !== 'connect');
        total = counted.length;
        if (reading) reading.total = total;
        for (const i of items) if (i.kind === 'connect') connect(i.origin);
        if (!total) { end(); return; }
        const isLater = (i: PreloadItem) => i.kind === 'image' && !!i.later;
        const first = counted.filter((i) => !isLater(i));
        const later = counted.filter(isLater);
        let firstLeft = first.length;
        const start = (list: PreloadItem[], then?: () => void) => {
          for (const i of list) {
            void warm(i, stops).then(() => {
              if (!finish) return; // (the count stands as it was when the page opened; nothing later is started)
              done += 1;
              if (reading) reading.done = done;
              if (done === total) { end(); return; }
              then?.();
            });
          }
        };
        // the later items start once every first-screen item has answered (a throw starting them ends the task: it
        // runs outside the list's own catch below)
        const startLater = () => { try { start(later); } catch { end(); } };
        start(first, () => { firstLeft -= 1; if (firstLeft === 0) startLater(); });
        if (!first.length) startLater(); // (nothing on the first screen to wait for)
      }).catch(() => end()); // (a throw while starting an item ends the task too: it never rejects)
    }),
    release: () => {
      if (!finish) return;
      released = true;
      if (reading) reading.releasedAt = performance.now();
      for (const stop of [...stops]) stop(); // (every video's listeners off: the page owns its elements from here)
      end();
    },
    count: () => ({ done, total, released }),
  };
}
