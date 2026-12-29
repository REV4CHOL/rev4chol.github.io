// @vitest-environment node
import { describe, expect, it, vi } from 'vitest';

vi.stubGlobal('navigator', { userAgent: 'node' });
const { TexturePool } = await import('pixi.js');
const { dropSpare } = await import('../src/works/spare');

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
});
