import { readFileSync } from 'node:fs';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import type { Project } from '../src/lib/content';
import { entryOf } from '../src/works/back-state';

// THE WORK PAGE ITSELF (src/pages/works.ts), driven as a visitor would: its chapter tabs, its list button, the keys
// and the hidden list of films, over a stand-in DOM and a stand-in floor. The floor needs a GPU, so it is a fake that
// is built running, as WorksWorld.create builds it (not paused, its ticker on, its videos taken), and that records
// what the page asks of it. Every other module the page imports is a stand-in too, except the pure ones it reads its
// rules from (channels, back-state, index-list, floor-keys); content and title keep their pure helpers.

type Call = [string, ...unknown[]];
const h = vi.hoisted(() => {
  /** A class list, enough for the page's toggles. */
  class Classes {
    s = new Set<string>();
    toggle(c: string, on?: boolean): boolean {
      const v = on ?? !this.s.has(c);
      if (v) this.s.add(c); else this.s.delete(c);
      return v;
    }
    add(...cs: string[]): void { for (const c of cs) this.s.add(c); }
    remove(...cs: string[]): void { for (const c of cs) this.s.delete(c); }
    contains(c: string): boolean { return this.s.has(c); }
  }
  /** An element, enough for what the page builds and reads. */
  class El {
    tagName: string;
    children: El[] = [];
    parent: El | null = null;
    listeners = new Map<string, ((e: unknown) => void)[]>();
    dataset: Record<string, string> = {};
    style = { fontSize: '', setProperty: (_k: string, _v: string) => undefined };
    classList = new Classes();
    attrs = new Map<string, string>();
    found = new Map<string, El>();
    hidden = false;
    textContent = '';
    innerHTML = '';
    scrollTop = 0;
    scrollWidth = 0;
    scrollHeight = 0;
    clientHeight = 0;
    constructor(tag = 'div') { this.tagName = tag.toUpperCase(); }
    append(...xs: (El | string)[]): void {
      for (const x of xs) if (typeof x !== 'string') { x.parent = this; this.children.push(x); }
    }
    prepend(...xs: (El | string)[]): void {
      for (const x of xs.reverse()) if (typeof x !== 'string') { x.parent = this; this.children.unshift(x); }
    }
    replaceChildren(...xs: (El | string)[]): void {
      for (const c of this.children) c.parent = null;
      this.children = [];
      this.append(...xs);
    }
    addEventListener(type: string, f: (e: unknown) => void): void {
      this.listeners.set(type, [...(this.listeners.get(type) ?? []), f]);
    }
    removeEventListener(): void { /* (the page never removes one this test needs) */ }
    dispatch(type: string, e: unknown = {}): void { for (const f of this.listeners.get(type) ?? []) f(e); }
    setAttribute(k: string, v: unknown): void { this.attrs.set(k, String(v)); }
    getAttribute(k: string): string | null { return this.attrs.get(k) ?? null; }
    toggleAttribute(k: string, on: boolean): void { if (on) this.attrs.set(k, ''); else this.attrs.delete(k); }
    /** (a tab's inner spans, written as HTML: one stand-in per selector) */
    querySelector(sel: string): El {
      let e = this.found.get(sel);
      if (!e) this.found.set(sel, (e = new El()));
      return e;
    }
    querySelectorAll(sel: string): El[] {
      const all: El[] = [];
      const walk = (e: El) => { for (const c of e.children) { all.push(c); walk(c); } };
      walk(this);
      return sel === 'button' ? all.filter((e) => e.tagName === 'BUTTON') : [];
    }
    contains(n: unknown): boolean {
      for (let e = n as El | null; e; e = e.parent) if (e === this) return true;
      return false;
    }
    closest(): El | null { return null; }
    /** (events are the test's to say; the page's own calls are remembered) */
    focus(): void { h.focused = this; }
    click(): void { this.dispatch('click'); }
  }
  /** The floor: built running, as WorksWorld.create builds it. */
  class World {
    paused = false;
    ticking = true;
    videos = true;
    calls: Call[] = [];
    constructor(public chapter: string, public hooks: { onLost(): void }) {}
    static async create(_host: unknown, _stream: unknown, hooks: { onLost(): void }, chapter: string): Promise<World> {
      if (h.createHeld) await h.createHeld;
      const w = new World(chapter, hooks);
      h.worlds.push(w);
      return w;
    }
    pause(): void {
      this.calls.push(['pause']);
      if (this.paused) return;
      this.paused = true;
      this.ticking = false;
      this.videos = false;
    }
    resume(): void {
      this.calls.push(['resume']);
      if (!this.paused) return;
      this.paused = false;
      this.ticking = true;
      this.videos = true;
    }
    exit(): Promise<void> { this.calls.push(['exit']); return h.exitHeld ?? Promise.resolve(); }
    destroy(): void { this.calls.push(['destroy']); this.ticking = false; this.videos = false; }
    arrive(): void { this.calls.push(['arrive']); }
    unhover(): void { this.calls.push(['unhover']); }
    panBy(dx: number, dy: number): void { this.calls.push(['panBy', dx, dy]); }
    enterHovered(): void { this.calls.push(['enterHovered']); }
    focusProject(slug: string): void { this.calls.push(['focusProject', slug]); }
    blurProject(slug: string): void { this.calls.push(['blurProject', slug]); }
  }
  return {
    El,
    World,
    worlds: [] as World[],
    exitHeld: null as Promise<void> | null,
    createHeld: null as Promise<void> | null,
    /** how often the page had the graphics engine ended */
    engineDrops: 0,
    /** document.activeElement: what the page last gave the focus, or what the test says holds it */
    focused: null as unknown,
    /** how many times the media manifest was asked for, and what holds it back */
    manifestAsked: 0,
    manifestHeld: null as Promise<void> | null,
    projects: [] as Project[],
    page: null as null | ((ctx: { hud: unknown }) => Promise<void>),
    /** the page's own boot tasks, which the loading screen runs before the page */
    tasks: [] as { label: string; run(): unknown }[],
    /** how many times the floor's module (works/world.ts, and Pixi with it) was loaded since the page's own was */
    worldLoads: 0,
    /** (the floor's designs, in at once; and the films whose posters the page asks for ahead) */
    readyDesigns: () => Promise.resolve(),
    readied: [] as string[][],
    readyPosters(films: { slug: string }[]): void { h.readied.push(films.map((p) => p.slug)); },
    /** the phone strip's hooks into the page: its chapter tune and its ALL */
    strip: null as null | { onTune(key: string): void; onAll(): void },
    /** the chapters the phone's strip was tuned to, in order */
    tuned: [] as string[],
    /** where the phone's strip stands (null: a strip with no panes) */
    place: null as null | { ch: string; pane: number; part: number },
    /** the place the strip was built to start at */
    start: undefined as unknown,
  };
});

vi.mock('gsap', () => ({ default: {} }));
vi.mock('../src/shell/page', () => ({
  startPage: (_key: string, run: (ctx: { hud: unknown }) => Promise<void>, tasks: { label: string; run(): unknown }[] = []) => {
    h.page = run;
    h.tasks = tasks;
  },
}));
vi.mock('../src/lib/content', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../src/lib/content')>()),
  loadProjects: async () => h.projects,
  loadFloor: async () => h.projects,
  loadLoopManifest: () => { h.manifestAsked++; return h.manifestHeld ?? Promise.resolve(); },
  projectAssetUrl: (slug: string, file: string) => `/content/${slug}/${file}`,
}));
vi.mock('../src/lib/env', () => ({ finePointer: () => true, touchLayout: () => false, reducedMotion: () => true }));
vi.mock('../src/lib/cross', () => ({ fillCrossed: (el: unknown) => el }));
vi.mock('../src/lib/escape', () => ({ softBreaks: (s: string) => s }));
vi.mock('../src/lib/title', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../src/lib/title')>()),
  settleAll: () => undefined,
  titleSpan: () => new h.El('span'),
}));
vi.mock('../src/lib/poster-lock', () => ({ armPosterLock: () => undefined, NARROW_EVENT: 'rvl-narrow', posterZoom: () => 1 }));
vi.mock('../src/lib/scramble', () => ({ scrambleEl: async () => undefined, stopScramble: () => undefined }));
vi.mock('../src/lib/sound', () => ({ sound: { click: () => undefined, chime: () => undefined } }));
vi.mock('../src/works/legend', () => ({ floorOpened: () => true, legendText: () => 'DRAG TO MOVE' }));
vi.mock('../src/works/list-art', () => ({ listPointer: () => 'mouse', listTight: () => false }));
vi.mock('../src/works/overlay', () => ({ mountWorksOverlay: () => undefined }));
vi.mock('../src/works/reel-view', () => ({
  mountReel: (_main: unknown, _projects: unknown, opts: { onTune(key: string): void; onAll(): void; start?: unknown }) => {
    h.strip = opts;
    h.start = opts.start;
    return { tune: (key: string) => void h.tuned.push(key), park: () => undefined, place: () => h.place };
  },
}));
vi.mock('../src/works/list-deco', () => ({ mountListDeco: () => ({ start: () => undefined, stop: () => undefined }) }));
vi.mock('../src/works/world', () => {
  h.worldLoads++;
  return { WorksWorld: h.World, dropEngine: () => { h.engineDrops++; }, readyDesigns: h.readyDesigns, readyPosters: h.readyPosters };
});

type El = InstanceType<typeof h.El>;
type World = InstanceType<typeof h.World>;

const proj = (slug: string, category: 'human' | 'machine'): Project => ({
  slug, title: slug.toUpperCase(), year: 2026, role: category === 'machine' ? 'AI GENERALIST' : 'Colorist / Editor', runtime: '', client: '', artist: '', productionHouse: '',
  director: '', short: '', tags: [], accent: '#C8FF00', tileSize: 'normal', aspect: '16:9', filmPending: false,
  filmPrivate: false, category, credits: [], film: null, films: [], stills: [], bigStills: [], phoneOrder: null,
  position: null, focus: '50% 50%',
});
// three films in COLORIST, two in AI: five in THE LIST
const FILMS = [proj('a-one', 'human'), proj('b-two', 'machine'), proj('c-three', 'human'), proj('d-four', 'machine'), proj('e-five', 'human')];

/** One visit to WORK, on a PC (or a phone: the strip), at the address given: the page run as its boot runs it. */
async function visit(search: string, phone = false, opts: { create?: Promise<void>; fails?: boolean; start?: number; state?: unknown; nav?: string } = {}) {
  h.worlds.length = 0;
  h.exitHeld = null;
  h.createHeld = opts.create ?? null;
  h.strip = null;
  h.tuned = [];
  h.place = null;
  h.focused = null;
  h.projects = FILMS;
  const ids = new Map<string, El>();
  for (const id of ['floor-hint', 'floor', 'app', 'film-list', 'sr-projects', 'ch-switch', 'ch-static', 'ch-ident-name', 'ch-ident-idx']) ids.set(id, new h.El());
  const win = Object.assign(new h.El('window'), {
    innerWidth: 1440,
    matchMedia: () => ({ matches: phone }),
    setTimeout: (f: () => void, ms?: number) => setTimeout(f, ms),
    ...(opts.start === undefined ? {} : { rvlBoot: { start: opts.start } }),
  });
  // the history: a stack of entries whose state is copied as a browser copies it; a Back fires popstate
  const entries: { state: unknown; url: URL }[] = [{ state: opts.state ?? null, url: new URL(`https://site.test/works.html${search}`) }];
  let at = 0;
  const go = (state: unknown, url: string | undefined) => ({ state: structuredClone(state), url: new URL(url ?? entries[at].url.href, entries[at].url) });
  const hist = {
    get state() { return entries[at].state; },
    replaceState(state: unknown, _t: string, url?: string) { entries[at] = go(state, url); },
    pushState(state: unknown, _t: string, url?: string) { const e = go(state, url); entries.splice(at + 1); entries.push(e); at++; },
    back() { if (at > 0) { at--; setTimeout(() => win.dispatch('popstate', {}), 0); } },
    forward() { if (at < entries.length - 1) { at++; setTimeout(() => win.dispatch('popstate', {}), 0); } },
  };
  const loc = {
    get search() { return entries[at].url.search; },
    get href() { return entries[at].url.href; },
    get pathname() { return entries[at].url.pathname; },
  };
  const store = () => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) }; };
  vi.stubGlobal('window', win);
  vi.stubGlobal('document', {
    getElementById: (id: string) => ids.get(id) ?? null,
    createElement: (tag: string) => new h.El(tag),
    documentElement: new h.El('html'),
    body: new h.El('body'),
    get activeElement() { return h.focused; },
    fonts: { ready: Promise.resolve() },
  });
  if (opts.nav) vi.stubGlobal('performance', { now: () => 0, getEntriesByType: () => [{ type: opts.nav }] });
  vi.stubGlobal('history', hist);
  vi.stubGlobal('location', loc);
  vi.stubGlobal('sessionStorage', store());
  vi.stubGlobal('localStorage', store());
  const counts: number[] = [];
  const ran = h.page!({ hud: { setCount: (n: number) => counts.push(n), setCoords: () => undefined } });
  if (opts.fails) await expect(ran).rejects.toThrow('Failed to fetch');
  else await ran;
  for (const w of h.worlds) w.calls.length = 0; // (the load's own setView: what follows is the visitor's)
  const hint = ids.get('floor-hint')!;
  return {
    win,
    hist,
    loc,
    counts,
    main: ids.get('app')!,
    list: ids.get('film-list')!,
    kept: () => sessionStorage.getItem('rvl-work-view'),
    toggle: hint.children[1],
    tab: (ch: 'human' | 'editor' | 'machine') => ids.get('ch-switch')!.children.find((b) => b.dataset.ch === ch)!,
    links: () => ids.get('sr-projects')!.children.map((li) => li.children[0]),
    world: () => h.worlds[h.worlds.length - 1],
  };
}

/** The page's boot tasks, run as the loading screen runs them, on a PC (or a phone) at the address given, over these
 *  films: the posters they ask for, by film, in the order asked. */
async function boot(search: string, phone = false, films: Project[] = FILMS, opts: { stuck?: string; start?: number } = {}): Promise<string[]> {
  h.projects = films;
  const asked: string[] = [];
  class Img {
    onload: (() => void) | null = null;
    onerror: (() => void) | null = null;
    /** (the preload listens; the first posters set onload) */
    addEventListener(type: string, f: () => void): void { if (type === 'load') this.onload = f; }
    set src(url: string) {
      asked.push(url);
      if (!opts.stuck || !url.includes(`/${opts.stuck}/`)) setTimeout(() => this.onload?.(), 0);
    }
  }
  vi.stubGlobal('window', { matchMedia: () => ({ matches: phone }), rvlBoot: { start: opts.start ?? performance.now() } });
  vi.stubGlobal('location', { search });
  vi.stubGlobal('Image', Img);
  for (const t of h.tasks) await t.run();
  return asked.map((url) => /^\/content\/([^/]+)\/poster\.jpg$/.exec(url)?.[1] ?? url);
}

/** Lets every pending step of the page run: its promises, and its short waits (MOTION OFF here: 60 and 80 ms). */
const settle = (ms = 0) => new Promise<void>((r) => setTimeout(r, ms));
const held = () => { let open!: () => void; const p = new Promise<void>((r) => { open = r; }); return { p, open }; };
const running = (w: World) => !w.paused && w.ticking && w.videos;

/** the floor's module loads counted as the page's own module had loaded, before any visit */
let worldAtImport = -1;
beforeAll(async () => {
  await import('../src/pages/works');
  worldAtImport = h.worldLoads;
  expect(h.page).not.toBeNull();
});
afterEach(() => { vi.unstubAllGlobals(); });

describe('a chapter flip that THE LIST overlaps (its button stays live: the static takes no press)', () => {
  it('pressed while the old floor leaves: the new floor stands still under the list, and the count is every film', async () => {
    const v = await visit('');
    const exit = held();
    h.exitHeld = exit.p;
    v.tab('machine').dispatch('click');
    await settle();
    v.toggle.dispatch('click'); // THE LIST, while COLORIST's floor is still leaving
    expect(v.main.classList.contains('is-list')).toBe(true);
    exit.open();
    await settle(150);
    const now = v.world();
    expect(now.chapter).toBe('machine');
    expect(now.paused).toBe(true);
    expect(running(now)).toBe(false);
    expect(v.counts[v.counts.length - 1]).toBe(5);
    // and back at the wall: the floor runs again, counting its chapter
    v.toggle.dispatch('click');
    await settle(20);
    expect(v.main.classList.contains('is-list')).toBe(false);
    expect(running(v.world())).toBe(true);
    expect(v.counts[v.counts.length - 1]).toBe(2);
  });

  it('pressed while no floor stands (the new one is being built): it stands still under the list too', async () => {
    const v = await visit('');
    const build = held();
    h.createHeld = build.p;
    v.tab('machine').dispatch('click');
    await settle();
    expect(h.worlds.length).toBe(1); // (COLORIST's floor is gone, AI's not yet built)
    v.toggle.dispatch('click');
    build.open();
    await settle(150);
    expect(v.world().chapter).toBe('machine');
    expect(v.world().paused).toBe(true);
    expect(running(v.world())).toBe(false);
    expect(v.counts[v.counts.length - 1]).toBe(5);
  });

  it('a flip that lands before the list opens is as before: it arrives running, the list pauses it', async () => {
    const v = await visit('');
    v.tab('machine').dispatch('click');
    await settle(150);
    expect(v.world().calls.map((c) => c[0])).toEqual(['arrive']);
    expect(running(v.world())).toBe(true);
    expect(v.counts[v.counts.length - 1]).toBe(2);
    v.toggle.dispatch('click');
    expect(v.world().paused).toBe(true);
    expect(v.counts[v.counts.length - 1]).toBe(5);
  });

  it("on a phone, ALL pressed during the strip's wait: the count is every film", async () => {
    const v = await visit('', true);
    expect(h.worlds.length).toBe(0); // (a phone builds no floor)
    h.strip!.onTune('machine');
    await settle();
    h.strip!.onAll();
    await settle(150);
    expect(v.main.classList.contains('is-list')).toBe(true);
    expect(v.counts[v.counts.length - 1]).toBe(5);
  });
});

// (the review's scan, 2026-12-23: a tab tapped within about 0.6 s of another was dropped without a sign)
describe('a tab tapped while the strip is still changing', () => {
  it('is gone to once the change ends', async () => {
    const v = await visit('', true); // (COLORIST, the tab WORK opens on)
    h.strip!.onTune('editor');
    h.strip!.onTune('machine');
    await settle(400);
    expect(h.tuned).toEqual(['editor', 'machine']);
    expect(v.loc.search).toBe('?ch=machine');
  });
  it('the last tap wins: a tap back on the tab being opened cancels the one waiting, one on the tab left goes back', async () => {
    await visit('', true);
    h.strip!.onTune('editor');
    h.strip!.onTune('machine');
    h.strip!.onTune('editor');
    await settle(400);
    expect(h.tuned).toEqual(['editor']);
    h.strip!.onTune('machine');
    h.strip!.onTune('editor');
    await settle(400);
    expect(h.tuned).toEqual(['editor', 'machine', 'editor']);
  });
  it('a tap on the tab showing changes nothing, and THE LIST opened meanwhile drops the one waiting', async () => {
    const v = await visit('', true);
    h.strip!.onTune('human');
    await settle(200);
    expect(h.tuned).toEqual([]);
    h.strip!.onTune('editor');
    h.strip!.onTune('machine');
    h.strip!.onAll();
    await settle(400);
    expect(h.tuned).toEqual(['editor']);
    expect(v.main.classList.contains('is-list')).toBe(true);
  });
  it("the foot passes every tap on, the lit tab's too: the page knows which one it is changing to", () => {
    const view = readFileSync('src/works/reel-view.ts', 'utf8');
    expect(view).toContain("b.addEventListener('click', () => o.onTune(ch.key));");
  });
  it('not on the film wall: a floor is never torn down the moment it is built', async () => {
    const v = await visit('');
    v.tab('editor').dispatch('click');
    v.tab('machine').dispatch('click');
    await settle(400);
    expect(v.world().chapter).toBe('editor');
  });
});

// (the review's scan, 2026-12-23: the strip's place was kept only when a pane was tapped, so a Back after leaving by the
// header, or from THE LIST, stood on an older film or on film 1)
describe("the strip's place, kept however the visitor leaves", () => {
  const at = { ch: 'human', pane: 4, part: 0.25 };
  it('the page left from the strip keeps where it stands, over an older place', async () => {
    const v = await visit('', true, { state: { reel: { ch: 'human', pane: 1, part: 0 }, rvlPlace: { y: 3 } } });
    h.place = at;
    v.win.dispatch('pagehide');
    expect(entryOf(v.hist.state)).toEqual({ view: 'floor', reel: at });
    expect(v.hist.state).toMatchObject({ rvlPlace: { y: 3 } }); // (what else the entry holds stays)
  });
  it('THE LIST opened by its button: the place is in its entry and in the strip\'s own behind it', async () => {
    const v = await visit('', true);
    h.place = at;
    h.strip!.onAll();
    expect(entryOf(v.hist.state)).toEqual({ view: 'list', pushed: true, reel: at });
    h.place = { ch: 'human', pane: 9, part: 0 }; // (the strip stands still under THE LIST: nothing is kept from there)
    v.win.dispatch('pagehide');
    expect(entryOf(v.hist.state).reel).toEqual(at);
    v.hist.back();
    await settle(20);
    expect(entryOf(v.hist.state)).toEqual({ view: 'floor', reel: at });
  });
  it('a strip with no panes, or a film wall, keeps nothing', async () => {
    const v = await visit('', true);
    v.win.dispatch('pagehide');
    expect(entryOf(v.hist.state)).toEqual({ view: 'floor' });
    h.strip!.onAll();
    expect(entryOf(v.hist.state)).toEqual({ view: 'list', pushed: true });
    const pc = await visit('');
    h.place = at;
    pc.win.dispatch('pagehide');
    pc.toggle.dispatch('click');
    expect(entryOf(pc.hist.state)).toEqual({ view: 'list', pushed: true });
  });
  it('only a Back or a Forward starts there: a fresh visit and a reload arrive at film 1', async () => {
    for (const [nav, start] of [['back_forward', at], ['reload', null], ['navigate', null]] as const) {
      await visit('', true, { state: { view: 'list', pushed: true, reel: at }, nav });
      expect(h.start, nav).toEqual(start);
    }
  });
});

describe('a chapter flip that fails part-way', () => {
  it('ends all the same: the static lifts, the switch takes presses again, and either tab builds a floor', async () => {
    const quiet = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const v = await visit('');
    const statics = () => (document.getElementById('ch-static') as unknown as El).classList.contains('on');
    h.createHeld = Promise.reject(new Error('Failed to fetch dynamically imported module'));
    h.createHeld.catch(() => undefined);
    v.tab('machine').dispatch('click');
    await settle(150);
    expect(statics(), 'the static lifted').toBe(false);
    expect(quiet).toHaveBeenCalledTimes(1);
    h.createHeld = null;
    v.tab('machine').dispatch('click'); // (its own tab again: no floor stands, so the press is not a no-op)
    await settle(150);
    expect(v.world().chapter).toBe('machine');
    expect(running(v.world())).toBe(true);
    expect(statics()).toBe(false);
    const built = h.worlds.length;
    v.tab('machine').dispatch('click'); // (a floor stands now: the active tab is a no-op again)
    await settle(150);
    expect(h.worlds.length).toBe(built);
    v.tab('human').dispatch('click');
    await settle(150);
    expect(v.world().chapter).toBe('human');
    expect(running(v.world())).toBe(true);
    quiet.mockRestore();
  });
});

// ONE ENGINE FOR THE PAGE (works/engine.ts): the floors take turns on it, so there are never two, and nothing on the page
// may hold one that has gone.
describe('a floor that goes is let go of', () => {
  const probe = () => (window as unknown as { rvlWorld: World | null }).rvlWorld;
  it("the probe's handle, the hidden links and the keys have nothing of it while the next one is built", async () => {
    const v = await visit('');
    expect(probe()).toBe(v.world());
    expect(v.links()).toHaveLength(3);
    const build = held();
    h.createHeld = build.p;
    v.tab('machine').dispatch('click');
    await settle();
    expect(v.world().calls.map((c) => c[0])).toEqual(['unhover', 'exit', 'destroy']);
    expect(probe()).toBeNull();
    expect(v.links()).toHaveLength(0);
    build.open();
    await settle(150);
    expect(probe()).toBe(v.world());
    expect(v.links()).toHaveLength(2);
  });

  it('a tab pressed while the first floor is still being built: that floor stands first, then leaves for the other', async () => {
    const gate = held();
    const coming = visit('', false, { create: gate.p });
    await settle(30);
    const tab = (document.getElementById('ch-switch') as unknown as El).children.find((b) => b.dataset.ch === 'machine')!;
    tab.dispatch('click');
    await settle(30);
    expect(h.worlds).toHaveLength(0);
    gate.open();
    await coming;
    await settle(150);
    expect(h.worlds.map((w) => w.chapter)).toEqual(['human', 'machine']);
    expect([h.worlds[0].ticking, running(h.worlds[1])]).toEqual([false, true]);
  });
});

// (a graphics driver that starts again, a laptop that changes cards: the floor stood black for the rest of the visit)
describe('a graphics card taken away for good', () => {
  it('has the chapter built again on a new engine, once; a second loss within a minute shows THE LIST, whose button tries again', async () => {
    const v = await visit('');
    h.engineDrops = 0;
    const one = v.world();
    one.hooks.onLost();
    await settle(20);
    const two = v.world();
    expect([h.worlds.length, h.engineDrops, two.chapter]).toEqual([2, 1, 'human']);
    expect(one.calls.map((c) => c[0])).toEqual(['destroy']);
    expect(two.calls.map((c) => c[0])).toEqual(['arrive']);
    two.hooks.onLost();
    await settle(20);
    expect([h.worlds.length, h.engineDrops]).toEqual([2, 2]);
    expect(v.main.classList.contains('is-list')).toBe(true);
    expect(v.kept()).toBe('floor'); // (not the visitor's choice)
    v.toggle.dispatch('click');
    await settle(150);
    expect(v.main.classList.contains('is-list')).toBe(false);
    expect(h.worlds).toHaveLength(3);
    expect(running(v.world())).toBe(true);
  });

  it('under THE LIST the new floor stands still, and a minute later a loss is a first one again', async () => {
    const v = await visit('');
    v.toggle.dispatch('click');
    v.world().hooks.onLost();
    await settle(20);
    expect(h.worlds).toHaveLength(2);
    expect(v.world().paused).toBe(true);
    const now = performance.now.bind(performance);
    vi.spyOn(performance, 'now').mockImplementation(() => now() + 61_000);
    v.world().hooks.onLost();
    await settle(20);
    expect(h.worlds).toHaveLength(3);
    vi.restoreAllMocks();
  });

  it('during a change of tab the change ends first, and the floor it built stays', async () => {
    const v = await visit('');
    h.engineDrops = 0;
    v.tab('machine').dispatch('click');
    v.world().hooks.onLost();
    await settle(400);
    expect(h.worlds.map((w) => w.chapter)).toEqual(['human', 'machine']);
    expect(h.engineDrops).toBe(0); // (its own floor took a new engine: works/engine.ts)
    expect(running(v.world())).toBe(true);
  });

  it('a floor that will not be built again leaves THE LIST, and the page alive', async () => {
    const quiet = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const v = await visit('');
    h.createHeld = Promise.reject(new Error('no card'));
    h.createHeld.catch(() => undefined);
    v.world().hooks.onLost();
    await settle(20);
    expect(quiet).toHaveBeenCalledTimes(1);
    expect(v.main.classList.contains('is-list')).toBe(true);
    h.createHeld = null;
    v.toggle.dispatch('click');
    await settle(150);
    expect(running(v.world())).toBe(true);
    quiet.mockRestore();
  });
});

// THE FIRST FLOOR IS THE FIRST THING A VISITOR MEETS (WORK is the landing page). When it failed, nothing after it ran:
// no films, a list button with no words, dead keys, and the lit tab refused a press.
describe('a first floor that fails to build', () => {
  const failing = () => {
    const p = Promise.reject(new Error('Failed to fetch dynamically imported module'));
    p.catch(() => undefined);
    return p;
  };
  it('leaves THE LIST with its button named, remembers no choice, and still throws for the one reload', async () => {
    const v = await visit('', false, { create: failing(), fails: true });
    expect(h.worlds).toHaveLength(0);
    expect(v.main.classList.contains('is-list')).toBe(true);
    expect(v.list.hidden).toBe(false);
    expect(v.toggle.textContent).toContain('WALL');
    expect(v.counts[v.counts.length - 1]).toBe(5);
    expect(v.kept()).toBeNull();
  });
  it('the wall asked for again builds it, once it can be built', async () => {
    const v = await visit('', false, { create: failing(), fails: true });
    h.createHeld = null;
    v.toggle.dispatch('click');
    await settle(150);
    expect(v.main.classList.contains('is-list')).toBe(false);
    expect(h.worlds).toHaveLength(1);
    expect(running(v.world())).toBe(true);
    expect(v.counts[v.counts.length - 1]).toBe(3);
  });
  it('failing again it ends: no loop, the list still a press away', async () => {
    const quiet = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const v = await visit('', false, { create: failing(), fails: true });
    v.toggle.dispatch('click');
    await settle(150);
    expect(quiet).toHaveBeenCalledTimes(1);
    expect(h.worlds).toHaveLength(0);
    v.toggle.dispatch('click');
    expect(v.main.classList.contains('is-list')).toBe(true);
    quiet.mockRestore();
  });
});

// THE LIST NEEDS NO FLOOR, yet a page that opened on it showed nothing of it until Pixi, every poster and the dither
// were done.
describe('a page that opens on THE LIST', () => {
  it('shows it at once, counting every film, while the floor is still being built; the floor then stands still under it', async () => {
    const gate = held();
    let up = false;
    const coming = visit('?view=list', false, { create: gate.p }).then((v) => { up = true; return v; });
    await settle(30);
    const at = (id: string) => document.getElementById(id) as unknown as El;
    expect(up).toBe(false);
    expect(at('app').classList.contains('is-list')).toBe(true);
    expect(at('film-list').hidden).toBe(false);
    expect(at('floor-hint').children[1].textContent).toContain('WALL');
    gate.open();
    const v = await coming;
    expect(new Set(v.counts)).toEqual(new Set([5]));
    expect(running(v.world())).toBe(false);
  });

  it('the wall asked for while it is being built: the floor arrives running', async () => {
    const gate = held();
    const coming = visit('?view=list', false, { create: gate.p });
    await settle(30);
    (document.getElementById('floor-hint') as unknown as El).children[1].dispatch('click');
    gate.open();
    const v = await coming;
    expect(v.main.classList.contains('is-list')).toBe(false);
    expect(running(v.world())).toBe(true);
    expect(v.counts[v.counts.length - 1]).toBe(3);
  });
});

describe("a chapter flip keeps the address's other parameters", () => {
  it("only ch changes, and the entry's state is passed through", async () => {
    const v = await visit('?stats=1&gfx=lite');
    const before = structuredClone(v.hist.state);
    v.tab('machine').dispatch('click');
    await settle(150);
    expect(v.loc.search).toBe('?stats=1&gfx=lite&ch=machine');
    expect(v.hist.state).toEqual(before);
    v.tab('editor').dispatch('click');
    await settle(150);
    expect(v.loc.search).toBe('?stats=1&gfx=lite&ch=editor');
    v.tab('human').dispatch('click');
    await settle(150);
    expect(v.loc.search).toBe('?stats=1&gfx=lite');
  });

  it("back to the tab WORK opens on from an address that carries nothing else: the plain address, not the old query", async () => {
    const v = await visit('?ch=machine');
    v.tab('human').dispatch('click');
    await settle(150);
    expect(v.loc.search).toBe('');
    expect(v.loc.pathname).toBe('/works.html');
    expect(v.world().chapter).toBe('human');
  });
});

// (owner, 2026-12-23: "Also I prefer archiving \"filmmaker\" instead.") an address shared while FILMMAKER had its tab
describe('an address that names a tab by a name the page does not write', () => {
  for (const name of ['filmmaker', 'director', 'junk']) {
    it(`?ch=${name} opens the tab WORK opens on, and what the page writes next no longer names it`, async () => {
      const v = await visit(`?ch=${name}&stats=1`);
      expect(v.world().chapter).toBe('human');
      expect(v.loc.search).toBe('?stats=1');
      v.toggle.dispatch('click'); // (THE LIST by hand: it builds its address from the one on show)
      expect(v.loc.search).toBe('?stats=1&view=list');
    });
  }

  it('a Back or Forward onto an entry that still names the archived tab rewrites it to what shows', async () => {
    const v = await visit('');
    v.hist.replaceState(v.hist.state, '', '/works.html?ch=filmmaker&stats=1'); // (an entry written while FILMMAKER had its tab)
    v.win.dispatch('popstate', {});
    await settle(20);
    expect(v.loc.search).toBe('?stats=1');
    expect(v.world().chapter).toBe('human');
  });

  it('a plain word becomes its key', async () => {
    const v = await visit('?ch=ai');
    expect(v.world().chapter).toBe('machine');
    expect(v.loc.search).toBe('?ch=machine');
  });
});

describe("a history entry names the category on show", () => {
  it("THE LIST's entry, opened on COLORIST and come back to from AI, is AI's; its state is kept", async () => {
    const v = await visit('?stats=1');
    v.toggle.dispatch('click');
    v.toggle.dispatch('click'); // (back in history, to the wall's entry)
    await settle(20);
    v.tab('machine').dispatch('click');
    await settle(150);
    v.hist.forward();
    await settle(20);
    expect(v.main.classList.contains('is-list')).toBe(true);
    expect(v.loc.search).toBe('?stats=1&view=list&ch=machine');
    expect(v.hist.state).toMatchObject({ view: 'list', pushed: true });
    v.hist.back();
    await settle(20);
    expect(v.loc.search).toBe('?stats=1&ch=machine');
    expect(v.world().chapter).toBe('machine');
  });
});

// THE FOCUS FELL TO THE PAGE'S TOP when THE LIST closed: its rows hide, and a phone's button hides with it.
describe('leaving THE LIST hands the focus to the control that opens it', () => {
  it('on a computer: from a row, by the browser\'s Back, to the list button', async () => {
    const v = await visit('');
    v.toggle.dispatch('click');
    expect(h.focused).toBe(v.list); // (opened by hand: the list has it, as before)
    v.hist.back();
    await settle(20);
    expect(h.focused).toBe(v.toggle);
  });
  it('on a phone: from the button that hides, to the foot\'s LIST', async () => {
    const v = await visit('', true);
    h.strip!.onAll();
    h.focused = v.toggle;
    v.toggle.dispatch('click');
    await settle(20);
    expect(v.main.classList.contains('is-list')).toBe(false);
    expect(h.focused).toBe(v.main.querySelector('.rl-allbtn'));
  });
  it('a focus held elsewhere is left alone, and a page that opens on the wall takes none', async () => {
    const v = await visit('');
    expect(h.focused).toBeNull();
    v.toggle.dispatch('click');
    const elsewhere = new h.El('a');
    h.focused = elsewhere;
    v.hist.back();
    await settle(20);
    expect(h.focused).toBe(elsewhere);
  });
});

describe("the floor's keys on the page", () => {
  const press = (v: Awaited<ReturnType<typeof visit>>, key: string, mods: Partial<Record<'altKey' | 'ctrlKey' | 'metaKey' | 'shiftKey', boolean>> = {}) => {
    const e = { key, altKey: false, ctrlKey: false, metaKey: false, shiftKey: false, target: null, prevented: false, ...mods,
      preventDefault() { e.prevented = true; } };
    v.win.dispatch('keydown', e);
    return e.prevented;
  };

  it("leaves an arrow held with Alt, Ctrl or Cmd to the browser: not cancelled, no pan", async () => {
    const v = await visit('');
    expect(press(v, 'ArrowLeft', { altKey: true })).toBe(false);
    expect(press(v, 'ArrowRight', { altKey: true })).toBe(false);
    expect(press(v, 'ArrowLeft', { metaKey: true })).toBe(false);
    expect(press(v, 'ArrowRight', { ctrlKey: true })).toBe(false);
    expect(v.world().calls.filter((c) => c[0] === 'panBy')).toEqual([]);
  });

  it('Escape leaves THE LIST as its button does, history and all, and does nothing on the wall', async () => {
    const v = await visit('');
    press(v, 'Escape');
    expect(v.main.classList.contains('is-list')).toBe(false);
    v.toggle.dispatch('click');
    press(v, 'Escape');
    press(v, 'Escape'); // (a second one before the first lands leaves WORK no more than a second press does)
    await settle(20);
    expect(v.main.classList.contains('is-list')).toBe(false);
    expect(v.hist.state).toMatchObject({ view: 'floor' });
    expect(h.focused).toBe(v.toggle);
  });

  it('pans on a bare or shifted arrow and opens the pointed pane on Enter, Ctrl+Enter too, as before', async () => {
    const v = await visit('');
    expect(press(v, 'ArrowLeft')).toBe(true);
    expect(press(v, 'ArrowDown', { shiftKey: true })).toBe(true);
    expect(press(v, 'Enter', { ctrlKey: true })).toBe(false);
    expect(v.world().calls).toEqual([['panBy', 140, 0], ['panBy', 0, -140], ['enterHovered']]);
  });
});

describe('the hidden list of films (#sr-projects) and the pane its focus wakes', () => {
  it('a focus leaving the list puts the pane to sleep; a step to the next film does not', async () => {
    const v = await visit('');
    const [one, two] = v.links();
    one.dispatch('focus');
    one.dispatch('blur', { relatedTarget: two });
    two.dispatch('focus');
    expect(v.world().calls).toEqual([['focusProject', 'a-one'], ['focusProject', 'c-three']]);
    two.dispatch('blur', { relatedTarget: v.toggle }); // (a Tab or a press out of the list)
    expect(v.world().calls[2]).toEqual(['blurProject', 'c-three']);
    two.dispatch('focus');
    two.dispatch('blur', { relatedTarget: null }); // (out of the window)
    expect(v.world().calls.slice(3)).toEqual([['focusProject', 'c-three'], ['blurProject', 'c-three']]);
  });
});

// THE BOOT'S POSTER WARM-UP took the file's first four films, whichever chapter showed and whatever the screen: the
// loading screen waited for posters off the screen, and a phone's strip asked for its first posters only after it closed.
describe('the boot warms the posters the visitor sees first (CACHE FLOOR POSTERS)', () => {
  it("a PC: its chapter's first four, never the other chapter's", async () => {
    expect(await boot('')).toEqual(['a-one', 'c-three', 'e-five']);
    expect(await boot('?ch=machine')).toEqual(['b-two', 'd-four']);
  });

  it("a PC: then the rest of that chapter, never another's: the floor places no pane before every poster is in", async () => {
    const six = ['h1', 'h2', 'h3', 'h4', 'h5', 'h6'].map((s) => proj(s, 'human'));
    expect(h.tasks[h.tasks.length - 1].label).toBe('PRELOAD PAGE MEDIA');
    expect(await boot('', false, [proj('m1', 'machine'), ...six])).toEqual(['h1', 'h2', 'h3', 'h4', 'h5', 'h6']);
  });

  it('a first poster that never answers lets the screen go in time to be gone by 10 s', async () => {
    const t = performance.now();
    await boot('', false, FILMS, { stuck: 'c-three', start: t - 8800 }); // (50 ms before the finale's room)
    expect(performance.now() - t).toBeLessThan(2000);
  });

  it("a phone: the strip's arrival, in the strip's own order (film 1, the next to come in, the last above film 1)", async () => {
    const order = (p: Project, n: number): Project => ({ ...p, phoneOrder: n });
    const STRIP = [
      proj('h1', 'human'), proj('m1', 'machine'), proj('h2', 'human'), order(proj('h3', 'human'), 2), proj('h4', 'human'),
      order(proj('h5', 'human'), 1), proj('h6', 'human'),
    ];
    expect(await boot('', true, STRIP)).toEqual(['h5', 'h3', 'h6']);
    expect(await boot('?ch=machine', true, STRIP)).toEqual(['m1']);
  });
});

// THE MEDIA MANIFEST was asked for by the page itself, after the loading screen had closed: a round trip on a bare page.
describe('the media manifest comes in under the loading screen', () => {
  for (const phone of [false, true]) {
    it(`${phone ? 'a phone' : 'a PC'}: asked for once, beside the project index, and waited for; the page asks no second time`, async () => {
      vi.resetModules();
      await import('../src/pages/works');
      const gate = held();
      h.manifestHeld = gate.p;
      h.manifestAsked = 0;
      let done = false;
      const run = boot('', phone).then(() => { done = true; });
      await settle(30);
      expect(h.manifestAsked).toBe(1);
      expect(done).toBe(false);
      gate.open();
      await run;
      h.manifestHeld = null;
      await visit('', phone);
      expect(h.manifestAsked).toBe(1);
    });

    it(`${phone ? 'a phone' : 'a PC'}: a list that never answers does not keep the page empty past the loading screen's ceiling`, async () => {
      vi.resetModules();
      await import('../src/pages/works');
      const gate = held();
      h.manifestHeld = gate.p;
      try {
        const start = performance.now() - 60_000; // (the screen began a minute ago: no time is left)
        await boot('', phone, FILMS, { start });
        const v = await Promise.race([visit('', phone, { start }), settle(2000)]); // (the scan's, 2026-12-23: this never came)
        expect(v, 'the page is up').toBeTruthy();
        if (phone) expect(h.strip).not.toBeNull();
        else expect(h.worlds.length).toBe(1);
      } finally {
        gate.open();
        h.manifestHeld = null;
      }
    });
  }
});

// A PHONE NEVER BUILDS THE FLOOR, yet the page imported it statically: a phone opening WORK cold downloaded and evaluated
// Pixi (about 106 KB gzipped) before its loading screen could even show. The floor's module now loads only where a floor
// is built: under the loading screen (the boot's poster task starts it), and at the latest when the floor is built.
describe("the floor's module (and Pixi with it) loads only where a floor is built", () => {
  it("the page's own module loads none", () => {
    expect(worldAtImport).toBe(0);
  });

  it("a phone's boot and visit load none; a PC's boot loads it under the loading screen, and the floor is built from it", async () => {
    // (a fresh page, and the floor's module mocked afresh: a mock keeps the module it made across a reset of the rest)
    vi.resetModules();
    vi.doMock('../src/works/world', () => {
      h.worldLoads++;
      return { WorksWorld: h.World, readyDesigns: h.readyDesigns, readyPosters: h.readyPosters };
    });
    h.worldLoads = 0;
    await import('../src/pages/works');
    expect(h.worldLoads).toBe(0);
    await boot('', true);
    await visit('', true);
    expect(h.worlds.length).toBe(0);
    expect(h.worldLoads, 'a phone').toBe(0);
    await boot('');
    expect(h.worldLoads, "a PC's boot").toBe(1);
    await visit('');
    expect(h.worldLoads, 'loaded once').toBe(1);
    expect(h.worlds.map((w) => w.chapter)).toEqual(['human']);
  });

  it("the other tabs' posters are asked for once the floor stands: the films it does not hold; a phone asks for none", async () => {
    h.readied.length = 0;
    await visit('', true);
    expect(h.readied).toEqual([]);
    await visit('');
    expect(h.readied, 'COLORIST stands: the two of AI').toEqual([['b-two', 'd-four']]);
  });

  it("a PC's poster task waits for the floor's module: the loading screen closes on a floor ready to stand", async () => {
    vi.resetModules();
    const gate = held();
    vi.doMock('../src/works/world', async () => {
      await gate.p;
      h.worldLoads++;
      return { WorksWorld: h.World, readyDesigns: h.readyDesigns, readyPosters: h.readyPosters };
    });
    h.worldLoads = 0;
    await import('../src/pages/works');
    let done = false;
    const run = boot('').then(() => { done = true; });
    await settle(30);
    expect(done, 'every poster is in, the module is not').toBe(false);
    gate.open();
    await run;
    expect(done).toBe(true);
    expect(h.worldLoads).toBe(1);
  });

  it("a floor's module that failed under the loading screen is asked for again by the mount, and the floor stands", async () => {
    vi.resetModules();
    let tries = 0;
    vi.doMock('../src/works/world', () => {
      tries++;
      if (tries === 1) throw new Error('Failed to fetch dynamically imported module');
      h.worldLoads++;
      return { WorksWorld: h.World, readyDesigns: h.readyDesigns, readyPosters: h.readyPosters };
    });
    h.worldLoads = 0;
    await import('../src/pages/works');
    await boot(''); // (the boot's task meets the failure and goes on: the mount's to meet)
    expect(tries).toBe(1);
    expect(h.worldLoads).toBe(0);
    await visit('');
    expect(tries, 'the mount asked again').toBe(2);
    expect(h.worlds.map((w) => w.chapter)).toEqual(['human']);
  });
});
