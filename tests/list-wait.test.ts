import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { within } from '../src/lib/list-wait';

// A STALLED MEDIA LIST MUST NOT KEEP THE PAGE EMPTY (the review's scan, 2026-12-23). The loading screen gives up on the
// list by 10 s, and the page then waited for the same request again with no limit: WORK and a film page stood black
// until the browser dropped it. WORK's own wait is run whole in tests/works-page.test.ts; a film page's entry builds on
// a real document, so its wiring is pinned here by its words and seen on a build.

describe('a wait with a limit', () => {
  beforeEach(() => { vi.useFakeTimers(); });
  afterEach(() => { vi.useRealTimers(); });

  it('ends with the work, and leaves no timer', async () => {
    let open!: () => void;
    let done = false;
    const w = within(new Promise<void>((r) => { open = r; }), 5000).then(() => { done = true; });
    await vi.advanceTimersByTimeAsync(4000);
    expect(done).toBe(false);
    open();
    await w;
    expect(vi.getTimerCount()).toBe(0);
  });

  it('ends at the limit where the work never does', async () => {
    let done = false;
    void within(new Promise<void>(() => undefined), 5000).then(() => { done = true; });
    await vi.advanceTimersByTimeAsync(4999);
    expect(done).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    expect(done).toBe(true);
  });

  it('with no time left, work already done still wins', async () => {
    const order: string[] = [];
    setTimeout(() => order.push('a timer'), 0);
    const w = within(Promise.resolve(), 0).then(() => order.push('the wait'));
    await w;
    await vi.advanceTimersByTimeAsync(0);
    expect(order).toEqual(['the wait', 'a timer']);
  });

  it('a failure is still a failure, and leaves no timer', async () => {
    await expect(within(Promise.reject(new Error('no')), 5000)).rejects.toThrow('no');
    expect(vi.getTimerCount()).toBe(0);
  });
});

describe('a film page', () => {
  const page = readFileSync('src/pages/project.ts', 'utf8').replace(/\r\n/g, '\n');
  it('asks for the list once, for the preload, the page, the stills and the thread', () => {
    expect(page.match(/loadLoopManifest\(\)/g)).toHaveLength(1);
    expect(page).toContain('listing ??= loadLoopManifest()');
  });
  it('opens without it at the loading screen\'s ceiling', () => {
    expect(page).toContain('await within(mediaList(), timeLeft());');
  });
  it('and its stills and its thread wait for it as long as it takes, so a late list is never thrown away', () => {
    expect(page).toMatch(/async function mountWall[\s\S]{0,700}\n  await mediaList\(\);[^\n]*\n  const urls = await resolveStills\(p\);/);
    expect(page).toContain('void mediaList().then(() =>\n      mountThread({');
  });
});
