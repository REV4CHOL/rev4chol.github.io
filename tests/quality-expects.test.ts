/** What is made ready under the loading screen has to know the machine before the page has started its measuring (`expects`, lib/quality.ts; ABOUT's sounds, owner, 2026-12-31). */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { newGovernor, saveState, type KeyStore, type Tier } from '../src/lib/quality';

const store = (): KeyStore => { const m = new Map<string, string>(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v), removeItem: (k) => void m.delete(k) }; };
let contexts = 0;
async function machine(o: { search?: string; coarse?: boolean; memory?: number; threads?: number; kept?: Tier; gpu?: string } = {}) {
  vi.resetModules(); contexts = 0;
  const session = store(), local = store(), classes = new Set<string>();
  if (o.kept !== undefined) saveState(session, local, newGovernor(o.kept, 2, 0), Date.now());
  vi.stubGlobal('window', { matchMedia: () => ({ matches: o.coarse ?? false }), setTimeout, addEventListener() {} });
  vi.stubGlobal('location', { search: o.search ?? '' }); vi.stubGlobal('screen', { width: 1920, height: 1080 });
  vi.stubGlobal('navigator', { hardwareConcurrency: o.threads ?? 16, deviceMemory: o.memory ?? 32, maxTouchPoints: 0 });
  vi.stubGlobal('sessionStorage', session); vi.stubGlobal('localStorage', local); vi.stubGlobal('requestAnimationFrame', () => 0);
  const gl = { getExtension: () => ({ UNMASKED_RENDERER_WEBGL: 1, loseContext() {} }), getParameter: () => o.gpu ?? 'NVIDIA GeForce RTX 5080' };
  vi.stubGlobal('document', { hidden: false, addEventListener() {}, createElement: () => ({ getContext: () => { contexts++; return gl; } }), documentElement: { classList: { add: (c: string) => classes.add(c), remove: (c: string) => classes.delete(c) } } });
  return { q: (await import('../src/lib/quality')).quality, classes, session, local };
}
afterEach(() => { vi.unstubAllGlobals(); });

describe('expects(): the level the page will open at, asked before start()', () => {
  it.each([
    ['a strong PC', {}, 2],
    ['a machine with software graphics', { gpu: 'Google SwiftShader' }, 0],
    ['a phone', { coarse: true, threads: 4 }, 1],
    ['a visit that had gone down to the lowest', { kept: 0 as Tier }, 0],
    ['pinned by the address', { search: '?gfx=lite' }, 0],
    ['pinned over what was kept', { search: '?gfx=full', kept: 0 as Tier }, 2],
  ])('%s', async (_, o, tier) => {
    const { q, classes } = await machine(o);
    expect(q.expects()).toBe(tier);
    // nothing is begun by asking: whoever asks for the tier itself is told what it was told before, and the page has no class yet
    expect(q.tier()).toBe(2); expect(classes.size).toBe(0);
    q.start({ govern: false });
    expect(q.tier()).toBe(tier);
    expect(q.expects()).toBe(tier);
    // (the graphics chip is asked its name once, not twice)
    expect(contexts).toBe(1);
  });

  it('a level pinned by the address is that page\'s alone: nothing of it is kept for the visit or the day', async () => {
    const pinned = await machine({ search: '?gfx=lite' });
    pinned.q.start({ govern: false });
    expect(pinned.q.tier()).toBe(0);
    expect([pinned.session, pinned.local].map((s) => s.getItem('rvl-gfx-session-2') ?? s.getItem('rvl-gfx'))).toEqual([null, null]);
    const plain = await machine();
    plain.q.start({ govern: false });
    expect(JSON.parse(plain.local.getItem('rvl-gfx')!).tier).toBe(2);
  });
});
