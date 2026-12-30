import { ContentError } from '../lib/content';
import { reducedMotion } from '../lib/env';
import { escapeHtml } from '../lib/escape';
import { CAP_MS, bootMode, closeWait, countWords, pickScene, quickPin, shownAt, takeQuickNote, type PreloadCount, type SceneKey, type TaskRun } from './boot-plan';
import { FLAT_URL } from './loader/name';
import { logBox, nameBox, stageFor } from './loader/layout';

export interface BootTask {
  label: string;
  run: () => Promise<unknown>;
  /** A PRELOAD task only (shell/preload.ts): lets the page open with files still out (the cap, boot-plan.ts). Such a
   *  task never rejects, and it is not run at all on Back, Forward or ?boot=quick. */
  release?: () => void;
  /** A task the page can open without (the typefaces): the screen waits for it no longer than lets it be gone by 10 s
   *  (CAP_MS). The task itself goes on under the open page. Never on a task whose content the page is built from. */
  optional?: boolean;
  /** A PRELOAD task only: its count, for the line under the log. */
  count?: () => PreloadCount;
}

/** The lazy picture, as boot.ts sees it (src/shell/loader/stage.ts) */
interface Picture { draw(f: { t: number; S: { first: boolean; tasks: { start: number; ok: number; fail: boolean }[]; failAt: number | null }; arrive: number }): void; destroy(): void }
type StageModule = { mountStage(root: HTMLElement, scene: SceneKey, nameImg: HTMLElement | null, base: string, alone?: boolean): Picture };
/** How the picture's code is fetched (a test hands in its own: one that never comes, one that fails). */
export type StageLoader = () => Promise<StageModule>;
const loadStage: StageLoader = () => import('./loader/stage');
/** The picture's chunk failing must not reload the page: Vite announces any failed dynamic import as
 *  `vite:preloadError`, and the page's self-heal (shell/page.ts) answers that with a reload. This listener is added
 *  first (this module runs before page.ts's body) and keeps to itself every announcement made while the picture is on
 *  its way. It cannot ask the words which chunk failed: Safari's ("Importing a module script failed.") name no file,
 *  and telling them apart by the word "stage" reloaded iPhones under the loader. Vite then resolves the prevented
 *  import to undefined, so the picture that failed is simply never mounted. If the picture comes after all, what was
 *  held was another chunk's failure, and it is announced again for the self-heal. */
let stagePending = false;
let held: unknown[] = [];
/** How long the picture's request may hold the announcements: one that has neither come nor failed by then is taken
 *  as stalled, and the hold ends as if it had come (what was held goes on to the self-heal). The loader's close does
 *  NOT end it: on Back or Forward the loader closes after 250 ms, while the picture is
 *  still on its way, and its failure then must still reload nothing. Only a request that stalls this long and then
 *  fails reaches the self-heal (at most its one late reload). */
export const STAGE_HOLD_MS = 15000;
let holdGen = 0;
if (typeof window !== 'undefined') {
  window.addEventListener('vite:preloadError', (e) => {
    if (!stagePending) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    held.push((e as Event & { payload?: unknown }).payload);
  });
}
/** The picture has settled: had it come, nothing held was its own failure, so the first is announced again. A
 *  request still on its way after STAGE_HOLD_MS is settled as come (it is never mounted once the loader has closed:
 *  `ended`), so a stalled request cannot keep every later failure from the self-heal for the rest of the page's life. */
function settleHeld(came: boolean): void {
  const first = held[0];
  const any = held.length > 0;
  held = [];
  stagePending = false;
  if (!came || !any) return;
  window.dispatchEvent(Object.assign(new Event('vite:preloadError', { cancelable: true }), { payload: first }));
}

/**
 * THE LOADING SCREEN (owner, 2026-11-30: "loading screen need to have fun animation. More of the style and art
 * direction from our thumbnail we made pls"; of the drafts, "I love both A and C. We can switch between these two
 * in-between the website loading", and "4 seconds"). The tasks run and the promise resolves as before; the picture
 * only follows them. This shell is what every page downloads first: the inlined lime name (frame 0 already shows
 * it), the log, the preload's count, the clock and the beats (boot-plan.ts). The picture (A or C, its figures and the
 * card's pictures) is fetched after, joins when it arrives, and is never waited for: if it never comes, the name
 * stands alone and the page boots on time. MOTION OFF fetches no picture: the name stands still, alone,
 * and the screen waits for the preload as a new page does (released at 10 s), at least 250 ms.
 * THE LOG AND THE COUNT ARE NOT SEEN while a page loads (owner, 2026-12-23: "Across all loading screens: Remove this
 * too"): base.css clips their column, so a screen reader still hears the log and the checks still read it; only a load
 * that failed shows it, with the error. With the log unseen the name and the picture stand lower, at the screen's
 * middle (owner, the same day: "Centre the group"; loader/layout.ts `drop`).
 * The screen hangs on <html>, outside the body's zoom (the poster lock), so it never jumps in size when that lands.
 * `alone`: the page has no pixel art of its own, so the loader's figures go when the screen closes (WORK: loader/engine.ts).
 */
export function runBoot(tasks: BootTask[], stage: StageLoader = loadStage, alone = false): Promise<void> {
  // every new page plays the whole picture for at least 4 s and waits for its preload; Back, Forward and ?boot=quick
  // pass in 250 ms (boot-plan.ts bootMode; owner, 2026-12-09)
  const navType = (() => {
    try { return (performance.getEntriesByType?.('navigation')[0] as PerformanceNavigationTiming | undefined)?.type ?? ''; } catch { return ''; }
  })();
  const noted = typeof location !== 'undefined' && takeQuickNote(() => sessionStorage, location.pathname);
  const quick = noted || (typeof location !== 'undefined' && quickPin(location.search ?? ''));
  const calm = reducedMotion();
  const mode = bootMode(navType, calm, quick);
  const scene = pickScene(() => localStorage, mode.full);
  const run = mode.preload ? tasks : tasks.filter((t) => !t.release);
  const pre = run.find((t) => t.release) ?? null;

  const el = document.createElement('div');
  el.id = 'boot';
  el.dataset.scene = scene;
  el.innerHTML = `<img class="boot-name" alt="REVACHOL" src="${FLAT_URL}"><div class="boot-col"><div class="boot-log" aria-live="polite"></div><p class="boot-count micro" aria-hidden="true"></p></div>`;
  document.documentElement.append(el);
  // the page under the screen cannot be seen, so it cannot be reached either (Tab then Enter followed a film page's
  // unseen link; a screen reader read the unfilled page). The screen hangs on <html>, so its own log is still read.
  // Given back as the screen closes; never where the load failed
  document.body.inert = true;
  const logEl = el.querySelector('.boot-log') as HTMLElement;
  const nameEl = el.querySelector('.boot-name') as HTMLElement;
  const col = el.querySelector('.boot-col') as HTMLElement;
  const countEl = el.querySelector('.boot-count') as HTMLElement;
  let placeError: (() => void) | null = null; // (set where the load failed)
  const place = () => {
    const L = stageFor(window.innerWidth, window.innerHeight, window.devicePixelRatio || 1), n = nameBox(L), lb = logBox(L);
    Object.assign(nameEl.style, { left: `${n.x}px`, top: `${n.y}px`, width: `${n.w}px`, height: `${n.h}px` });
    Object.assign(col.style, { left: `${lb.x}px`, top: `${lb.y}px` });
    logEl.style.width = `${lb.w}px`;
    placeError?.();
  };
  place();
  window.addEventListener('resize', place);

  const MIN = mode.min;
  const t0 = performance.now();
  const now = () => (performance.now() - t0) / 1000;
  // (a debug handle for the checks: which picture, since when, how long at least, when the page was ready and when the
  // screen closed, and how it was told to behave)
  const handle = { scene, start: t0, min: MIN, closedAt: null as number | null, readyAt: null as number | null, picture: false, mode };
  (window as unknown as { rvlBoot?: typeof handle }).rvlBoot = handle;
  let rushAt: number | null = null;
  let ready = false;
  const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

  // the tasks as they really run, and the log as the beats let it show (boot-plan.ts)
  const runs: TaskRun[] = run.map(() => ({ start: null, ok: null, fail: null }));
  const lines = run.map((t) => {
    const l = document.createElement('span');
    l.className = 'boot-line';
    l.hidden = true;
    l.dataset.state = 'hidden';
    l.innerHTML = `&gt; ${escapeHtml(t.label)} <span class="dots">……</span>`;
    logEl.append(l);
    return { l, label: t.label };
  });
  let picture: Picture | null = null, arrive = 0, ended = false, raf = 0, timer = 0;
  const tick = () => {
    const t = now(), first = mode.full;
    const shown = shownAt(runs, t, first, rushAt);
    if (mode.log) shown.lines.forEach((s, i) => {
      const { l, label } = lines[i];
      if (l.dataset.state === s) return;
      l.dataset.state = s;
      l.hidden = s === 'hidden';
      if (s === 'ok') l.innerHTML = `&gt; ${escapeHtml(label)} <span class="ok">OK</span>`;
      if (s === 'fail') l.innerHTML = `&gt; ${escapeHtml(label)} <span class="err">FAIL</span>`;
    });
    // (the count stands under the log, so it shows only where the log does: Back, Forward and ?boot=quick show neither)
    if (mode.log) {
      const words = countWords(pre?.count?.() ?? null, ready);
      if (countEl.textContent !== words) countEl.textContent = words;
    }
    if (picture) { try { picture.draw({ t, S: { first, tasks: shown.beats, failAt: shown.failAt }, arrive }); } catch { picture = null; } }
  };
  const loop = () => { tick(); if (!ended) raf = requestAnimationFrame(loop); };
  raf = requestAnimationFrame(loop);
  timer = window.setInterval(tick, 100); // (a hidden tab gets no animation frames: the log still keeps up)
  const stop = () => { ended = true; cancelAnimationFrame(raf); clearInterval(timer); window.removeEventListener('resize', place); picture?.destroy(); picture = null; };

  // the picture: fetched now, joined when it comes; a failure leaves the name and the log as they stand
  if (!calm) {
    held = [];
    stagePending = true;
    const gen = ++holdGen;
    setTimeout(() => { if (gen === holdGen && stagePending) settleHeld(true); }, STAGE_HOLD_MS);
    stage().then((m) => { settleHeld(!!m); return m; }, (e: unknown) => { settleHeld(false); throw e; }).then((m) => {
      if (ended || !el.isConnected) return;
      picture = m.mountStage(el, scene, nameEl, `${import.meta.env.BASE_URL}content/loader/`, alone);
      arrive = now();
      handle.picture = true;
      tick();
    }).catch(() => { /* the page never waits for the picture */ });
  }

  // THE CEILING (the audit of 2026-12-23: one typeface request that never answered held the screen for as long as the
  // browser waited). What the page can open without is waited for until the finale's room before 10 s, on Back and
  // ?boot=quick too; the task after it, if the page needs it, is asked for beside it and not after it, so a stall never
  // spends its time as well. The log and the beats keep the tasks' order.
  const left = () => Math.max(0, CAP_MS - mode.finale - (performance.now() - t0));
  const asked = new Map<number, Promise<unknown>>();
  const ask = (i: number): Promise<unknown> => {
    let p = asked.get(i);
    if (!p) asked.set(i, (p = run[i].run()));
    return p;
  };
  const askUpTo = async (i: number): Promise<void> => {
    let limit: ReturnType<typeof setTimeout> | undefined;
    const p = ask(i), next = run[i + 1];
    if (next && !next.release && !next.optional) ask(i + 1).catch(() => undefined); // (its failure is met at its own turn)
    try {
      await Promise.race([p, new Promise<void>((r) => { limit = setTimeout(r, left()); })]);
    } finally { clearTimeout(limit); }
  };

  const runAll = (async () => {
    for (const [i, t] of run.entries()) {
      runs[i].start = now();
      // the preload is released at the cap, whatever it still waits for (it never rejects)
      const cap = t.release ? setTimeout(() => t.release?.(), Math.max(0, mode.release - (performance.now() - t0))) : null;
      try {
        await (t.optional ? askUpTo(i) : ask(i));
        runs[i].ok = now();
      } catch (e) {
        runs[i].fail = now();
        if (rushAt == null) rushAt = now(); // a failure is shown at once: every done task says OK, this one FAIL
        throw e;
      } finally {
        if (cap != null) clearTimeout(cap);
        tick();
      }
      if (mode.log && i < run.length - 1) await wait(Math.min(90, left())); // (no pause past the ceiling)
    }
  })();

  return runAll
    .then(async () => {
      ready = true;
      handle.readyAt = performance.now();
      tick();
      // (rounded UP: a timer drops the fraction of its wait, so a wait of 3499.6 ms closed the screen at 3999.6 ms, a
      // breath before the least time it must stand: the loader's check read "closed at 3999 ms", 2026-12-23)
      await wait(Math.ceil(closeWait(mode, performance.now() - t0)));
      if (rushAt == null) rushAt = now(); // whatever beat is still due lands as the screen fades
      tick();
      handle.closedAt = performance.now();
      document.body.inert = false;
      el.classList.add('hidden');
      setTimeout(() => { stop(); el.remove(); }, 450);
    })
    .catch((e: unknown) => {
      tick();
      ended = true; cancelAnimationFrame(raf); clearInterval(timer); // the picture stands still where the load failed
      el.classList.remove('hidden');
      el.classList.add('error');
      const box = document.createElement('div');
      box.className = 'boot-error';
      box.setAttribute('role', 'alert'); // (it stands outside the log's live region)
      box.innerHTML =
        e instanceof ContentError
          ? `<strong>CONTENT ERROR — ${escapeHtml(e.file)}</strong><br>${escapeHtml(e.detail)}<br><br>FIX THE FILE AND REFRESH.`
          : `<strong>SYSTEM ERROR</strong><br>${escapeHtml(String(e))}`;
      logEl.after(box);
      // a way on: the page's menu never mounted. Words the site already uses (this box's own, 404.html's)
      const ways = document.createElement('p');
      ways.className = 'boot-ways';
      ways.innerHTML = '<button class="btn" type="button">REFRESH</button><a class="btn" href="/works.html">BACK TO ALL FILMS ▸</a>';
      ways.querySelector('button')?.addEventListener('click', () => location.reload());
      box.after(ways);
      placeError = () => { // (the log stands low: the box and its ways are lifted until they fit; a taller one scrolls)
        const top = Math.max(16, Math.min(parseFloat(col.style.top), window.innerHeight - col.offsetHeight - 24));
        col.style.top = `${top}px`;
      };
      placeError();
      throw e;
    });
}
