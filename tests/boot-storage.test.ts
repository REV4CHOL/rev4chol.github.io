import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// WITH SITE DATA BLOCKED (a browser's "block all cookies", some in-app browsers) the browser throws on sessionStorage
// itself. Until 2026-12-09 the tab's note `rvl-booted` set a later page's 250 ms, and a blocked store had to be read by
// the way in. Since the owner's "minimum 4 seconds" on "Every new page; Back stays quick", only the navigation type
// decides (boot-plan.ts bootMode): blocked storage changes nothing, and nothing is written.

const SITE = 'https://site.example';

/* ---------- a small stand-in for the page (the tests run in node), as in tests/loader.test.ts */
class FakeEl {
  children: FakeEl[] = []; style: Record<string, string> = {}; dataset: Record<string, string> = {}; hidden = false; id = ''; className = '';
  isConnected = true; html = ''; listeners: Record<string, (() => void)[]> = {};
  private q = new Map<string, FakeEl>();
  classList = { set: new Set<string>(), add: (c: string) => this.classList.set.add(c), remove: (c: string) => this.classList.set.delete(c), contains: (c: string) => this.classList.set.has(c), toggle: () => false };
  set innerHTML(v: string) { this.html = v; } get innerHTML() { return this.html; }
  querySelector(sel: string): FakeEl { let e = this.q.get(sel); if (!e) { e = new FakeEl(); this.q.set(sel, e); } return e; }
  append(...c: FakeEl[]) { this.children.push(...c); }
  after(c: FakeEl) { this.children.push(c); }
  remove() { this.isConnected = false; }
  addEventListener(type: string, f: () => void) { (this.listeners[type] ??= []).push(f); }
}

/** How this page was reached, as the browser tells it: the page it came from, and the navigation's type (null: the
 *  browser does not say). */
let reached: { referrer: string; nav: 'navigate' | 'reload' | 'back_forward' | null };
let win: { rvlBoot?: { min: number } };

const memory = () => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) }; };
const denied = (): never => { throw new DOMException('Access is denied for this document.', 'SecurityError'); };
/** What blocked site data does in the browser: reading the storage properties themselves throws. */
function blockSiteData(): void {
  for (const name of ['sessionStorage', 'localStorage']) {
    vi.stubGlobal(name, undefined); // (so that unstubAllGlobals puts the original back)
    Object.defineProperty(globalThis, name, { configurable: true, get: denied });
  }
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'performance', 'Date'] });
  reached = { referrer: '', nav: 'navigate' };
  // (the fake clock's performance answers no entries by itself)
  (performance as unknown as { getEntriesByType: (t: string) => unknown[] }).getEntriesByType = (t) => (t === 'navigation' && reached.nav ? [{ type: reached.nav }] : []);
  win = {};
  vi.stubGlobal('document', { documentElement: new FakeEl(), body: new FakeEl(), createElement: () => new FakeEl(), get referrer() { return reached.referrer; } });
  vi.stubGlobal('window', Object.assign(win, {
    innerWidth: 1920, innerHeight: 1080, devicePixelRatio: 1, matchMedia: () => ({ matches: true }),
    addEventListener: () => {}, removeEventListener: () => {}, setInterval: (f: () => void, ms: number) => setInterval(f, ms),
  }));
  vi.stubGlobal('location', { origin: SITE });
  vi.stubGlobal('requestAnimationFrame', (f: () => void) => setTimeout(f, 16));
  vi.stubGlobal('cancelAnimationFrame', (id: ReturnType<typeof setTimeout>) => clearTimeout(id));
});
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

const quick = (label: string) => ({ label, run: () => new Promise((r) => setTimeout(r, 20)) });
const neverStage = () => new Promise<never>(() => {});

/** One page: when its loader closed (ms of the fake clock), the least time it set itself, and any error. */
async function page(): Promise<{ at: number; min: number | undefined; error: unknown }> {
  const run = (await import('../src/shell/boot')).runBoot;
  const p = run([quick('LOAD SITE MANIFEST'), quick('MOUNT TYPEFACES')], neverStage);
  let done: { at: number; error: unknown } | null = null;
  const t0 = performance.now();
  p.then(() => { done = { at: performance.now() - t0, error: null }; }, (e: unknown) => { done = { at: performance.now() - t0, error: e }; });
  for (let t = 0; t < 12000 && !done; t += 10) await vi.advanceTimersByTimeAsync(10);
  const r: { at: number; error: unknown } = done ?? { at: Infinity, error: null };
  return { ...r, min: win.rvlBoot?.min };
}
const later = (r: { at: number; min: number | undefined; error: unknown }, why: string) => {
  expect(r.error, why).toBeNull();
  expect(r.min, why).toBe(250);
  expect(r.at, why).toBeGreaterThanOrEqual(250);
  expect(r.at, why).toBeLessThan(300);
};
const first = (r: { at: number; min: number | undefined; error: unknown }, why: string) => {
  expect(r.error, why).toBeNull();
  expect(r.min, why).toBe(4000);
  expect(r.at, why).toBeGreaterThanOrEqual(4000);
  expect(r.at, why).toBeLessThan(4100);
};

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
