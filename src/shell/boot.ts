import { ContentError } from '../lib/content';
import { finePointer, reducedMotion } from '../lib/env';
import { escapeHtml } from '../lib/escape';
import { laterPage, minFor, pickScene, shownAt, type SceneKey, type TaskRun } from './boot-plan';
import { FLAT_URL } from './loader/name';
import { logBox, nameBox, stageFor } from './loader/layout';

export interface BootTask { label: string; run: () => Promise<unknown> }

/** The lazy picture, as boot.ts sees it (src/shell/loader/stage.ts) */
interface Picture { draw(f: { t: number; S: { first: boolean; tasks: { start: number; ok: number; fail: boolean }[]; failAt: number | null }; arrive: number }): void; destroy(): void }
type StageModule = { mountStage(root: HTMLElement, scene: SceneKey, nameImg: HTMLElement | null, base: string): Picture };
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
 *  NOT end it: on a later page the loader closes after 250 ms, and a skip closes it at once, while the picture is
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
 * it), the log, the skip words, the clock and the beats (boot-plan.ts). The picture (A or C, its figures and the
 * card's pictures) is fetched after, joins when it arrives, and is never waited for: if it never comes, the name and
 * the log stand alone and the page boots on time. MOTION OFF shows the name alone, still, for 250 ms.
 * The screen hangs on <html>, outside the body's zoom (the poster lock), so it never jumps in size when that lands.
 */
export function runBoot(tasks: BootTask[], stage: StageLoader = loadStage): Promise<void> {
  // a later page of the visit: the tab's note; only where site data is blocked and the note cannot be read, the way
  // this page was reached (boot-plan.ts). It sets the least time, the log, the pauses and whether a turn is taken.
  const booted = laterPage(() => sessionStorage.getItem('rvl-booted'), () => ({
    referrer: document.referrer,
    origin: location.origin,
    type: (performance.getEntriesByType?.('navigation')[0] as PerformanceNavigationTiming | undefined)?.type ?? '',
  }));
  const calm = reducedMotion();
  const scene = pickScene(() => localStorage, !booted && !calm);

  const el = document.createElement('div');
  el.id = 'boot';
  el.dataset.scene = scene;
  el.innerHTML = `<img class="boot-name" alt="REVACHOL" src="${FLAT_URL}"><div class="boot-col"><div class="boot-log" aria-live="polite"></div><p class="boot-skip micro">${finePointer() ? 'CLICK TO SKIP' : 'TAP TO SKIP'}</p></div>`;
  document.documentElement.append(el);
  const logEl = el.querySelector('.boot-log') as HTMLElement;
  const nameEl = el.querySelector('.boot-name') as HTMLElement;
  const col = el.querySelector('.boot-col') as HTMLElement;
  const place = () => {
    const L = stageFor(window.innerWidth, window.innerHeight, window.devicePixelRatio || 1), n = nameBox(L), lb = logBox(L);
    Object.assign(nameEl.style, { left: `${n.x}px`, top: `${n.y}px`, width: `${n.w}px`, height: `${n.h}px` });
    Object.assign(col.style, { left: `${lb.x}px`, top: `${lb.y}px` });
    logEl.style.width = `${lb.w}px`;
  };
  place();
  window.addEventListener('resize', place);

  let skipped = false;
  const MIN = minFor(booted, calm);
  const t0 = performance.now();
  const now = () => (performance.now() - t0) / 1000;
  // (a debug handle for the checks: which picture, since when, how long at least, when it closed)
  const handle = { scene, start: t0, min: MIN, closedAt: null as number | null, picture: false };
  (window as unknown as { rvlBoot?: typeof handle }).rvlBoot = handle;
  let rushAt: number | null = null;
  // a press or a key closes the loader at once, whenever it comes: the wait it is in (the hold, a pause between tasks)
  // is released; the tasks themselves are never cut short (the page needs them)
  let release: (() => void) | null = null;
  const wait = (ms: number) => new Promise<void>((r) => { const id = setTimeout(() => { release = null; r(); }, ms); release = () => { clearTimeout(id); release = null; r(); }; });
  const skip = () => { skipped = true; if (rushAt == null) rushAt = now(); release?.(); };
  el.addEventListener('pointerdown', skip);
  window.addEventListener('keydown', skip, { once: true });

  // the tasks as they really run, and the log as the beats let it show (boot-plan.ts)
  const runs: TaskRun[] = tasks.map(() => ({ start: null, ok: null, fail: null }));
  const lines = tasks.map((t) => {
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
    const t = now(), first = !booted && !calm;
    const shown = shownAt(runs, t, first, rushAt);
    if (!booted) shown.lines.forEach((s, i) => {
      const { l, label } = lines[i];
      if (l.dataset.state === s) return;
      l.dataset.state = s;
      l.hidden = s === 'hidden';
      if (s === 'ok') l.innerHTML = `&gt; ${escapeHtml(label)} <span class="ok">OK</span>`;
      if (s === 'fail') l.innerHTML = `&gt; ${escapeHtml(label)} <span class="err">FAIL</span>`;
    });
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
      picture = m.mountStage(el, scene, nameEl, `${import.meta.env.BASE_URL}content/loader/`);
      arrive = now();
      handle.picture = true;
      tick();
    }).catch(() => { /* the page never waits for the picture */ });
  }

  const runAll = (async () => {
    for (const [i, t] of tasks.entries()) {
      runs[i].start = now();
      try {
        await t.run();
        runs[i].ok = now();
      } catch (e) {
        runs[i].fail = now();
        if (rushAt == null) rushAt = now(); // a failure is shown at once: every done task says OK, this one FAIL
        throw e;
      } finally {
        tick();
      }
      if (!booted && !skipped) await wait(90);
    }
  })();

  return runAll
    .then(async () => {
      const remain = MIN - (performance.now() - t0);
      if (remain > 0 && !skipped) await wait(remain);
      try { sessionStorage.setItem('rvl-booted', '1'); } catch { /* ok */ }
      if (rushAt == null) rushAt = now(); // whatever beat is still due lands as the screen fades
      tick();
      handle.closedAt = performance.now();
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
      box.innerHTML =
        e instanceof ContentError
          ? `<strong>CONTENT ERROR — ${escapeHtml(e.file)}</strong><br>${escapeHtml(e.detail)}<br><br>FIX THE FILE AND REFRESH.`
          : `<strong>SYSTEM ERROR</strong><br>${escapeHtml(String(e))}`;
      logEl.after(box);
      throw e;
    });
}
