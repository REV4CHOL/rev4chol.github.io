import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { endPage, onPageEnd, pageSignal } from '../src/lib/page-end';
import { DRAG, FIRST, LAST, STILL, blockSize, moshPlan, pace, reach } from '../src/about/film/mosh';
import { QUICK_KEY, bootMode, leaveQuickNote, takeQuickNote } from '../src/shell/boot-plan';

// THE WAY OUT OF ABOUT'S FILM (owner, 2026-12-30: "When inside the black hole, everything datamosh into the Contact page.
// This is a seamless transition to the contact page via About, so no loading screen. / The loading screen would still play
// though, if Contact is accessed through pressing it directly on top right instead"): the plan the graphics card is handed,
// and what the browser's history finds afterwards. The picture itself is checked in a browser.
const read = (f: string) => readFileSync(f, 'utf8').replace(/\r\n/g, '\n');
const SIZES: [number, number][] = [[1920, 1080], [1366, 768], [2560, 1440], [1181, 791]];

afterEach(() => { vi.unstubAllGlobals(); vi.resetModules(); });

describe("the blocks' plan", () => {
  it('covers the whole picture, a size of block for its height', () => {
    expect(blockSize(1080)).toBe(16);
    for (const [w, h] of SIZES) {
      const b = blockSize(h), p = moshPlan(w, h, b);
      expect(p.bw * b).toBeGreaterThanOrEqual(w);
      expect(p.bh * b).toBeGreaterThanOrEqual(h);
      expect(p.blocks).toHaveLength(p.bw * p.bh * 4);
      expect(p.blocks.every(Number.isFinite)).toBe(true);
    }
  });

  it('every block is refreshed, dragged on, and at rest before the end', () => {
    for (const [w, h] of SIZES) {
      const { blocks } = moshPlan(w, h, blockSize(h));
      for (let i = 2; i < blocks.length; i += 4) {
        expect(blocks[i]).toBeGreaterThanOrEqual(FIRST - 1e-6);
        expect(blocks[i]).toBeLessThanOrEqual(LAST + 1e-6);
      }
    }
    expect(FIRST).toBeGreaterThan(0); // (the first picture seen is the film's own, whole)
    expect(LAST + DRAG).toBeLessThan(1);
  });

  it('is the same for the same seed and another for another: nothing in it is left to chance', () => {
    expect([...moshPlan(960, 540, 16).blocks]).toEqual([...moshPlan(960, 540, 16).blocks]);
    expect([...moshPlan(960, 540, 16, 1).blocks]).not.toEqual([...moshPlan(960, 540, 16, 2).blocks]);
    expect(read('src/about/film/mosh.ts')).not.toContain('Math.random');
  });

  it('comes in by whole clusters first and by odd blocks last', () => {
    const { bw, bh, blocks } = moshPlan(1920, 1080, 16), at = (x: number, y: number) => blocks[(y * bw + x) * 4 + 2];
    /** of the blocks refreshed in a span, the share whose four neighbours are refreshed at nearly the same time */
    const together = (from: number, to: number): number => {
      let n = 0, sum = 0;
      for (let y = 1; y < bh - 1; y++) for (let x = 1; x < bw - 1; x++) {
        const t = at(x, y);
        if (t < from || t >= to) continue;
        n++;
        sum += [at(x - 1, y), at(x + 1, y), at(x, y - 1), at(x, y + 1)].filter((u) => Math.abs(u - t) < 0.09).length / 4;
      }
      expect(n, `${from} to ${to}`).toBeGreaterThan(50);
      return sum / n;
    };
    const span = LAST - FIRST, early = together(FIRST, FIRST + span * 0.5), late = together(FIRST + span * 0.86, LAST + 0.01);
    expect(early).toBeGreaterThan(0.6);
    expect(late).toBeLessThan(early * 0.75);
  });

  it('pulls whole patches as one, outward from the middle', () => {
    const { bw, bh, blocks } = moshPlan(1920, 1080, 16);
    let out = 0, alike = 0, n = 0;
    for (let y = 0; y < bh; y++) for (let x = 0; x < bw - 1; x++) {
      const i = (y * bw + x) * 4, vx = blocks[i], vy = blocks[i + 1];
      if (vx * ((x + 0.5) * 16 - 960) + vy * ((y + 0.5) * 16 - 1080 * 0.47) > 0) out++;
      if (Math.hypot(blocks[i + 4] - vx, blocks[i + 5] - vy) < 0.25 * Math.hypot(vx, vy)) alike++;
      n++;
    }
    expect(out / n).toBe(1);
    expect(alike / n).toBeGreaterThan(0.5);
  });
});

describe('the movement', () => {
  it('starts at full speed and dies away to nothing, never turning back', () => {
    expect(pace(0)).toBe(1);
    let was = 1;
    for (let t = 0.01; t <= 1.001; t += 0.01) { const v = pace(t); expect(v).toBeLessThanOrEqual(was); expect(v).toBeGreaterThanOrEqual(0); was = v; }
    for (const t of [STILL, 0.97, 1, 2]) expect(pace(t)).toBe(0);
  });

  it('the way gone is that speed summed: at 0 none, from STILL on no more', () => {
    expect(reach(0)).toBe(0);
    expect(reach(1)).toBe(reach(STILL));
    let sum = 0;
    const k = reach(STILL) / 0.5 / STILL, N = 4000;
    for (let i = 0; i < N; i++) sum += (pace(((i + 0.5) / N) * STILL) * STILL) / N;
    expect(sum * k).toBeCloseTo(reach(STILL), 2);
    expect(reach(0.3)).toBeGreaterThan(reach(STILL) * 0.5); // (most of it early, while the old picture is there to drag)
  });
});

describe('the one-time quick note', () => {
  const memory = () => { const m = new Map<string, string>(); return { m, getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) }; };

  it('makes the next load of its page as quick as Back, and only that one', () => {
    const s = memory();
    leaveQuickNote(() => s, '/about.html');
    expect(takeQuickNote(() => s, '/about.html')).toBe(true);
    expect(takeQuickNote(() => s, '/about.html')).toBe(false);
    expect(bootMode('navigate', false, true).min).toBe(250);
  });

  it('is for the page it names: another page clears it and takes the whole screen', () => {
    const s = memory();
    leaveQuickNote(() => s, '/about.html');
    expect(takeQuickNote(() => s, '/works.html')).toBe(false);
    expect(s.m.has(QUICK_KEY)).toBe(false);
    expect(takeQuickNote(() => s, '/about.html')).toBe(false);
  });

  it('a browser that keeps nothing takes the whole screen, without an error', () => {
    const denied = (): never => { throw new Error('denied'); };
    expect(() => leaveQuickNote(denied, '/about.html')).not.toThrow();
    expect(takeQuickNote(denied, '/about.html')).toBe(false);
  });
});

describe('the address and the page on show', () => {
  async function arm(path: string) {
    const s = new Map<string, string>(), gone: string[] = [], heard: (() => void)[] = [];
    const location = { pathname: path, search: '', replace: (u: string) => void gone.push(u) };
    vi.stubGlobal('location', location);
    vi.stubGlobal('sessionStorage', { getItem: (k: string) => s.get(k) ?? null, setItem: (k: string, v: string) => void s.set(k, v), removeItem: (k: string) => void s.delete(k) });
    vi.stubGlobal('window', { addEventListener: (type: string, f: () => void) => { if (type === 'popstate') heard.push(f); } });
    const m = await import('../src/shell/address');
    m.guardAddress();
    return { s, gone, m, pop: (to: string) => { location.pathname = to; for (const f of heard) f(); } };
  }

  it('Back from the CONTACT the film ended in loads ABOUT, quickly, at its last stop', async () => {
    const p = await arm('/about.html');
    p.m.showPage('/contact.html');
    p.pop('/about.html');
    expect(p.gone).toEqual(['/about.html']);
    expect(p.s.get(QUICK_KEY)).toBe('/about.html');
    expect(p.s.get(p.m.FILM_AT_KEY)).toBe('9');
  });

  it('Forward again, or Back over a reloaded CONTACT, loads the page the address names', async () => {
    const p = await arm('/about.html');
    p.pop('/contact.html');
    expect(p.gone).toEqual(['/contact.html']);
    expect(p.s.has(p.m.FILM_AT_KEY)).toBe(false);
  });

  it("a page's own steps in the history load nothing (WORK's views; its three addresses are one page)", async () => {
    const p = await arm('/');
    p.pop('/works.html');
    p.pop('/');
    expect(p.gone).toEqual([]);
    expect(p.s.size).toBe(0);
  });
});

describe('a page let go in the same document', () => {
  it('hears nothing more and undoes itself once; what the next page arms stands', () => {
    const on = new EventTarget(), heard: string[] = [];
    on.addEventListener('scroll', () => heard.push('old'), { signal: pageSignal() });
    onPageEnd(() => { heard.push('undone'); on.addEventListener('scroll', () => heard.push('new'), { signal: pageSignal() }); });
    on.dispatchEvent(new Event('scroll'));
    endPage();
    on.dispatchEvent(new Event('scroll'));
    endPage();
    on.dispatchEvent(new Event('scroll'));
    expect(heard).toEqual(['old', 'undone', 'new']);
  });

  it('every listener of the shared helpers leaves with it', () => {
    /** the whole call that opens at `at`, its own brackets matched */
    const call = (src: string, at: number): string => {
      let depth = 0;
      for (let i = src.indexOf('(', at); i < src.length; i++) {
        if (src[i] === '(') depth++;
        else if (src[i] === ')' && --depth === 0) return src.slice(at, i + 1);
      }
      return src.slice(at);
    };
    for (const [f, n] of [['swipe-nav', 13], ['poster-lock', 3], ['keep-place', 3]] as const) {
      const src = read(`src/lib/${f}.ts`), calls = [...src.matchAll(/\b(?:window|document)\.addEventListener\(/g)].map((m) => call(src, m.index));
      expect(calls.length, f).toBeGreaterThanOrEqual(n);
      // (the visitor's first move over a place being put back: taken off by its own end, keep-place.ts)
      for (const c of calls) expect(c.includes('signal') || c.includes('giveWay'), `${f}: ${c.slice(0, 90)}`).toBe(true);
    }
  });
});

describe('CONTACT opened by its own address', () => {
  it('still starts through the whole loading screen, and leaves no note', () => {
    const page = read('src/pages/contact.ts');
    expect(page).toContain("startPage('contact', ({ site }) => { mountContact(site); });");
    expect(page).not.toContain('settled');
    expect(read('contact.html')).toContain('<script type="module" src="/src/pages/contact.ts"></script>');
    expect(bootMode('navigate', false, false)).toMatchObject({ min: 4000, full: true });
    expect(bootMode('reload', false, false)).toMatchObject({ min: 4000, full: true });
    expect(read('src/contact/mount.ts')).not.toMatch(/QuickNote|sessionStorage/);
  });
});
