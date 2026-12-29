// @vitest-environment node
import { describe, expect, it, vi } from 'vitest';

vi.stubGlobal('navigator', { userAgent: 'node' });
const { FilterSystem, Texture, TexturePool } = await import('pixi.js');
const { dropSpare, dropSpareSoon, minds } = await import('../src/works/spare');

describe('the buffers Pixi keeps for later (src/works/spare.ts)', () => {
  it('gives back the idle ones and leaves the ones on loan', () => {
    const idle = TexturePool.getOptimalTexture(300, 200, 1, false), lent = TexturePool.getOptimalTexture(300, 200, 1, false);
    TexturePool.returnTexture(idle);
    expect(dropSpare()).toBe(1);
    expect(idle.destroyed).toBe(true);
    expect(lent.destroyed).toBe(false);
    expect(() => TexturePool.returnTexture(lent)).not.toThrow(); // (after TexturePool.clear() this throws)
    expect(dropSpare()).toBe(1);
    expect(dropSpare()).toBe(0);
  });

  // (untold, Pixi's own filters warned of a picture destroyed under a shader, and a filter inside another's threw on the
  // buffer it had used last: Pixi's _findFilterResolution)
  it("Pixi's filters have forgotten them first, by the fields the Pixi installed keeps them in", () => {
    const said = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const system = new FilterSystem({} as never), s = system as unknown as {
      _pushFilterData(): { inputTexture: unknown; backTexture: unknown; filters: unknown; container: unknown };
      _globalFilterBindGroup: { setResource(r: unknown, i: number): void; getResource(i: number): unknown };
    };
    const one = TexturePool.getOptimalTexture(300, 200, 1, false), two = TexturePool.getOptimalTexture(300, 200, 1, false);
    const last = s._pushFilterData(), held = s._globalFilterBindGroup;
    expect(last.inputTexture).toBeNull(); // (as one that has never been used)
    Object.assign(last, { inputTexture: one, backTexture: two, filters: [1], container: {} });
    held.setResource(one.source, 1);
    held.setResource(one.source.style, 2);
    held.setResource(two.source, 3);
    TexturePool.returnTexture(one);
    TexturePool.returnTexture(two);
    minds(system);
    expect(dropSpare()).toBe(2);
    expect([last.inputTexture, last.backTexture, last.filters, last.container]).toEqual([null, null, null, null]);
    expect([held.getResource(1), held.getResource(2), held.getResource(3)]).toEqual([Texture.EMPTY.source, Texture.EMPTY.source.style, Texture.EMPTY.source]);
    expect(said).not.toHaveBeenCalled();
    minds(null);
    said.mockRestore();
  });

  // (where the browser gives no WebGL, Pixi draws on a plain canvas: its filters hold no such group, and the throw stopped the
  // floor's ticker for good)
  it("Pixi's canvas renderer has nothing to forget: the idle buffers go all the same", async () => {
    const { CanvasFilterSystem } = await import('pixi.js');
    const idle = TexturePool.getOptimalTexture(300, 200, 1, false);
    TexturePool.returnTexture(idle);
    minds(new CanvasFilterSystem({} as never) as never);
    expect(dropSpare()).toBe(1);
    minds(null);
  });

  it('a buffer in use at every frame is left where it lies when only the idle ones are asked for', () => {
    const busy = TexturePool.getOptimalTexture(300, 200, 1, false), idle = TexturePool.getOptimalTexture(300, 200, 1, false);
    busy.source._gcLastUsed = performance.now();
    idle.source._gcLastUsed = performance.now() - 500;
    TexturePool.returnTexture(busy);
    TexturePool.returnTexture(idle);
    expect(dropSpare(200)).toBe(1);
    expect([busy.destroyed, idle.destroyed]).toEqual([false, true]);
    expect(TexturePool.getOptimalTexture(300, 200, 1, false)).toBe(busy);
    TexturePool.returnTexture(busy);
    expect(dropSpare()).toBe(1);
  });

  it('the end of an effect gives back what it drew into a moment later, once however many end together', () => {
    vi.useFakeTimers();
    const t = TexturePool.getOptimalTexture(300, 200, 1, false);
    TexturePool.returnTexture(t);
    dropSpareSoon();
    vi.advanceTimersByTime(300);
    dropSpareSoon();
    vi.advanceTimersByTime(300);
    expect(t.destroyed).toBe(false);
    vi.advanceTimersByTime(200);
    expect(t.destroyed).toBe(true);
    expect(vi.getTimerCount()).toBe(0);
    vi.useRealTimers();
  });
});
