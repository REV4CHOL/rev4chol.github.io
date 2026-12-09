# The loader preloads the page; the stills lose their pixel reveal: Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Film-page stills show the plain photo on every screen. Every new page shows the loading screen for at least 4 s, with no skip, while that page's files are fetched behind it and handed over, so the page opens with nothing left to load. The screen is gone by 10 s at the latest.

**Architecture:** Pure rules in `src/shell/boot-plan.ts` (`bootMode`, `closeWait`, `countWords`, `quickPin`) drive `runBoot` in `src/shell/boot.ts`. A new `src/shell/preload.ts` builds the one preload boot task a page hands to `startPage`: images held in a registry, videos started and handed over, modules imported, connections opened. It never rejects, and the screen can release it at the cap. Each page builds its own list. The film page's list is a pure function (`src/project/preload-list.ts`) and the other pages' lists are inline. The page still mounts at the close. The film's `#p-hero-video` is the one element loaded under the screen.

**Tech Stack:** Vite 7 + TypeScript MPA, vitest (node), PixiJS 8 (the homepage reel), headless Chrome checks through the harness in `kept\revachol-harness`.

**Spec:** `docs/superpowers/specs/2026-12-09-loader-preload-design.md` (7acdf8f).

## Global Constraints

- Least time on a new page: `MIN_NEW_MS = 4000`. Back, Forward and `?boot=quick`: `MIN_QUICK_MS = 250`. MOTION OFF: 250 ms.
- Finale room after the page is ready: `FINALE_MS = 1150`. Cap: `CAP_MS = 10000`. The preload is released at `CAP_MS - FINALE_MS = 8850` ms with motion on, and at `10000` with MOTION OFF.
- A new page is any navigation type except `back_forward`, a reload included.
- No skip: no `pointerdown` or `keydown` listener on the screen, and no `SKIP` words.
- The count line's words, exactly: `PRELOADING n / N`, `READY`, `OPENING`. The log line: `> PRELOAD PAGE MEDIA`.
- A and C alternate on every load that plays the full picture (a new page with motion on). Back, Forward and MOTION OFF take no turn.
- The required tasks are never cut short. The preload never rejects.
- Save-Data or a 2g line (`dataSaver`): first screen only.
- The top loop's veil (`#p-hero-veil`) stays exactly as it is.
- WORK's pane loops and STORY's city build are not preloaded.
- Repo rules (SITE\CLAUDE.md):
  - Never stage `CLAUDE.md` and never touch any `about-old.*` file.
  - Stage explicit paths.
  - Commit messages end with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
  - Nothing private in the repo: no real name, no email, no local paths.
  - Before any push: `npm run check`, `npm test`, a build, and the privacy sweep.
- Building: `SITE`'s own `dist` cannot be written (EPERM). Build with `npx vite build --outDir ../.lanes/build-<tag> --emptyOutDir`.
- `$P` below is the project folder, the parent of `SITE` (in bash, from `SITE`: `P=$(cd .. && pwd)`); `$H` is `$P/kept/revachol-harness`.
- Headless Chrome only. Every browser run goes through `bash $H/browser-slot.sh` with the Bash tool's sandbox off, at most two at once, and a hard time limit on each.
- Work happens in `SITE` on `master`. Push only at the end of Task 1 and at the end of Task 8. Never push `lane/qol` (its WIP fdb4f12).

---

### Task 1: The stills show the photo as it is (ships on its own)

**Files:**
- Modify: `src/pages/project.ts` (`mountWall`: the reveal observer at ~911-921; `figureFor` at ~924-969)
- Modify: `src/styles/project.css:693-698`
- Test: `tests/stills-clean.test.ts`

**Interfaces:**
- Consumes: nothing.
- Produces: nothing other tasks use.

- [ ] **Step 1: Write the failing test.** First run `grep -rn "revealed" src`: the only hits that belong to the stills are `src/pages/project.ts` (the observer's `classList.add('revealed')`) and `.p-still.revealed canvas` in `src/styles/project.css` (`.is-revealed` on the homepage is another thing). If anything else keys on `.p-still.revealed`, stop and report. In `tests/stills-clean.test.ts`, rename the test `'keep their number, caption, hover push-in and reveal'` to `'keep their number, caption and hover push-in'`, keep its first three `expect` lines exactly as they stand, and delete only its fourth (`.p-still.revealed canvas { opacity: 0; }`). Then add after it (`readFileSync` is already imported there):

```ts
  it('show the photo as it is: no pixel veil over a still, on any screen (owner, 2026-12-09: "Remove it cuz it looks too distracting for me"; "remove that pixel reveal effect on pc and tablet too")', () => {
    expect(all).not.toMatch(/\.p-still[^{]*canvas/);
    const page = readFileSync('src/pages/project.ts', 'utf8');
    const figure = page.slice(page.indexOf('const figureFor = ('), page.indexOf('if (aspectRatio(p.aspect) < 1) {'));
    expect(figure.length).toBeGreaterThan(200);
    expect(figure).not.toContain('ditherImageToCanvas');
    expect(figure).not.toContain("createElement('canvas')");
    expect(page).not.toContain("classList.add('revealed')");
  });
```

- [ ] **Step 2: Run it and see it fail.**
Run: `npx vitest run tests/stills-clean.test.ts`
Expected: FAIL in "show the photo as it is" (the CSS still has `.p-still canvas`).

- [ ] **Step 3: Remove the veil.** In `src/pages/project.ts`, in `mountWall`:
  - delete the whole `const io = new IntersectionObserver(...)` block (from `const io = new IntersectionObserver(` to its closing `);`);
  - in `figureFor`, delete `const veilC = document.createElement('canvas');` and the whole `im.addEventListener('load', () => { const d = ditherImageToCanvas(...); ... });` listener;
  - change `wrap.append(im, veilC, num, cap);` to `wrap.append(im, num, cap);`;
  - delete the line `io.observe(wrap);`.

  The import of `ditherImageToCanvas` stays: the hero's veil uses it. In `src/styles/project.css`, replace these lines:

```css
.p-still canvas {
  position: absolute; inset: 0; width: 100%; height: 100%;
  image-rendering: pixelated; transition: opacity 0.7s; z-index: 3;
}
.p-still.revealed canvas { opacity: 0; }
.rvl-calm .p-still canvas { transition: none; }
```

with:

```css
/* (no pixel reveal on a still: the photo shows as it is, on every screen. Owner, 2026-12-09: "Remove it cuz it looks
   too distracting for me"; "remove that pixel reveal effect on pc and tablet too". The hero's veil is not a still: it
   stays.) */
```

- [ ] **Step 4: Run the tests and the type check.**
Run: `npx vitest run tests/stills-clean.test.ts && npm run check`
Expected: PASS, tsc clean. If tsc reports `ditherImageToCanvas` unused, the hero's use was removed by mistake: put it back.

- [ ] **Step 5: The whole suite, a build, and a picture.**
Run: `npm test` (expected: all pass apart from the known skips), then `npx vite build --outDir ../.lanes/build-stills --emptyOutDir`.
Write `$P/kept/revachol-harness/visit/journeys/_tool/check-still-plain.json`:

```json
[
  { "note": "A film page's stills show the plain photo (2026-12-09)" },
  { "goto": "/project.html?p=katara" },
  { "scrollTo": ".p-still" },
  { "waitFor": "[...document.querySelectorAll('.p-still img')].slice(0, 4).every((i) => i.complete && i.naturalWidth > 0)", "ms": 15000 },
  { "eval": "({ canvases: document.querySelectorAll('.p-still canvas').length, stills: document.querySelectorAll('.p-still').length })", "as": "stills" },
  { "shot": "stills" }
]
```

Run it twice, once as `iphone-pro-max` and once as `win-1080`:
`cd $P/kept/revachol-harness/visit && SLOT_LIMIT=200 timeout 230 bash ../browser-slot.sh node visit.mjs iphone-pro-max journeys/_tool/check-still-plain.json $P/.lanes/shown/still-plain/iphone limit=180000 build=$P/.lanes/build-stills`
Expected: `stills = {"canvases":0,"stills":20}`, and the picture shows the photos. Look at the picture.

- [ ] **Step 6: Commit, push, check live.**

```bash
git add src/pages/project.ts src/styles/project.css tests/stills-clean.test.ts
git commit -F - <<'EOF'
fix(film): the stills show the photo as it is, no pixel reveal, on every screen (owner)

Owner, 2026-12-09: "The individual work pages has this loading still animation:
Remove it cuz it looks too distracting for me"; shown the two pixel effects, they
chose the stills' (A), then "remove that pixel reveal effect on pc and tablet too".
The dithered canvas over each still and its reveal observer are gone; the top
loop's veil stays (it also hides iOS's start glyph while the page loads).
Verified: tsc, the suite, the build; a phone and a PC profile read 0 canvases.

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
EOF
```

Run the privacy sweep on the diff: `git diff origin/master..HEAD | grep -nE 'D:[\\/]|/d/WOR[K]|C:[\\/]Users|@gmai[l]'` must print nothing. Then `git push origin master`. Watch the run for that commit: `gh run list --limit 5`, matched by sha, then `gh run watch <id>`. Then run the same journey with `base=https://rev4chol.github.io` in place of `build=...`.
Expected: green deploy; live `canvases: 0`.

---

### Task 2: The loader's rules (pure)

**Files:**
- Modify: `src/shell/boot-plan.ts` (add only; nothing is removed in this task)
- Test: `tests/loader.test.ts`

**Interfaces:**
- Consumes: nothing.
- Produces (exact):
  - `MIN_NEW_MS = 4000`, `MIN_QUICK_MS = 250`, `FINALE_MS = 1150`, `CAP_MS = 10000`
  - `interface BootMode { min: number; full: boolean; log: boolean; preload: boolean; finale: number; release: number }`
  - `bootMode(navType: string, calm: boolean, quick: boolean): BootMode`
  - `closeWait(m: BootMode, elapsed: number): number`
  - `quickPin(search: string): boolean`
  - `interface PreloadCount { done: number; total: number; released: boolean }`
  - `countWords(c: PreloadCount | null, ready: boolean): string`

- [ ] **Step 1: Write the failing tests.** In `tests/loader.test.ts`, extend the import from `../src/shell/boot-plan` with `CAP_MS, FINALE_MS, bootMode, closeWait, countWords, quickPin`, and add after the `describe('how long it stands'` block:

```ts
describe('how long it stands, from 2026-12-09 (owner: "minimum 4 seconds", "Every new page; Back stays quick", "Up to 10 s, then open", "No skip")', () => {
  it('a new page (a link, a typed address, a new tab, a reload): 4 s, the whole picture, the log, the preload', () => {
    for (const nav of ['navigate', 'reload', 'prerender', '']) {
      expect(bootMode(nav, false, false), nav).toEqual({ min: 4000, full: true, log: true, preload: true, finale: 1150, release: 8850 });
    }
  });
  it("Back or Forward, and the checks' pin ?boot=quick: 250 ms, no log, no preload, no turn", () => {
    const quick = { min: 250, full: false, log: false, preload: false, finale: 0, release: 0 };
    expect(bootMode('back_forward', false, false)).toEqual(quick);
    expect(bootMode('back_forward', true, false)).toEqual(quick);
    expect(bootMode('navigate', false, true)).toEqual(quick);
  });
  it('MOTION OFF: at least 250 ms, the log and the preload, no finale, released at 10 s', () => {
    expect(bootMode('navigate', true, false)).toEqual({ min: 250, full: false, log: true, preload: true, finale: 0, release: 10000 });
  });
  it('the closing rule: the later of the least time and the finale after ready; gone by 10 s once released', () => {
    const m = bootMode('navigate', false, false);
    expect(closeWait(m, 500)).toBe(3500); // ready at 0.5 s: closes at 4 s
    expect(closeWait(m, 3900)).toBe(1150); // ready at 3.9 s: the finale's room
    expect(closeWait(m, 6000)).toBe(1150); // ready at 6 s: closes at 7.15 s
    expect(m.release + closeWait(m, m.release)).toBe(CAP_MS); // released at 8.85 s: gone at 10 s
    const calm = bootMode('navigate', true, false);
    expect(closeWait(calm, 100)).toBe(150);
    expect(closeWait(calm, 7000)).toBe(0);
    expect(BEATS_FIRST[3] + FINALE_MS / 1000).toBeCloseTo(4); // (the finale's room is what the 4 s left after the last beat)
  });
  it('the pin is read from the address only', () => {
    expect(quickPin('?boot=quick')).toBe(true);
    expect(quickPin('?p=katara&boot=quick')).toBe(true);
    expect(quickPin('?boot=slow')).toBe(false);
    expect(quickPin('')).toBe(false);
  });
});

describe('the count under the log (it stands where the skip words stood)', () => {
  it('counts, then READY; OPENING when the cap let the page open with files still out', () => {
    expect(countWords({ done: 0, total: 0, released: false }, false)).toBe('');
    expect(countWords({ done: 14, total: 24, released: false }, false)).toBe('PRELOADING 14 / 24');
    expect(countWords({ done: 24, total: 24, released: false }, true)).toBe('READY');
    expect(countWords({ done: 20, total: 24, released: true }, true)).toBe('OPENING');
    expect(countWords(null, false)).toBe('');
    expect(countWords(null, true)).toBe('READY');
  });
});
```

- [ ] **Step 2: Run them and see them fail.**
Run: `npx vitest run tests/loader.test.ts`
Expected: FAIL (`bootMode is not a function`, and the same for the others).

- [ ] **Step 3: Add the rules.** In `src/shell/boot-plan.ts`, after `export const BEATS_FIRST = ...`, add:

```ts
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
```

- [ ] **Step 4: Run the tests and the type check.**
Run: `npx vitest run tests/loader.test.ts && npm run check`
Expected: PASS, tsc clean.

- [ ] **Step 5: Commit.**

```bash
git add src/shell/boot-plan.ts tests/loader.test.ts
git commit -F - <<'EOF'
feat(loading): the rules of the new screen: 4 s on every new page, Back quick, the 10 s cap, the count (owner)

Pure rules only (boot-plan.ts: bootMode, closeWait, quickPin, countWords); the
screen starts using them in the next commit.

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
EOF
```

---

### Task 3: The screen uses the rules: every new page, no skip, the count, the cap

**Files:**
- Modify: `src/shell/boot.ts` (imports; `BootTask`; the `STAGE_HOLD_MS` comment; `runBoot` from `const booted = ...` to the close)
- Modify: `src/shell/boot-plan.ts` (remove `MIN_FIRST_MS`, `MIN_LATER_MS`, `minFor`, `WayIn`, `laterPage`; rewrite the file's head comment)
- Modify: `src/styles/base.css:168`
- Test: `tests/loader.test.ts`, `tests/boot-storage.test.ts`, `tests/chrome.test.ts`

**Interfaces:**
- Consumes: Task 2's `bootMode`, `closeWait`, `quickPin`, `countWords`, `PreloadCount`.
- Produces:
  - `BootTask` gains optional `release?: () => void` and `count?: () => PreloadCount`. A task with `release` is the page's preload task.
  - `window.rvlBoot` becomes `{ scene, start, min, closedAt, readyAt, picture, mode }`. `readyAt` is the `performance.now()` at which every task was done.

- [ ] **Step 1: Write the failing tests.** In `tests/loader.test.ts`:
  - The `FakeEl` class gains a setter next to its `textContent` getter: `set textContent(v: string) { this.html = v; }`.
  - In the top `beforeEach`, after `winListeners = {};`, add the navigation type the fake browser reports:

```ts
  nav = 'navigate';
  (performance as unknown as { getEntriesByType: (t: string) => unknown[] }).getEntriesByType = (t) => (t === 'navigation' ? [{ type: nav }] : []);
```

  with `let nav = 'navigate';` declared next to `let html: FakeEl, ...`.

  Add a preload task maker under `quick`:

```ts
/** A page's preload task as shell/preload.ts makes it: it ends after `ms`, or when released; it counts three files. */
const preload = (ms: number) => {
  let end: (() => void) | null = null, released = false, done = 0;
  const run = vi.fn(() => new Promise<void>((r) => { end = r; setTimeout(() => { done = 3; end?.(); }, ms); }));
  return { label: 'PRELOAD PAGE MEDIA', run, release: () => { released = true; end?.(); }, count: () => ({ done, total: 3, released }) };
};
```

  Replace the `describe('runBoot: the contract kept'` cases `'a first visit stands at least 4 s, then resolves'`, `'a later page resolves at 250 ms'`, `'MOTION OFF: 250 ms, ...'`, `'a press skips: ...'`, `'a press or a key DURING THE HOLD ...'` and `'the pictures take turns visit after visit; ...'` with:

```ts
  it('a new page stands at least 4 s, then resolves, and writes no note', async () => {
    const run = await boot();
    const r = await settleTime(run([quick('LOAD SITE MANIFEST'), quick('MOUNT TYPEFACES')], neverStage));
    expect(r.error).toBeNull();
    expect(r.at).toBeGreaterThanOrEqual(4000);
    expect(r.at).toBeLessThan(4100);
    expect(session.getItem('rvl-booted')).toBeNull();
  });
  it('a later page of the visit is a new page too: 4 s, even with the old note in the tab', async () => {
    session.setItem('rvl-booted', '1');
    const run = await boot();
    const r = await settleTime(run([quick('A'), quick('B')], neverStage));
    expect(r.at).toBeGreaterThanOrEqual(4000);
  });
  it('a reload is a new page: 4 s', async () => {
    nav = 'reload';
    const run = await boot();
    expect((await settleTime(run([quick('A')], neverStage))).at).toBeGreaterThanOrEqual(4000);
  });
  it('Back or Forward resolves at 250 ms and never runs the preload', async () => {
    nav = 'back_forward';
    const run = await boot();
    const pre = preload(3000);
    const r = await settleTime(run([quick('A'), quick('B'), pre], neverStage));
    expect(r.at).toBeGreaterThanOrEqual(250);
    expect(r.at).toBeLessThan(300);
    expect(pre.run).not.toHaveBeenCalled();
  });
  it("the checks' pin ?boot=quick: 250 ms, no preload", async () => {
    vi.stubGlobal('location', { search: '?p=katara&boot=quick' });
    const run = await boot();
    const pre = preload(3000);
    const r = await settleTime(run([quick('A'), pre], neverStage));
    expect(r.at).toBeLessThan(300);
    expect(pre.run).not.toHaveBeenCalled();
  });
  it('MOTION OFF: no picture fetched; waits for the preload, with no finale', async () => {
    html.classList.add('rvl-calm');
    const stage = vi.fn(neverStage);
    const run = await boot();
    const r = await settleTime(run([quick('A'), preload(1000)], stage));
    expect(stage).not.toHaveBeenCalled();
    expect(r.at).toBeGreaterThanOrEqual(1000);
    expect(r.at).toBeLessThan(1200);
  });
  it('a preload slower than 4 s: the screen closes 1.15 s after the page is ready', async () => {
    const run = await boot();
    const r = await settleTime(run([quick('A'), quick('B'), preload(6000)], neverStage));
    expect(r.at).toBeGreaterThanOrEqual(6000 + 1150);
    expect(r.at).toBeLessThan(7500);
  });
  it('a preload that never ends is released at 8.85 s: the screen is gone by 10 s, its line read OPENING', async () => {
    const run = await boot();
    const p = run([quick('A'), preload(60000)], neverStage);
    const el = html.children[html.children.length - 1];
    await vi.advanceTimersByTimeAsync(9000);
    expect(el.querySelector('.boot-count').html).toBe('OPENING');
    const r = await settleTime(p);
    expect(r.at + 9000).toBeGreaterThanOrEqual(9990);
    expect(r.at + 9000).toBeLessThan(10060);
  });
  it('the count stands where the skip words stood: PRELOADING, then READY', async () => {
    const run = await boot();
    const p = run([quick('A'), preload(2000)], neverStage);
    const el = html.children[html.children.length - 1];
    await vi.advanceTimersByTimeAsync(500);
    expect(el.querySelector('.boot-count').html).toBe('PRELOADING 0 / 3');
    await vi.advanceTimersByTimeAsync(2000);
    expect(el.querySelector('.boot-count').html).toBe('READY');
    await settleTime(p);
  });
  it('the required tasks are never cut short: a task of 12 s holds the screen past the cap', async () => {
    const run = await boot();
    const r = await settleTime(run([quick('LOAD PROJECT INDEX', 12000)], neverStage), 20000);
    expect(r.at).toBeGreaterThanOrEqual(12000 + 1150);
  });
  it('no skip: a press or a key on the screen changes nothing', async () => {
    const run = await boot();
    const p = run([quick('A'), quick('B')], neverStage);
    const el = html.children[html.children.length - 1];
    el.fire('pointerdown');
    for (const f of winListeners.keydown ?? []) f();
    const r = await settleTime(p);
    expect(r.at).toBeGreaterThanOrEqual(4000);
    expect(el.listeners.pointerdown ?? []).toEqual([]);
    expect(winListeners.keydown ?? []).toEqual([]);
  });
  it('the pictures take turns on every new page; Back and MOTION OFF take none (owner: "Switch on every page")', async () => {
    const run = await boot();
    const scenes: string[] = [];
    const page = async (how: 'new' | 'back' | 'calm') => {
      nav = how === 'back' ? 'back_forward' : 'navigate';
      html.classList.set.clear();
      if (how === 'calm') html.classList.add('rvl-calm');
      const p = run([quick('A')], neverStage);
      scenes.push(html.children[html.children.length - 1].dataset.scene);
      await settleTime(p);
    };
    await page('new'); await page('new'); await page('back'); await page('new'); await page('calm'); await page('new');
    expect(scenes).toEqual(['A', 'C', 'C', 'A', 'A', 'C']);
    expect(local.getItem(SCENE_KEY)).toBe('C');
  });
```

  In the self-heal `describe`, change `'a later page: the picture failing after the short loader has closed still reloads nothing'`: in place of `session.setItem('rvl-booted', '1');` write `nav = 'back_forward';`. Replace `'a skipped first page: the picture failing after the press closed the loader still reloads nothing'` with:

```ts
  it('a new page: the picture failing after the loader has closed still reloads nothing', async () => {
    const run = await bootAndHeal();
    const stage = () => viaVite(() => after(5000, () => { throw new TypeError('Importing a module script failed.'); }));
    const r = await settleTime(run([quick('A'), quick('B')], stage));
    expect(r.error).toBeNull();
    expect(r.at).toBeLessThan(5000);
    await vi.advanceTimersByTimeAsync(2000);
    expect(reloads).toBe(0);
  });
```

  That `describe` replaces `window` with an `EventTarget`. The top `beforeEach` still runs first (it sets `nav` and the `getEntriesByType` stub), so it needs nothing more. The `session.removeItem('rvl-booted')` lines left in other tests are harmless: leave them.

  Replace the words test `'the skip words are as they were'` with:

```ts
  it('no skip: no SKIP words, no press or key listener on the screen (owner, 2026-12-09: "No skip")', () => {
    expect(src).not.toContain('SKIP');
    expect(src).not.toContain("addEventListener('pointerdown'");
    expect(src).not.toContain("'keydown'");
    expect(src).toContain('<p class="boot-count micro" aria-hidden="true"></p>');
  });
```

  Rename the pure test `'only a load that plays the whole picture takes a turn: a later page and MOTION OFF show the last and write nothing'` to `'only a load that plays the whole picture takes a turn: Back, Forward and MOTION OFF show the last and write nothing'`, keeping its body. Delete the test `'4 s on the first page of a visit; 250 ms on a later page and with MOTION OFF'`, and remove `MIN_FIRST_MS, MIN_LATER_MS, minFor` from the import.

  In `tests/chrome.test.ts`, delete the test `'a touch screen is told to TAP, not to CLICK'`. Its words are gone, and `tests/loader.test.ts` holds that they stay gone.

  In `tests/boot-storage.test.ts`, replace the header comment and everything from `describe('site data blocked: the way the page was reached decides'` to the end of the file with:

```ts
describe('site data blocked: nothing reads the tab\'s note any more; the navigation type decides (owner, 2026-12-09)', () => {
  it('a page reached from another page of the site is a new page: 4 s', async () => {
    blockSiteData();
    reached = { referrer: `${SITE}/works.html?ch=machine`, nav: 'navigate' };
    first(await page(), 'from WORK');
  });
  it('a reload is a new page: 4 s; a Back or a Forward: 250 ms', async () => {
    blockSiteData();
    reached = { referrer: '', nav: 'reload' };
    first(await page(), 'reload');
    reached = { referrer: 'https://elsewhere.example/', nav: 'back_forward' };
    later(await page(), 'back / forward');
  });
  it('a browser that does not say how the page was reached: a new page', async () => {
    blockSiteData();
    reached = { referrer: `${SITE}/`, nav: null };
    first(await page(), 'no navigation type');
  });
});

describe('site data readable: the same rules, and the old note decides nothing', () => {
  beforeEach(() => { vi.stubGlobal('sessionStorage', memory()); vi.stubGlobal('localStorage', memory()); });
  it('the old note in the tab: still a new page, 4 s', async () => {
    sessionStorage.setItem('rvl-booted', '1');
    reached = { referrer: `${SITE}/works.html`, nav: 'navigate' };
    first(await page(), 'noted');
  });
  it('the loader writes no note', async () => {
    reached = { referrer: '', nav: 'navigate' };
    first(await page(), 'first');
    expect(sessionStorage.getItem('rvl-booted')).toBeNull();
  });
});
```

  The new header comment:

```ts
// WITH SITE DATA BLOCKED (a browser's "block all cookies", some in-app browsers) the browser throws on sessionStorage
// itself. Until 2026-12-09 the tab's note `rvl-booted` set a later page's 250 ms, and a blocked store had to be read by
// the way in. Since the owner's "minimum 4 seconds" on "Every new page; Back stays quick", only the navigation type
// decides (boot-plan.ts bootMode): blocked storage changes nothing, and nothing is written.
```

- [ ] **Step 2: Run them and see them fail.**
Run: `npx vitest run tests/loader.test.ts tests/boot-storage.test.ts tests/chrome.test.ts`
Expected: FAIL on the new cases (a later page still 250 ms, the skip words present, no `.boot-count`).

- [ ] **Step 3: Change `runBoot`.** In `src/shell/boot.ts`:

  Two import lines change (lines 2 and 4; the others stay):

```ts
import { reducedMotion } from '../lib/env';
import { bootMode, closeWait, countWords, pickScene, quickPin, shownAt, type PreloadCount, type SceneKey, type TaskRun } from './boot-plan';
```

  `BootTask` becomes:

```ts
export interface BootTask {
  label: string;
  run: () => Promise<unknown>;
  /** A PRELOAD task only (shell/preload.ts): lets the page open with files still out (the cap, boot-plan.ts). Such a
   *  task never rejects, and it is not run at all on Back, Forward or ?boot=quick. */
  release?: () => void;
  /** A PRELOAD task only: its count, for the line under the log. */
  count?: () => PreloadCount;
}
```

  In the `STAGE_HOLD_MS` comment, replace `on a later page the loader closes after 250 ms, and a skip closes it at once, while the picture is still on its way` with `on Back or Forward the loader closes after 250 ms, while the picture is still on its way`.

  In `runBoot`, replace everything from `const booted = laterPage(` through `const scene = pickScene(() => localStorage, !booted && !calm);` with:

```ts
  // every new page plays the whole picture for at least 4 s and waits for its preload; Back, Forward and ?boot=quick
  // pass in 250 ms (boot-plan.ts bootMode; owner, 2026-12-09)
  const navType = (() => {
    try { return (performance.getEntriesByType?.('navigation')[0] as PerformanceNavigationTiming | undefined)?.type ?? ''; } catch { return ''; }
  })();
  const quick = typeof location !== 'undefined' && quickPin(location.search ?? '');
  const calm = reducedMotion();
  const mode = bootMode(navType, calm, quick);
  const scene = pickScene(() => localStorage, mode.full);
  const run = mode.preload ? tasks : tasks.filter((t) => !t.release);
  const pre = run.find((t) => t.release) ?? null;
```

  In the screen's markup, replace `<p class="boot-skip micro">${finePointer() ? 'CLICK TO SKIP' : 'TAP TO SKIP'}</p>` with `<p class="boot-count micro" aria-hidden="true"></p>`, and after `const col = ...` add `const countEl = el.querySelector('.boot-count') as HTMLElement;`.

  Replace everything from `let skipped = false;` through `window.addEventListener('keydown', skip, { once: true });` with:

```ts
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
```

  Make these changes too:
  - `const runs: TaskRun[] = tasks.map(...)` and `const lines = tasks.map(...)` both read `run.map(...)`.
  - In `tick`, `const t = now(), first = !booted && !calm;` becomes `const t = now(), first = mode.full;`.
  - `if (!booted) shown.lines.forEach(` becomes `if (mode.log) shown.lines.forEach(`.
  - After that `forEach` block, add:

```ts
    const words = countWords(pre?.count?.() ?? null, ready);
    if (countEl.textContent !== words) countEl.textContent = words;
```

  Replace the whole `const runAll = (async () => { ... })();` with:

```ts
  const runAll = (async () => {
    for (const [i, t] of run.entries()) {
      runs[i].start = now();
      // the preload is released at the cap, whatever it still waits for (it never rejects)
      const cap = t.release ? setTimeout(() => t.release?.(), Math.max(0, mode.release - (performance.now() - t0))) : null;
      try {
        await t.run();
        runs[i].ok = now();
      } catch (e) {
        runs[i].fail = now();
        if (rushAt == null) rushAt = now(); // a failure is shown at once: every done task says OK, this one FAIL
        throw e;
      } finally {
        if (cap != null) clearTimeout(cap);
        tick();
      }
      if (mode.log && i < run.length - 1) await wait(90);
    }
  })();
```

  In the `.then(async () => {` of `return runAll`, replace

```ts
      const remain = MIN - (performance.now() - t0);
      if (remain > 0 && !skipped) await wait(remain);
      try { sessionStorage.setItem('rvl-booted', '1'); } catch { /* ok */ }
```

  with

```ts
      ready = true;
      handle.readyAt = performance.now();
      tick();
      await wait(closeWait(mode, performance.now() - t0));
```

  Then update the `runBoot` doc comment: `the log, the skip words, the clock and the beats` becomes `the log, the preload's count, the clock and the beats`.

- [ ] **Step 4: Retire the old rules.** In `src/shell/boot-plan.ts`:
  - delete `MIN_FIRST_MS`, `MIN_LATER_MS`, `minFor`, `WayIn`, and `laterPage` with its doc comment;
  - in `pickScene`'s comment, replace `the first page of a visit, motion on` with `a new page, motion on: owner, 2026-12-09, "Switch on every page"` and `a later page of the visit and a MOTION OFF load` with `Back, Forward and a MOTION OFF load`;
  - replace the head comment's first two bullets with:

```ts
 *  - Which picture plays (owner, 2026-11-30, of the two drafts: "I love both A and C. We can switch between these two
 *    in-between the website loading"; 2026-12-09: "Switch on every page"): A "THE ORBIT WAKES" and C "THE CAST BUILDS
 *    THE NAME" take turns on every load that plays the whole picture (every new page, motion on), remembered in
 *    localStorage; the first ever is A.
 *  - How long (owner, 2026-12-09: "minimum 4 seconds", "Every new page; Back stays quick", "Up to 10 s, then open",
 *    "No skip"): bootMode below. Nothing skips the screen.
```

  In `src/styles/base.css`, line 168 `.boot-skip { margin: 0; opacity: 0.5; }` becomes `.boot-count { margin: 0; opacity: 0.5; }`.
  Run `grep -rn "laterPage\|minFor\|MIN_FIRST_MS\|MIN_LATER_MS\|boot-skip\|rvl-booted" src tests scripts vite.config.ts *.html`. (The seven heads' self-heal reads `window.rvlBooted`, which `shell/page.ts` sets at once: not the note, and untouched.) The only hits left should be the tests' own deliberate uses of `rvl-booted`, the old note those tests set.

- [ ] **Step 5: Run the tests and the type check.**
Run: `npx vitest run tests/loader.test.ts tests/boot-storage.test.ts tests/chrome.test.ts && npm run check && npm test`
Expected: all pass, tsc clean.

- [ ] **Step 6: Commit.**

```bash
git add src/shell/boot.ts src/shell/boot-plan.ts src/styles/base.css tests/loader.test.ts tests/boot-storage.test.ts tests/chrome.test.ts
git commit -F - <<'EOF'
feat(loading): every new page stands at least 4 s, no skip, closes when ready, gone by 10 s (owner)

Owner, 2026-12-09: "is it possible to make the loading screen longer (minimum 4
seconds)"; by questionnaire: "Every new page; Back stays quick", "Up to 10 s,
then open", "No skip", "Switch on every page". The screen reads the navigation
type (boot-plan.ts bootMode), the skip and its words are gone, the count stands
in their place, a preload task is released at the cap, A and C take turns on
every new page; the tab's note rvl-booted is neither read nor written.

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
EOF
```

---

### Task 4: The preload module

**Files:**
- Create: `src/shell/preload.ts`
- Modify: `src/lib/quality.ts` (add `dataSaverNow`)
- Modify: `src/lib/readout.ts` (add the `PreloadReading` type only; its line comes in Task 5)
- Test: `tests/preload.test.ts` (new: run `ls tests/preload.test.ts` first, the name must be free)

**Interfaces:**
- Consumes: `BootTask` (Task 3), `PreloadCount` (Task 2), `autoplayRefused`, `isRefusal` and `noteRefusal` from `src/lib/autoplay.ts`.
- Produces (exact):
  - `type PreloadItem = { kind: 'image'; url: string; decode?: boolean } | { kind: 'video'; url: string; el?: HTMLVideoElement | null } | { kind: 'module'; load: () => Promise<unknown> } | { kind: 'connect'; origin: string }`
  - `preloadTask(label: string, list: () => PreloadItem[] | Promise<PreloadItem[]>, opts?: { firstScreenOnly?: boolean }): BootTask`, which carries `release` and `count`.
  - `takeVideo(url: string): HTMLVideoElement | null`
  - `preloadReading(): PreloadReading | null`
  - `dataSaverNow(): boolean` in `src/lib/quality.ts`
  - In `src/lib/readout.ts`: `interface PreloadReading { ran: boolean; done: number; total: number; endedAt: number | null; releasedAt: number | null; loop: 'ready' | 'picture' | 'not-ready' | null; firstScreenOnly: boolean }`. `endedAt` and `releasedAt` are `performance.now()` values: ms since the page began.
  - `window.rvlPreload = { state: preloadReading }`

- [ ] **Step 1: Write the failing tests.** Create `tests/preload.test.ts`:

```ts
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { PreloadItem } from '../src/shell/preload';

// THE PRELOAD (owner, 2026-12-09: "while the loading screen is loading, the whole next page has already been preload
// with no lag"). Pictures are held, videos started and handed over, modules imported, connections opened; the task
// never rejects and the screen may release it at the cap.

let imgs: FakeImg[], vids: FakeVid[], links: { rel: string; href: string }[], refuseNext: boolean;
class FakeImg {
  src = ''; decoding = ''; private ls: Record<string, (() => void)[]> = {};
  ok: () => void = () => {}; bad: (e: unknown) => void = () => {};
  constructor() { imgs.push(this); }
  addEventListener(t: string, f: () => void) { (this.ls[t] ??= []).push(f); }
  fire(t: 'load' | 'error') { for (const f of this.ls[t] ?? []) f(); }
  decode() { return new Promise<void>((res, rej) => { this.ok = res; this.bad = rej; }); }
}
class FakeVid {
  muted = false; playsInline = false; preload = ''; paused = true; attrs: Record<string, string> = {};
  ls: Record<string, (() => void)[]> = {};
  constructor() { vids.push(this); }
  setAttribute(k: string, v: string) { this.attrs[k] = v; }
  getAttribute(k: string) { return this.attrs[k] ?? null; }
  set src(v: string) { this.attrs.src = v; }
  get src() { return this.attrs.src ?? ''; }
  addEventListener(t: string, f: () => void) { (this.ls[t] ??= []).push(f); }
  removeEventListener(t: string, f: () => void) { this.ls[t] = (this.ls[t] ?? []).filter((g) => g !== f); }
  fire(t: string) { for (const f of [...(this.ls[t] ?? [])]) f(); }
  play() { this.paused = false; return refuseNext ? Promise.reject(Object.assign(new Error('no gesture'), { name: 'NotAllowedError' })) : Promise.resolve(); }
  pause() { this.paused = true; }
}
const listening = (v: FakeVid) => Object.values(v.ls).flat().length;
const memory = () => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) }; };
const flush = () => new Promise((r) => setTimeout(r, 0));
const load = async () => {
  vi.resetModules();
  const pre = await import('../src/shell/preload');
  const auto = await import('../src/lib/autoplay');
  return { ...pre, auto };
};

beforeEach(() => {
  imgs = []; vids = []; links = []; refuseNext = false;
  vi.stubGlobal('Image', FakeImg);
  vi.stubGlobal('document', { createElement: (t: string) => (t === 'video' ? new FakeVid() : { rel: '', href: '' }), head: { append: (l: { rel: string; href: string }) => links.push(l) } });
  vi.stubGlobal('window', {});
  vi.stubGlobal('sessionStorage', memory());
});
afterEach(() => { vi.unstubAllGlobals(); });

describe('the preload task', () => {
  it('counts every file but never the connections, opens them, and ends when the last file has answered', async () => {
    const { preloadTask, preloadReading } = await load();
    const t = preloadTask('PRELOAD PAGE MEDIA', () => [
      { kind: 'image', url: '/a.jpg', decode: true },
      { kind: 'image', url: '/b.jpg' },
      { kind: 'connect', origin: 'https://www.youtube-nocookie.com' },
    ]);
    let ended = false;
    void t.run().then(() => { ended = true; });
    await flush();
    expect(t.count!()).toEqual({ done: 0, total: 2, released: false });
    expect(links).toEqual([{ rel: 'preconnect', href: 'https://www.youtube-nocookie.com' }]);
    imgs.find((i) => i.src === '/a.jpg')!.ok();
    await flush();
    expect(t.count!().done).toBe(1);
    expect(ended).toBe(false);
    imgs.find((i) => i.src === '/b.jpg')!.fire('error'); // (a file that does not come is counted, never a failure)
    await flush();
    expect(ended).toBe(true);
    expect(preloadReading()).toMatchObject({ ran: true, done: 2, total: 2, releasedAt: null });
  });
  it('never rejects: a list that throws ends at once with nothing counted', async () => {
    const { preloadTask } = await load();
    const t = preloadTask('PRELOAD PAGE MEDIA', () => { throw new Error('no manifest'); });
    await expect(t.run()).resolves.toBeUndefined();
    expect(t.count!()).toEqual({ done: 0, total: 0, released: false });
  });
  it('released by the screen: ends at once, files still out, the count standing as it was, and the reading says when', async () => {
    const { preloadTask, preloadReading } = await load();
    const t = preloadTask('PRELOAD PAGE MEDIA', () => [{ kind: 'image', url: '/a.jpg' }]);
    let ended = false;
    void t.run().then(() => { ended = true; });
    await flush();
    t.release!();
    await flush();
    expect(ended).toBe(true);
    imgs[0].fire('load'); // (a file that comes after the page opened changes no count)
    await flush();
    expect(t.count!()).toEqual({ done: 0, total: 1, released: true });
    expect(preloadReading()!.releasedAt).not.toBeNull();
  });
  it('a reading before the task ran says so (Back, Forward, ?boot=quick)', async () => {
    const { preloadTask, preloadReading } = await load();
    preloadTask('PRELOAD PAGE MEDIA', () => []);
    expect(preloadReading()).toMatchObject({ ran: false });
  });
  it('a video is started muted and inline, paused at its first frame, its listeners taken off, and handed to the page once', async () => {
    const { preloadTask, preloadReading, takeVideo } = await load();
    const t = preloadTask('PRELOAD PAGE MEDIA', () => [{ kind: 'video', url: '/loop.mp4' }]);
    void t.run();
    await flush();
    const v = vids[0];
    expect([v.muted, v.playsInline, v.preload, v.getAttribute('src'), v.getAttribute('playsinline')]).toEqual([true, true, 'auto', '/loop.mp4', '']);
    v.fire('playing');
    await flush();
    expect(v.paused).toBe(true);
    expect(listening(v)).toBe(0); // (the page's own play and pause are its own from here)
    expect(preloadReading()!.loop).toBe('ready');
    expect(takeVideo('/loop.mp4')).toBe(v);
    expect(takeVideo('/loop.mp4')).toBeNull();
  });
  it("the page's own element is started in place and never handed out", async () => {
    const { preloadTask, takeVideo } = await load();
    const el = new FakeVid() as unknown as HTMLVideoElement;
    const t = preloadTask('PRELOAD PAGE MEDIA', () => [{ kind: 'video', url: '/loop.mp4', el }]);
    void t.run();
    await flush();
    expect(vids.length).toBe(1);
    expect(el.getAttribute('src')).toBe('/loop.mp4');
    expect(takeVideo('/loop.mp4')).toBeNull();
  });
  it('a refused play (iOS Low Power Mode): noted for the visit, the file fetched as a picture instead, and nothing of the preload left on the video', async () => {
    refuseNext = true;
    const { preloadTask, preloadReading, auto } = await load();
    const t = preloadTask('PRELOAD PAGE MEDIA', () => [{ kind: 'video', url: '/loop.mp4' }]);
    void t.run();
    await flush();
    expect(auto.autoplayRefused()).toBe(true);
    const v = vids[0];
    expect(listening(v)).toBe(0);
    v.paused = false;
    v.fire('playing'); // (the visitor's touch starts it later: the preload never pauses it)
    expect(v.paused).toBe(false);
    imgs.find((i) => i.src === '/loop.mp4')!.fire('load');
    await flush();
    expect(preloadReading()!.loop).toBe('picture');
  });
  it('a video that fails takes its listeners off too (the page tries the next name on the same element)', async () => {
    const { preloadTask, preloadReading } = await load();
    const el = new FakeVid() as unknown as HTMLVideoElement;
    void preloadTask('PRELOAD PAGE MEDIA', () => [{ kind: 'video', url: '/loop.mp4', el }]).run();
    await flush();
    const v = el as unknown as FakeVid;
    v.fire('error');
    await flush();
    expect(listening(v)).toBe(0);
    expect(preloadReading()!.loop).toBe('not-ready');
  });
  it("released at the cap: every video's listeners come off, and a list that comes after the release starts nothing", async () => {
    const { preloadTask } = await load();
    const el = new FakeVid() as unknown as HTMLVideoElement;
    const t = preloadTask('PRELOAD PAGE MEDIA', () => [{ kind: 'video', url: '/loop.mp4', el }]);
    void t.run();
    await flush();
    t.release!();
    const v = el as unknown as FakeVid;
    expect(listening(v)).toBe(0);
    v.fire('playing');
    expect(v.paused).toBe(false); // (its play() set it going; nothing of the preload paused it)
    let give: (l: PreloadItem[]) => void = () => {};
    const late = preloadTask('PRELOAD PAGE MEDIA', () => new Promise<PreloadItem[]>((r) => { give = r; }));
    void late.run();
    late.release!();
    give([{ kind: 'video', url: '/late.mp4' }, { kind: 'image', url: '/late.jpg' }]);
    await flush();
    expect(vids.length).toBe(1);
    expect(imgs.length).toBe(0);
  });
  it('a visit already refused goes straight to the picture: no video is made', async () => {
    const { preloadTask, auto } = await load();
    auto.noteRefusal();
    const t = preloadTask('PRELOAD PAGE MEDIA', () => [{ kind: 'video', url: '/loop.mp4' }]);
    void t.run();
    await flush();
    expect(vids.length).toBe(0);
    expect(imgs.map((i) => i.src)).toEqual(['/loop.mp4']);
  });
  it('a module is imported and counted; one that fails is counted too', async () => {
    const { preloadTask } = await load();
    const t = preloadTask('PRELOAD PAGE MEDIA', () => [{ kind: 'module', load: () => Promise.resolve({}) }, { kind: 'module', load: () => Promise.reject(new Error('404')) }]);
    await t.run();
    expect(t.count!()).toEqual({ done: 2, total: 2, released: false });
  });
});
```

- [ ] **Step 2: Run them and see them fail.**
Run: `npx vitest run tests/preload.test.ts`
Expected: FAIL (`Cannot find module '../src/shell/preload'`).

- [ ] **Step 3: Add the reading type and the data-saver question.** In `src/lib/readout.ts`, append:

```ts
/** WHAT THE PRELOAD DID (shell/preload.ts; owner, 2026-12-09). The times are ms since the page began. */
export interface PreloadReading {
  /** false: the screen did not run it (Back, Forward, ?boot=quick) */
  ran: boolean;
  done: number;
  total: number;
  endedAt: number | null;
  /** when the screen let the page open with files still out (null: it ended by itself) */
  releasedAt: number | null;
  /** the page's top loop, if it had one to preload */
  loop: 'ready' | 'picture' | 'not-ready' | null;
  /** Save-Data or a 2g line: only the first screen */
  firstScreenOnly: boolean;
}
```

  In `src/lib/quality.ts`, after `dataSaver`, add:

```ts
/** dataSaver for this browser's own line, now (the preload asks it: shell/preload.ts). */
export function dataSaverNow(): boolean {
  try {
    const c = (navigator as Navigator & { connection?: Device['connection'] }).connection;
    return dataSaver({ connection: c } as Device);
  } catch { return false; }
}
```

- [ ] **Step 4: Write the module.** Create `src/shell/preload.ts`:

```ts
/** THE PRELOAD (owner, 2026-12-09: "while the loading screen is loading, the whole next page has already been preload
 *  with no lag, so when the loading screen finish, user will go to the next page and dont have to wait for anything to
 *  load"). A page hands the screen ONE preload task (`preloadTask`): its files are fetched under the screen and handed
 *  to the page when it mounts, at the close (the page itself still builds at the close: shell/page.ts). The task never
 *  rejects (a file that does not come is counted and skipped), the screen releases it at the cap (shell/boot.ts,
 *  boot-plan.ts), and it is not run at all on Back, Forward or `?boot=quick`.
 *  - A picture is an Image held here for the page's life, so the page's own <img> of the same address is served from the
 *    browser's memory cache. Only `decode: true` ones (the first screen's) are decoded up front: fifty stills decoded at
 *    once would sit in a phone's memory.
 *  - A video is a muted inline <video> started with play() (a phone fetches a video's bytes only once it plays) and
 *    paused at its first `playing`; the page adopts it: `takeVideo(url)`, or the page's own element given as `el` (the
 *    film's #p-hero-video, the one element of a page that loads under the screen). EVERY LISTENER THE PRELOAD PUTS ON A
 *    VIDEO COMES OFF AGAIN however it settles (it played, it failed, it was refused, or the screen let the page open
 *    first), so nothing of the preload ever pauses the page's own play later. A play() refused (iOS Low Power Mode) is
 *    noted as the page notes it (lib/autoplay.ts), and the file is fetched as an image instead: what the page's
 *    loops-as-images mode then asks for. A visit already refused goes straight to the image.
 *  - A module is imported (a chunk the page awaits anyway). A connection is opened (`<link rel="preconnect">`) and not
 *    counted.
 *  - Once the task has ended (all answered, or released), nothing more is started and the count stands as it was. */
import type { BootTask } from './boot';
import { autoplayRefused, isRefusal, noteRefusal } from '../lib/autoplay';
import type { PreloadReading } from '../lib/readout';

export type PreloadItem =
  | { kind: 'image'; url: string; decode?: boolean }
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
    const onError = () => settle('not-ready');
    const stop = () => settle('not-ready');
    stops.add(stop);
    v.addEventListener('playing', onPlaying);
    v.addEventListener('error', onError);
    if (v.getAttribute('src') !== url) v.src = url;
    void v.play().catch((e: unknown) => {
      if (!isRefusal(e)) return; // (a load cut short: `playing` or `error` answers)
      off();
      noteRefusal();
      void asPicture().then(res);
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
        for (const i of counted) {
          void warm(i, stops).then(() => {
            if (!finish) return; // (the count stands as it was when the page opened)
            done += 1;
            if (reading) reading.done = done;
            if (done === total) end();
          });
        }
      }, () => end());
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
```

- [ ] **Step 5: Run the tests and the type check.**
Run: `npx vitest run tests/preload.test.ts && npm run check`
Expected: PASS, tsc clean. If tsc rejects `answered(im, ...)` because of the Image fake's typing, that only affects the tests: `HTMLImageElement` is an `EventTarget` in the DOM lib.

- [ ] **Step 6: Commit.**

```bash
git add src/shell/preload.ts src/lib/quality.ts src/lib/readout.ts tests/preload.test.ts
git commit -F - <<'EOF'
feat(loading): the preload task: pictures held, videos started and handed over, never a failure (owner)

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
EOF
```

---

### Task 5: The readout's PRELOAD line

**Files:**
- Modify: `src/lib/readout.ts` (add `preloadLine`)
- Modify: `src/shell/stats.ts:6` (import) and `:68` (the line)
- Test: `tests/preload-line.test.ts` (new: check the name is free first)

**Interfaces:**
- Consumes: `PreloadReading` (Task 4) and `preloadReading()` from `src/shell/preload.ts`.
- Produces: `preloadLine(r: PreloadReading | null): string | null`.

- [ ] **Step 1: Write the failing test.** Create `tests/preload-line.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import { preloadLine } from '../src/lib/readout';

// ?stats=1's PRELOAD line: what the owner's phone pastes to settle what cannot be tested here (Safari, Low Power Mode).
const base = { ran: true, done: 24, total: 24, endedAt: 3400, releasedAt: null, loop: 'ready' as const, firstScreenOnly: false };

describe('the PRELOAD line', () => {
  it('no preload on this page: no line', () => {
    expect(preloadLine(null)).toBeNull();
  });
  it('done by itself, the top loop ready', () => {
    expect(preloadLine(base)).toBe('PRELOAD    24 OF 24 IN 3.4 S · TOP LOOP READY');
  });
  it('released by the cap, the loop as a picture, still loading', () => {
    expect(preloadLine({ ...base, done: 20, endedAt: 8851, releasedAt: 8851, loop: 'picture' })).toBe('PRELOAD    20 OF 24 IN 8.9 S · TOP LOOP AS A PICTURE · RELEASED AT 8.9 S');
    expect(preloadLine({ ...base, done: 3, endedAt: null, loop: null })).toBe('PRELOAD    3 OF 24 · LOADING');
  });
  it('a data saver, a loop that did not come, a page not preloaded', () => {
    expect(preloadLine({ ...base, total: 2, done: 2, loop: 'not-ready', firstScreenOnly: true })).toBe('PRELOAD    2 OF 2 IN 3.4 S · TOP LOOP NOT READY · FIRST SCREEN ONLY (DATA SAVER)');
    expect(preloadLine({ ...base, ran: false })).toBe('PRELOAD    NOT RUN (BACK, FORWARD OR ?boot=quick)');
  });
});
```

- [ ] **Step 2: Run it and see it fail.**
Run: `npx vitest run tests/preload-line.test.ts`
Expected: FAIL (`preloadLine is not a function`).

- [ ] **Step 3: Add the line.** In `src/lib/readout.ts`, after `PreloadReading`, add:

```ts
export function preloadLine(r: PreloadReading | null): string | null {
  if (!r) return null;
  if (!r.ran) return 'PRELOAD    NOT RUN (BACK, FORWARD OR ?boot=quick)';
  const s = (ms: number) => (ms / 1000).toFixed(1);
  const head = r.endedAt === null ? `PRELOAD    ${r.done} OF ${r.total} · LOADING` : `PRELOAD    ${r.done} OF ${r.total} IN ${s(r.endedAt)} S`;
  const loop = r.loop === 'ready' ? ' · TOP LOOP READY' : r.loop === 'picture' ? ' · TOP LOOP AS A PICTURE' : r.loop === 'not-ready' ? ' · TOP LOOP NOT READY' : '';
  const released = r.releasedAt !== null ? ` · RELEASED AT ${s(r.releasedAt)} S` : '';
  const saver = r.firstScreenOnly ? ' · FIRST SCREEN ONLY (DATA SAVER)' : '';
  return `${head}${loop}${released}${saver}`;
}
```

  In `src/shell/stats.ts`:
  - add `preloadLine` to the import from `'../lib/readout'`;
  - add `import { preloadReading } from './preload';`;
  - in the `text = [...]` array, after `touchLine(touch()),`, add `preloadLine(preloadReading()),`.

- [ ] **Step 4: Run the tests and the type check.**
Run: `npx vitest run tests/preload-line.test.ts tests/phone-round.test.ts && npm run check`
Expected: PASS.

- [ ] **Step 5: Commit.**

```bash
git add src/lib/readout.ts src/shell/stats.ts tests/preload-line.test.ts
git commit -F - <<'EOF'
feat(readout): ?stats=1 says what the preload did (PRELOAD line)

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
EOF
```

---

### Task 6: The film page preloads its poster, top loop, stills, thread and player hosts

**Files:**
- Create: `src/project/preload-list.ts`
- Modify: `src/pages/project.ts` (imports; the `startPage` tasks at ~56; `mountHero`'s `hero.src = chain[0]`, `canplay` and `error` at ~249-281; `resolveStills` at ~881)
- Test: `tests/film-preload.test.ts` (new: check the name is free first)

**Interfaces:**
- Consumes: `preloadTask`, `PreloadItem` (Task 4); `dataSaverNow` (Task 4); `embedSrc` from `src/lib/embeds.ts`; `loopSrcChain`, `threadFrames`, `manifestStills`, `projectAssetUrl`, `loadLoopManifest`, `loadProjects`, `getSlugFromSearch` from `src/lib/content.ts`.
- Produces:
  - `interface FilmMedia { poster: string; loop: string | null; stills: string[]; thread: string[]; players: string[] }`
  - `filmPreload(m: FilmMedia, saver: boolean, hero: HTMLVideoElement | null): PreloadItem[]`

- [ ] **Step 1: Write the failing tests.** Create `tests/film-preload.test.ts`:

```ts
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { filmPreload } from '../src/project/preload-list';

const m = {
  poster: '/content/projects/katara/poster.jpg',
  loop: '/content/projects/katara/preview.mp4',
  stills: ['/content/projects/katara/stills/01.jpg', '/content/projects/katara/stills/02.jpg'],
  thread: ['/content/projects/katara/thread/01.jpg'],
  players: ['https://www.youtube-nocookie.com', 'https://www.youtube-nocookie.com'],
};

describe("a film page's preload (owner, 2026-12-09)", () => {
  it('the poster decoded, the top loop in the page\'s own element, the hosts, the thread, then every still in wall order', () => {
    const hero = {} as HTMLVideoElement;
    expect(filmPreload(m, false, hero)).toEqual([
      { kind: 'image', url: m.poster, decode: true },
      { kind: 'video', url: m.loop, el: hero },
      { kind: 'connect', origin: 'https://www.youtube-nocookie.com' },
      { kind: 'image', url: m.thread[0] },
      { kind: 'image', url: m.stills[0] },
      { kind: 'image', url: m.stills[1] },
    ]);
  });
  it('a data saver or a 2g line: the first screen only (no thread, no stills)', () => {
    expect(filmPreload(m, true, null).map((i) => i.kind)).toEqual(['image', 'video', 'connect']);
  });
  it('a film with no loop: no video', () => {
    expect(filmPreload({ ...m, loop: null }, false, null).some((i) => i.kind === 'video')).toBe(false);
  });
  it('the page adopts what was preloaded: the hero keeps its address, runs its ready step at once, and hears an early error', () => {
    const page = readFileSync('src/pages/project.ts', 'utf8');
    expect(page).toContain("if (hero.getAttribute('src') !== chain[0]) hero.src = chain[0];");
    expect(page).toContain('if (hero.readyState >= 3) onCanPlay();');
    expect(page).toContain("if (hero.error) hero.dispatchEvent(new Event('error'));");
    expect(page).toContain("preloadTask('PRELOAD PAGE MEDIA'");
  });
});
```

- [ ] **Step 2: Run them and see them fail.**
Run: `npx vitest run tests/film-preload.test.ts`
Expected: FAIL (`Cannot find module '../src/project/preload-list'`).

- [ ] **Step 3: Write the list.** Create `src/project/preload-list.ts`:

```ts
/** WHAT A FILM PAGE PRELOADS under the loading screen (owner, 2026-12-09: "the whole next page has already been
 *  preload"; spec 2026-12-09-loader-preload-design.md). In the order the visitor meets it: the poster (decoded: the hero's
 *  veil is dithered from it at mount), the top loop in the page's own element, the player's hosts (the player itself can
 *  only load once the page exists), the thread's small frames, then every still in wall order (fetched, decoded only
 *  as they near the screen). Save-Data or a 2g line: the first screen only. */
import type { PreloadItem } from '../shell/preload';

export interface FilmMedia { poster: string; loop: string | null; stills: string[]; thread: string[]; players: string[] }

export function filmPreload(m: FilmMedia, saver: boolean, hero: HTMLVideoElement | null): PreloadItem[] {
  const items: PreloadItem[] = [{ kind: 'image', url: m.poster, decode: true }];
  if (m.loop) items.push({ kind: 'video', url: m.loop, el: hero });
  for (const origin of new Set(m.players)) items.push({ kind: 'connect', origin });
  if (saver) return items;
  for (const url of m.thread) items.push({ kind: 'image', url });
  for (const url of m.stills) items.push({ kind: 'image', url });
  return items;
}
```

- [ ] **Step 4: Wire the film page.** In `src/pages/project.ts`:
  - Add three imports (`embedSrc`, `loopSrcChain`, `threadFrames`, `manifestStills` and `Project` are already imported): `import { preloadTask } from '../shell/preload';`, `import { filmPreload } from '../project/preload-list';`, `import { dataSaverNow } from '../lib/quality';`.
  - Replace the task list `[{ label: 'LOAD PROJECT INDEX', run: () => loadProjects() }],` with:

```ts
  [
    { label: 'LOAD PROJECT INDEX', run: () => loadProjects() },
    // THE PRELOAD (owner, 2026-12-09): the film's poster, top loop, thread and stills under the screen
    // (project/preload-list.ts); the top loop in the page's own #p-hero-video, which mountHero adopts as it stands
    preloadTask('PRELOAD PAGE MEDIA', async () => {
      const slug = getSlugFromSearch(location.search);
      const p = (await loadProjects()).find((x) => x.slug === slug);
      if (!p) return [];
      await loadLoopManifest();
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
```

  - In `mountHero`, replace `hero.src = chain[0];` with:

```ts
  // (the boot's preload may have started this very element on the chain's first name: shell/preload.ts. It is adopted
  // as it stands: its address kept, its ready step run at once, an error it already met heard below)
  if (hero.getAttribute('src') !== chain[0]) hero.src = chain[0];
```

  - Replace

```ts
  hero.addEventListener('canplay', () => {
    videoReady = true;
    tryPlay();
    apply();
  }, { once: true });
```

  with

```ts
  const onCanPlay = () => {
    videoReady = true;
    tryPlay();
    apply();
  };
  if (hero.readyState >= 3) onCanPlay();
  else hero.addEventListener('canplay', onCanPlay, { once: true });
```

  - Directly after the `hero.addEventListener('error', () => { ... });` block, add:

```ts
  if (hero.error) hero.dispatchEvent(new Event('error')); // (the preload met it before this listener was here)
```

  - Replace `resolveStills`'s first two lines (`if (p.stills.length) return ...;` and the `listed` pair) with a call to a new helper, and add the helper above it:

```ts
/** The wall's stills as the content or the manifest lists them (wall order), or null where only probing can find them
 *  (the preload asks this too: it never probes). */
function listedStills(p: Project): string[] | null {
  if (p.stills.length) return p.stills.map((s) => projectAssetUrl(p.slug, `stills/${s}`));
  return manifestStills(p.slug)?.slice(0, STILL_CAP) ?? null;
}

async function resolveStills(p: Project): Promise<string[]> {
  const listed = listedStills(p);
  if (listed) return listed;
```

  The probing loop that follows stays as it was.

- [ ] **Step 4b: The refusal rig on a build.** Build (`npx vite build --outDir ../.lanes/build-film-preload --emptyOutDir`) and run `bash $H/browser-slot.sh node $H/phone/hero-refusal.mjs $P/.lanes/build-film-preload $P/.lanes/shown/film-preload/refusal <case>` for `open`, `refused`, `press` and `remembered`, two at a time. Expected: each reads as on 08af5b0 (the rig's own expectations: the loop playing, the picture standing in on a refusal, a press starting the video and nothing pausing it afterwards). A video that a press started and that then stands paused means a listener of the preload is still on `#p-hero-video`.

- [ ] **Step 5: Run the tests and the type check.**
Run: `npx vitest run tests/film-preload.test.ts && npm run check && npm test`
Expected: all pass, tsc clean.

- [ ] **Step 6: Commit.**

```bash
git add src/project/preload-list.ts src/pages/project.ts tests/film-preload.test.ts
git commit -F - <<'EOF'
feat(film): the film page is preloaded under the loading screen: poster, top loop, thread, stills (owner)

The top loop loads in the page's own #p-hero-video (the one element of a page
loaded under the screen) and mountHero adopts it as it stands; the player's
hosts are warmed and, with the loop ready at the close, its frame is sent for
at once. Save-Data and 2g lines preload the first screen only.

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
EOF
```

---

### Task 7: The homepage, ABOUT and STORY preload theirs

**Files:**
- Modify: `src/lib/content.ts` (add `homeLoopUrl`)
- Modify: `src/home/hero.ts:110-153` (`loadVideoClip` adopts a warmed element) and `:249` (`discoverLoops` uses `homeLoopUrl`)
- Modify: `src/pages/index.ts:125`, `src/pages/about.ts:39`, `src/pages/story.ts:39`
- Test: `tests/page-preload.test.ts` (new: check the name is free first)

**Interfaces:**
- Consumes: `preloadTask`, `takeVideo` (Task 4); `cityGate`, `probeGpu`, `STILL_SRC` from `src/about/city-gate.ts`; `aboutPortrait`, `homeLoopFiles` and `loadLoopManifest` from `src/lib/content.ts`.
- Produces: `homeLoopUrl(file: string): string` in `src/lib/content.ts`.

- [ ] **Step 1: Write the failing tests.** Create `tests/page-preload.test.ts`:

```ts
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { homeLoopUrl } from '../src/lib/content';

const src = (f: string) => readFileSync(f, 'utf8');

describe('each page preloads its own first screen (owner, 2026-12-09)', () => {
  it("the homepage: the reel's module and its first clip, adopted by the reel (one address for both)", () => {
    expect(homeLoopUrl('loop 1.mp4')).toBe('/content/home/loop%201.mp4');
    expect(src('src/home/hero.ts')).toContain('homeLoopUrl(f)');
    expect(src('src/home/hero.ts')).toContain("const v = adopted ?? document.createElement('video');");
    expect(src('src/home/hero.ts')).toContain('if (probe && !adopted) playOrNote(v);');
    expect(src('src/home/hero.ts')).toContain('if (v.readyState >= 1) onMeta();');
    expect(src('src/pages/index.ts')).toContain("preloadTask('PRELOAD PAGE MEDIA'");
  });
  it('ABOUT: the portrait, decoded', () => {
    expect(src('src/pages/about.ts')).toContain("preloadTask('PRELOAD PAGE MEDIA'");
    expect(src('src/pages/about.ts')).toContain("kind: 'image', url, decode: true");
  });
  it("STORY: the city's module where the city will be live, its still where it will not; never the city's build", () => {
    const s = src('src/pages/story.ts');
    expect(s).toContain("preloadTask('PRELOAD PAGE MEDIA'");
    expect(s).toContain("cityGate(probeGpu()) === 'live'");
  });
  it('WORK and CONTACT have no preload task (WORK keeps CACHE FLOOR POSTERS)', () => {
    expect(src('src/pages/works.ts')).not.toContain('preloadTask(');
    expect(src('src/pages/contact.ts')).not.toContain('preloadTask(');
  });
});
```

- [ ] **Step 2: Run them and see them fail.**
Run: `npx vitest run tests/page-preload.test.ts`
Expected: FAIL (`homeLoopUrl` is not exported).

- [ ] **Step 3: The homepage.**
  - In `src/lib/content.ts`, after `homeLoopFiles`, add:

```ts
/** A homepage reel file's address, as the reel and its preload both ask for it (one string, so the preload's element is
 *  the reel's: shell/preload.ts takeVideo). */
export const homeLoopUrl = (file: string): string => `/content/home/${encodeURIComponent(file)}`;
```

  - In `src/home/hero.ts`, `discoverLoops`: replace `` url: `/content/home/${encodeURIComponent(f)}`, `` with `url: homeLoopUrl(f),`, and add `homeLoopUrl` to its import from `'../lib/content'`. Add `import { takeVideo } from '../shell/preload';`.
  - In `loadVideoClip`, replace `const v = document.createElement('video');` with:

```ts
    // (the boot's preload may have started this clip already: shell/preload.ts. It is adopted as it stands; the
    // preload's play() already asked the battery saver, so an adopted clip is not probed again)
    const adopted = takeVideo(url);
    const v = adopted ?? document.createElement('video');
```

    and change the last line `if (probe) playOrNote(v);` to `if (probe && !adopted) playOrNote(v);` (an adopted clip whose metadata was in has just been paused by `onMeta`; the probe would set it going again).

    Then turn the `v.addEventListener('loadedmetadata', () => { ... }, { once: true });` into a named step: `const onMeta = () => { ...the same body... };` followed by:

```ts
    if (v.readyState >= 1) onMeta();
    else v.addEventListener('loadedmetadata', onMeta, { once: true });
```

    and replace `v.src = url;` with `if (v.getAttribute('src') !== url) v.src = url;`. Directly after the `error` listener line, add
    `if (v.error) { clearTimeout(bail); resolve(null); return; } // (the preload met it before this listener was here)`.
  - In `src/pages/index.ts`, change the closing `});` of `startPage('home', async ({ site }) => {` (line 125) to:

```ts
}, [
  // THE PRELOAD (owner, 2026-12-09): the reel's module and its first clip under the screen; the reel adopts the clip
  preloadTask('PRELOAD PAGE MEDIA', async () => {
    await loadLoopManifest();
    const first = (homeLoopFiles() ?? [])[0];
    const items: PreloadItem[] = [{ kind: 'module', load: () => import('../home/hero') }];
    if (first) items.push(/\.gif$/i.test(first) ? { kind: 'image', url: homeLoopUrl(first) } : { kind: 'video', url: homeLoopUrl(first) });
    return items;
  }, { firstScreenOnly: dataSaverNow() }),
]);
```

    with imports `import { preloadTask, type PreloadItem } from '../shell/preload';`, `import { homeLoopFiles, homeLoopUrl, loadLoopManifest } from '../lib/content';` (merged with any existing import from that module) and `import { dataSaverNow } from '../lib/quality';`.

- [ ] **Step 4: ABOUT and STORY.**
  - In `src/pages/about.ts`, the task list becomes:

```ts
  [
    { label: 'LOAD OPERATOR FILE', run: () => Promise.all([loadAbout(), loadLoopManifest()]) },
    // THE PRELOAD (owner, 2026-12-09): the portrait, decoded (it is on the first screen)
    preloadTask('PRELOAD PAGE MEDIA', async () => {
      await loadLoopManifest();
      const url = aboutPortrait();
      return url ? [{ kind: 'image', url, decode: true }] : [];
    }),
  ],
```

    with `import { preloadTask } from '../shell/preload';`, and `aboutPortrait` added to its import from `'../lib/content'`.
  - In `src/pages/story.ts`, line 39 `}, [], { govern: false });` becomes:

```ts
}, [
  // THE PRELOAD (owner, 2026-12-09): the city's module where the city will be live, its still where it will not. The
  // city's build (three.js linking its programs, about 3 s here) still comes after the close: not preloadable
  preloadTask('PRELOAD PAGE MEDIA', () => (cityGate(probeGpu()) === 'live'
    ? [{ kind: 'module', load: () => import('../about/city3d') }]
    : [{ kind: 'image', url: STILL_SRC, decode: true }])),
], { govern: false });
```

    with `import { preloadTask } from '../shell/preload';`. `cityGate`, `probeGpu` and `STILL_SRC` are already imported at line 3.

  A module that fails to load raises Vite's `vite:preloadError`, which the page's self-heal answers during the boot exactly as it does when the page itself imports that chunk (a stale deploy's fix: fresh HTML). The preload task itself still never rejects.

- [ ] **Step 5: Run the tests and the type check.**
Run: `npx vitest run tests/page-preload.test.ts && npm run check && npm test`
Expected: all pass, tsc clean.

- [ ] **Step 6: Commit.**

```bash
git add src/lib/content.ts src/home/hero.ts src/pages/index.ts src/pages/about.ts src/pages/story.ts tests/page-preload.test.ts
git commit -F - <<'EOF'
feat(loading): the homepage, ABOUT and STORY preload their first screen under the loading screen (owner)

The homepage: the reel's module and its first clip, which the reel adopts.
ABOUT: the portrait, decoded. STORY: the city's module where it will be live,
its still where it will not; the city's build still comes after the close.

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
EOF
```

---

### Task 8: The checks follow the new screen; verify on the build; ship; records

**Files (outside the repo, in `$P/kept/revachol-harness`):**
- Modify: `visit/visit.mjs:292` (`booted()` waits for the screen's close)
- Modify: `phone/phone-check.mjs:173,174,437` (the pin on its own addresses; the close in its wait)
- Modify: `loader/tools/verify-loader.mjs:93-96` (the new times and turns)
- Modify: `loader/tools/hold-rig.mjs` (`later` by the pin, `skip` gone)
- Create: `visit/journeys/_tool/check-preload-film.json`

**Files (repo):** `docs/superpowers/plans/2026-12-09-loader-preload.md` (ticked at the end)

- [ ] **Step 1: The visit tool waits for the screen's close.** In `visit/visit.mjs`, line 292, the expression inside `booted()` becomes:

```js
"document.readyState === 'complete' && (window.rvlBooted === undefined ? document.readyState === 'complete' : !!window.rvlBooted) && (!window.rvlBoot || window.rvlBoot.closedAt != null)"
```

- [ ] **Step 2: phone-check.** At lines 173 and 437, `` `${site.url}${path}${path.includes('?') ? '&' : '?'}cb=${Date.now().toString(36)}` `` becomes `` `${site.url}${path}${path.includes('?') ? '&' : '?'}boot=quick&cb=${Date.now().toString(36)}` ``. Its subject is the strip, not the loader. At line 174, both wait expressions gain `&& (!window.rvlBoot || window.rvlBoot.closedAt != null)`.

- [ ] **Step 2b: The other waiters.** Every later page now stands 4 s where it stood 250 ms, so a tool that waits only for `window.rvlBooted` (set at once) and then presses would press the screen. In the gate tools' shared waits add `&& (!window.rvlBoot || window.rvlBoot.closedAt != null)`: `$H/checks/lib.mjs:88` (`'!!window.rvlBooted'`) and `$H/perf-tmp/tablet.mjs:92` (the same). `figures/routes.mjs` and `figures/tablet.mjs` (gates) and `figures/keywake-click.mjs`: read how each waits and navigates; give each wait the same condition, and `boot=quick` to any address a tool loads more than once in one browser when the loader is not its subject. `line-rig.mjs` loads one film page per browser (a first page: it has always met the 4 s screen) and needs nothing. Then `grep -rln "rvlBooted" $H --include=*.mjs | grep -v prev` and list in the round's notes the one-off probes left unchanged (they are not gates).

- [ ] **Step 3: verify-loader.** Read its header (lines 1-20) and the flow that fills `a1`, `w1`, `c2` and `f2`, then replace lines 93-96 with:

```js
  ok('the homepage plays A for at least 4 s and its picture joins', a1?.scene === 'A' && a1.min === 4000 && a1.closed >= 4000 && a1.closed < 5400 && a1.picture === true);
  ok('WORK, opened from it in the same tab, is a new page: C for at least 4 s (owner, 2026-12-09)', w1?.scene === 'C' && w1.min === 4000 && w1.closed >= 4000 && w1.closed < 5400);
  ok('a new tab plays the next turn, A, for at least 4 s', c2?.scene === 'A' && c2.min === 4000 && c2.closed >= 4000 && c2.closed < 5400 && c2.picture === true);
  ok('a film page opened from it plays C for at least 4 s and is gone by 10 s', f2?.scene === 'C' && f2.min === 4000 && f2.closed >= 4000 && f2.closed <= 10200);
```

  Update the header lines 4-5 to say the same. If the flow sets `rvl-booted` by hand anywhere, remove that.

- [ ] **Step 4: hold-rig.** Read `loader/tools/hold-rig.mjs` around line 59:
  - in the `later` case, replace the setting of the `rvl-booted` note with the address pin `boot=quick` (the 250 ms screen);
  - delete the `skip` branch;
  - make the default `which = 'later'`;
  - update its usage line.

  The rig still proves that the picture failing after a short screen has closed reloads nothing.

- [ ] **Step 5: The film page's journey.** Create `visit/journeys/_tool/check-preload-film.json`:

```json
[
  { "note": "A film page opened from WORK: preloaded under the screen (2026-12-09)" },
  { "goto": "/works.html?boot=quick" },
  { "eval": "(() => { setTimeout(() => { location.href = '/project.html?p=katara'; }, 50); return 'going'; })()", "as": "nav" },
  { "waitFor": "location.search.includes('p=katara') && window.rvlBoot && window.rvlBoot.closedAt != null", "ms": 15000 },
  { "eval": "({ min: rvlBoot.min, ready: Math.round(rvlBoot.readyAt - rvlBoot.start), closed: Math.round(rvlBoot.closedAt - rvlBoot.start), scene: rvlBoot.scene, preload: window.rvlPreload && rvlPreload.state(), hero: document.getElementById('p-hero-video') && document.getElementById('p-hero-video').readyState, frames: [...document.querySelectorAll('.p-player iframe')].map((f) => (f.getAttribute('src') ? 'sent' : 'held')) })", "as": "at the close" },
  { "shot": "film-top" },
  { "scrollTo": ".p-still" },
  { "wait": 300 },
  { "eval": "({ shown: [...document.querySelectorAll('.p-still img')].slice(0, 6).map((i) => i.complete && i.naturalWidth > 0), fetched: performance.getEntriesByType('resource').filter((e) => e.name.includes('/stills/')).length, stills: document.querySelectorAll('.p-still').length })", "as": "stills" },
  { "shot": "stills" },
  { "back": true },
  { "eval": "({ min: window.rvlBoot && rvlBoot.min, closed: window.rvlBoot && rvlBoot.closedAt && Math.round(rvlBoot.closedAt - rvlBoot.start) })", "as": "back" }
]
```

  Run it with `build=` set to the gated build, on `iphone-pro-max`, on `win-1080`, and on `iphone-pro-max net=slow4g`, at most two at once. Expected:
  - **At the close:** `min 4000`; `closed` ≥ 4000 and ≥ `ready` + 1150; `scene` the next turn; `preload.ran` true and `done == total`; `hero` ≥ 3; `frames` all `sent`.
  - **Stills:** `shown` all true within 300 ms of the scroll; `fetched` equal to `stills` (each fetched once, under the screen).
  - **Back:** `min 250` and `closed` < 1500. A back-cache restore shows the WORK page's own old values; either result is right, and the log says which.
  - **slow4g:** `closed` ≤ 10 200, `preload.releasedAt` not null, and the picture `film-top` was taken after the close.

  Look at every picture.

- [ ] **Step 6: The gates.**
Run: `LANE=$P/SITE bash $P/.lanes/qol-fix/gates.sh preload` (background; it builds `.lanes/build-preload`). Then read `.lanes/gates-preload/summary.txt`.
Expected:
  - check 0, tests all pass, build 0;
  - phone-check ALL CHECKS PASS;
  - routes, tablet, loader-pc and loader-phone pass;
  - the three hold rigs released.

  Also run `keywake-click.mjs` and the modulepreload grep, as in the last round (`.lanes/qol-ledger.md` names both). Time phone-check's own run: it must finish inside its 600 s slot. Then run `hold-rig.mjs <build> <out> later`; expected: reloads 0.

- [ ] **Step 7: The privacy sweep, push, live.**
  1. Run `git diff origin/master..HEAD | grep -nE 'D:[\\/]|/d/WOR[K]|C:[\\/]Users|@gmai[l]'` and check it for the owner's real name too. Nothing may come back.
  2. `git push origin master`.
  3. Watch the run for the head sha (`gh run list --limit 5`, then `gh run watch <id>`).
  4. Run `check-preload-film.json` again with `base=https://rev4chol.github.io` (iPhone and PC), and `verify-loader.mjs https://rev4chol.github.io <out> pc`.

  Expected: as on the build.

- [ ] **Step 8: Records.**
  1. In `SITE\CLAUDE.md` (local only, never staged), add a section `## 2026-12-09: EVERY NEW PAGE STANDS 4 S AND IS PRELOADED; THE STILLS SHOW THE PHOTO`. It records:
     - the owner's words and choices;
     - the rules (bootMode, the closing rule, no skip, the count, the turns on every page);
     - the preload (what each page preloads; the one element under the screen);
     - the pin `?boot=quick`;
     - the `PRELOAD` line;
     - what is NOT proven (Safari, Low Power Mode, real devices);
     - the calls made;
     - the commits.

     Mark as superseded, in place: the 2026-11-30 section's TURNS, TIME and SKIP bullets, and its "NOTHING OF THE PAGE RUNS UNDER THE COVER" bullet (now with the top loop's one exception).
  2. Add Update 7 to `HANDOFF-revachol-2026-12-08.md`, with the LATEST line pointing at the new head.
  3. Update the memory's `revachol-portfolio-site.md` and the `MEMORY.md` line.
  4. Tick this plan and commit it alone: `docs(plan): loader preload ticked - shipped in <sha>, verified live`. Push it.
  5. Ask the owner for one `?stats=1` COPY of a film page opened from WORK on their iPhone, with Low Power Mode off and then on.
