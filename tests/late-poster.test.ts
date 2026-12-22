import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { inTime } from '../src/works/in-time';

// ONE STALLED POSTER KEPT THE WHOLE FLOOR BLACK (finding correctness-2, 2026-12-23): the floor waited for every poster
// of its chapter, with no limit, after the loading screen had closed.
afterEach(() => { vi.useRealTimers(); });

describe('a wait with an end', () => {
  it('brings what came in time', async () => {
    await expect(inTime(Promise.resolve('poster'), 2500)).resolves.toBe('poster');
  });

  it('gives up on what never answers, and the others keep theirs', async () => {
    vi.useFakeTimers();
    let late!: (v: string) => void;
    const slow = new Promise<string>((res) => { late = res; });
    const got = Promise.all([Promise.resolve('a'), slow].map((p) => inTime(p, 2500)));
    await vi.advanceTimersByTimeAsync(2500);
    await expect(got).resolves.toEqual(['a', null]);
    late('b');
    await expect(slow).resolves.toBe('b'); // (the load itself was never given up)
  });

  it('leaves no timer behind, and passes a failure on', async () => {
    vi.useFakeTimers();
    await inTime(Promise.resolve(1), 2500);
    await expect(inTime(Promise.reject(new Error('x')), 2500)).rejects.toThrow('x');
    expect(vi.getTimerCount()).toBe(0);
  });
});

describe('the floor stands without a late poster and takes it when it comes (pins)', () => {
  const world = readFileSync('src/works/world.ts', 'utf8');
  it('every load is raced, and a late one goes onto its pane', () => {
    expect(world).toContain('Promise.all(loads.map((l) => inTime(l, POSTER_WAIT)))');
    expect(world).toContain('if (!posters[i]) void loads[i].then((r) => w.takePoster(tile, r));');
    expect(world).not.toContain('Promise.all(projects.map((p) => loadPosterCanvas(p)))');
  });
  it('never onto a pane whose floor has gone; the picture it replaces is given back', () => {
    expect(world).toMatch(/takePoster\([^)]*\): void \{\s*if \(tile\.destroyed\)[\s\S]{0,260}?old\.destroy\(true\);/);
  });
});
