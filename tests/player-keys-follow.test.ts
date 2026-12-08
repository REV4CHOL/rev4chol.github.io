import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { armBar, BigFilm } from '../src/project/player-bar';
import { mergeInfo, NO_INFO, PartInfo, Programme } from '../src/project/parts';

// The site's own bar (owner, 2026-11-24: "2160p + site's own controls"), armed for real by `armBar` on a small fake page:
// the suite runs in node, with no DOM library, so each element below records its listeners, attributes and focus, and
// an event bubbles from its target up through its parents as it would in a browser. A hidden element cannot take the
// focus (the browser's own rule for `display: none`). The programme stands in for YouTube's players: it records what the
// page sends, and the test says what the player answers, and when.

type Init = Record<string, unknown>;
type Fn = (e: FakeEvent) => void;
interface FakeEvent extends Init { type: string; target: FakeEl; defaultPrevented: boolean; preventDefault(): void }

const page = { activeElement: null as FakeEl | null, fullscreen: [] as FakeEl[] };

class FakeEl {
  tagName: string;
  hidden = false;
  tabIndex = -1;
  textContent = '';
  innerHTML = '';
  src = 'https://www.youtube-nocookie.com/embed/abc123?controls=0';
  title = 'FILM';
  clientWidth = 0;
  clientHeight = 0;
  dataset: Record<string, string> = {};
  parent: FakeEl | null = null;
  kids: FakeEl[] = [];
  private attrs = new Map<string, string>();
  private on = new Map<string, Fn[]>();
  private names: Set<string>;
  style = { setProperty: () => {}, removeProperty: () => {} };
  classList = {
    add: (c: string) => void this.names.add(c),
    remove: (c: string) => void this.names.delete(c),
    contains: (c: string) => this.names.has(c),
    toggle: (c: string, on?: boolean) => {
      const want = on ?? !this.names.has(c);
      if (want) this.names.add(c);
      else this.names.delete(c);
      return want;
    },
  };
  constructor(tag: string, names = '', attrs: Record<string, string> = {}) {
    this.tagName = tag.toUpperCase();
    this.names = new Set(names.split(' ').filter(Boolean));
    for (const [k, v] of Object.entries(attrs)) this.attrs.set(k, v);
  }
  add(...kids: FakeEl[]): this {
    for (const k of kids) {
      k.parent = this;
      this.kids.push(k);
    }
    return this;
  }
  addEventListener(type: string, fn: Fn): void {
    this.on.set(type, [...(this.on.get(type) ?? []), fn]);
  }
  removeEventListener(type: string, fn: Fn): void {
    this.on.set(type, (this.on.get(type) ?? []).filter((f) => f !== fn));
  }
  /** an event from this element, bubbling up through its parents */
  fire(type: string, init: Init = {}): FakeEvent {
    const e: FakeEvent = {
      type, target: this, defaultPrevented: false, button: 0, buttons: 1, pointerId: 1, pointerType: 'mouse', detail: 1, clientX: 0, key: '',
      ctrlKey: false, altKey: false, metaKey: false, shiftKey: false,
      ...init,
      preventDefault() { e.defaultPrevented = true; },
    };
    for (let el: FakeEl | null = this; el; el = el.parent) for (const fn of el.on.get(type) ?? []) fn(e);
    return e;
  }
  /** a key pressed while this element has the focus */
  key(key: string, init: Init = {}): FakeEvent {
    return this.fire('keydown', { key, ...init });
  }
  setAttribute(k: string, v: string): void { this.attrs.set(k, String(v)); }
  getAttribute(k: string): string | null { return this.attrs.get(k) ?? null; }
  hasAttribute(k: string): boolean { return this.attrs.has(k); }
  removeAttribute(k: string): void { this.attrs.delete(k); }
  toggleAttribute(k: string, on?: boolean): boolean {
    const want = on ?? !this.attrs.has(k);
    if (want) this.attrs.set(k, '');
    else this.attrs.delete(k);
    return want;
  }
  /** the focus came by the keyboard (`:focus-visible`), not by a mouse's press */
  byKeyboard = false;
  /** one simple selector: `.name`, `tag`, `[role="slider"]`, `[attr]`, `:focus-visible` */
  private is(sel: string): boolean {
    const s = sel.trim();
    if (s.startsWith('.')) return this.names.has(s.slice(1));
    const attr = /^\[([\w-]+)(?:="([^"]*)")?\]$/.exec(s);
    if (attr) return attr[2] === undefined ? this.attrs.has(attr[1]) : this.attrs.get(attr[1]) === attr[2];
    if (s === ':focus-visible') return this.byKeyboard && page.activeElement === this;
    if (s.startsWith(':')) return false;
    return this.tagName === s.toUpperCase();
  }
  matches(sel: string): boolean { return sel.split(',').some((s) => this.is(s)); }
  closest(sel: string): FakeEl | null {
    for (let el: FakeEl | null = this; el; el = el.parent) if (el.matches(sel)) return el;
    return null;
  }
  querySelector(sel: string): FakeEl | null {
    for (const k of this.kids) {
      if (k.matches(sel)) return k;
      const deep = k.querySelector(sel);
      if (deep) return deep;
    }
    return null;
  }
  contains(el: FakeEl | null): boolean {
    for (let x = el; x; x = x.parent) if (x === this) return true;
    return false;
  }
  focus(): void {
    for (let x: FakeEl | null = this; x; x = x.parent) if (x.hidden) return;
    page.activeElement = this;
  }
  setPointerCapture(): void {}
  getBoundingClientRect() { return { left: 0, top: 0, width: 100, height: 10, right: 100, bottom: 10 }; }
  requestFullscreen(): Promise<void> {
    page.fullscreen.push(this);
    return Promise.resolve();
  }
}

const body = new FakeEl('body');

/** The big film's parts, as `mountBig` builds them (the classes and roles the bar is found by). */
function makeFilm() {
  const frame = new FakeEl('iframe', 'p-frame--big');
  const mark = new FakeEl('span', 'p-film-mark');
  const catcher = new FakeEl('div', 'p-film-catch');
  catcher.hidden = true;
  const hold = new FakeEl('div', 'p-film-hold');
  hold.hidden = true;
  const pic = new FakeEl('div', 'p-film-pic').add(frame, mark, catcher, hold);
  const button = (name: string) => new FakeEl('button', `p-bar-btn ${name}`);
  const play = button('p-bar-play'), cc = button('p-bar-cc'), sound = button('p-bar-sound'), full = button('p-bar-full');
  const seek = new FakeEl('div', 'p-bar-seek', { role: 'slider' }).add(
    new FakeEl('span', 'p-bar-rail').add(new FakeEl('span', 'p-bar-load'), new FakeEl('span', 'p-bar-fill'), new FakeEl('span', 'p-bar-knob')),
  );
  const vol = new FakeEl('div', 'p-bar-vol', { role: 'slider' }).add(
    new FakeEl('span', 'p-bar-vrail').add(new FakeEl('span', 'p-bar-vfill'), new FakeEl('span', 'p-bar-vknob')),
  );
  const time = new FakeEl('span', 'p-bar-time').add(new FakeEl('span', 'p-bar-el'), new FakeEl('span', 'p-bar-sep'), new FakeEl('span', 'p-bar-tot'));
  const bar = new FakeEl('div', 'p-bar').add(play, time, seek, new FakeEl('span', 'p-bar-level'), cc, sound, vol, full);
  const root = new FakeEl('div', 'p-film').add(pic, bar);
  body.kids = [];
  body.add(root);
  const film = { root, pic, frame, mark, catcher, hold, bar, plainSrc: '', ratio: 16 / 9, record: null, target: 'big' } as unknown as BigFilm;
  return { film, root, frame, catcher, hold, play, cc, sound, full, seek, vol, el: time.kids[0] };
}

type News = Parameters<typeof mergeInfo>[1];

/** A programme of one part: what the page sends is kept in `sent`; `say` is the player's word. */
function makeProgramme(start: Partial<PartInfo>) {
  let info: PartInfo = { ...NO_INFO, ...start };
  const sent: [string, unknown[]][] = [];
  const watchers = new Set<(i: PartInfo, talks: boolean) => void>();
  const programme: Programme = {
    play: () => {},
    talks: () => true,
    info: () => info,
    send: (_f, func, args = []) => void sent.push([func, args]),
    watch: (_f, cb) => {
      watchers.add(cb);
      return () => void watchers.delete(cb);
    },
    unwire: () => {},
  };
  const say = (news: News) => {
    info = mergeInfo(info, news, performance.now());
    watchers.forEach((cb) => cb(info, true));
  };
  return { programme, sent, say };
}

const CHROME = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Safari/537.36';
const FIREFOX = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:144.0) Gecko/20100101 Firefox/144.0';

/** Arm the real bar on the fake page, in a browser that holds (Chrome on a PC) or does not (Firefox). */
function arm(start: Partial<PartInfo>, userAgent = FIREFOX) {
  vi.stubGlobal('navigator', { userAgent });
  const f = makeFilm();
  const p = makeProgramme(start);
  armBar(f.film, p.programme);
  const sent = (func?: string) => (func ? p.sent.filter(([f]) => f === func) : p.sent);
  return { ...f, ...p, sentOf: sent };
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'performance', 'Date'] });
  page.activeElement = body;
  page.fullscreen = [];
  vi.stubGlobal('window', {
    addEventListener: () => {},
    removeEventListener: () => {},
    setTimeout: (f: () => void, ms?: number) => setTimeout(f, ms),
    setInterval: (f: () => void, ms?: number) => setInterval(f, ms),
    localStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
    devicePixelRatio: 1,
  });
  vi.stubGlobal('document', {
    get activeElement() { return page.activeElement; },
    body,
    hidden: false,
    fullscreenElement: null,
    addEventListener: () => {},
    removeEventListener: () => {},
  });
  vi.stubGlobal('location', { search: '' });
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

// ===== the keys after the hold: owed while the reload is unseen, and they follow the part that plays =====

/** Chrome, one film, started by the hero (the focus on the page), its level rises: the page asks loadVideoById. */
function heroReload() {
  const b = arm({ state: 5, duration: 260, level: 'medium' }, CHROME);
  expect(page.activeElement).toBe(body);
  b.say({ state: 1, time: 0.1 }); // first start, held
  vi.advanceTimersByTime(1000);
  b.say({ level: 'hd2160' }); // the level rose to 2160p: reload at once
  expect(b.sentOf('loadVideoById')).toHaveLength(1);
  return b;
}

describe('the keys after the hold: endHold hands the keys over only when the state reads 1 or 3', () => {
  it('control: the reload is seen (-1, 3, 1 within a second): the catcher takes the keys', () => {
    const b = heroReload();
    b.say({ state: -1 });
    b.say({ state: 3 });
    b.say({ state: 1, time: 0.05 });
    expect(b.hold.hidden).toBe(true);
    expect(page.activeElement).toBe(b.catcher);
  });

  it('clock release with buffering (3): the catcher takes the keys', () => {
    const b = heroReload();
    b.say({ state: -1 });
    b.say({ state: 3 });
    vi.advanceTimersByTime(5200);
    expect(b.hold.hidden).toBe(true);
    expect(page.activeElement).toBe(b.catcher);
  });

  for (const st of [-1, 5]) {
    it(`clock release while the reload still reads ${st}: the keys are owed and come when the film plays`, () => {
      const b = heroReload();
      b.say({ state: st });
      vi.advanceTimersByTime(5200); // HOLD_RELOAD_MS: uncovered by the clock
      expect(b.hold.hidden).toBe(true);
      b.say({ state: 3 });
      b.say({ state: 1, time: 0.1 }); // the film the visitor started is now playing
      expect(b.root.dataset.phase).toBe('playing');
      // owed at the clock's release, paid at the move into 1 (Space no longer scrolls the page)
      expect(page.activeElement).toBe(b.catcher);
    });
  }
});

describe('the keys after the hold: a film in parts, the hand-over through the hold', () => {
  function parts() {
    vi.stubGlobal('navigator', { userAgent: CHROME });
    const one = makeFilm();
    const two = makeFilm();
    body.kids.unshift(one.root);
    const infos = new Map<unknown, PartInfo>([
      [one.frame, { ...NO_INFO, state: 5, duration: 60, level: 'medium' }],
      [two.frame, { ...NO_INFO, state: 5, duration: 60, level: 'medium' }],
    ]);
    const sent: [unknown, string][] = [];
    const watchers = new Map<unknown, (i: PartInfo, talks: boolean) => void>();
    const programme: Programme = {
      play: () => {},
      talks: () => true,
      info: (f) => infos.get(f) ?? NO_INFO,
      send: (f, func) => void sent.push([f, func]),
      watch: (f, cb) => {
        watchers.set(f, cb);
        return () => void watchers.delete(f);
      },
      unwire: () => {},
    };
    const say = (f: FakeEl, news: News) => {
      const i = mergeInfo(infos.get(f) ?? NO_INFO, news, performance.now());
      infos.set(f, i);
      watchers.get(f)?.(i, true);
    };
    armBar(one.film, programme);
    armBar(two.film, programme);
    const to = (f: FakeEl, func: string) => sent.filter(([g, h]) => g === f && h === func).length;
    // part 1 watched through its own hold, the keys on its catcher, then it plays to its end
    say(one.frame, { state: 1, time: 0.1 });
    vi.advanceTimersByTime(10200);
    say(one.frame, { state: 3 });
    say(one.frame, { state: 1, time: 0.05 });
    expect(page.activeElement).toBe(one.catcher);
    say(one.frame, { state: 0, time: 60 });
    // the programme hands over: part 2 starts by itself (its first start, held)
    say(two.frame, { state: 1, time: 0.1 });
    expect(two.hold.hidden).toBe(false);
    vi.advanceTimersByTime(800);
    say(two.frame, { level: 'hd2160' }); // reload asked
    expect(to(two.frame, 'loadVideoById')).toBe(1);
    return { one, two, say, to };
  }

  it('control: part 2 is seen starting over: its catcher takes the keys', () => {
    const { two, say } = parts();
    say(two.frame, { state: -1 });
    say(two.frame, { state: 1, time: 0.05 });
    expect(page.activeElement).toBe(two.catcher);
  });

  it('part 2 still reads -1 at the clock release: the keys follow part 2 when it plays, and Space pauses part 2', () => {
    const { one, two, say, to } = parts();
    say(two.frame, { state: -1 });
    vi.advanceTimersByTime(5200);
    expect(two.hold.hidden).toBe(true);
    say(two.frame, { state: 3 });
    say(two.frame, { state: 1, time: 0.1 }); // part 2 now plays
    expect(page.activeElement).toBe(two.catcher);
    const before = to(one.frame, 'playVideo');
    two.catcher.key(' ');
    expect(to(one.frame, 'playVideo')).toBe(before); // the ended part 1 is not started over
  });
});

function pausedPart1() {
  vi.stubGlobal('navigator', { userAgent: CHROME });
  const one = makeFilm();
  const two = makeFilm();
  body.kids.unshift(one.root);
  const infos = new Map<unknown, PartInfo>([
    [one.frame, { ...NO_INFO, state: 5, duration: 60, level: 'medium' }],
    [two.frame, { ...NO_INFO, state: 5, duration: 60, level: 'medium' }],
  ]);
  const log: string[] = [];
  const watchers = new Map<unknown, (i: PartInfo, talks: boolean) => void>();
  const name = (f: unknown) => (f === one.frame ? 'one' : 'two');
  const programme: Programme = {
    play: () => {}, talks: () => true, info: (f) => infos.get(f) ?? NO_INFO,
    send: (f, func) => void log.push(`${name(f)}:${func}`),
    watch: (f, cb) => { watchers.set(f, cb); return () => void watchers.delete(f); }, unwire: () => {},
  };
  const say = (f: FakeEl, news: News) => {
    const i = mergeInfo(infos.get(f) ?? NO_INFO, news, performance.now());
    infos.set(f, i);
    watchers.get(f)?.(i, true);
    if (news.state === 1) for (const g of [one.frame, two.frame]) if (g !== f) log.push(`${name(g)}:pauseVideo(programme)`);
  };
  armBar(one.film, programme);
  armBar(two.film, programme);
  say(one.frame, { state: 1, time: 0.1 });
  vi.advanceTimersByTime(10200);
  say(one.frame, { state: 3 });
  say(one.frame, { state: 1, time: 0.05 });
  expect(page.activeElement).toBe(one.catcher);
  one.catcher.key(' ');
  say(one.frame, { state: 2, time: 20 });
  log.length = 0;
  return { one, two, say, log };
}

describe('the keys after the hold: a skip while the film is asked again (endHold reached from skipHold)', () => {
  function reloading() {
    const b = arm({ state: 5, duration: 260, level: 'medium' }, CHROME);
    b.say({ state: 1, time: 0.1 });
    vi.advanceTimersByTime(1000);
    b.say({ level: 'hd2160' }); // reload asked
    b.say({ state: -1 });
    expect(b.hold.hidden).toBe(false);
    return b;
  }
  it('a mouse press on LOADING at -1: the keys end on the catcher (the button\'s own hand-over)', () => {
    const b = reloading();
    page.activeElement = b.play; // (the mouse's press focuses the button)
    b.play.fire('click', { detail: 1 });
    expect(b.hold.hidden).toBe(true);
    expect(page.activeElement).toBe(b.catcher);
  });
  it('a key press on LOADING at -1: the focus stays on the button', () => {
    const b = reloading();
    b.play.byKeyboard = true;
    page.activeElement = b.play;
    b.play.fire('click', { detail: 0 });
    expect(b.hold.hidden).toBe(true);
    expect(page.activeElement).toBe(b.play);
  });
  it('a press on the cover at -1: the keys come through pressedOn', () => {
    const b = reloading();
    b.hold.fire('click', { detail: 1 });
    expect(b.hold.hidden).toBe(true);
    expect(page.activeElement).toBe(b.catcher);
  });
});

describe('the keys after the hold: a dropped part started later by the hand-over', () => {
  it('part 2 dropped, part 1 runs to its end, the programme starts part 2: the keys follow part 2, Space pauses it', () => {
    const { one, two, say, log } = pausedPart1();
    page.activeElement = two.frame;
    say(two.frame, { state: 1, time: 0.1 }); // part 2 pressed in its frame, held
    vi.advanceTimersByTime(1500);
    one.play.fire('click', { detail: 1 }); // part 1 resumed by the mouse
    say(one.frame, { state: 1, time: 20 });
    say(two.frame, { state: 2, time: 1.6 }); // dropped
    expect(two.hold.hidden).toBe(true);
    expect(page.activeElement).toBe(one.catcher);
    say(one.frame, { state: 0, time: 60 }); // part 1 ends
    say(two.frame, { state: 1, time: 1.6 }); // the programme starts part 2 (not a first start: no hold)
    expect(two.hold.hidden).toBe(true);
    log.length = 0;
    (page.activeElement as FakeEl).key(' ');
    expect(page.activeElement).toBe(two.catcher);
    expect(log).toEqual(['two:pauseVideo']); // not the ended part 1 started over
  });
});
