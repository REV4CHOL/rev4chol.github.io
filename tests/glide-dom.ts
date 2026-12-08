import { vi } from 'vitest';
import type { NavStop } from '../src/lib/swipe-nav';

// A small stand-in for the page that `armGlideNav` (src/lib/swipe-nav.ts) arms on, for the glide's behaviour tests:
// the suite runs in node. Elements keep their inline style and classes as plain values, and the window and the
// document keep their listeners, so a test hands them events the way a browser would. What a real browser does with
// them (its back cache, its zoom) is checked on a build, not here.

type Handler = (e: unknown) => void;

/** The menu's order, which is the glide's chain (navNeighbors): the site's own five pages. */
export const NAV: NavStop[] = [
  { label: 'HOMEPAGE', href: '/index.html' },
  { label: 'WORK', href: '/works.html' },
  { label: 'ABOUT', href: '/about.html' },
  { label: 'CONTACT', href: '/contact.html' },
  { label: 'STORY', href: '/story.html' },
];

/** One write to an element's inline style, with the transition that stood when it was made. */
export interface StyleWrite { key: string; value: string; transition: string }

export class GlideEl {
  /** Every write to the inline style, in order: a test can ask what stood when the transform was put back. */
  readonly writes: StyleWrite[] = [];
  readonly style: Record<string, string> = new Proxy({} as Record<string, string>, {
    // (an inline style never set reads as '', as in a browser)
    get: (s, key) => (typeof key === 'string' ? s[key] ?? '' : undefined),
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
  setAttribute(): void { /* (nothing here reads an attribute back) */ }
  append(...els: GlideEl[]): void { this.children.push(...els); }
  addEventListener(): void { /* (the cue's own press is not what these tests drive) */ }
}

export interface GlidePage {
  body: GlideEl;
  /** What the page scrolls: `document.scrollingElement`. */
  scroller: { scrollTop: number; scrollHeight: number };
  location: { href: string; pathname: string };
  /** The station card behind the page. */
  panel(): GlideEl;
  /** The glide's own debug handle (`window.rvlGlide`). */
  glide(): { committed(): boolean; engagedDir(): number };
  /** Hands the window an event (wheel, pageshow). */
  window(type: string, e: object): void;
  /** Hands the document an event (the pointer's). */
  document(type: string, e: object): void;
}

/** A page at `path`, 900 px high, its window, document, address and fetch stubbed for the test. */
export function stubPage(path: string, scroll = { scrollTop: 0, scrollHeight: 900 }): GlidePage {
  const onWindow: Record<string, Handler[]> = {};
  const onDocument: Record<string, Handler[]> = {};
  const html = new GlideEl();
  const body = new GlideEl();
  const scroller = { ...scroll };
  const location = { href: path, pathname: path };
  const win: Record<string, unknown> = {
    innerHeight: 900,
    addEventListener: (type: string, f: Handler) => { (onWindow[type] ??= []).push(f); },
    setTimeout: (f: () => void, ms: number) => setTimeout(f, ms),
    scrollBy: () => {},
  };
  vi.stubGlobal('window', win);
  vi.stubGlobal('document', {
    documentElement: html,
    body,
    scrollingElement: scroller,
    createElement: () => new GlideEl(),
    addEventListener: (type: string, f: Handler) => { (onDocument[type] ??= []).push(f); },
  });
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
    glide: () => win.rvlGlide as { committed(): boolean; engagedDir(): number },
    window: (type, e) => { for (const f of onWindow[type] ?? []) f(e); },
    document: (type, e) => { for (const f of onDocument[type] ?? []) f(e); },
  };
}

/** One wheel event as Chrome hands it to the page (pixels; `ctrlKey` held for the browser's zoom and a pinch). */
export function wheel(page: GlidePage, deltaY: number, ctrlKey = false): void {
  page.window('wheel', { deltaY, deltaX: 0, deltaMode: 0, ctrlKey });
}
