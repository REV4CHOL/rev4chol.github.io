import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { mountHud } from '../src/shell/hud';
import { initCursor, setCursorLabel } from '../src/shell/cursor';
import { music } from '../src/lib/music';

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
  get parentElement(): El | null { return this.parent; }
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
  vi.stubGlobal('document', { createElement: (t: string) => new El(t), body, documentElement: new El('html'), addEventListener: () => undefined, getElementsByTagName: () => [] });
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
    expect(read).toMatch(/SFX (ON|OFF)/);
    expect(read).toMatch(/MUSIC (ON|OFF)/);
    expect(read).toContain('MOTION ON');
    for (const e of body.all()) if (hidden(e)) expect(pressable(e), `${e.tag}#${e.id}`).toBe(false); // (nothing pressable is hidden)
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
