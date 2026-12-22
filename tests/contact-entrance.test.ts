import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// CONTACT'S ENTRANCES PLAY ONCE (the design's shared rule, 2026-12-23). A piece kept its `is-in` for good, and its
// animation asks for MOTION ON: so MOTION OFF and then ON typed the callouts, opened the radar and flicked the pills
// in all over again.
const calm = vi.hoisted(() => ({ on: false }));
vi.mock('../src/lib/env', () => ({ reducedMotion: () => calm.on }));
import { ENTRY_MS, TWIN_MS, stepIn } from '../src/contact/entrance';

const piece = (...names: string[]) => {
  const has = new Set(names);
  const classList = { add: (n: string) => has.add(n), remove: (n: string) => has.delete(n) };
  return { has, el: { classList } as unknown as Element };
};

beforeEach(() => { vi.useFakeTimers(); vi.stubGlobal('window', { setTimeout }); });
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

describe("a piece's entry", () => {
  it('plays with MOTION ON, then leaves no class behind for a later MOTION ON to play again', () => {
    calm.on = false;
    const { has, el } = piece('is-wait');
    stepIn(el, ENTRY_MS);
    expect([...has]).toEqual(['is-in']);
    vi.advanceTimersByTime(ENTRY_MS);
    expect([...has]).toEqual([]);
  });

  it('with MOTION OFF the piece simply stands: it neither waits nor steps in when MOTION comes on', () => {
    calm.on = true;
    const { has, el } = piece('is-wait');
    stepIn(el, ENTRY_MS);
    expect([...has]).toEqual([]);
    calm.on = false;
    vi.runAllTimers();
    expect([...has]).toEqual([]);
  });

  const CSS = readFileSync('src/styles/contact.css', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  const TS = readFileSync('src/pages/contact.ts', 'utf8');
  const secs = (re: RegExp) => Number(re.exec(CSS)![1]) * 1000;

  it('has the time to finish: the class outlives the last step of each entry', () => {
    const lastCallout = 2 * 90 * 2; // (three callouts, 90 ms apart, the sheet doubles it)
    expect(TS).toContain('--d:${i * 90}ms');
    expect(ENTRY_MS).toBeGreaterThan(lastCallout + secs(/c-type ([\d.]+)s/) + secs(/\* 2 \+ ([\d.]+)s\)/));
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
