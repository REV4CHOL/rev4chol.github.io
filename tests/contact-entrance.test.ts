import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ENTRY_MS, TWIN_MS, stepIn } from '../src/contact/entrance';

// CONTACT'S ENTRANCES PLAY ONCE (the design's shared rule, 2026-12-23): a piece's `is-in` goes when its steps are over.

const piece = (...names: string[]) => {
  const has = new Set(names);
  const classList = { add: (n: string) => has.add(n), remove: (n: string) => has.delete(n) };
  return { has, el: { classList } as unknown as Element };
};

beforeEach(() => { vi.useFakeTimers(); vi.stubGlobal('window', { setTimeout }); });
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

describe("a piece's entry", () => {
  it('plays, then leaves no class behind for anything to play again', () => {
    const { has, el } = piece('is-wait');
    stepIn(el, ENTRY_MS);
    expect([...has]).toEqual(['is-in']);
    vi.advanceTimersByTime(ENTRY_MS);
    expect([...has]).toEqual([]);
  });

  const CSS = readFileSync('src/styles/contact.css', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  const TS = readFileSync('src/contact/mount.ts', 'utf8');
  const secs = (re: RegExp) => Number(re.exec(CSS)![1]) * 1000;

  it('has the time to finish: the class outlives the last step of each entry', () => {
    expect(ENTRY_MS).toBeGreaterThan(secs(/c-open ([\d.]+)s/));
    expect(ENTRY_MS).toBeGreaterThan(secs(/c-lock ([\d.]+)s/) + secs(/nth-child\(n \+ 4\) \{ animation-delay: ([\d.]+)s/));
    expect(TWIN_MS).toBeGreaterThan(secs(/c-twin-in ([\d.]+)s/));
  });

  it("the twin's step hangs on the same passing class, never on the words that stay", () => {
    const rules = CSS.split('}').filter((r) => r.includes('animation: c-twin-in'));
    expect(rules).toHaveLength(1);
    expect(rules[0]).toContain('.c-freq.is-in[data-text]::before');
    expect(TS).toContain('stepIn(freq, TWIN_MS)');
    expect(TS).not.toContain("'is-in'");
  });
});
