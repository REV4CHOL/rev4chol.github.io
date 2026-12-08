import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// WITH SITE DATA BLOCKED (a browser's "block all cookies", some in-app browsers) the browser throws on sessionStorage
// itself, so the tab's note `rvl-booted` could never be read and EVERY page of the visit stood the first page's 4 s
// (the review's headless sweep, 2026-12-08: from the second page on `rvlBoot.min` read 4000 where a normal tab reads
// 250). The loader's rule is 4 s on the first page of a visit, 250 ms on a later page, and a reload in the same tab is
// a later page. Where the note cannot be read, the way the page was reached decides now; where it can, nothing changed.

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

describe('site data blocked: the way the page was reached decides', () => {
  it('a page reached from another page of the site is a later page: 250 ms', async () => {
    blockSiteData();
    reached = { referrer: `${SITE}/works.html?ch=machine`, nav: 'navigate' };
    later(await page(), 'from WORK');
  });
  it('a reload in the same tab is a later page, and so is a Back or a Forward', async () => {
    blockSiteData();
    reached = { referrer: '', nav: 'reload' };
    later(await page(), 'reload');
    reached = { referrer: 'https://elsewhere.example/', nav: 'back_forward' };
    later(await page(), 'back / forward');
  });
  it('a page opened from another site, or typed in, is the first page of a visit: 4 s', async () => {
    blockSiteData();
    reached = { referrer: 'https://elsewhere.example/a-post', nav: 'navigate' };
    first(await page(), 'from elsewhere');
    reached = { referrer: '', nav: 'navigate' };
    first(await page(), 'typed in');
    reached = { referrer: 'https://site.example.elsewhere.example/', nav: 'navigate' };
    first(await page(), 'a look-alike host');
  });
  it('a browser that does not say how the page was reached: the page it came from decides alone', async () => {
    blockSiteData();
    reached = { referrer: `${SITE}/`, nav: null };
    later(await page(), 'from the homepage');
    reached = { referrer: '', nav: null };
    first(await page(), 'no referrer');
  });
  it('a visit through the site, page after page (the sweep\'s walk): 4 s once, then 250 ms on every page', async () => {
    blockSiteData();
    reached = { referrer: 'https://elsewhere.example/', nav: 'navigate' };
    first(await page(), 'the way in');
    for (const from of ['/', '/works.html', '/project.html?p=katara', '/about.html', '/story.html']) {
      reached = { referrer: `${SITE}${from}`, nav: 'navigate' };
      later(await page(), `from ${from}`);
    }
  });
});

describe('site data readable: the tab\'s note decides, as before', () => {
  beforeEach(() => { vi.stubGlobal('sessionStorage', memory()); vi.stubGlobal('localStorage', memory()); });
  it('no note: the first page, even when reached from a page of the site (a new tab opened from a link)', async () => {
    reached = { referrer: `${SITE}/works.html`, nav: 'navigate' };
    first(await page(), 'from WORK, no note');
  });
  it('a store with no note on a reload (the first page\'s loader never closed) stays the first page', async () => {
    reached = { referrer: '', nav: 'reload' };
    first(await page(), 'reload, no note');
  });
  it('the note: a later page, even when opened from another site', async () => {
    sessionStorage.setItem('rvl-booted', '1');
    reached = { referrer: 'https://elsewhere.example/', nav: 'navigate' };
    later(await page(), 'noted');
  });
  it('the first page writes the note; the next page reads it', async () => {
    reached = { referrer: '', nav: 'navigate' };
    first(await page(), 'first');
    expect(sessionStorage.getItem('rvl-booted')).toBe('1');
    later(await page(), 'next');
  });
});
