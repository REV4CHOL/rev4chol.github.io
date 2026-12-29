import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { BEATS_FIRST, CAP_MS, FINALE_MS, SCENE_KEY, bootMode, closeWait, countWords, needFor, nextScene, pickScene, quickPin, shownAt, type TaskRun } from '../src/shell/boot-plan';
import { LAND_CLUSTER, logBox, nameBox, PORT_CLUSTER, stageFor } from '../src/shell/loader/layout';

// THE LOADING SCREEN (owner, 2026-11-30: "loading screen need to have fun animation. More of the style and art direction
// from our thumbnail we made pls"; of the drafts: "I love both A and C. We can switch between these two in-between the
// website loading"; the first visit: "4 seconds").

const memory = () => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k), m }; };

describe('which picture plays: A and C take turns', () => {
  it('the first ever is A, then C, then A', () => {
    const s = memory();
    expect([pickScene(() => s), pickScene(() => s), pickScene(() => s), pickScene(() => s)]).toEqual(['A', 'C', 'A', 'C']);
    expect(s.m.get(SCENE_KEY)).toBe('C');
    expect(nextScene(null)).toBe('A');
    expect(nextScene('junk')).toBe('A');
  });
  it('only a load that plays the whole picture takes a turn: Back, Forward and MOTION OFF show the last and write nothing', () => {
    const s = memory();
    expect(pickScene(() => s, true)).toBe('A'); // visit 1, first page
    expect(pickScene(() => s, false)).toBe('A'); // visit 1, WORK (250 ms)
    expect(pickScene(() => s, false)).toBe('A'); // visit 1, a film page
    expect(s.m.get(SCENE_KEY)).toBe('A');
    expect(pickScene(() => s, true)).toBe('C'); // visit 2
    expect(pickScene(() => s, false)).toBe('C');
    expect(pickScene(() => s, true)).toBe('A'); // visit 3
    expect(pickScene(() => memory(), false)).toBe('A'); // nothing played yet
  });
  it('storage that throws (a private window) never breaks the page: A', () => {
    const bad = { getItem: () => { throw new Error('denied'); }, setItem: () => { throw new Error('denied'); } };
    expect(pickScene(() => bad)).toBe('A');
    expect(pickScene(() => { throw new Error('no storage'); })).toBe('A');
    expect(pickScene(() => null)).toBe('A');
  });
});

describe('how long it stands', () => {
  it('the four beats fall inside the 4 s, apart enough to breathe', () => {
    expect(BEATS_FIRST.length).toBe(4);
    for (let i = 1; i < 4; i++) expect(BEATS_FIRST[i] - BEATS_FIRST[i - 1]).toBeGreaterThanOrEqual(0.6);
    expect(BEATS_FIRST[3]).toBeLessThan(3.3); // (the finale lands before the screen closes at 4 s)
  });
});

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
  it('the screen never closes a fraction early: the wait before the close is rounded up (a timer drops the fraction)', () => {
    // closeWait hands back what is left to the least time, to the fraction (ready at 500.4 ms: 3499.6 ms); setTimeout
    // would wait 3499 ms and the screen would close at 3999.4 ms, under the owner's "at least 4 s"
    const m = bootMode('navigate', false, false);
    expect(closeWait(m, 500.4)).toBeCloseTo(3499.6);
    expect(500.4 + Math.ceil(closeWait(m, 500.4))).toBeGreaterThanOrEqual(m.min);
    const src = readFileSync('src/shell/boot.ts', 'utf8');
    expect(src).toContain('await wait(Math.ceil(closeWait(mode, performance.now() - t0)));');
    expect(src).not.toContain('await wait(closeWait(');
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
  it('released before its list came (nothing listed yet): OPENING, never READY', () => {
    expect(countWords({ done: 0, total: 0, released: true }, true)).toBe('OPENING');
    expect(countWords({ done: 0, total: 0, released: true }, false)).toBe('OPENING');
    expect(countWords({ done: 3, total: 8, released: true }, false)).toBe('OPENING');
  });
});

describe('the beats follow the real tasks', () => {
  const fast: TaskRun[] = [{ start: 0, ok: 0.08, fail: null }, { start: 0.17, ok: 0.4, fail: null }, { start: 0.49, ok: 0.55, fail: null }, { start: 0.64, ok: 0.85, fail: null }];
  it('fast tasks: an OK shows only when its beat has come', () => {
    const at = (t: number) => shownAt(fast, t, true);
    expect(at(0.3).lines).toEqual(['run', 'hidden', 'hidden', 'hidden']); // done at 0.08, but its beat is 0.45
    expect(at(0.5).lines).toEqual(['ok', 'run', 'hidden', 'hidden']);
    expect(at(0.5).beats[0].ok).toBeCloseTo(0.45);
    expect(at(1.3).lines).toEqual(['ok', 'ok', 'run', 'hidden']);
    expect(at(3).lines).toEqual(['ok', 'ok', 'ok', 'ok']);
    expect(at(3).beats.map((b) => b.ok)).toEqual([...BEATS_FIRST]);
  });
  it('a slow task holds its beat back (the picture waits for the task, not the other way)', () => {
    const slow: TaskRun[] = [{ start: 0, ok: 0.1, fail: null }, { start: 0.19, ok: 2.6, fail: null }, { start: 2.69, ok: null, fail: null }, { start: null, ok: null, fail: null }];
    const s = shownAt(slow, 2.0, true);
    expect(s.lines).toEqual(['ok', 'run', 'hidden', 'hidden']);
    expect(s.beats[1].ok).toBe(Infinity);
    const s2 = shownAt(slow, 2.7, true);
    expect(s2.beats[1].ok).toBeCloseTo(2.6);
    expect(s2.beats[2].ok).toBe(Infinity);
  });
  it('a later page: every beat comes with its task', () => {
    const s = shownAt(fast, 0.9, false);
    expect(s.beats.map((b) => b.ok)).toEqual([0.08, 0.4, 0.55, 0.85]);
  });
  it('the close (or a failure) lets every beat come as soon as its task is done', () => {
    const s = shownAt(fast, 1.0, true, 0.9);
    expect(s.beats.map((b) => b.ok)).toEqual([0.45, 0.9, 0.9, 0.9]);
    expect(s.lines).toEqual(['ok', 'ok', 'ok', 'ok']);
  });
  it('two tasks (a page with no extra task) still reach all four beats', () => {
    expect([0, 1, 2, 3].map((j) => needFor(j, 2))).toEqual([1, 1, 2, 2]);
    expect([0, 1, 2, 3].map((j) => needFor(j, 3))).toEqual([1, 2, 3, 3]);
    const two: TaskRun[] = [{ start: 0, ok: 0.1, fail: null }, { start: 0.19, ok: 0.5, fail: null }];
    const s = shownAt(two, 3, true);
    expect(s.beats.every((b) => Number.isFinite(b.ok))).toBe(true);
    expect(s.lines).toEqual(['ok', 'ok']);
    expect(shownAt(two, 1.5, true).lines).toEqual(['ok', 'run']); // its OK waits for the beat that needs it (2.05 s)
  });
  it('a failed task shows FAIL at once and the picture stops there', () => {
    const bad: TaskRun[] = [{ start: 0, ok: 0.1, fail: null }, { start: 0.19, ok: 0.3, fail: null }, { start: 0.39, ok: null, fail: 0.5 }];
    const s = shownAt(bad, 0.6, true);
    expect(s.lines).toEqual(['ok', 'run', 'hidden']); // line 0 OK at its beat 0.45; line 1 waits for its beat (1.25)
    expect(shownAt(bad, 2.5, true).lines).toEqual(['ok', 'ok', 'fail']);
    expect(shownAt(bad, 2.5, true).failAt).toBe(0.5);
    expect(shownAt(bad, 2.5, true).beats[2]).toEqual({ start: 1.25, ok: 0.5, fail: true });
  });
});

describe('the stage: the inlined name stands where the picture draws it', () => {
  it('the name and the log sit inside the screen at every size the owner uses', () => {
    for (const [w, h, d] of [[1920, 1080, 1], [1366, 768, 1], [390, 844, 3], [820, 1180, 2], [1440, 900, 2]]) {
      const L = stageFor(w, h, d), n = nameBox(L), l = logBox(L);
      expect(n.x, `${w}x${h}`).toBeGreaterThanOrEqual(0);
      expect(n.x + n.w, `${w}x${h}`).toBeLessThanOrEqual(w);
      expect(l.y, `${w}x${h}`).toBeLessThan(h - 40);
      expect(Number.isInteger(L.U)).toBe(true);
    }
    expect(stageFor(390, 844, 3).portrait).toBe(true);
    expect(stageFor(1920, 1080, 1).portrait).toBe(false);
  });

  // (owner, 2026-12-23, asked whether the name and the figures should move to the middle now that the log is not shown:
  //  "Centre the group")
  it('the group stands in the middle of the screen: the name within 4 art px of it, nothing drawn past the foot', () => {
    // the two numbers are measured, never worked out from the log's place: where the pictures' ink really lies
    expect([LAND_CLUSTER.drop, PORT_CLUSTER.drop]).toEqual([23, 18]);
    // the lowest thing either picture draws, art px (the orbits' last dots; measured over a whole first visit)
    const FOOT = { land: 195, port: 266 };
    for (const [w, h, d] of [[1920, 1080, 1], [1920, 945, 1], [2560, 1300, 1.5], [1600, 960, 1], [1366, 768, 1], [844, 390, 3], [430, 739, 3], [390, 844, 3], [320, 568, 2], [820, 1180, 2], [1366, 939, 2]]) {
      const L = stageFor(w, h, d), n = nameBox(L);
      // the name is the one thing every loading screen shows (Back, Forward and MOTION OFF show it alone)
      expect(Math.abs(n.y + n.h / 2 - h / 2), `${w}x${h}`).toBeLessThanOrEqual((4 * L.U + 1) / d);
      expect(n.y, `${w}x${h}`).toBeGreaterThanOrEqual(0);
      expect(n.y + n.h, `${w}x${h}`).toBeLessThanOrEqual(h);
      expect(L.oy + (L.portrait ? FOOT.port : FOOT.land) * L.U, `${w}x${h}`).toBeLessThanOrEqual(L.dh);
    }
  });
});

/* ---------- runBoot itself, on a small stand-in for the page (the tests run in node) */
class FakeEl {
  children: FakeEl[] = []; style: Record<string, string> = {}; dataset: Record<string, string> = {}; hidden = false; id = ''; className = '';
  isConnected = true; inert = false; attrs = new Map<string, string>(); parent: FakeEl | null = null; listeners: Record<string, (() => void)[]> = {}; html = ''; after_: FakeEl[] = [];
  private q = new Map<string, FakeEl>();
  classList = { set: new Set<string>(), add: (c: string) => this.classList.set.add(c), remove: (c: string) => this.classList.set.delete(c), contains: (c: string) => this.classList.set.has(c), toggle: () => false };
  set innerHTML(v: string) { this.html = v; } get innerHTML() { return this.html; }
  get textContent() { return this.html.replace(/<[^>]+>/g, ''); }
  set textContent(v: string) { this.html = v; }
  querySelector(sel: string): FakeEl { let e = this.q.get(sel); if (!e) { e = new FakeEl(); this.q.set(sel, e); } return e; }
  append(...c: FakeEl[]) { for (const x of c) { x.parent = this; this.children.push(x); } }
  prepend(c: FakeEl) { this.children.unshift(c); }
  after(c: FakeEl) { this.after_.push(c); }
  remove() { this.isConnected = false; }
  setAttribute(k: string, v: string) { this.attrs.set(k, v); }
  addEventListener(type: string, f: () => void) { (this.listeners[type] ??= []).push(f); }
  fire(type: string) { for (const f of this.listeners[type] ?? []) f(); }
}
let nav = 'navigate';
let html: FakeEl, local: ReturnType<typeof memory>, session: ReturnType<typeof memory>, winListeners: Record<string, ((e?: unknown) => void)[]>;

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'performance', 'Date'] });
  html = new FakeEl(); local = memory(); session = memory(); winListeners = {};
  nav = 'navigate';
  (performance as unknown as { getEntriesByType: (t: string) => unknown[] }).getEntriesByType = (t) => (t === 'navigation' ? [{ type: nav }] : []);
  const made: FakeEl[] = [];
  vi.stubGlobal('document', { documentElement: html, body: new FakeEl(), createElement: () => { const e = new FakeEl(); made.push(e); return e; } });
  vi.stubGlobal('window', {
    innerWidth: 1920, innerHeight: 1080, devicePixelRatio: 1, matchMedia: () => ({ matches: true }),
    addEventListener: (t: string, f: () => void) => { (winListeners[t] ??= []).push(f); }, removeEventListener: () => {},
    setInterval: (f: () => void, ms: number) => setInterval(f, ms),
  });
  vi.stubGlobal('localStorage', local);
  vi.stubGlobal('sessionStorage', session);
  vi.stubGlobal('requestAnimationFrame', (f: () => void) => setTimeout(f, 16));
  vi.stubGlobal('cancelAnimationFrame', (id: ReturnType<typeof setTimeout>) => clearTimeout(id));
});
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

const boot = async () => (await import('../src/shell/boot')).runBoot;
const quick = (label: string, ms = 20) => ({ label, run: () => new Promise((r) => setTimeout(r, ms)) });
/** when the promise settles, in ms of the fake clock */
async function settleTime(p: Promise<void>, until = 12000): Promise<{ at: number; error: unknown }> {
  let done: { at: number; error: unknown } | null = null;
  const t0 = performance.now();
  p.then(() => { done = { at: performance.now() - t0, error: null }; }, (e) => { done = { at: performance.now() - t0, error: e }; });
  for (let t = 0; t < until && !done; t += 10) await vi.advanceTimersByTimeAsync(10);
  return done ?? { at: Infinity, error: null };
}
const neverStage = () => new Promise<never>(() => {});
/** A page's preload task as shell/preload.ts makes it: it ends after `ms`, or when released; it counts three files. */
const preload = (ms: number) => {
  let end: (() => void) | null = null, released = false, done = 0;
  const run = vi.fn(() => new Promise<void>((r) => { end = r; setTimeout(() => { done = 3; end?.(); }, ms); }));
  return { label: 'PRELOAD PAGE MEDIA', run, release: () => { released = true; end?.(); }, count: () => ({ done, total: 3, released }) };
};

describe('runBoot: the contract kept', () => {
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
  it('Back or Forward shows no count: with the log hidden, the line under it stays empty', async () => {
    nav = 'back_forward';
    const run = await boot();
    const p = run([quick('A'), quick('B'), preload(3000)], neverStage);
    const count = html.children[html.children.length - 1].querySelector('.boot-count');
    await vi.advanceTimersByTimeAsync(150); // (the page is ready at 40 ms; the screen stands until 250)
    expect(count.html).toBe('');
    await settleTime(p);
    expect(count.html).toBe('');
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
  it('a typeface that never answers: the screen is gone by 10 s, the content and the preload behind it included', async () => {
    const run = await boot();
    const stuck = { label: 'MOUNT TYPEFACES', optional: true, run: () => new Promise<never>(() => {}) };
    const content = quick('LOAD PROJECT INDEX', 700); // (a slow answer: asked for beside the typefaces, not after them)
    const r = await settleTime(run([quick('LOAD SITE MANIFEST', 200), stuck, content, preload(3000)], neverStage), 20000);
    expect(r.error).toBeNull();
    expect(r.at).toBeGreaterThanOrEqual(9900);
    expect(r.at).toBeLessThanOrEqual(10060);
  });
  it('the ceiling holds on Back and with MOTION OFF too, and quick typefaces are still waited for there', async () => {
    const run = await boot();
    const stuck = { label: 'MOUNT TYPEFACES', optional: true, run: () => new Promise<never>(() => {}) };
    nav = 'back_forward';
    expect((await settleTime(run([quick('A'), stuck, quick('B')], neverStage), 20000)).at).toBeLessThanOrEqual(10060);
    const back = await settleTime(run([quick('A'), { ...quick('MOUNT TYPEFACES', 900), optional: true }, quick('B')], neverStage));
    expect(back.at).toBeGreaterThanOrEqual(920);
    expect(back.at).toBeLessThan(1000);
    nav = 'navigate';
    html.classList.add('rvl-calm');
    expect((await settleTime(run([quick('A'), stuck, quick('B')], neverStage), 20000)).at).toBeLessThanOrEqual(10060);
  });
  it('typefaces that come late, or fail late, change nothing: each task runs once, a content failure is still shown', async () => {
    const run = await boot();
    const content = { label: 'LOAD PROJECT INDEX', run: vi.fn(() => Promise.reject(new Error('down'))) };
    const r = await settleTime(run([quick('A'), { ...quick('MOUNT TYPEFACES', 500), optional: true }, content], neverStage));
    expect(String(r.error)).toContain('down');
    expect(content.run).toHaveBeenCalledOnce();
  });
  it('the typefaces are marked so in page.ts, the site manifest is not', () => {
    const page = readFileSync('src/shell/page.ts', 'utf8');
    expect(page).toMatch(/label: 'MOUNT TYPEFACES',\s+optional: true/);
    expect(page.match(/optional: true/g)).toHaveLength(1);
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
  it('never waits for the picture: its code failing, or never coming, changes nothing', async () => {
    const run = await boot();
    const failing = vi.fn(() => Promise.reject(new Error('Failed to fetch dynamically imported module: /assets/stage-x.js')));
    const r1 = await settleTime(run([quick('A'), quick('B')], failing));
    expect(failing).toHaveBeenCalledOnce();
    expect(r1.error).toBeNull();
    expect(r1.at).toBeLessThan(4100);
    session.removeItem('rvl-booted');
    const r2 = await settleTime(run([quick('A'), quick('B')], neverStage));
    expect(r2.at).toBeLessThan(4100);
    // a picture whose drawing throws (its sheet missing, anything) is dropped, the boot goes on
    session.removeItem('rvl-booted');
    const broken = () => Promise.resolve({ mountStage: () => ({ draw: () => { throw new Error('no sheet'); }, destroy: () => {} }) });
    const r3 = await settleTime(run([quick('A'), quick('B')], broken));
    expect(r3.error).toBeNull();
    expect(r3.at).toBeLessThan(4100);
  });
  it('the page under the screen cannot be reached until the screen closes, and not at all where the load failed', async () => {
    const run = await boot();
    const body = document.body as unknown as FakeEl;
    const p = run([quick('A')], neverStage);
    await vi.advanceTimersByTimeAsync(3900);
    expect(body.inert).toBe(true);
    expect((await settleTime(p)).error).toBeNull();
    expect(body.inert).toBe(false); // (before the page mounts: its own focus calls work)
    expect((await settleTime(run([{ label: 'A', run: () => Promise.reject(new Error('down')) }], neverStage))).error).toBeTruthy();
    expect(body.inert).toBe(true);
  });
  it('a ContentError still shows its readable FAIL state, and the promise rejects', async () => {
    const { ContentError } = await import('../src/lib/content');
    const run = await boot();
    const err = new ContentError('projects.json', 'projects[7].aspect must be one of 16:9');
    const r = await settleTime(run([quick('LOAD SITE MANIFEST'), { label: 'LOAD PROJECT INDEX', run: () => Promise.reject(err) }], neverStage));
    expect(r.error).toBe(err);
    const el = html.children[html.children.length - 1];
    expect(el.classList.contains('error')).toBe(true);
    const log = el.querySelector('.boot-log');
    expect(log.after_[0].innerHTML).toContain('CONTENT ERROR — projects.json');
    expect(log.after_[0].innerHTML).toContain('FIX THE FILE AND REFRESH.');
    expect(log.children.map((l) => l.innerHTML).join('|')).toContain('<span class="err">FAIL</span>');
    // it is announced, and it is no dead end: try again, or leave (the audit, 2026-12-23)
    expect(log.after_[0].attrs.get('role')).toBe('alert');
    const ways = log.after_[0].after_[0], reload = vi.fn();
    expect(ways.innerHTML).toContain('href="/works.html">BACK TO ALL FILMS');
    vi.stubGlobal('location', { reload });
    ways.querySelector('button').fire('click');
    expect(reload).toHaveBeenCalledOnce();
  });
});

/* ---------- the picture's failed chunk and the page's self-heal (2026-12-09). Vite announces any failed dynamic import
 * as `vite:preloadError` on the window, and the page's self-heal (shell/page.ts) answers that with a reload. Safari's
 * words for a failed import name no file ("Importing a module script failed."), so the picture's failure was told from
 * the others by its words only in Chrome and Firefox: on an iPhone it reloaded the page under the loader, which then
 * played its whole first visit again and took another turn. */

/** Vite 7's wrapper round a dynamic import in the build (its preload helper, with no file to preload, as the build
 *  writes it round `import('./loader/stage')`): a failure is announced on the window, and only an announcement that
 *  nobody prevented rejects the import; a prevented one resolves it to undefined. */
const viaVite = <T>(load: () => Promise<T>): Promise<T> =>
  Promise.resolve().then(() => load().catch((err: unknown) => {
    const e = Object.assign(new Event('vite:preloadError', { cancelable: true }), { payload: err });
    window.dispatchEvent(e);
    if (!e.defaultPrevented) throw err;
  })) as Promise<T>;
const after = <T>(ms: number, then: () => T) => new Promise<T>((res, rej) => setTimeout(() => { try { res(then()); } catch (e) { rej(e); } }, ms));
const pictureModule = { mountStage: () => ({ draw: () => {}, destroy: () => {} }) };

describe('a failed picture never reloads the page; another failed chunk still reaches the self-heal', () => {
  let reloads = 0;
  beforeEach(() => {
    reloads = 0;
    // a window that really carries events, so boot.ts's listener and the self-heal meet as they do in the page
    vi.stubGlobal('window', Object.assign(new EventTarget(), {
      innerWidth: 1920, innerHeight: 1080, devicePixelRatio: 1, matchMedia: () => ({ matches: true }),
      setInterval: (f: () => void, ms: number) => setInterval(f, ms),
    }));
    vi.resetModules();
  });
  /** runBoot, with the self-heal listening after boot.ts, as in the page (page.ts imports boot.ts, whose listener is
   *  added when the module first runs) */
  const bootAndHeal = async () => {
    const run = await boot();
    window.addEventListener('vite:preloadError', () => { reloads++; });
    return run;
  };

  it('the picture failing, in any browser\'s words, leaves the loader standing: no reload, the page boots on time', async () => {
    const run = await bootAndHeal();
    for (const words of [
      'Importing a module script failed.', // Safari, every browser on iOS: no file named
      "'text/html' is not a valid JavaScript MIME type.", // a host answering the chunk's address with a page
      'Failed to fetch dynamically imported module: https://rev4chol.github.io/assets/stage-C7dPXgRw.js', // Chrome
      'error loading dynamically imported module: https://rev4chol.github.io/assets/stage-C7dPXgRw.js', // Firefox
    ]) {
      session.removeItem('rvl-booted');
      const stage = () => viaVite(() => after(300, () => { throw new TypeError(words); }));
      const r = await settleTime(run([quick('A'), quick('B')], stage));
      expect(r.error, words).toBeNull();
      expect(r.at, words).toBeGreaterThanOrEqual(4000);
      expect(r.at, words).toBeLessThan(4100);
      expect(reloads, words).toBe(0);
    }
  });

  it('another chunk failing while the picture is on its way still heals the page, once the picture has come', async () => {
    const run = await bootAndHeal();
    const stage = () => viaVite(() => after(600, () => pictureModule));
    const p = run([quick('A'), quick('B')], stage);
    let other: unknown = 'pending';
    void viaVite(() => after(200, () => { throw new TypeError('Importing a module script failed.'); })).then((m) => { other = m; }, (e) => { other = e; });
    const r = await settleTime(p);
    expect(r.error).toBeNull();
    expect(other).toBeUndefined(); // (held while the picture was on its way: the import resolved empty, as Vite does)
    expect(reloads).toBe(1);
  });

  it('a later page: the picture failing after the short loader has closed still reloads nothing', async () => {
    const run = await bootAndHeal();
    nav = 'back_forward';
    const stage = () => viaVite(() => after(600, () => { throw new TypeError('Importing a module script failed.'); }));
    const r = await settleTime(run([quick('A'), quick('B')], stage));
    expect(r.error).toBeNull();
    expect(r.at).toBeLessThan(600); // (the loader closed before the picture failed)
    await vi.advanceTimersByTimeAsync(1000);
    expect(reloads).toBe(0);
  });

  it('a new page: the picture failing after the loader has closed still reloads nothing', async () => {
    const run = await bootAndHeal();
    const stage = () => viaVite(() => after(5000, () => { throw new TypeError('Importing a module script failed.'); }));
    const r = await settleTime(run([quick('A'), quick('B')], stage));
    expect(r.error).toBeNull();
    expect(r.at).toBeLessThan(5000);
    await vi.advanceTimersByTimeAsync(2000);
    expect(reloads).toBe(0);
  });

  it('a picture that never comes holds the announcements for STAGE_HOLD_MS at most: a later failure then heals', async () => {
    const run = await bootAndHeal();
    const { STAGE_HOLD_MS } = await import('../src/shell/boot');
    const p = run([quick('A'), quick('B')], () => viaVite(() => new Promise<typeof pictureModule>(() => { /* a stalled request */ })));
    const r = await settleTime(p);
    expect(r.error).toBeNull();
    await vi.advanceTimersByTimeAsync(STAGE_HOLD_MS);
    await viaVite(() => Promise.reject(new TypeError('Importing a module script failed.'))).catch(() => {});
    expect(reloads).toBe(1);
  });

  it('a failure held while a picture that never comes was on its way reaches the self-heal when the hold runs out', async () => {
    const run = await bootAndHeal();
    const { STAGE_HOLD_MS } = await import('../src/shell/boot');
    const p = run([quick('A'), quick('B')], () => viaVite(() => new Promise<typeof pictureModule>(() => { /* a stalled request */ })));
    void viaVite(() => after(200, () => { throw new TypeError('Importing a module script failed.'); })).catch(() => {});
    await vi.advanceTimersByTimeAsync(1000);
    expect(reloads).toBe(0); // (held while the picture is on its way)
    await settleTime(p);
    expect(reloads, 'the loader closing does not end the hold').toBe(0);
    await vi.advanceTimersByTimeAsync(STAGE_HOLD_MS);
    expect(reloads).toBe(1);
  });

  it('a chunk failing after the picture has come goes straight to the self-heal', async () => {
    const run = await bootAndHeal();
    const p = run([quick('A'), quick('B')], () => viaVite(() => after(100, () => pictureModule)));
    await vi.advanceTimersByTimeAsync(1000);
    await viaVite(() => Promise.reject(new TypeError('Importing a module script failed.'))).catch(() => {});
    expect(reloads).toBe(1);
    await settleTime(p);
  });
});

describe('the loader gives back its own pictures when it closes, never the ones a page still draws from', () => {
  /** the real loader's stage and a real cast stage (src/lib/pixel-stage.ts), on stand-in canvases */
  const both = async () => {
    vi.resetModules();
    const waiting: (() => void)[] = [], frames: FrameRequestCallback[] = [], seen: ((e: unknown[]) => void)[] = [];
    const el = () => ({ width: 0, height: 0, className: '', style: {} as Record<string, string>, classList: { add() {}, contains: () => false }, setAttribute() {}, remove() {}, append() {}, prepend() {},
      getBoundingClientRect: () => ({ width: 100, height: 100 }),
      getContext: () => ({ drawImage() {}, fillRect() {}, clearRect() {}, setTransform() {}, getImageData: () => ({ data: new Uint8Array(16) }) }) });
    vi.stubGlobal('document', { hidden: false, documentElement: el(), body: el(), createElement: el, addEventListener() {}, removeEventListener() {} });
    vi.stubGlobal('window', { innerWidth: 1280, innerHeight: 720, devicePixelRatio: 1, addEventListener() {}, removeEventListener() {} });
    vi.stubGlobal('Image', class { src = ''; naturalWidth = 2; naturalHeight = 2; decode() { return new Promise<void>((r) => waiting.push(r)); } });
    class Watch { observe() {} disconnect() {} }
    vi.stubGlobal('ResizeObserver', Watch); vi.stubGlobal('MutationObserver', Watch);
    vi.stubGlobal('IntersectionObserver', class extends Watch { constructor(cb: (e: unknown[]) => void) { super(); seen.push(cb); } });
    vi.stubGlobal('requestAnimationFrame', (f: FrameRequestCallback) => frames.push(f)); vi.stubGlobal('cancelAnimationFrame', () => {});
    vi.doMock('../src/lib/env', async (orig) => ({ ...(await orig<object>()), reducedMotion: () => false }));
    vi.doMock('../src/lib/poster-lock', () => ({ posterZoom: () => 1 }));
    vi.doMock('../src/lib/quality', () => ({ quality: { tier: () => 2, on: () => () => {} } }));
    const E = await import('../src/shell/loader/engine');
    const { mountStage } = await import('../src/shell/loader/stage');
    const { mountPixelStage } = await import('../src/lib/pixel-stage');
    let drawn = 0, now = 0;
    return {
      E,
      loader: (alone?: boolean) => mountStage(el() as unknown as HTMLElement, 'A', null, '/x/', alone),
      cast: () => { mountPixelStage(el() as unknown as HTMLElement, { cast: true, spec: () => ({ w: 10, h: 10 }), draw: () => { drawn += 1; } }); seen.forEach((f) => f([{ isIntersecting: true }])); },
      arrive: async () => { waiting.splice(0).forEach((r) => r()); for (let i = 0; i < 5; i++) await Promise.resolve(); },
      /** a second of frames: how many were drawn */
      second: () => { const was = drawn; for (let i = 0; i < 10; i++) { now += 100; frames.splice(0).forEach((f) => f(now)); } return drawn - was; },
    };
  };
  afterEach(() => { for (const m of ['env', 'poster-lock', 'quality']) vi.doUnmock(`../src/lib/${m}`); vi.resetModules(); });

  it('the sheet already in: the page\'s art plays on after the loader has gone; the name is given back', async () => {
    const o = await both(), loader = o.loader();
    await o.arrive();
    o.cast();
    expect(o.second()).toBeGreaterThan(0);
    expect(o.E.nameReady()).toBe(true);
    loader.destroy();
    expect(o.E.nameReady()).toBe(false);
    expect([o.E.sheetReady(), o.E.figReady('moon'), o.E.figReady('plus')]).toEqual([true, true, true]);
    expect(o.second()).toBeGreaterThan(0);
  });
  it('the sheet still decoding when the loader goes: it is kept and the art starts; the late name is dropped', async () => {
    const o = await both(), loader = o.loader();
    o.cast();
    loader.destroy();
    expect(o.second()).toBe(0);
    await o.arrive();
    expect(o.E.nameReady()).toBe(false);
    expect(o.second()).toBeGreaterThan(0);
  });
  it('on a page with no pixel art of its own (WORK) the figures go too, and one still decoding is dropped', async () => {
    let o = await both(), loader = o.loader(true);
    await o.arrive();
    expect([o.E.sheetReady(), o.E.figReady('moon'), o.E.figReady('plus')]).toEqual([true, true, true]);
    loader.destroy();
    expect([o.E.sheetReady(), o.E.figReady('moon'), o.E.figReady('plus')]).toEqual([false, false, false]);
    o = await both(); loader = o.loader(true);
    loader.destroy();
    await o.arrive();
    expect([o.E.sheetReady(), o.E.figReady('moon'), o.E.figReady('plus')]).toEqual([false, false, false]);
    const page = readFileSync('src/shell/page.ts', 'utf8');
    expect(page).toContain("runBoot(tasks, undefined, active === 'work')");
    expect(readFileSync('src/pages/works.ts', 'utf8')).not.toMatch(/pixel-stage|loader\/engine/);
  });
  it('the art mounted after the loader has gone draws from the sheet it left', async () => {
    const o = await both(), loader = o.loader();
    await o.arrive();
    loader.destroy();
    o.cast();
    expect(o.second()).toBeGreaterThan(0);
  });
});

describe('the boot path stays small, and keeps its words', () => {
  const src = readFileSync('src/shell/boot.ts', 'utf8');
  it('no skip: no SKIP words, no press or key listener on the screen (owner, 2026-12-09: "No skip")', () => {
    expect(src).not.toContain('SKIP');
    expect(src).not.toContain("addEventListener('pointerdown'");
    expect(src).not.toContain("'keydown'");
    expect(src).toContain('<p class="boot-count micro" aria-hidden="true"></p>');
  });
  it('the picture, its figures and the card\'s pictures are fetched lazily, never imported up front', () => {
    expect(src).toMatch(/import\('\.\/loader\/stage'\)/);
    expect(src).not.toMatch(/^import[^\n]*loader\/(stage|engine|scene-[ac])/m);
    expect(src).not.toMatch(/^import[^\n]*cast\.json/m);
    // the inlined name is a palette picture, a few KB
    expect(readFileSync('src/shell/loader/name.ts', 'utf8').length).toBeLessThan(12000);
  });
  // (owner, 2026-12-23, of the log's lines and the READY under them: "Across all loading screens: Remove this too")
  it('no loading screen shows its log or its count; a screen reader still hears the log, and a failed load shows all', () => {
    const base = readFileSync('src/styles/base.css', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    const col = [...base.matchAll(/([^{}]*\.boot-(?:col|log|count)[^{}]*)\{([^}]*)\}/g)].map((m) => [m[1].trim(), m[2].trim()]);
    // both stand in the one column, and nothing else does until the load has failed
    expect(src).toContain('<div class="boot-col"><div class="boot-log" aria-live="polite"></div><p class="boot-count micro" aria-hidden="true"></p></div>');
    expect(col.filter(([, body]) => body.includes('clip-path'))).toEqual([['#boot:not(.error) .boot-col', 'clip-path: inset(50%);']]);
    // clipped, not switched off: either of these would silence the live region
    for (const [sel, body] of col) expect(body, sel).not.toMatch(/display: none|visibility: hidden/);
    // the error's class comes before its box is put in the column
    expect(src.indexOf("el.classList.add('error')")).toBeLessThan(src.indexOf('logEl.after(box)'));
  });
  it("the count can be read where a failed load shows it: .micro's own ink, never dimmed again (it stood at about 2:1)", () => {
    expect(readFileSync('src/styles/base.css', 'utf8')).toMatch(/\n\.boot-count \{ margin: 0; \}/);
  });
  it('the picture is canvas 2D: no WebGL, no ctx.filter, no three.js', () => {
    for (const f of ['engine', 'scene-a', 'scene-c', 'stage']) {
      const s = readFileSync(`src/shell/loader/${f}.ts`, 'utf8');
      expect(s, f).not.toMatch(/webgl|from 'three'|\.filter\s*=/i);
    }
  });
  it('the screen hangs on <html>, outside the body\'s zoom (the poster lock), so it never jumps in size', () => {
    expect(src).toContain('document.documentElement.append(el)');
  });
  it('the loader\'s cast is its own sheet: never the floor\'s', () => {
    const map = JSON.parse(readFileSync('src/shell/loader/cast.json', 'utf8'));
    expect(map.file).toBe('cast.png');
    expect(Object.keys(map.figures).sort()).toEqual(['flatbed', 'prism', 'rack', 'set-blue', 'set-eye', 'set-white', 'sheep', 'totem']);
    const floor = JSON.parse(readFileSync('src/lib/cast.json', 'utf8'));
    for (const k of Object.keys(map.figures)) if (k !== 'sheep') expect(floor.figures[k], k).toBeUndefined();
    // every figure moves in itself: more than one frame in every clip, and the card's place known
    for (const [k, f] of Object.entries(map.figures) as [string, { clips: Record<string, unknown[]>; card?: unknown }][]) {
      for (const [c, fr] of Object.entries(f.clips)) expect(fr.length, `${k}.${c}`).toBeGreaterThanOrEqual(12);
      expect(f.card, k).toBeTruthy();
    }
  });
});
