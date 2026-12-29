import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { breath, inTurn, TURN_MS } from '../src/lib/turns';

let frames: (() => void)[] = [], now = 0;
const frame = async (): Promise<void> => { const due = frames; frames = []; due.forEach((f) => f()); await Promise.resolve(); await Promise.resolve(); };
beforeEach(() => {
  frames = []; now = 0;
  vi.stubGlobal('requestAnimationFrame', (f: () => void) => { frames.push(f); return 1; });
  vi.spyOn(performance, 'now').mockImplementation(() => now);
});
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); vi.useRealTimers(); });

describe('long work in turns (src/lib/turns.ts)', () => {
  it('a job that fills a frame leaves the rest to the next ones, in order', async () => {
    const done: number[] = [];
    const all = Promise.all([1, 2, 3].map((n) => inTurn(() => { now += TURN_MS + 1; done.push(n); return n; })));
    expect(done).toEqual([]);
    await frame(); expect(done).toEqual([1]);
    await frame(); expect(done).toEqual([1, 2]);
    await frame(); expect(await all).toEqual([1, 2, 3]);
  });
  it('short jobs share a frame', async () => {
    const all = Promise.all([1, 2, 3, 4].map((n) => inTurn(() => { now += 1; return n; })));
    await frame();
    expect(await all).toEqual([1, 2, 3, 4]);
  });
  it('a job that throws throws for its own caller, and the next is done', async () => {
    const bad = inTurn(() => { throw new Error('no'); }), good = inTurn(() => 'yes');
    const seen = expect(bad).rejects.toThrow('no');
    await frame();
    await seen;
    expect(await good).toBe('yes');
  });
  it('a page that draws no frames still goes on', async () => {
    vi.useFakeTimers();
    vi.stubGlobal('requestAnimationFrame', () => 1);
    let over = false;
    void breath().then(() => { over = true; });
    await vi.advanceTimersByTimeAsync(200);
    expect(over).toBe(true);
  });
});
