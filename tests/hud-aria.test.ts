import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { mountHud } from '../src/shell/hud';
import { initCursor, setCursorLabel } from '../src/shell/cursor';
import { music } from '../src/lib/music';
import { sound } from '../src/lib/sound';

// The review's walkthroughs, 2026-12-08, read Chrome's accessibility tree: the site's cursor (its tag, ENTER ▸, and its
// X Y readout) and the HUD's foot readouts (the pointer's X:Y and a timecode rewritten 24 times a second) stood in it as
// the page's own text. They are pictures for the eye, so they are hidden from a screen reader; the switch row (SFX,
// MUSIC, MOTION) must stay reachable, pressable and say its state.

/** A stand-in element: enough of the DOM for the HUD and the cursor to mount in node. Markup handed to innerHTML is
 *  parsed into child elements, so what a screen reader is shown can be read off the tree. */
class El {
  attrs = new Map<string, string>();
  children: (El | string)[] = [];
  parent: El | null = null;
  style: Record<string, string> = {};
  private ls = new Map<string, ((e: unknown) => void)[]>();
  constructor(public tag: string) {}
  get id(): string { return this.attrs.get('id') ?? ''; }
  set id(v: string) { this.attrs.set('id', v); }
  get className(): string { return this.attrs.get('class') ?? ''; }
  set className(v: string) { this.attrs.set('class', v); }
  get classList() {
    const list = () => this.className.split(/\s+/).filter(Boolean);
    const put = (c: string, on: boolean) => { const l = list().filter((x) => x !== c); if (on) l.push(c); this.className = l.join(' '); return on; };
    return { contains: (c: string) => list().includes(c), add: (c: string) => { put(c, true); }, toggle: (c: string, on?: boolean) => put(c, on ?? !list().includes(c)) };
  }
  setAttribute(k: string, v: string): void { this.attrs.set(k, String(v)); }
  getAttribute(k: string): string | null { return this.attrs.get(k) ?? null; }
  hasAttribute(k: string): boolean { return this.attrs.has(k); }
  set innerHTML(html: string) { this.children = parse(html, this); }
  get textContent(): string { return this.children.map((c) => (typeof c === 'string' ? c : c.textContent)).join(''); }
  set textContent(v: string) { this.children = [String(v)]; }
  /** the first text inside, as the page has it: a node written in place (`written`: how often) */
  written = 0;
  get firstChild(): { data: string } | El | null {
    const e = this, c = this.children[0];
    if (typeof c !== 'string') return c ?? null;
    return { get data() { return e.children[0] as string; }, set data(v: string) { e.children[0] = String(v); e.written++; } };
  }
  get parentElement(): El | null { return this.parent; }
  after(e: El): void { const p = this.parent!; e.parent = p; p.children.splice(p.children.indexOf(this) + 1, 0, e); }
  append(...els: El[]): void { for (const e of els) { e.parent = this; this.children.push(e); } }
  addEventListener(type: string, cb: (e: unknown) => void): void { this.ls.set(type, [...(this.ls.get(type) ?? []), cb]); }
  fire(type: string): void { for (const cb of this.ls.get(type) ?? []) cb({}); }
  /** '#id', '.class' or a tag name, searched depth first. */
  querySelector(sel: string): El | null { return this.all().find((e) => (sel.startsWith('#') ? e.id === sel.slice(1) : sel.startsWith('.') ? e.classList.contains(sel.slice(1)) : e.tag === sel)) ?? null; }
  all(): El[] { return this.children.flatMap((c) => (typeof c === 'string' ? [] : [c, ...c.all()])); }
}

function parse(html: string, owner: El): (El | string)[] {
  const top: (El | string)[] = [];
  const open: El[] = [];
  for (const m of html.matchAll(/<(\/?)([a-z]+)([^>]*)>|([^<]+)/g)) {
    const into = open.length ? open[open.length - 1].children : top;
    if (m[4] !== undefined) { into.push(m[4]); continue; }
    if (m[1]) { open.pop(); continue; }
    const el = new El(m[2]);
    el.parent = open.length ? open[open.length - 1] : owner;
    for (const a of m[3].matchAll(/([\w-]+)="([^"]*)"/g)) el.attrs.set(a[1], a[2]);
    into.push(el);
    open.push(el);
  }
  return top;
}

/** Hidden from a screen reader: the element or any element around it says aria-hidden="true". */
const hidden = (e: El): boolean => { for (let n: El | null = e; n; n = n.parent) if (n.getAttribute('aria-hidden') === 'true') return true; return false; };
/** The text a screen reader can reach. */
const exposed = (e: El): string => (e.getAttribute('aria-hidden') === 'true' ? '' : e.children.map((c) => (typeof c === 'string' ? c : exposed(c))).join(''));
const pressable = (e: El): boolean => ['a', 'button', 'input', 'select', 'textarea'].includes(e.tag) || e.hasAttribute('tabindex');

let body: El;
const winLs = new Map<string, ((e: unknown) => void)[]>();
/** Fires a window event at the listeners the page registered, in their order. */
const fireWindow = (type: string, e: unknown) => { for (const cb of winLs.get(type) ?? []) cb(e); };

beforeEach(() => {
  vi.useFakeTimers();
  body = new El('body');
  winLs.clear();
  vi.stubGlobal('window', { addEventListener: (t: string, cb: (e: unknown) => void) => { winLs.set(t, [...(winLs.get(t) ?? []), cb]); }, matchMedia: () => ({ matches: true }) });
  vi.stubGlobal('document', { createElement: (t: string) => new El(t), body, documentElement: new El('html'), querySelector: (s: string) => body.querySelector(s === 'header.nav' ? 'header' : s), addEventListener: () => undefined, getElementsByTagName: () => [] });
  const m = new Map<string, string>();
  vi.stubGlobal('sessionStorage', { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { m.set(k, v); } });
});
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

describe("a screen reader is not read the HUD's foot readouts, and keeps the switches", () => {
  it("the pointer's X:Y and the running timecode are hidden; SFX, MUSIC and MOTION stay buttons that say their state", () => {
    const hud = mountHud();
    hud.setCoords(412, 96);
    vi.advanceTimersByTime(500); // (the timecode has been rewritten a dozen times)
    const read = exposed(body);
    expect(read).not.toMatch(/X:\d{4} Y:\d{4}/);
    expect(read).not.toMatch(/\d\d:\d\d:\d\d:\d\d/);
    for (const id of ['hud-snd', 'hud-mus', 'hud-mtn']) {
      const b = body.querySelector(`#${id}`);
      expect(b?.tag, id).toBe('button');
      expect(hidden(b!), id).toBe(false);
      expect(b!.getAttribute('aria-pressed'), id).toMatch(/^(true|false)$/);
    }
    // one name each, whatever the state: aria-pressed alone carries it
    expect(['hud-snd', 'hud-mus', 'hud-mtn'].map((id) => body.querySelector(`#${id}`)!.getAttribute('aria-label'))).toEqual(['SFX', 'MUSIC', 'MOTION']);
    expect(read).toMatch(/SFX (ON|OFF)/);
    expect(read).toMatch(/MUSIC (ON|OFF)/);
    expect(read).toContain('MOTION ON');
    for (const e of body.all()) if (hidden(e)) expect(pressable(e), `${e.tag}#${e.id}`).toBe(false); // (nothing pressable is hidden)
  });
});

// Measured 2026-12-29 on a simulated old laptop: the two were written 34 times a second with nothing moving, a new text
// node each time, and each time the whole page was laid out again: a tenth of its main thread.
describe('the foot readouts write only what changed, into the text that is there', () => {
  it('the same place written again changes nothing; another place writes once', () => {
    const hud = mountHud(), at = body.querySelector('#hud-coords')!;
    hud.setCoords(0, 0);
    expect(at.written).toBe(0);
    hud.setCoords(412.9, -96);
    expect(at.textContent).toBe('X:0412 Y:0096');
    for (let i = 0; i < 10; i++) hud.setCoords(412.1, -96.4);
    expect(at.written).toBe(1);
  });
  it('the timecode runs on, one write a step', () => {
    mountHud();
    const tc = body.querySelector('#hud-tc')!;
    vi.advanceTimersByTime(1000);
    expect(tc.textContent).toMatch(/^00:00:0[01]:\d\d$/);
    expect(tc.written).toBeGreaterThan(20); expect(tc.written).toBeLessThanOrEqual(24);
  });
});

// The audit of 2026-12-23, walked with Tab: the switches stand right under the menu and came last, after the whole page.
describe('Tab reaches the switches right after the menu', () => {
  it('the switch row follows the header, before the page', () => {
    body.append(new El('header'), new El('main'));
    mountHud();
    const at = (f: (e: El) => boolean) => body.children.findIndex((e) => typeof e !== 'string' && f(e));
    expect(at((e) => e.classList.contains('hud-tr'))).toBe(at((e) => e.tag === 'header') + 1);
    expect(at((e) => e.classList.contains('hud-tr'))).toBeLessThan(at((e) => e.tag === 'main'));
  });
});

// The same walkthroughs: switched off on WORK, then Back, the restored page's switch still said MUSIC ON (pressed).
describe('after Back or Forward the MUSIC switch says the choice as it is now', () => {
  it('a restore re-reads it (the page tells the music first, as page.ts does), a fresh show changes nothing', () => {
    window.addEventListener('pageshow', (e) => { if (e.persisted) music.restored(); }); // (page.ts, registered before the shell mounts)
    music.enabled = true; // (on when this page was loaded)
    mountHud();
    const mus = body.querySelector('#hud-mus')!;
    expect(mus.textContent).toBe('MUSIC ON');
    fireWindow('pageshow', { persisted: false });
    expect(mus.textContent).toBe('MUSIC ON');
    fireWindow('pageshow', { persisted: true }); // (this stand-in's store holds no 'on': switched off elsewhere)
    expect(music.enabled).toBe(false);
    expect(mus.textContent).toBe('MUSIC OFF');
    expect(mus.getAttribute('aria-pressed')).toBe('false');
  });
});

// The quality-of-life round's check, read headless in Chrome's engine on a PC and on a touch phone: SFX and MOTION
// pressed on CONTACT, then Back to ABOUT from the back cache. ABOUT still said SFX ON and MOTION ON, its effects still
// sounded with 'off' stored, and its motion ran with 'calm' stored: no page head runs on such a show, the effects read
// their choice only as the site loads, and each page wires its motion as it mounts.
describe('after Back or Forward the SFX and MOTION switches follow a choice made on another page', () => {
  let reload: ReturnType<typeof vi.fn>;
  /** The stored choices as another page left them. */
  const stored = (m: Record<string, string>) => vi.stubGlobal('localStorage', { getItem: (k: string) => m[k] ?? null, setItem: (k: string, v: string) => { m[k] = v; } });
  /** The page's own listener comes first, as page.ts registers it before the shell mounts. */
  const mountAsPageDoes = () => {
    window.addEventListener('pageshow', (e) => { if ((e as PageTransitionEvent).persisted) music.restored(); });
    return mountHud();
  };
  const switchOf = (id: string) => body.querySelector(`#${id}`)!;

  beforeEach(() => {
    reload = vi.fn();
    vi.stubGlobal('location', { reload });
    sound.enabled = true;
    music.enabled = false;
  });
  afterEach(() => { sound.enabled = true; music.enabled = false; });

  it('SFX switched off elsewhere: the restored page falls silent and says so; switched on again, it says that', () => {
    mountAsPageDoes();
    const snd = switchOf('hud-snd');
    expect(snd.textContent).toBe('SFX ON');
    stored({ 'rvl-sound-v2': 'off' });
    fireWindow('pageshow', { persisted: true });
    expect(sound.enabled).toBe(false);
    expect(snd.textContent).toBe('SFX OFF');
    expect(snd.getAttribute('aria-pressed')).toBe('false');
    stored({ 'rvl-sound-v2': 'on' });
    fireWindow('pageshow', { persisted: true });
    expect(sound.enabled).toBe(true);
    expect(snd.textContent).toBe('SFX ON');
    expect(snd.getAttribute('aria-pressed')).toBe('true');
    expect(reload).not.toHaveBeenCalled(); // (the effects need no reload)
  });

  it('MOTION switched to calm elsewhere: the restored page reloads once, the re-wire a press of the switch does', () => {
    mountAsPageDoes();
    expect(switchOf('hud-mtn').textContent).toBe('MOTION ON');
    stored({ 'rvl-motion': 'calm' });
    fireWindow('pageshow', { persisted: true });
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('MOTION switched back to full elsewhere: a page mounted calm reloads once too', () => {
    (document.documentElement as unknown as El).classList.add('rvl-calm'); // (the head stamped it at this page's load)
    mountAsPageDoes();
    expect(switchOf('hud-mtn').textContent).toBe('MOTION OFF');
    stored({ 'rvl-motion': 'full' });
    fireWindow('pageshow', { persisted: true });
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('nothing changed elsewhere: no reload, and every switch says what it said', () => {
    mountAsPageDoes();
    stored({ 'rvl-motion': 'full', 'rvl-sound-v2': 'on' });
    fireWindow('pageshow', { persisted: true });
    stored({}); // (a visitor who never pressed a switch)
    fireWindow('pageshow', { persisted: true });
    expect(reload).not.toHaveBeenCalled();
    expect(switchOf('hud-snd').textContent).toBe('SFX ON');
    expect(switchOf('hud-mtn').textContent).toBe('MOTION ON');
  });

  it("a fresh show (not from the back cache) is left alone: the page's load has just read every choice", () => {
    mountAsPageDoes();
    stored({ 'rvl-motion': 'calm', 'rvl-sound-v2': 'off' });
    fireWindow('pageshow', { persisted: false });
    expect(reload).not.toHaveBeenCalled();
    expect(sound.enabled).toBe(true);
    expect(switchOf('hud-snd').textContent).toBe('SFX ON');
  });

  it('storage that cannot be read keeps the choices as they were: no reload, no change', () => {
    mountAsPageDoes();
    vi.stubGlobal('localStorage', { getItem: () => { throw new Error('blocked'); }, setItem: () => { throw new Error('blocked'); } });
    fireWindow('pageshow', { persisted: true });
    expect(reload).not.toHaveBeenCalled();
    expect(sound.enabled).toBe(true);
    expect(switchOf('hud-snd').textContent).toBe('SFX ON');
    expect(switchOf('hud-mtn').textContent).toBe('MOTION ON');
  });
});

describe("a screen reader is not read the site's cursor", () => {
  it('the cross, its tag and its readout are hidden whole, and nothing in them can be pressed', () => {
    initCursor();
    const c = body.querySelector('#cursor');
    expect(c).not.toBeNull();
    setCursorLabel('ENTER ▸');
    expect(c!.textContent).toContain('ENTER ▸'); // (still drawn for the eye)
    expect(exposed(body)).not.toContain('ENTER');
    expect(hidden(c!)).toBe(true);
    expect(c!.all().some(pressable)).toBe(false);
  });
});
