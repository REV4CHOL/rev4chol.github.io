import { afterEach, describe, expect, it, vi } from 'vitest';
import { GpuProbe, LIVE_ANYWAY, LOADING_LINE, NO_3D_LINE, STILL_LINE, STILL_SRC } from '../src/about/city-gate';

// STORY, run over a stand-in DOM (the review of 2026-12-09). Every module the page imports that needs a browser is a
// stand-in; the pure ones (the gate's words, the clock, the slug's hash) are real, and startPage hands over the page's
// own function to run. What it holds:
// - the flight dial and the clock say which seat is set (aria-pressed), as the HUD's switches do: nothing is drawn;
// - in FREE flight, Space presses a button the keyboard focused, and still rises for a mouse visitor;
// - a city that cannot mount leaves the still in its seat, never a black page.

const h = vi.hoisted(() => {
  type Fn = (e: Record<string, unknown>) => void;
  class El {
    hidden = false;
    textContent = '';
    className = '';
    src = '';
    alt = '';
    decoding = '';
    dataset: Record<string, string> = {};
    kids: El[] = [];
    attrs = new Map<string, string>();
    on = new Map<string, Fn[]>();
    classes = new Set<string>();
    html = '';
    constructor(public tag = 'div') {}
    classList = {
      add: (c: string) => void this.classes.add(c),
      remove: (c: string) => void this.classes.delete(c),
      contains: (c: string) => this.classes.has(c),
      toggle: (c: string, on?: boolean) => {
        const v = on ?? !this.classes.has(c);
        if (v) this.classes.add(c); else this.classes.delete(c);
        return v;
      },
    };
    style = { display: '', setProperty: () => undefined, removeProperty: () => undefined };
    /** Buttons written as markup become buttons the page can find (the only markup the page writes here). */
    set innerHTML(v: string) {
      this.html = v;
      this.kids = [...v.matchAll(/<button([^>]*)>([^<]*)<\/button>/g)].map(([, attrs, text]) => {
        const b = new El('button');
        b.textContent = text;
        for (const [, k, val] of attrs.matchAll(/([\w-]+)="([^"]*)"/g)) {
          if (k.startsWith('data-')) b.dataset[k.slice(5)] = val;
          else if (k === 'class') val.split(' ').forEach((c) => b.classes.add(c));
          else b.attrs.set(k, val);
        }
        return b;
      });
    }
    get innerHTML(): string { return this.html; }
    querySelectorAll(sel: string): El[] { return sel === 'button' ? this.kids : []; }
    querySelector(sel: string): El | null { return sel === 'button' ? this.kids[0] ?? null : null; }
    closest(sel: string): El | null { return this.tag === 'button' && sel.split(',').some((s) => s.trim() === 'button') ? this : null; }
    setAttribute(k: string, v: string): void { this.attrs.set(k, v); }
    getAttribute(k: string): string | null { return this.attrs.get(k) ?? null; }
    addEventListener(type: string, f: Fn): void { this.on.set(type, [...(this.on.get(type) ?? []), f]); }
    fire(type: string, e: Record<string, unknown>): void { for (const f of this.on.get(type) ?? []) f(e); }
    after(el: El): void { dom.still = el; }
    append(): void { /* (the touch controls: this is a mouse visitor) */ }
    remove(): void { if (dom.still === this) dom.still = null; }
  }
  const dom = { still: null as El | null, ids: new Map<string, El>() };
  return {
    El, dom, probes: 0,
    preload: [] as (() => unknown)[],
    main: null as null | ((ctx: unknown) => Promise<void>),
    probe: { webgl: true, renderer: 'Apple GPU', caveat: false } as GpuProbe,
    mount: (() => { throw new Error('no city in this test'); }) as () => unknown,
  };
});
vi.mock('../src/shell/page', () => ({ startPage: (_key: string, main: (ctx: unknown) => Promise<void>) => { h.main = main; } }));
vi.mock('../src/shell/preload', () => ({ preloadTask: (_label: string, list: () => unknown) => { h.preload.push(list); return {}; } }));
vi.mock('../src/lib/music', () => ({ music: { ready: () => Promise.resolve() } }));
vi.mock('../src/lib/sound', () => ({ sound: { click: () => undefined } }));
vi.mock('../src/lib/poster-lock', () => ({ armPosterLock: () => undefined }));
vi.mock('../src/lib/swipe-nav', () => ({ armGlideNav: () => undefined, navNeighbors: () => ({}) }));
vi.mock('../src/about/city3d', () => ({ mountCity3D: () => h.mount() }));
vi.mock('../src/about/city-gate', async (real) => ({ ...(await real<object>()), probeGpu: () => { h.probes++; return h.probe; } }));

type Ev = Record<string, unknown> & { defaultPrevented: boolean };
const ride = () => ({ keys: new Set<string>(), setMode() {}, setStick() {}, setTime() {}, look() {} });
let win: { on: Map<string, ((e: Ev) => void)[]>; sent: string[] };

/** The page booted afresh (a fresh module, as a load gives), with the gate and the city's mount the test hands in. */
async function story(probe: GpuProbe, mount: () => unknown, layers?: { grain: InstanceType<typeof h.El>; scan: InstanceType<typeof h.El> }): Promise<{ run: Promise<void>; el: (id: string) => InstanceType<typeof h.El> }> {
  vi.resetModules();
  h.probe = probe; h.mount = mount; h.dom.still = null; h.dom.ids.clear(); h.preload = [];
  const el = (id: string) => { if (!h.dom.ids.has(id)) h.dom.ids.set(id, new h.El(id === 'a3c' ? 'canvas' : 'div')); return h.dom.ids.get(id)!; };
  for (const id of ['a3c', 'a3-fly', 'a3-tod', 'a3-hint']) el(id);
  if (layers) h.dom.ids.set('grain', layers.grain);
  el('a3-hint').hidden = true;
  el('a3-hint').textContent = 'DRAG TO LOOK AROUND ▪ W A S D TO MOVE';
  win = { on: new Map(), sent: [] };
  vi.stubGlobal('window', {
    addEventListener: (type: string, f: (e: Ev) => void) => { win.on.set(type, [...(win.on.get(type) ?? []), f]); },
    dispatchEvent: (e: Event) => { win.sent.push(e.type); return true; },
    matchMedia: () => ({ matches: true }),
  });
  vi.stubGlobal('addEventListener', (globalThis as unknown as { window: { addEventListener: unknown } }).window.addEventListener);
  vi.stubGlobal('location', { search: '', pathname: '/story.html' });
  vi.stubGlobal('document', {
    getElementById: (id: string) => h.dom.ids.get(id) ?? null,
    querySelector: (sel: string) => (sel === '.a3-still' ? h.dom.still : sel === '.scan-layer' ? layers?.scan ?? null : null),
    createElement: (tag: string) => new h.El(tag),
    body: new h.El('body'),
  });
  await import('../src/pages/story');
  return { run: h.main!({ site: { nav: [] } }), el };
}

/** A key or a press as the window hears it: on its target, the default not yet prevented. */
function send(type: string, target: unknown, key = ''): Ev {
  const e: Ev = { type, key, target, repeat: false, pointerId: 1, clientX: 0, clientY: 0, defaultPrevented: false, preventDefault() { e.defaultPrevented = true; } };
  for (const f of win.on.get(type) ?? []) f(e);
  return e;
}
const flush = () => new Promise((r) => setTimeout(r, 0));
const pressed = (row: InstanceType<typeof h.El>) => Object.fromEntries(row.kids.map((b) => [b.textContent, b.getAttribute('aria-pressed')]));
const LIVE: GpuProbe = { webgl: true, renderer: 'Apple GPU', caveat: false };

afterEach(() => { vi.unstubAllGlobals(); });

describe("STORY's dial and clock say which seat is set", () => {
  it('opens with AUTO and NIGHT pressed, the rest not', async () => {
    const { run, el } = await story(LIVE, ride);
    await run;
    expect(pressed(el('a3-fly'))).toEqual({ AUTO: 'true', FREE: 'false' });
    expect(pressed(el('a3-tod'))).toEqual({ DAWN: 'false', DAY: 'false', HAZE: 'false', DUSK: 'false', NIGHT: 'true' });
  });

  it('follows a press on the dial and on the clock, and the T key', async () => {
    const { run, el } = await story(LIVE, ride);
    await run;
    const fly = el('a3-fly'), tod = el('a3-tod');
    fly.fire('click', { target: fly.kids[1] });
    expect(pressed(fly)).toEqual({ AUTO: 'false', FREE: 'true' });
    tod.fire('click', { target: tod.kids[0] });
    expect(pressed(tod)).toEqual({ DAWN: 'true', DAY: 'false', HAZE: 'false', DUSK: 'false', NIGHT: 'false' });
    send('keydown', h.dom.ids.get('a3c'), 't');
    expect(pressed(tod)).toEqual({ DAWN: 'false', DAY: 'true', HAZE: 'false', DUSK: 'false', NIGHT: 'false' });
    expect(fly.kids.map((b) => b.classes.has('on'))).toEqual([false, true]); // (the look is the class's, as before)
  });
});

describe('Space in FREE flight', () => {
  async function free() {
    const r = ride();
    const { run, el } = await story(LIVE, () => r);
    await run;
    const fly = el('a3-fly');
    fly.fire('click', { target: fly.kids[1] }); // FREE
    return { r, fly, body: new h.El('body') };
  }

  it('presses a button the keyboard focused, and the camera does not rise', async () => {
    const { r, fly } = await free();
    send('keydown', fly.kids[1], 'Tab'); // (Shift+Tab from FREE: the focus lands on AUTO)
    const e = send('keydown', fly.kids[0], ' ');
    expect(e.defaultPrevented).toBe(false);
    expect(r.keys.has(' ')).toBe(false);
    send('keyup', fly.kids[0], ' ');
  });

  it('still rises for a mouse visitor, whose click left the focus on FREE', async () => {
    const { r, fly } = await free();
    send('pointerdown', fly.kids[1]);
    const e = send('keydown', fly.kids[1], ' ');
    expect(e.defaultPrevented).toBe(true);
    expect(r.keys.has(' ')).toBe(true);
  });

  it('still rises off a button, and the other flight keys fly from a focused button as before', async () => {
    const { r, fly, body } = await free();
    send('keydown', fly.kids[1], 'Tab');
    expect(send('keydown', body, ' ').defaultPrevented).toBe(true);
    expect(r.keys.has(' ')).toBe(true);
    send('keydown', fly.kids[0], 'w');
    expect(send('keydown', fly.kids[0], 'ArrowUp').defaultPrevented).toBe(true);
    expect([...r.keys]).toEqual(expect.arrayContaining(['w', 'arrowup']));
  });
});

describe("the browser's own shortcuts in FREE flight", () => {
  it('Alt, Ctrl and Cmd keys are neither cancelled, flown by nor turn the hour; Cmd released lets go of every key', async () => {
    const r = ride();
    const { run, el } = await story(LIVE, () => r);
    await run;
    const fly = el('a3-fly'), tod = el('a3-tod'), body = new h.El('body');
    fly.fire('click', { target: fly.kids[1] }); // FREE
    for (const mod of ['altKey', 'ctrlKey', 'metaKey']) {
      for (const key of ['ArrowLeft', 's', 't']) {
        const e: Ev = { type: 'keydown', key, target: body, repeat: false, [mod]: true, defaultPrevented: false, preventDefault() { e.defaultPrevented = true; } };
        for (const f of win.on.get('keydown') ?? []) f(e);
        expect(e.defaultPrevented, mod + key).toBe(false);
      }
    }
    expect(r.keys.size).toBe(0);
    expect(pressed(tod).NIGHT).toBe('true');
    send('keydown', body, 'w'); // held, then a Cmd shortcut: a Mac sends no keyup for it
    send('keyup', body, 'Meta');
    expect(r.keys.size).toBe(0);
    send('keydown', body, 'w');
    send('keyup', body, 'Control'); // (the other two send their keyups: a held key stays held)
    expect(r.keys.has('w')).toBe(true);
  });
});

describe('the film layers over the city', () => {
  it('are taken off the page whole, not left masked out: nothing is composited or re-dealt over the canvas', async () => {
    const layers = { grain: new h.El(), scan: new h.El() };
    const { run } = await story(LIVE, ride, layers);
    await run;
    expect(layers.grain.style.display).toBe('none');
    expect(layers.scan.style.display).toBe('none');
  });
});

describe('the graphics probe', () => {
  it('is asked once, however often the page wants the answer', async () => {
    h.probes = 0;
    const { run } = await story(LIVE, ride);
    await run;
    for (const list of h.preload) list();
    expect(h.probes).toBe(1);
  });
});

describe('a city that cannot mount leaves the still, never a black page', () => {
  it('on a load the gate let through: the still takes the seat with no line, the lock refits, and the boot still hears the failure', async () => {
    const broke = new Error('THREE.WebGLRenderer: Error creating WebGL context.');
    const { run, el } = await story(LIVE, () => { throw broke; });
    await expect(run).rejects.toBe(broke); // (the self-heal must see it: shell/page.ts)
    expect(el('a3c').hidden).toBe(true);
    expect(h.dom.still?.className).toBe('a3-still');
    expect(h.dom.still?.src).toBe(STILL_SRC);
    expect(el('a3-hint').hidden).toBe(true); // (no words of ours for it: the owner's to write)
    expect(win.sent).toContain('resize'); // (the poster lock counter-zooms a still that came after it armed)
  });

  it('after LOAD THE LIVE CITY ANYWAY: the still stays, its line comes back, nothing is left loading', async () => {
    let tries = 0;
    const { run, el } = await story({ webgl: true, renderer: 'Google SwiftShader', caveat: false }, () => { tries++; throw new Error('Failed to fetch dynamically imported module'); });
    await run;
    const still = h.dom.still;
    expect(el('a3-hint').textContent).toBe(STILL_LINE);
    const fly = el('a3-fly');
    expect(fly.kids[0].textContent).toBe(LIVE_ANYWAY);
    fly.kids[0].fire('click', {});
    expect(el('a3-hint').textContent).toBe(LOADING_LINE);
    await flush();
    expect(tries).toBe(1);
    expect(el('a3-hint').textContent).toBe(STILL_LINE);
    expect(el('a3c').hidden).toBe(true);
    expect(h.dom.still).toBe(still); // (the same still: never a second one)
    expect(fly.kids).toEqual([]); // (a failed import stays failed until fresh HTML: no second try is offered)
  });

  it('a browser with no WebGL 2 gets the still and its line at once, with nothing to load', async () => {
    let tries = 0;
    const { run, el } = await story({ webgl: false, caveat: false }, () => { tries++; return ride(); });
    await run;
    expect(h.dom.still?.className).toBe('a3-still');
    expect(el('a3c').hidden).toBe(true);
    expect(el('a3-hint').textContent).toBe(NO_3D_LINE);
    expect(el('a3-fly').kids).toEqual([]);
    expect(tries).toBe(0);
  });
});
