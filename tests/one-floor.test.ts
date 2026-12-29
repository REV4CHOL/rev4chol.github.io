import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { oneFloor } from '../src/lib/one-floor';

const open: { name: string; sent: unknown[]; heard: boolean; closed: boolean }[] = [];
class Channel {
  log: (typeof open)[number];
  constructor(name: string) { open.push(this.log = { name, sent: [], heard: false, closed: false }); }
  postMessage(m: unknown) { this.log.sent.push(m); }
  set onmessage(_: unknown) { this.log.heard = true; }
  close() { this.log.closed = true; }
}
const page = () => {
  const on: Record<string, ((e: { persisted: boolean }) => void)[]> = {};
  vi.stubGlobal('window', { addEventListener: (n: string, f: (e: { persisted: boolean }) => void) => (on[n] ??= []).push(f) });
  return (n: string, persisted: boolean) => on[n]?.forEach((f) => f({ persisted }));
};
beforeEach(() => { open.length = 0; vi.stubGlobal('BroadcastChannel', Channel); vi.stubGlobal('PerformanceNavigationTiming', class { get notRestoredReasons() { return null; } }); });
afterEach(() => vi.unstubAllGlobals());

describe('one floor kept for Back, not one for every visit', () => {
  it('a page of WORK that opens asks those kept before it to go, and leaves no channel open while it is used', () => {
    page(); oneFloor();
    expect(open).toEqual([{ name: 'rvl-floor', sent: ['a floor opens'], heard: false, closed: true }]);
  });
  it('it can be asked itself only while it is kept, and listens once however often it is put away', () => {
    const fire = page(); oneFloor();
    fire('pagehide', false);
    expect(open).toHaveLength(1); // (a page that is not kept needs no channel)
    fire('pagehide', true); fire('pagehide', true);
    expect(open).toHaveLength(2);
    expect(open[1]).toMatchObject({ name: 'rvl-floor', heard: true, closed: false });
    fire('pageshow', true);
    expect(open[1].closed).toBe(true);
    fire('pagehide', true);
    expect(open).toHaveLength(3);
  });
  it("a browser without Chrome's rule is left alone: there a channel might stop the page being kept", () => {
    page(); vi.stubGlobal('PerformanceNavigationTiming', class {}); oneFloor();
    vi.stubGlobal('BroadcastChannel', undefined); oneFloor();
    expect(open).toEqual([]);
  });
  it('WORK calls it as its page starts', () => {
    expect(readFileSync('src/pages/works.ts', 'utf8')).toMatch(/^oneFloor\(\);$/m);
  });
});
