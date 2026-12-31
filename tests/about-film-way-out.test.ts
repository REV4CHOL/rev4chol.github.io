import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { endPage, onPageEnd, pageSignal } from '../src/lib/page-end';
import { AIR, EACH, FADE, LANDS, LAST_LOOK, LENS, LIFTS, MIX, RESTS, SECS, STANDS, STILL, TEARS, blockSize, depthAt, dotSize, moshPlan, moshSteps, openOrder, pace, reach, standsAt } from '../src/about/film/mosh-plan';
import { FALL, FLIGHT } from '../src/about/film/story';
import { QUICK_KEY, bootMode, leaveQuickNote, takeQuickNote } from '../src/shell/boot-plan';

// THE WAY OUT OF ABOUT'S FILM (owner, 2026-12-30: "When inside the black hole, everything datamosh into the Contact page.
// This is a seamless transition to the contact page via About, so no loading screen. / The loading screen would still play
// though, if Contact is accessed through pressing it directly on top right instead"): the plan the graphics card is handed,
// and what the browser's history finds afterwards. The picture itself is checked in a browser.
const read = (f: string) => readFileSync(f, 'utf8').replace(/\r\n/g, '\n');
const SIZES: [number, number][] = [[1920, 1080], [1366, 768], [2560, 1440], [1181, 791]];

afterEach(() => { vi.unstubAllGlobals(); vi.resetModules(); });

/** every size of window with every machine's number of splats (mosh-draw.ts) */
const PLANS = [6000, 12000, 22000].flatMap((n) => SIZES.map(([w, h]) => ({ name: `${n} on ${w}x${h}`, w, h, p: moshPlan(w, h, n) })));
const splat = (p: { plan: Float32Array }, i: number) => { const [sx, sy, ex, ey, leaves, lands, radius, half, turn, deep, near, own] = p.plan.subarray(i * EACH, (i + 1) * EACH); return { sx, sy, ex, ey, leaves, lands, radius, half, turn, deep, near, own }; };

// (owner, 2026-12-31: "The transition from ABOUT TO Contact should be more of a combination between glitching, datamosh, gaussian splat and pixelated.")
describe("the break-through's plan", () => {
  it('its four parts come in their order and each begins before the one before it is over', () => {
    expect(0).toBeLessThan(LIFTS[0] - FADE); // (the first picture seen is the film's own, whole)
    expect(LIFTS[0]).toBeLessThan(TEARS); expect(TEARS).toBeLessThanOrEqual(LANDS); expect(LIFTS[1]).toBeLessThan(LANDS);
    expect(LANDS).toBeLessThan(STANDS); expect(STANDS).toBeLessThan(RESTS); expect(RESTS).toBeLessThan(SECS);
    expect([SECS, STANDS]).toEqual([2.6, 2.2]); // (the clock the sound keeps too)
  });

  it('covers the whole picture, a size of block and of square for its height', () => {
    expect(blockSize(1080)).toBe(16); expect(dotSize(1080)).toBe(8);
    for (const { name, w, h, p } of PLANS) {
      expect(p.bw * p.block, name).toBeGreaterThanOrEqual(w); expect(p.bh * p.block, name).toBeGreaterThanOrEqual(h);
      expect(p.cw * p.dot, name).toBeGreaterThanOrEqual(w); expect(p.ch * p.dot, name).toBeGreaterThanOrEqual(h);
      expect(p.cw % 8 + p.ch % 8, name).toBe(0);
      for (const q of [p.blocks, p.cells, p.plan, p.made]) expect(q.every(Number.isFinite), name).toBe(true);
      expect([p.blocks.length, p.cells.length, p.plan.length], name).toEqual([p.bw * p.bh * 4, p.cw * p.ch * 4, p.splats * EACH]);
    }
  });

  it('every square stands from its time on, splits into finer ones and clears: no place ever goes back, and at the end all is the page', () => {
    for (const { name, p } of PLANS) {
      for (let i = 0; i < p.cells.length; i += 4) {
        const [a, b, c, d] = p.cells.subarray(i, i + 4);
        if (!(a >= LANDS - 1e-6 && b > a && c > b && d > c && d + LAST_LOOK <= RESTS + 1e-6)) throw new Error(`${name}: ${a} ${b} ${c} ${d}`);
      }
    }
    const { p } = PLANS[0], rank = (v: ReturnType<typeof standsAt>) => (v === 'old' ? 0 : v === 'page' ? 9 : 5 - Math.log2(v / p.dot));
    for (let n = 0; n < 400; n++) {
      const x = (n * 7919) % 1920, y = (n * 104729) % 1080;
      let was = 0;
      for (let t = 0; t <= SECS; t += 1 / 60) { const now = rank(standsAt(p, x, y, t)); expect(now).toBeGreaterThanOrEqual(was); was = now; }
      expect(was).toBe(9);
    }
  });

  it('under the splats there is always something whole, and the bare page never before its time', () => {
    for (const { name, w, h, p } of PLANS) for (let t = 0; t <= SECS; t += 0.05) for (let n = 0; n < 60; n++) {
      const now = standsAt(p, (n * 7919) % w, (n * 104729) % h, t);
      if (t < LANDS) expect(now, `${name} ${t}`).toBe('old');
      if (now === 'page') expect(t, name).toBeGreaterThan(LANDS + LAST_LOOK);
      if (t >= RESTS) expect(now, `${name} ${t}`).toBe('page');
    }
  });

  it('CONTACT can be read when the sound says so: nearly all of it clear or in its finest squares', () => {
    for (const { name, p } of PLANS) {
      let fine = 0;
      for (let i = 3; i < p.cells.length; i += 4) if (p.cells[i] <= STANDS) fine++;
      expect(fine / (p.cells.length / 4), name).toBeGreaterThan(0.93);
    }
  });

  it('whole clusters land first and the odd ones last', () => {
    {
      const p = moshPlan(1920, 1080, 6000), gw = p.cw / 8, gh = p.ch / 8, at = (x: number, y: number) => p.cells[(y * 8 * p.cw + x * 8) * 4];
      let near = 0, any = 0, n = 0, late = 0;
      for (let y = 0; y < gh; y++) for (let x = 0; x < gw - 1; x++) { near += Math.abs(at(x, y) - at(x + 1, y)); any += Math.abs(at(x, y) - at((x * 7 + 3) % gw, (y * 5 + 2) % gh)); n++; if (at(x, y) > MIX.by) late++; }
      expect(near / n).toBeLessThan((any / n) * 0.8);
      expect(late / n).toBeGreaterThan(0.01); expect(late / n).toBeLessThan(0.12);
    }
  });

  it('a splat comes from its own place in the picture, is long enough in the air, and ends as exactly the square that stands there then', () => {
    for (const { name, w, h, p } of PLANS) for (let i = 0; i < p.splats; i += 7) {
      const s = splat(p, i);
      expect(s.sx >= 0 && s.sx <= w && s.sy >= 0 && s.sy <= h, name).toBe(true);
      expect(s.leaves, name).toBeGreaterThanOrEqual(LIFTS[0] - 1e-6); expect(s.lands - s.leaves, name).toBeGreaterThanOrEqual(AIR - 1e-6);
      const x = Math.floor(s.ex / p.dot), y = Math.floor(s.ey / p.dot), level = 3 - Math.round(Math.log2((s.half * 2) / p.dot));
      expect(s.lands, name).toBe(p.cells[(y * p.cw + x) * 4 + level]);
      // (its middle is that square's middle, and its way round ends there)
      expect(((s.ex / s.half - 1) / 2) % 1, name).toBeCloseTo(0, 3);
      const to = Math.atan2(s.ey - p.mid[1], s.ex - p.mid[0]), is = Math.atan2(s.sy - p.mid[1], s.sx - p.mid[0]) + s.turn;
      expect(Math.hypot(Math.cos(to) - Math.cos(is), Math.sin(to) - Math.sin(is)), name).toBeLessThan(1e-3);
    }
  });

  it('every coarse square is made of a splat of its own, and knows its colour', () => {
    for (const { name, w, h, p } of PLANS) for (let y = 0; y * p.dot * 8 < h; y++) for (let x = 0; x * p.dot * 8 < w; x++) expect(p.made[(y * (p.cw / 8) + x) * 4 + 2], `${name} ${x} ${y}`).toBeGreaterThan(0);
  });

  it('is the same every time: nothing in it is left to chance', () => {
    const one = () => moshPlan(960, 540, 3000);
    expect([...one().plan]).toEqual([...one().plan]);
    expect([...moshPlan(960, 540, 3000, 1).plan]).not.toEqual([...moshPlan(960, 540, 3000, 2).plan]);
    for (const f of ['mosh', 'mosh-plan', 'mosh-draw', 'breaks']) expect(read(`src/about/film/${f}.ts`)).not.toContain('Math.random');
  });

  it('is made in many small steps, so that the film is not held while it is made, and comes out the same', () => {
    const steps = moshSteps(960, 540, 3000);
    let n = 0, s = steps.next();
    while (!s.done) { n++; s = steps.next(); }
    expect(n).toBeGreaterThanOrEqual(8); expect([...s.value.plan]).toEqual([...moshPlan(960, 540, 3000).plan]);
  });

  it('the card and the page put a splat at the same depth: what lies over what is worked out here and drawn there', () => {
    const glsl = read('src/about/film/mosh-shaders.ts'), plan = read('src/about/film/mosh-plan.ts');
    expect(plan).toContain('near * bump(u, 0.42, 1) - deep * bump(u, 0, 0.72)');
    expect(glsl).toContain('z = C.z * bump(u, .42, 1.) - C.y * bump(u, 0., .72)');
    expect(plan).toContain('Math.sin(Math.PI * clamp((u - a) / (b - a))); return s * s;'); expect(glsl).toContain('sin(3.14159265 * clamp((u - a) / (b - a), 0., 1.)); return s * s;');
  });

  it('pulls whole patches as one, outward from the middle', () => {
    const { bw, bh, blocks } = moshPlan(1920, 1080, 6000);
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

describe('the splats lie over one another by depth', () => {
  const p = moshPlan(1920, 1080, 12000), order = openOrder(p), ids = new Uint32Array(p.splats);
  it('the farthest first, each once, and only those in the air', () => {
    for (const t of [0.3, 0.6, 1, 1.4, 1.8, 2.2, SECS]) {
      const n = order.of(t, ids), seen = new Set(ids.subarray(0, n));
      expect(seen.size).toBe(n);
      let was = -Infinity, up = 0;
      for (let k = 0; k < n; k++) { const s = splat(p, ids[k]), z = depthAt(Math.min(1, Math.max(0, (t - s.leaves) / (s.lands - s.leaves))), s.deep, s.near); expect(z).toBeGreaterThan(was - 0.01); was = Math.max(was, z); }
      for (let i = 0; i < p.splats; i++) { const s = splat(p, i); if (t >= s.leaves - FADE && t < s.lands) up++; }
      expect(up).toBe(n);
    }
    expect(order.of(0.2, ids)).toBe(0); expect(order.of(RESTS, ids)).toBe(0);
  });
  it('they dive first and come out after, and none goes through the lens', () => {
    for (let i = 0; i < p.splats; i += 5) {
      const s = splat(p, i);
      expect(depthAt(0, s.deep, s.near)).toBeCloseTo(0, 9); expect(depthAt(1, s.deep, s.near)).toBeCloseTo(0, 9);
      expect(depthAt(0.3, s.deep, s.near)).toBeLessThan(0);
      for (let u = 0; u <= 1; u += 0.02) expect(depthAt(u, s.deep, s.near)).toBeLessThan(LENS * 0.8);
    }
  });
});

describe('the drag', () => {
  it('starts at full speed and dies away to nothing, never turning back', () => {
    expect(pace(0)).toBe(1);
    let was = 1;
    for (let t = 0.01; t <= SECS; t += 0.01) { const v = pace(t); expect(v).toBeLessThanOrEqual(was); expect(v).toBeGreaterThanOrEqual(0); was = v; }
    for (const t of [STILL, 2, SECS]) expect(pace(t)).toBe(0);
  });

  it('the way gone is that speed summed: at 0 none, from STILL on no more', () => {
    expect(reach(0)).toBe(0);
    expect(reach(SECS)).toBe(reach(STILL));
    let sum = 0;
    const N = 4000;
    for (let i = 0; i < N; i++) sum += pace(((i + 0.5) / N) * STILL) / N;
    expect(sum * 2 * reach(STILL)).toBeCloseTo(reach(STILL), 2);
    expect(reach(0.3 * STILL)).toBeGreaterThan(reach(STILL) * 0.5); // (most of it early, while the old picture is there to drag)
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

describe('the way there, beside the picture', () => {
  it("the header's own veil keeps the flight's clock, and a link pressed on the way is where one goes", () => {
    const veils = [...read('src/styles/film.css').matchAll(/animation: f-veil(?:-own)? ([\d.]+)s/g)].map((m) => +m[1]);
    expect(veils.length).toBe(2);
    for (const s of veils) { expect(s).toBeLessThanOrEqual(FLIGHT + FALL); expect(s).toBeGreaterThan(FLIGHT + FALL - 0.3); }
    expect(read('src/about/film/page.ts')).toMatch(/stage\.fly\(\)[^\n]*\n[^\n]*\n\s*while \(isLeaving\(\)\)/);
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
