/** THE LOADING SCREEN'S PLAN: everything about it that is not drawing, pure (no document), so the tests hold it.
 *
 *  - Which picture plays (owner, 2026-11-30, of the two drafts: "I love both A and C. We can switch between these two
 *    in-between the website loading"): A "THE ORBIT WAKES" and C "THE CAST BUILDS THE NAME" take turns, one visit
 *    after the other (the first page of each), remembered in localStorage; the first ever is A.
 *  - How long (owner: "4 seconds"): the first page of a visit holds at least 4 s; a later page (sessionStorage
 *    `rvl-booted`) and MOTION OFF 250 ms, as before. A press or a key skips as before. Where site data is blocked and
 *    the note cannot be read, the way the page was reached tells a later page (`laterPage`).
 *  - The beats: the picture has four beats (the four orbits of A, the four pairs of letters of C), spaced through the
 *    4 s. A page has two to four real tasks; beat j comes when its time has come AND enough tasks are truly done, and
 *    a log line's OK shows with the first beat that needs its task. Slower tasks hold the beats back (the picture
 *    stays alive meanwhile); a skip, or the end, lets every beat come as soon as its tasks are done. */

export type SceneKey = 'A' | 'C';
export const SCENE_KEY = 'rvl-loader-v1';
export const MIN_FIRST_MS = 4000;
export const MIN_LATER_MS = 250;
/** where the four beats fall on a first visit, seconds from the loader's start */
export const BEATS_FIRST = [0.45, 1.25, 2.05, 2.85] as const;

/* ---------- FROM 2026-12-09 (owner: "is it possible to make the loading screen longer (minimum 4 seconds)", "while the
 * loading screen is loading, the whole next page has already been preload"; by questionnaire: "Every new page; Back
 * stays quick", "Up to 10 s, then open", "No skip", "Every screen", "Switch on every page"). */
export const MIN_NEW_MS = 4000;
export const MIN_QUICK_MS = 250;
/** The room the picture's finale has once the page is ready: what the 4 s leave after the last beat (2.85 s). */
export const FINALE_MS = 1150;
/** The screen is gone by this time at the latest, whatever the preload still waits for (the required tasks excepted). */
export const CAP_MS = 10000;

/** How this load's screen behaves. */
export interface BootMode {
  /** least time on screen, ms */
  min: number;
  /** the whole picture plays (its beats on their times) and takes a turn */
  full: boolean;
  /** the log's lines show */
  log: boolean;
  /** the page's preload task runs */
  preload: boolean;
  /** ms the screen stays once the page is ready (the picture's finale) */
  finale: number;
  /** ms after the screen began at which a preload still out is released */
  release: number;
}

/** Every new page (any navigation but Back or Forward, a reload included) plays the whole picture for at least 4 s and
 *  waits for its preload; Back, Forward and the checks' pin `?boot=quick` pass in 250 ms with no log and no preload (a
 *  page the browser restores from its back cache runs no script and shows no screen at all); MOTION OFF waits for the
 *  preload with the name standing still, at least 250 ms. */
export function bootMode(navType: string, calm: boolean, quick: boolean): BootMode {
  if (quick || navType === 'back_forward') return { min: MIN_QUICK_MS, full: false, log: false, preload: false, finale: 0, release: 0 };
  if (calm) return { min: MIN_QUICK_MS, full: false, log: true, preload: true, finale: 0, release: CAP_MS };
  return { min: MIN_NEW_MS, full: true, log: true, preload: true, finale: FINALE_MS, release: CAP_MS - FINALE_MS };
}

/** How long the screen stays once the page is ready, `elapsed` ms after it began: the later of its least time and the
 *  finale's room. */
export const closeWait = (m: BootMode, elapsed: number): number => Math.max(0, m.min - elapsed, m.finale);

/** The checks' pin (`?boot=quick`, like `?gfx=`): read from the address alone, never stored. */
export function quickPin(search: string): boolean {
  try { return new URLSearchParams(search).get('boot') === 'quick'; } catch { return false; }
}

/** The preload's count, for the line under the log. */
export interface PreloadCount { done: number; total: number; released: boolean }
/** The line under the log, where the skip words stood: the count while files come, READY when the page is ready,
 *  OPENING when the cap let it open with files still out. */
export function countWords(c: PreloadCount | null, ready: boolean): string {
  if (c && c.total > 0 && c.done < c.total) return c.released ? 'OPENING' : `PRELOADING ${c.done} / ${c.total}`;
  return ready ? 'READY' : '';
}

interface Store { getItem(k: string): string | null; setItem(k: string, v: string): void }

/** The scene after `last` (A when nothing was played before, or the note cannot be read). */
export const nextScene = (last: string | null): SceneKey => (last === 'A' ? 'C' : 'A');

/** Picks this page's scene. Only a load that plays the whole picture (`full`: the first page of a visit, motion on)
 *  takes the next turn and notes it; a later page of the visit and a MOTION OFF load show the scene last played and
 *  write nothing (so a 250 ms pass never uses up a turn the owner would not see). Storage that throws (a private
 *  window) never breaks the page: then A. */
export function pickScene(store: () => Store | null, full = true): SceneKey {
  let s: Store | null = null, last: string | null = null;
  try { s = store(); last = s ? s.getItem(SCENE_KEY) : null; } catch { s = null; }
  if (!full) return last === 'A' || last === 'C' ? last : 'A';
  const next = nextScene(last);
  try { s?.setItem(SCENE_KEY, next); } catch { /* ok */ }
  return next;
}

/** The loader's least time in ms: 4 s on the first page of a visit, 250 ms on a later page or with MOTION OFF. */
export const minFor = (booted: boolean, calm: boolean): number => (booted || calm ? MIN_LATER_MS : MIN_FIRST_MS);

/** How a page was reached: the page it came from (`document.referrer`, '' for none), this site's origin
 *  (`location.origin`) and the navigation's type ('navigate', 'reload', 'back_forward'; '' when the browser does not
 *  say). */
export interface WayIn { referrer: string; origin: string; type: string }

/**
 * Is this a later page of the visit? The tab's note decides wherever it can be read (`note`: `rvl-booted` in
 * sessionStorage, written as a page's loader closes), as it always did: a store that answers with no note is the
 * first page, whatever the way in (a new tab opened from a link of the site stays a first page).
 * Only when the note cannot be read at all does the way in decide (`way`, read only then). Blocked site data makes the
 * browser throw on sessionStorage itself, and the review's headless sweep (2026-12-08) saw such a visitor wait the
 * first page's 4 s on every page. A reload, a Back or a Forward, or a page reached from another page of this site, is
 * a later page; a page opened from elsewhere or typed in is the first. The origins are compared whole, so a
 * look-alike host is elsewhere; anything that cannot be read leaves the first page, as before.
 */
export function laterPage(note: () => string | null, way: () => WayIn): boolean {
  try { return note() === '1'; } catch { /* the note cannot be read: the way in decides */ }
  try {
    const { referrer, origin, type } = way();
    if (type === 'reload' || type === 'back_forward') return true;
    return referrer !== '' && new URL(referrer).origin === origin;
  } catch { return false; }
}

/** How many tasks must be done before beat j (0..3) may come, for a page of n tasks. */
export const needFor = (j: number, n: number): number => Math.max(1, Math.ceil(((j + 1) * n) / 4));

/** A task as it really ran, seconds from the loader's start (null: not yet). */
export interface TaskRun { start: number | null; ok: number | null; fail: number | null }
/** One beat of the picture: when it began (the beat before came), when it came (Infinity: not yet), whether its task
 *  failed (then `ok` is when it failed). The drafts' engine reads exactly this. */
export interface Beat { start: number; ok: number; fail: boolean }
export type LineState = 'hidden' | 'run' | 'ok' | 'fail';
export interface Shown { beats: Beat[]; lines: LineState[]; failAt: number | null }

/**
 * Where the picture and the log stand at t (seconds), from the tasks as they ran.
 * `first`: the first page of a visit (beats on their times); otherwise every beat comes with its tasks.
 * `rushAt`: a press, or the loader closing: from then on no beat waits for its time.
 */
export function shownAt(runs: TaskRun[], t: number, first: boolean, rushAt: number | null = null): Shown {
  const n = runs.length;
  const beats: Beat[] = [];
  let prev = 0, failAt: number | null = null, failBeat = -1;
  const failed = runs.findIndex((r) => r.fail != null && r.fail <= t);
  if (failed >= 0) failAt = runs[failed].fail;
  for (let j = 0; j < 4; j++) {
    const need = needFor(j, n), task = runs[need - 1];
    const start = j === 0 ? 0 : prev;
    if (!Number.isFinite(start) || n === 0) { beats.push({ start: Infinity, ok: Infinity, fail: false }); prev = Infinity; continue; }
    if (failAt != null && failed === need - 1 && failBeat < 0) {
      failBeat = j;
      beats.push({ start, ok: failAt, fail: true });
      prev = Infinity;
      continue;
    }
    if (failBeat >= 0) { beats.push({ start: Infinity, ok: Infinity, fail: false }); prev = Infinity; continue; }
    let at = first ? BEATS_FIRST[j] : 0;
    if (rushAt != null) at = Math.min(at, rushAt);
    const done = task && task.ok != null && task.ok <= t ? task.ok : null;
    const ok = done == null ? Infinity : Math.max(at, done, start);
    beats.push({ start, ok: ok <= t ? ok : Infinity, fail: false });
    prev = ok <= t ? ok : Infinity;
  }
  // the log: line i shows once its task began and the line before it says OK; its OK comes with its first beat
  const firstBeat = (i: number) => { for (let j = 0; j < 4; j++) if (needFor(j, n) >= i + 1) return j; return 3; };
  const lines: LineState[] = [];
  let before = 0;
  for (let i = 0; i < n; i++) {
    const r = runs[i];
    if (r.start == null || r.start > t || before > t) { lines.push('hidden'); before = Infinity; continue; }
    if (r.fail != null && r.fail <= t) { lines.push('fail'); before = Infinity; continue; }
    const b = beats[firstBeat(i)];
    // a task whose first beat is shared with an earlier one (more tasks than beats cannot happen; fewer can) says OK
    // when its beat comes
    if (Number.isFinite(b.ok) && !b.fail && r.ok != null && r.ok <= t) { lines.push('ok'); before = b.ok; } else { lines.push('run'); before = Infinity; }
  }
  return { beats, lines, failAt };
}
