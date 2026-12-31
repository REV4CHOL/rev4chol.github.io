import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// A ZOOMED PAGE CAN ALWAYS BE ZOOMED BACK (owner, 2026-12-23, on an iPhone: "Cant zoom out. Stuck"; "I pinched"). The
// strip and the wall take every touch, so a page zoomed from the foot, the header or the loading screen had no way
// back. What a browser does with the class is checked on a build; Safari cannot be run here.

const read = (f: string) => readFileSync(f, 'utf8').replace(/\r\n/g, '\n');
const css = read('src/styles/components.css');
const base = read('src/styles/base.css');

beforeEach(() => { vi.resetModules(); });
afterEach(() => { vi.unstubAllGlobals(); });

type Fns = Record<string, (() => void)[]>;
function stubPage(scale: number | undefined) {
  const on = (into: Fns) => (t: string, f: () => void) => { (into[t] ??= []).push(f); };
  const win: Fns = {}, view: Fns = {}, doc: Fns = {};
  const classes = new Set<string>();
  let writes = 0;
  const visualViewport = scale === undefined ? undefined : { scale, addEventListener: on(view) };
  vi.stubGlobal('window', { visualViewport, addEventListener: on(win) });
  vi.stubGlobal('document', {
    documentElement: { classList: { contains: (c: string) => classes.has(c), toggle: (c: string, want: boolean) => { writes++; if (want) classes.add(c); else classes.delete(c); } } },
    addEventListener: on(doc),
  });
  const fire = (m: Fns, t: string) => { for (const f of m[t] ?? []) f(); };
  return { win, view, doc, fire, visualViewport: visualViewport as { scale: number }, zoomed: () => classes.has('rvl-zoomed'), pans: () => classes.has('rvl-zoomed-far'), writes: () => writes };
}

describe('is the page zoomed (lib/page-zoom.ts)', () => {
  it('above 1.01 only; never where nobody can say', async () => {
    const { isZoomed, pageZoomed } = await import('../src/lib/page-zoom');
    expect([1.02, 2, 5].map(isZoomed)).toEqual([true, true, true]);
    expect([1, 1.01, 0.5, undefined, NaN].map(isZoomed)).toEqual([false, false, false, false, false]);
    expect(pageZoomed()).toBe(false); // (no window here)
    stubPage(undefined);
    expect(pageZoomed()).toBe(false); // (a browser with no visualViewport)
    stubPage(3);
    expect(pageZoomed()).toBe(true);
  });

  it('worth a finger to move about in above 1.15 only', async () => {
    const { zoomWorthPanning } = await import('../src/lib/page-zoom');
    expect([1.16, 1.5, 5].map(zoomWorthPanning)).toEqual([true, true, true]);
    expect([1, 1.03, 1.15, undefined, NaN].map(zoomWorthPanning)).toEqual([false, false, false, false, false]);
  });

  it('a hair over 1 is zoomed but hands no finger over; both classes go with the zoom', async () => {
    const p = stubPage(1);
    (await import('../src/lib/page-zoom')).armPageZoom();
    const at = (scale: number) => { p.visualViewport.scale = scale; p.fire(p.view, 'resize'); return [p.zoomed(), p.pans()]; };
    expect(at(1.03)).toEqual([true, false]);
    expect(at(1.5)).toEqual([true, true]);
    expect(at(1.1)).toEqual([true, false]);
    expect(at(1)).toEqual([false, false]);
  });

  it("the class follows the viewport's own events both ways, and is written only when it changes", async () => {
    const p = stubPage(1);
    const { armPageZoom } = await import('../src/lib/page-zoom');
    armPageZoom();
    armPageZoom(); // (armed once)
    expect(p.view.resize).toHaveLength(1);
    expect([p.zoomed(), p.writes()]).toEqual([false, 0]);
    p.visualViewport.scale = 2.4;
    p.fire(p.view, 'resize');
    p.fire(p.view, 'scroll');
    expect([p.zoomed(), p.writes()]).toEqual([true, 2]); // (one write a class)
    p.visualViewport.scale = 1;
    p.fire(p.view, 'resize');
    expect([p.zoomed(), p.writes()]).toEqual([false, 4]);
  });

  it('a viewport event that never came costs one touch at most: every other moment reads the scale again', async () => {
    const p = stubPage(1);
    const { armPageZoom } = await import('../src/lib/page-zoom');
    armPageZoom();
    for (const [where, t] of [[p.win, 'touchstart'], [p.win, 'touchend'], [p.win, 'touchcancel'], [p.win, 'pageshow'], [p.win, 'resize'], [p.win, 'orientationchange'], [p.doc, 'visibilitychange']] as const) {
      p.visualViewport.scale = 3;
      p.fire(where, t);
      expect(p.zoomed(), t).toBe(true);
      p.visualViewport.scale = 1;
      p.fire(where, t);
      expect(p.zoomed(), t).toBe(false);
    }
  });

  it('a page that opens zoomed says so at once', async () => {
    const p = stubPage(2);
    (await import('../src/lib/page-zoom')).armPageZoom();
    expect(p.zoomed()).toBe(true);
  });

  it('every page arms it, before its loading screen stands (that screen can be pinched too)', () => {
    const page = read('src/shell/page.ts');
    const start = page.indexOf('export function startPage(');
    expect(page.indexOf('armPageZoom();', start)).toBeGreaterThan(start);
    expect(page.indexOf('armPageZoom();', start)).toBeLessThan(page.indexOf('runBoot(tasks', start));
  });
});

describe('the styles hand the touches back while the page is zoomed', () => {
  it('every surface that takes them all, in one block with no media query, above the reveal', () => {
    const rule = 'html.rvl-zoomed-far .rl-strip, html.rvl-zoomed #floor,\nhtml.rvl-zoomed body.page-about { touch-action: auto; }';
    const at = css.indexOf(rule);
    expect(at).toBeGreaterThan(0);
    expect(at).toBeLessThan(css.lastIndexOf('body { visibility: visible; }'));
    // (Pixi writes `none` on its canvas inline)
    // ABOUT's film (2026-12-31, on a phone too): the page and the film both hand the fingers back, by more weight than film.css takes them with
    expect(css).toContain('\nhtml.rvl-zoomed.rvl-film, html.rvl-zoomed .film { touch-action: auto; }');
    expect(read('src/styles/film.css')).toMatch(/\n  html\.rvl-film \{ touch-action: none; [^}]*\}\n  \.film \{ touch-action: none; /);
    expect(read('src/about/film/tablet.ts')).toContain('if (e.cancelable && !pageZoomed()) e.preventDefault();');
    expect(css).toContain('\nhtml.rvl-zoomed #floor canvas { touch-action: auto !important; }');
    expect(css).toContain('\nhtml.rvl-zoomed #hero-host canvas { touch-action: auto !important; }'); // (home.html, at rest)
    const bare = css.slice(0, at).replace(/\/\*[\s\S]*?\*\//g, '');
    expect(bare.split('{').length).toBe(bare.split('}').length); // (outside every @media)
  });

  it("at the page's own size the wall, STORY and the strip keep every touch: a pinch on the strip does nothing there (owner, 2026-12-23: 'Strip ignores pinch-in')", () => {
    expect(css).toMatch(/\n#floor \{[^}]*touch-action: none;/);
    expect(read('src/styles/story.css')).toMatch(/\nbody\.page-about \{[^}]*touch-action: none;/);
    expect(css).toMatch(/\n\.rl-strip \{[^}]*touch-action: none;/);
  });

  it('zoomed from elsewhere, the strip hands the two fingers back, so the page can always be pinched back; one finger stays its own until the zoom is worth panning', () => {
    const back = '\nhtml.rvl-zoomed .rl-strip { touch-action: pinch-zoom; }';
    const at = css.indexOf(back);
    const far = css.indexOf('html.rvl-zoomed-far .rl-strip, html.rvl-zoomed #floor,');
    expect(at).toBeGreaterThan(0);
    expect(at).toBeLessThan(far); // (equal weight: the later rule wins where the zoom is far)
    const bare = css.slice(0, at).replace(/\/\*[\s\S]*?\*\//g, '');
    expect(bare.split('{').length).toBe(bare.split('}').length); // (outside every @media)
    expect(css).not.toMatch(/\n\.rl-strip \{[^}]*touch-action: pinch-zoom;/); // (never at the page's own size)
  });

  it('two quick taps on a control never zoom the page, and the rule outweighs no control that takes its own touches', () => {
    expect(base).toContain(":where(a, button, input, select, textarea, summary, label, [role=\"button\"]) { touch-action: manipulation; }");
  });
});
