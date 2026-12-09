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
