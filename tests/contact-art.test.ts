import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CROUCH, HOME, courierAt, runSteps, type Spot } from '../src/contact/courier';
import { mountContactArt } from '../src/contact/art';

const read = (f: string): string => readFileSync(f, 'utf8');
const FILES = ['src/contact/art.ts', 'src/contact/radar.ts', 'src/contact/courier.ts'];

afterEach(() => vi.unstubAllGlobals());

describe("CONTACT's pictures", () => {
  it('are nothing, and no error, on a page without their hosts', () => {
    vi.stubGlobal('document', { getElementById: () => null });
    expect(mountContactArt([{ key: 'freq', label: 'FREQ' }])).toBeNull();
  });
  it('hold the cast dim, and leave the loading screen its own hooks', () => {
    for (const f of FILES) {
      expect(read(f), f).not.toMatch(/lit:\s*true/);
      expect(read(f), f).not.toMatch(/setOnAsset|setPicT/);
      expect(read(f), f).not.toContain('prefers-reduced-motion');
    }
  });
  it('answer every call the page makes', () => {
    for (const call of ['hot(', 'ping(', 'dash(', 'resync(', 'destroy(']) expect(read('src/contact/art.ts')).toContain(call);
  });
  it('read no layout and measure nothing while they draw', () => {
    for (const f of ['src/contact/radar.ts', 'src/contact/courier.ts']) {
      const src = read(f).replace(/\r/g, ''), from = src.indexOf('const draw = '), body = src.slice(from, src.indexOf('\n  };', from));
      expect(from, f).toBeGreaterThan(0);
      expect(body, f).not.toMatch(/getBoundingClientRect|offset(Width|Height)|client(Width|Height)|\.map\(|\.filter\(|\bnew /);
    }
  });
  it("the sheet dresses the labels only: no media query, no host's id", () => {
    const css = read('src/styles/contact-art.css');
    expect(css).not.toContain('@media');
    expect(css).not.toMatch(/#c-|\.c-(radar|courier)/);
  });
});

describe("the courier's run", () => {
  const out: Spot = { phase: 'idle', x: 0, s: 0 };
  it('crouches, crosses the whole lane, comes back in from the left and waits where it stood', () => {
    for (const aw of [110, 215, 640, 960]) {
      const order: string[] = []; let x = HOME, far = 0;
      for (let s = 0; s < 120; s++) {
        const p = courierAt(s, HOME, aw, out);
        if (order[order.length - 1] !== p.phase) order.push(p.phase);
        else if (p.phase === 'run' || p.phase === 'back') expect(p.x).toBeGreaterThanOrEqual(x);
        x = p.x; far = Math.max(far, x);
      }
      expect(order).toEqual(['crouch', 'run', 'back', 'idle']);
      expect(far).toBeGreaterThanOrEqual(aw);
      expect(x).toBe(HOME);
    }
  });
  it('takes one and a half to four seconds, whatever the screen', () => {
    for (const aw of [110, 215, 960, 2000]) { const s = CROUCH + runSteps(HOME, aw); expect(s).toBeGreaterThanOrEqual(18); expect(s).toBeLessThanOrEqual(48); }
  });
  it('stands at home when it was never sent', () => {
    expect(courierAt(-1, HOME, 300, out)).toEqual({ phase: 'idle', x: HOME, s: 0 });
  });
});
