import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// THE SELF-HEAL BELONGS TO THE BOOT (the review of 2026-12-09). Vite announces every failed dynamic import as a
// cancelable `vite:preloadError` on the window, before the caller's own catch runs, and shell/page.ts answered every
// one with a reload: its only guard, `rvl-heal` in sessionStorage, is cleared as soon as the page's main resolves. So a
// lazy chunk failing after the boot (THE LIST's city and machines, `?stats=1`, STORY's LOAD THE LIVE CITY ANYWAY)
// reloaded the page under the visitor, and again at every load while the failure lasted. What holds now:
// - a failure during the boot heals once per break, as before, and a load that met one never clears the flag;
// - after the boot, the import's own catch carries on; one late reload per tab (a key a good boot never clears) still
//   cures a tab left open across a publish, and never into the browser's offline page.
// The real shell/page.ts, on a window that is a real EventTarget; the loading screen, the shell and the music are
// stand-ins (the loading screen resolves at once).

vi.mock('../src/shell/boot', () => ({ runBoot: () => Promise.resolve() }));
vi.mock('../src/shell/shell', () => ({ mountShell: () => ({ hud: {} }) }));
vi.mock('../src/shell/hud', () => ({}));
vi.mock('../src/lib/page-zoom', () => ({ armPageZoom: () => undefined })); // (every page arms it first: tests/page-zoom.test.ts)
vi.mock('../src/lib/music', () => ({ music: { init: () => undefined, save: () => undefined, restored: () => undefined } }));
vi.mock('../src/lib/content', () => ({ loadSite: () => Promise.resolve({ nav: [] }) }));

/** The tab's sessionStorage: it outlives every reload. */
const tabStore = () => {
  const m = new Map<string, string>();
  return { m, getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) };
};
let session: ReturnType<typeof tabStore>, reloads = 0, online = true, win: EventTarget;

/** One load of a page: a fresh module (as a reload gives) in the same tab. Its main may fail a chunk on its way. */
async function load(main: () => Promise<void> = async () => {}): Promise<void> {
  vi.resetModules();
  win = new EventTarget();
  vi.stubGlobal('window', win);
  vi.stubGlobal('navigator', { onLine: online });
  vi.stubGlobal('location', { reload: () => { reloads++; } });
  vi.stubGlobal('sessionStorage', session);
  vi.stubGlobal('document', { fonts: { load: () => Promise.resolve() } });
  const { startPage } = await import('../src/shell/page');
  startPage('work', main);
  for (let i = 0; i < 20; i++) await new Promise((r) => setTimeout(r, 0)); // (the boot and main settle)
}

/** Vite's helper failing a dynamic import: the announcement on the window. It answers whether the failure goes on to
 *  the caller's own catch (Vite rethrows it there unless a listener prevented the announcement). */
async function chunkFails(): Promise<boolean> {
  const e = Object.assign(new Event('vite:preloadError', { cancelable: true }), { payload: new TypeError('Failed to fetch dynamically imported module') });
  win.dispatchEvent(e);
  return !e.defaultPrevented;
}

beforeEach(() => { session = tabStore(); reloads = 0; online = true; });
afterEach(() => { vi.unstubAllGlobals(); });

describe('a lazy chunk that fails after the boot', () => {
  it('reloads the tab once (a tab left open across a publish), never again while the failure lasts', async () => {
    for (let n = 1; n <= 4; n++) {
      await load();
      expect(await chunkFails()).toBe(true); // (the import's own catch runs: the list stands without its machines)
    }
    expect(reloads).toBe(1);
  });

  it('never reloads into the browser\'s offline page, and keeps its one reload for when the line is back', async () => {
    online = false;
    await load();
    await chunkFails();
    expect(reloads).toBe(0);
    online = true;
    await load();
    await chunkFails();
    expect(reloads).toBe(1);
  });

  it('keeps its one reload per tab through good boots: they clear only the boot\'s own flag', async () => {
    await load();
    await chunkFails();
    expect(session.getItem('rvl-heal-late')).toBe('1');
    await load();
    await load();
    expect(session.getItem('rvl-heal-late')).toBe('1');
    await chunkFails();
    expect(reloads).toBe(1);
  });
});

describe('a failure during the boot (a stale deploy, the homepage\'s hero, STORY\'s city on load)', () => {
  it('heals once per break, as before', async () => {
    const broken = async () => { throw new TypeError('Failed to fetch dynamically imported module: /assets/hero-x.js'); };
    await load(broken);
    expect(reloads).toBe(1);
    await load(broken);
    expect(reloads).toBe(1); // (the flag stops a second)
    await load();
    expect(session.getItem('rvl-heal')).toBeNull(); // (a good boot: the next break heals again)
    await load(broken);
    expect(reloads).toBe(2);
  });

  it('heals once, not at every load, when the chunk fails while main still runs and main then carries on', async () => {
    for (let n = 1; n <= 4; n++) await load(async () => { await chunkFails(); }); // (?stats=1's panel, fired as the shell mounts)
    expect(reloads).toBe(1);
  });

  it("STORY's city chunk failing on load (announced, then main passes the failure on): one reload, then the still stays", async () => {
    for (let n = 1; n <= 4; n++) await load(async () => { await chunkFails(); throw new TypeError('Failed to fetch dynamically imported module: /assets/city3d-x.js'); });
    expect(reloads).toBe(1);
    expect(session.getItem('rvl-heal')).toBe('1');
  });

  it('heals even offline, as before (only the late reload waits for the line)', async () => {
    online = false;
    await load(async () => { throw new TypeError('boot'); });
    expect(reloads).toBe(1);
  });
});
