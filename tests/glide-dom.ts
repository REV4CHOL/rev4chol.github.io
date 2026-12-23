import { vi } from 'vitest';
import type { NavStop } from '../src/lib/swipe-nav';

// A small stand-in for the page that `armGlideNav` (src/lib/swipe-nav.ts) arms on, for the glide's behaviour tests:
// the suite runs in node. Elements keep their inline style and classes as plain values, and the window and the
// document keep their listeners, so a test hands them events the way a browser would. What a real browser does with
// them (its back cache, its zoom) is checked on a build, not here.

type Handler = (e: unknown) => void;

/** The menu's order, which is the glide's chain (navNeighbors): the site's own four pages (HOMEPAGE left it on 2026-12-23). */
export const NAV: NavStop[] = [
  { label: 'WORK', href: '/works.html' },
  { label: 'ABOUT', href: '/about.html' },
  { label: 'CONTACT', href: '/contact.html' },
  { label: 'STORY', href: '/story.html' },
];

/** One write to an element's inline style, with the transition that stood when it was made. */
export interface StyleWrite { key: string; value: string; transition: string }

/** The element that has the keyboard's focus on the page last stubbed (null: none, the body has it). */
let focused: GlideEl | null = null;

export class GlideEl {
  /** Its tag, as `document.createElement` was handed it. */
  readonly tag: string;
  /** Where Tab may land: a link is in the order (0), any other element is not (-1), until a script says otherwise. */
  tabIndex: number;
  /** How many times a script took the focus away from it. */
  blurs = 0;
  private attrs = new Map<string, string>();
  constructor(tag = 'div') {
    this.tag = tag;
    this.tabIndex = tag === 'a' ? 0 : -1;
  }
  /** Every write to the inline style, in order: a test can ask what stood when the transform was put back. */
  readonly writes: StyleWrite[] = [];
  readonly style: Record<string, string> = new Proxy({} as Record<string, string>, {
    // (an inline style never set reads as '', as in a browser)
    // (a custom property goes in and out by its own two calls, as in a browser)
    get: (s, key) => {
      if (key === 'setProperty') return (k: string, v: string) => { s[k] = String(v); };
      if (key === 'removeProperty') return (k: string) => { delete s[k]; };
      return typeof key === 'string' ? s[key] ?? '' : undefined;
    },
    set: (s, key, value) => {
      if (typeof key === 'string') {
        this.writes.push({ key, value: String(value), transition: s.transition ?? '' });
        s[key] = String(value);
      }
      return true;
    },
  });
  dataset: Record<string, string> = {};
  textContent = '';
  href = '';
  children: GlideEl[] = [];
  private classes = new Set<string>();
  readonly classList = {
    add: (...names: string[]) => { for (const n of names) this.classes.add(n); },
    remove: (...names: string[]) => { for (const n of names) this.classes.delete(n); },
    toggle: (name: string, on?: boolean) => {
      const want = on ?? !this.classes.has(name);
      if (want) this.classes.add(name);
      else this.classes.delete(name);
      return want;
    },
    contains: (name: string) => this.classes.has(name),
  };
  get className(): string { return [...this.classes].join(' '); }
  set className(v: string) { this.classes = new Set(v.split(/\s+/).filter(Boolean)); }
  setAttribute(key: string, value: string): void { this.attrs.set(key, String(value)); }
  getAttribute(key: string): string | null { return this.attrs.get(key) ?? null; }
  removeAttribute(key: string): void { this.attrs.delete(key); }
  /** The keyboard's focus comes here (a Tab, or a press of the element). */
  focus(): void { focused = this; }
  blur(): void {
    this.blurs++;
    if (focused === this) focused = null;
  }
  append(...els: GlideEl[]): void { this.children.push(...els); }
  private listeners: Record<string, Handler[]> = {};
  addEventListener(type: string, f: Handler): void { (this.listeners[type] ??= []).push(f); }
  /** Hands the element an event (a press of the cue). */
  fire(type: string, e: object): void { for (const f of this.listeners[type] ?? []) f(e); }
}

export interface GlidePage {
  body: GlideEl;
  /** What the page scrolls: `document.scrollingElement`. */
  scroller: { scrollTop: number; scrollHeight: number };
  location: { href: string; pathname: string };
  /** The station card behind the page. */
  panel(): GlideEl;
  /** The cue at the screen's foot (on a page with a next page). */
  cue(): GlideEl;
  /** The glide's own debug handle (`window.rvlGlide`). */
  glide(): { committed(): boolean; engagedDir(): number };
  /** Hands the window an event (wheel, pageshow). */
  window(type: string, e: object): void;
  /** Hands the document an event (the pointer's). */
  document(type: string, e: object): void;
  /** Another app or tab comes in front of the page, or the page is shown again. */
  hide(hidden: boolean): void;
}

/** A page at `path`, 900 px high, its window, document, address and fetch stubbed for the test. */
export function stubPage(path: string, scroll = { scrollTop: 0, scrollHeight: 900 }): GlidePage {
  const onWindow: Record<string, Handler[]> = {};
  const onDocument: Record<string, Handler[]> = {};
  const html = new GlideEl('html');
  const body = new GlideEl('body');
  const scroller = { ...scroll };
  const location = { href: path, pathname: path };
  focused = null;
  const win: Record<string, unknown> = {
    innerHeight: 900,
    addEventListener: (type: string, f: Handler) => { (onWindow[type] ??= []).push(f); },
    setTimeout: (f: () => void, ms: number) => setTimeout(f, ms),
    scrollBy: () => {},
  };
  vi.stubGlobal('window', win);
  const doc = {
    hidden: false,
    documentElement: html,
    body,
    scrollingElement: scroller,
    createElement: (tag: string) => new GlideEl(tag),
    addEventListener: (type: string, f: Handler) => { (onDocument[type] ??= []).push(f); },
    // (as in a browser, the body answers when nothing else has the focus)
    get activeElement() { return focused ?? body; },
  };
  vi.stubGlobal('document', doc);
  vi.stubGlobal('location', location);
  vi.stubGlobal('fetch', () => Promise.resolve());
  return {
    body,
    scroller,
    location,
    panel: () => {
      const p = html.children.find((c) => c.classList.contains('glide-panel'));
      if (!p) throw new Error('the glide put no station card on the page');
      return p;
    },
    cue: () => {
      const c = body.children.find((e) => e.classList.contains('swipe-cue'));
      if (!c) throw new Error('the glide put no cue on the page');
      return c;
    },
    glide: () => win.rvlGlide as { committed(): boolean; engagedDir(): number },
    window: (type, e) => { for (const f of onWindow[type] ?? []) f(e); },
    document: (type, e) => { for (const f of onDocument[type] ?? []) f(e); },
    hide: (hidden) => { doc.hidden = hidden; for (const f of onDocument.visibilitychange ?? []) f({}); },
  };
}

/** One wheel event as Chrome hands it to the page (pixels; `ctrlKey` held for the browser's zoom and a pinch). */
export function wheel(page: GlidePage, deltaY: number, ctrlKey = false): void {
  page.window('wheel', { deltaY, deltaX: 0, deltaMode: 0, ctrlKey });
}
