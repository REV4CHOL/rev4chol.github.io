import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { armBar, BigFilm, keysFree, playerKey, SHOWN_MS, standsAt } from '../src/project/player-bar';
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

/** a paused film at 10 s of 260 s, at volume 50 */
const PAUSED: Partial<PartInfo> = { state: 2, started: true, time: 10, duration: 260, volume: 50 };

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

describe('the fake page itself', () => {
  it("the clock runs under the fake timers, and the player's word reaches the bar", () => {
    const t0 = performance.now();
    vi.advanceTimersByTime(1000);
    expect(performance.now() - t0).toBe(1000);
    const b = arm(PAUSED);
    b.play.fire('click');
    expect(b.sentOf('playVideo')).toHaveLength(1);
  });
});

// THE HOLD (owner, 2026-11-25: "Wait, then start sharp"), in Chrome on a PC: a film paused under the cover (GALAXY: the
// programme pauses part 1 when the visitor starts part 2; YouTube's own key inside the frame) was started again with
// its sound when the wait ran out, and paused the part the visitor had chosen. A paused film is let go at once.
describe('a film paused under the cover is never started again by the page', () => {
  const RESTING: Partial<PartInfo> = { state: 5, duration: 260, level: 'medium' };
  const plays = (func: string) => func === 'playVideo' || func === 'seekTo' || func === 'loadVideoById';

  it('control: a hold left alone ends as before, started over from its first frame with its sound', () => {
    const b = arm(RESTING, CHROME);
    vi.advanceTimersByTime(1000);
    b.say({ state: 1, time: 0.1 });
    expect(b.sentOf('mute')).toHaveLength(1);
    expect(b.hold.hidden).toBe(false);
    vi.advanceTimersByTime(10200);
    expect(b.sent.slice(1)).toEqual([['seekTo', [0, true]], ['playVideo', []], ['unMute', []]]);
  });

  it('paused 2 s into the wait: uncovered at once, its sound given back, and nothing plays it', () => {
    const b = arm(RESTING, CHROME);
    vi.advanceTimersByTime(1000);
    b.say({ state: 1, time: 0.1 });
    vi.advanceTimersByTime(2000);
    b.say({ state: 2, time: 2.1 });
    expect(b.hold.hidden).toBe(true);
    expect(b.root.dataset.phase).toBe('paused');
    expect(b.sent).toEqual([['mute', []], ['unMute', []]]);
    vi.advanceTimersByTime(20000);
    expect(b.sent.filter(([f]) => plays(f))).toEqual([]);
    expect(b.sentOf('unMute')).toHaveLength(1);
  });

  it('paused after its level rose: not loaded again either', () => {
    const b = arm(RESTING, CHROME);
    vi.advanceTimersByTime(1000);
    b.say({ state: 1, time: 0.1 });
    vi.advanceTimersByTime(500);
    b.say({ level: 'hd720' });
    vi.advanceTimersByTime(300);
    b.say({ state: 2, time: 0.9 });
    vi.advanceTimersByTime(20000);
    expect(b.sent.filter(([f]) => plays(f))).toEqual([]);
    expect(b.hold.hidden).toBe(true);
  });
});

// THE KEYS (the familiar video player's: Space and K play or pause, F fullscreen, M sound, C captions where the CC switch
// shows, the arrows seek). They were heard only on the catcher, which rarely had the focus: a mouse press on FULLSCREEN
// left it on that button (Space then pressed it again and left fullscreen; F, M and the arrows did nothing), and a film
// the hero started left it on the page (Space scrolled the page away from the playing film; measured headless).
describe('the keys, as a decision', () => {
  it('the familiar keys, wherever the focus stands in the player', () => {
    for (const on of ['catcher', 'button', 'slider', 'other'] as const) {
      expect(playerKey('k', on)).toBe('toggle');
      expect(playerKey('K', on)).toBe('toggle');
      expect(playerKey('f', on)).toBe('full');
      expect(playerKey('F', on)).toBe('full');
      expect(playerKey('m', on)).toBe('sound');
      expect(playerKey('c', on)).toBe('cc');
    }
    expect(playerKey('ArrowLeft', 'catcher')).toBe('back');
    expect(playerKey('ArrowRight', 'button')).toBe('forward');
    expect(playerKey(' ', 'catcher')).toBe('toggle');
    expect(playerKey(' ', 'slider')).toBe('toggle');
    expect(playerKey('Enter', 'catcher')).toBe('toggle');
  });

  it("never a button's own press, a slider's own keys, a field's, or a chord with Ctrl, Alt or Meta", () => {
    expect(playerKey(' ', 'button')).toBeNull();
    expect(playerKey('Enter', 'button')).toBeNull();
    expect(playerKey('Enter', 'slider')).toBeNull();
    expect(playerKey('ArrowLeft', 'slider')).toBeNull();
    expect(playerKey('ArrowRight', 'slider')).toBeNull();
    for (const k of [' ', 'k', 'f', 'm', 'c', 'ArrowLeft']) expect(playerKey(k, 'field')).toBeNull();
    expect(playerKey('f', 'catcher', { ctrl: true })).toBeNull(); // (Ctrl+F stays the browser's find)
    expect(playerKey('k', 'catcher', { meta: true })).toBeNull();
    expect(playerKey('m', 'button', { alt: true })).toBeNull();
    expect(playerKey('ArrowUp', 'catcher')).toBeNull();
    expect(playerKey('x', 'catcher')).toBeNull();
  });

  it('the keys go to the catcher only from where the visitor chose nothing by the keyboard', () => {
    const film = makeFilm();
    const at = (el: FakeEl | null) => keysFree(el as unknown as Element | null, film.frame as unknown as Element, film.film.bar);
    expect(at(null)).toBe(true);
    expect(at(body)).toBe(true);
    expect(at(new FakeEl('html'))).toBe(true);
    expect(at(film.frame)).toBe(true); // (a press inside the frame)
    expect(at(new FakeEl('div', 'p-film-catch'))).toBe(true); // (a part that just ended: the next takes the keys)
    expect(at(film.full)).toBe(true); // (pressed with the mouse)
    film.full.byKeyboard = true;
    page.activeElement = film.full;
    expect(at(film.full)).toBe(false); // (reached by the keyboard: its ring and its keys stay)
    expect(at(film.seek)).toBe(false);
    expect(at(new FakeEl('a'))).toBe(false);
    expect(at(new FakeEl('iframe'))).toBe(false); // (another part's frame, pressed by the visitor)
    expect(at(new FakeEl('button'))).toBe(false); // (a button elsewhere on the page)
  });
});

describe('the keys, heard on the whole player', () => {
  const PLAYING: Partial<PartInfo> = { state: 1, started: true, time: 10, duration: 260, volume: 50 };

  it('from a button pressed with the mouse: F, M and the arrows act; its own Space stays its own', () => {
    const b = arm(PLAYING);
    b.full.key('f');
    expect(page.fullscreen).toEqual([b.root]);
    b.full.key('m');
    expect(b.sentOf('mute')).toHaveLength(1);
    b.sound.key('ArrowLeft');
    expect(b.sentOf('seekTo')).toHaveLength(1);
    b.full.key(' ');
    b.full.key('Enter');
    expect(b.sentOf('pauseVideo')).toEqual([]);
  });

  it('each key acts once: the catcher, the seek slider and the volume slider', () => {
    const b = arm(PLAYING);
    b.catcher.key(' ');
    expect(b.sentOf('pauseVideo')).toHaveLength(1);
    b.seek.key('ArrowRight');
    expect(b.sentOf('seekTo')).toHaveLength(1);
    b.vol.key('ArrowRight');
    expect(b.sentOf('setVolume')).toEqual([['setVolume', [55]]]);
    expect(b.sentOf('seekTo')).toHaveLength(1);
  });

  it('a chord is the browser\'s: Ctrl+F finds, it does not go fullscreen', () => {
    const b = arm(PLAYING);
    const e = b.catcher.key('f', { ctrlKey: true });
    expect(page.fullscreen).toEqual([]);
    expect(e.defaultPrevented).toBe(false);
  });

  it('a film the hero started (the focus on the page) hands the keys to its catcher as it starts', () => {
    const b = arm({ state: 5, duration: 260 });
    expect(page.activeElement).toBe(body);
    b.say({ state: 1, time: 0.1 });
    expect(page.activeElement).toBe(b.catcher);
  });

  it('through the hold: at the moment the cover lifts', () => {
    const b = arm({ state: 5, duration: 260, level: 'medium' }, CHROME);
    b.say({ state: 1, time: 0.1 });
    expect(page.activeElement).toBe(body); // (the catcher is hidden under the cover)
    vi.advanceTimersByTime(10200);
    b.say({ state: 3 });
    b.say({ state: 1, time: 0.05 });
    expect(b.hold.hidden).toBe(true);
    expect(page.activeElement).toBe(b.catcher);
  });

  it('a press inside the frame hands them over as before; a link the visitor moved to keeps them', () => {
    const b = arm({ state: 5, duration: 260 });
    page.activeElement = b.frame;
    b.say({ state: 1, time: 0.1 });
    expect(page.activeElement).toBe(b.catcher);
    const c = arm({ state: 5, duration: 260 });
    const link = new FakeEl('a');
    page.activeElement = link;
    c.say({ state: 1, time: 0.1 });
    expect(page.activeElement).toBe(link);
  });

  it('a mouse press on FULLSCREEN hands the keys to the catcher; a press by key keeps the focus on the button', () => {
    const b = arm(PLAYING);
    page.activeElement = b.full;
    b.full.fire('click', { detail: 1 });
    expect(page.fullscreen).toEqual([b.root]);
    expect(page.activeElement).toBe(b.catcher);
    b.catcher.key(' ');
    expect(b.sentOf('pauseVideo')).toHaveLength(1);
    const k = arm(PLAYING);
    page.activeElement = k.full;
    k.full.fire('click', { detail: 0 });
    expect(page.activeElement).toBe(k.full);
  });
});

// A FILM IN PARTS (GALAXY), in Chrome on a PC: two bars armed on one programme, as the film page arms them. Part 2 is
// pressed in its frame and held; during its wait the visitor resumes part 1 with the mouse, the programme pauses part 2,
// and the hold lets part 2 go as it stands. Part 2 took the keys from part 1's catcher then, so the next Space played
// part 2, unheld, and the programme paused the part the visitor had chosen.
describe('a part the hold lets go while it stands paused leaves the keys with the part the visitor resumed', () => {
  function makeParts() {
    vi.stubGlobal('navigator', { userAgent: CHROME });
    const one = makeFilm();
    const two = makeFilm();
    body.kids.unshift(one.root); // (makeFilm empties the page: both parts stand on it)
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
    // part 1 is watched (through its own hold) and paused by the visitor
    say(one.frame, { state: 1, time: 0.1 });
    vi.advanceTimersByTime(10200);
    say(one.frame, { state: 3 });
    say(one.frame, { state: 1, time: 0.05 });
    expect(page.activeElement).toBe(one.catcher);
    one.catcher.key(' ');
    say(one.frame, { state: 2, time: 20 });
    return { one, two, say, to };
  }

  it('dropped in its wait: Space pauses part 1 and sends part 2 nothing', () => {
    const { one, two, say, to } = makeParts();
    page.activeElement = two.frame; // (part 2 pressed in its frame: its hold begins)
    say(two.frame, { state: 1, time: 0.1 });
    expect(two.hold.hidden).toBe(false);
    vi.advanceTimersByTime(1900);
    one.play.fire('click', { detail: 1 }); // (part 1 resumed by a mouse press on its PLAY)
    say(one.frame, { state: 1, time: 20 });
    expect(page.activeElement).toBe(one.catcher);
    say(two.frame, { state: 2, time: 2 }); // (the programme pauses part 2: its hold lets it go)
    expect(two.hold.hidden).toBe(true);
    expect(page.activeElement).toBe(one.catcher);
    const before = [to(one.frame, 'pauseVideo'), to(two.frame, 'playVideo')];
    (page.activeElement as FakeEl).key(' ');
    expect(to(one.frame, 'pauseVideo')).toBe(before[0] + 1);
    expect(to(two.frame, 'playVideo')).toBe(before[1]);
  });

  it('released by the clock while paused: the keys stay with part 1 too', () => {
    const { one, two, say, to } = makeParts();
    page.activeElement = two.frame;
    say(two.frame, { state: 1, time: 0.1 });
    vi.advanceTimersByTime(10200); // (its level did not rise: asked again from 0)
    one.play.fire('click', { detail: 1 });
    say(one.frame, { state: 1, time: 20 });
    say(two.frame, { state: 2, time: 0.3 });
    vi.advanceTimersByTime(6000);
    expect(two.hold.hidden).toBe(true);
    expect(page.activeElement).toBe(one.catcher);
    const before = [to(one.frame, 'pauseVideo'), to(two.frame, 'playVideo')];
    (page.activeElement as FakeEl).key(' ');
    expect(to(one.frame, 'pauseVideo')).toBe(before[0] + 1);
    expect(to(two.frame, 'playVideo')).toBe(before[1]);
  });

  it('control: a part pressed in its own frame still takes the keys when it is let go', () => {
    const { two, say } = makeParts();
    page.activeElement = two.frame;
    say(two.frame, { state: 1, time: 0.1 });
    vi.advanceTimersByTime(1900);
    say(two.frame, { state: 2, time: 2 });
    expect(page.activeElement).toBe(two.catcher);
  });
});

// QUICK PRESSES ADD UP: the seek keys stepped from the player's last word, and a seek while the player is already
// buffering, or paused, is heard only at its next report (measured: about 265 ms playing, a second or more paused), so
// two quick presses moved 5 s, not 10, and a held arrow scrubbed only as fast as the player reported.
describe('quick seek key presses add up', () => {
  it('the place shown is the place just asked for, until the player says a time near it or SHOWN_MS pass', () => {
    const shown = { t: 15, until: 1000 + SHOWN_MS };
    expect(standsAt(10, shown, 1100)).toBe(15);
    expect(standsAt(14.2, shown, 1100)).toBe(14.2); // (the player caught up)
    expect(standsAt(10, shown, 1000 + SHOWN_MS)).toBe(10); // (it never said: its own word again)
    expect(standsAt(10, null, 1100)).toBe(10);
  });

  it('paused: two presses on the seek slider with no report between ask for 15 then 20', () => {
    const b = arm(PAUSED);
    b.seek.key('ArrowRight');
    vi.advanceTimersByTime(40);
    b.seek.key('ArrowRight');
    expect(b.sentOf('seekTo')).toEqual([['seekTo', [15, true]], ['seekTo', [20, true]]]);
    expect(b.el.textContent).toBe('0:20');
  });

  it('the same from the catcher, four presses: 15, 20, 25, 30', () => {
    const b = arm(PAUSED);
    for (let n = 0; n < 4; n++) {
      b.catcher.key('ArrowRight');
      vi.advanceTimersByTime(46);
    }
    expect(b.sentOf('seekTo').map(([, a]) => a[0])).toEqual([15, 20, 25, 30]);
  });

  it('a report between the presses is not counted twice; a seek never answered gives way to the player\'s word', () => {
    const b = arm(PAUSED);
    b.seek.key('ArrowRight');
    b.say({ time: 15 });
    b.seek.key('ArrowRight');
    expect(b.sentOf('seekTo').map(([, a]) => a[0])).toEqual([15, 20]);
    const c = arm(PAUSED);
    c.seek.key('ArrowRight');
    vi.advanceTimersByTime(SHOWN_MS + 100);
    c.seek.key('ArrowRight');
    expect(c.sentOf('seekTo').map(([, a]) => a[0])).toEqual([15, 15]);
  });
});

// A right press opens the browser's menu and a middle one its autoscroll; on Windows the release of a right-click
// arrives before the menu (measured in Chrome: pointerdown, pointerup, then contextmenu). Neither may move the film.
describe('the seek track and the volume slider answer the main button only', () => {
  it('a right-click on the seek track leaves the film where it stands', () => {
    const b = arm(PAUSED);
    b.seek.fire('pointerdown', { button: 2, buttons: 2, clientX: 70 });
    b.seek.fire('pointerup', { button: 2, buttons: 0, clientX: 70 });
    expect(b.sentOf('seekTo')).toEqual([]);
  });

  it('a right press on the volume slider leaves the level alone, and never mutes', () => {
    const b = arm(PAUSED);
    b.vol.fire('pointerdown', { button: 2, buttons: 2, clientX: 20 });
    b.vol.fire('pointerup', { button: 2, buttons: 0, clientX: 20 });
    b.vol.fire('pointerdown', { button: 2, buttons: 2, clientX: 0 });
    b.vol.fire('pointerup', { button: 2, buttons: 0, clientX: 0 });
    expect(b.sent).toEqual([]);
  });

  it("a Mac's Control+click (its menu press, reported as the main button) moves neither", () => {
    const b = arm(PAUSED);
    b.seek.fire('pointerdown', { button: 0, ctrlKey: true, clientX: 70 });
    b.seek.fire('pointerup', { button: 0, buttons: 0, ctrlKey: true, clientX: 70 });
    b.vol.fire('pointerdown', { button: 0, ctrlKey: true, clientX: 0 });
    b.vol.fire('pointerup', { button: 0, buttons: 0, ctrlKey: true, clientX: 0 });
    expect(b.sent).toEqual([]);
  });

  it('a middle press on either does nothing', () => {
    const b = arm(PAUSED);
    b.vol.fire('pointerdown', { button: 1, buttons: 4, clientX: 40 });
    b.vol.fire('pointerup', { button: 1, buttons: 0, clientX: 40 });
    b.seek.fire('pointerdown', { button: 1, buttons: 4, clientX: 25 });
    b.seek.fire('pointerup', { button: 1, buttons: 0, clientX: 25 });
    expect(b.sent).toEqual([]);
  });

  it('the main button, a finger and a pen still seek and set the level as before', () => {
    const b = arm(PAUSED);
    b.seek.fire('pointerdown', { button: 0, clientX: 70 });
    b.seek.fire('pointerup', { button: 0, buttons: 0, clientX: 70 });
    b.vol.fire('pointerdown', { button: 0, clientX: 20 });
    b.vol.fire('pointerup', { button: 0, buttons: 0, clientX: 20 });
    expect(b.sentOf('seekTo')).toEqual([['seekTo', [182, true]]]);
    expect(b.sentOf('setVolume')).toEqual([['setVolume', [20]]]);
    const t = arm(PAUSED);
    t.seek.fire('pointerdown', { button: 0, pointerType: 'touch', clientX: 50 });
    t.seek.fire('pointerup', { button: 0, buttons: 0, pointerType: 'touch', clientX: 50 });
    t.seek.fire('pointerdown', { button: 0, pointerType: 'pen', clientX: 25 });
    t.seek.fire('pointerup', { button: 0, buttons: 0, pointerType: 'pen', clientX: 25 });
    expect(t.sentOf('seekTo')).toEqual([['seekTo', [130, true]], ['seekTo', [65, true]]]);
  });
});
