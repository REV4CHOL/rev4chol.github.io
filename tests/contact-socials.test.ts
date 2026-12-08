import { readFileSync } from 'node:fs';
import { afterAll, describe, expect, it, vi } from 'vitest';

// CONTACT'S AUX PILLS NEVER RUN OFF A PHONE (the overnight sweep, 2026-12-08: on a 360 px Android phone YOUTUBE's
// rounded end was cut by 9.6 px, at 320 px only YOUT showed; nothing scrolled sideways, because html and body clip,
// so a scrollWidth check passed anyway). The pills were written with nothing between them, so the three were one
// unbreakable run, 364 px wide at every screen width. Now each pill stands in a cell of its own and, on a phone, the
// cells are a wrapping row: the last pill goes down a line, whole, only where it would cross the screen's edge. At
// 375 px the row already runs into the console's right padding (YOUTUBE 5.4 px from the edge), so the row may still
// do that: shrunk to its column it would break at 375 and 390 px, where it stands whole today.

// The page, over a stand-in DOM: every module it imports that needs a browser is a stand-in, the pure ones
// (escape, rng, dossier) are real, and startPage hands over the page's own function to run.
const h = vi.hoisted(() => {
  class El {
    innerHTML = '';
    textContent = '';
    href = '';
    className = '';
    dataset: Record<string, string> = {};
    style: Record<string, string> = {};
    children: El[] = [];
    classList = { add: () => undefined, remove: () => undefined };
    append(...xs: El[]): void { this.children.push(...xs); }
    addEventListener(): void { /* (no press in this test) */ }
    setAttribute(): void { /* (nothing read back) */ }
  }
  return { El, els: new Map<string, El>(), main: null as null | ((ctx: unknown) => void) };
});
vi.mock('../src/shell/page', () => ({ startPage: (_key: string, main: (ctx: unknown) => void) => { h.main = main; } }));
vi.mock('../src/lib/env', () => ({ reducedMotion: () => true }));
vi.mock('../src/lib/scramble', () => ({ scrambleEl: () => Promise.resolve() }));
vi.mock('../src/lib/sound', () => ({ sound: { click: () => undefined, level: () => 0 } }));
vi.mock('../src/lib/poster-lock', () => ({ armPosterLock: () => undefined }));
vi.mock('../src/lib/stamps', () => ({ armStamps: () => undefined }));
vi.mock('../src/lib/swipe-nav', () => ({ armGlideNav: () => undefined, navNeighbors: () => ({}), scrollEdge: () => true }));

const SOCIALS = [
  { label: 'Facebook', href: 'https://example.com/f' },
  { label: 'Instagram', href: 'https://example.com/i?a=1&b=2' },
  { label: 'YouTube', href: 'https://example.com/y' },
];

/** What the page writes into AUX CHANNELS' row. */
async function auxRow(): Promise<string> {
  const el = (id: string) => {
    if (!h.els.has(id)) h.els.set(id, new h.El());
    return h.els.get(id)!;
  };
  vi.stubGlobal('document', {
    getElementById: el,
    querySelector: () => new h.El(),
    createElement: () => new h.El(),
    scrollingElement: { scrollTop: 0, scrollHeight: 0 },
  });
  vi.stubGlobal('location', { pathname: '/contact.html' });
  vi.stubGlobal('window', { innerHeight: 800, setTimeout, clearTimeout });
  await import('../src/pages/contact');
  h.main!({ site: { nav: [], email: '', socials: SOCIALS } });
  return el('c-socials').innerHTML;
}
afterAll(() => { vi.unstubAllGlobals(); });

describe("CONTACT's AUX row on a phone", () => {
  it('writes the three pills, in order, upper case, their addresses escaped', async () => {
    const row = await auxRow();
    expect([...row.matchAll(/<a class="c-social"[^>]*>([^<]*)<\/a>/g)].map((m) => m[1])).toEqual(['FACEBOOK', 'INSTAGRAM', 'YOUTUBE']);
    expect(row).toContain('href="https://example.com/i?a=1&#38;b=2"');
  });

  it('stands each pill in a cell of its own, with nothing between the cells (a space would widen the row everywhere)', async () => {
    const row = await auxRow();
    const pill = (label: string, href: string) => `<a class="c-social" href="${href}" target="_blank" rel="noopener">${label}</a>`;
    expect(row).toBe(
      `<span class="c-social-cell">${pill('FACEBOOK', 'https://example.com/f')}</span>`
      + `<span class="c-social-cell">${pill('INSTAGRAM', 'https://example.com/i?a=1&#38;b=2')}</span>`
      + `<span class="c-social-cell">${pill('YOUTUBE', 'https://example.com/y')}</span>`,
    );
  });
});

// The sheet: the phone's block (a touch screen up to 760 px, and a narrow PC window through its mark).
const CSS = readFileSync('src/styles/contact.css', 'utf8').replace(/\r\n/g, '\n').replace(/\/\*[\s\S]*?\*\//g, '');
const PHONE_HEAD = '@media (max-width: 760px) and (pointer: coarse) {';
function blockAt(css: string, head: string): string {
  const at = css.indexOf(head);
  if (at < 0) return '';
  let depth = 0;
  for (let i = at + head.length - 1; i < css.length; i++) {
    if (css[i] === '{') depth++;
    else if (css[i] === '}' && --depth === 0) return css.slice(at + head.length, i);
  }
  return '';
}
/** The declarations of the first rule whose whole selector is `sel` (a list such as `.a, .b` is not `.b`'s rule). */
function decls(css: string, sel: string): Record<string, string> {
  for (const piece of css.split('}')) {
    const parts = piece.split('{');
    if (parts.length < 2 || parts[parts.length - 2].trim() !== sel) continue;
    return Object.fromEntries(parts[parts.length - 1].split(';').map((d) => d.split(':')).filter((p) => p.length >= 2)
      .map(([k, ...v]) => [k.trim(), v.join(':').trim()]));
  }
  return {};
}
const phone = blockAt(CSS, PHONE_HEAD);
const base = CSS.slice(0, CSS.indexOf(PHONE_HEAD));

describe("the phone block's AUX row", () => {
  it('reads the block', () => {
    expect(phone).toContain('.c-console');
    expect(base).toContain('.c-social');
  });

  const row = decls(phone, '#c-socials');
  const padRight = Number(/^\d+px (\d+)px/.exec(decls(phone, '.c-console').padding ?? '')?.[1]);
  const pillMargin = Number(/^(\d+)px$/.exec(decls(base, '.c-social')['margin-right'] ?? '')?.[1]);
  const extra = (/^calc\(100% \+ (\d+)px \+ (\d+)px\)$/.exec(row['max-width'] ?? '') ?? []).slice(1).map(Number);

  it('is a wrapping row of the cells, 20 px between its lines, and never shrinks to its column', () => {
    expect(row.display).toBe('flex');
    expect(row['flex-wrap']).toBe('wrap');
    expect(row['row-gap']).toBe('20px');
    expect(row['flex-shrink']).toBe('0');
  });

  it("may run to the screen's edge and no further: the console's right padding plus the last pill's empty margin", () => {
    expect(padRight).toBe(18);
    expect(pillMargin).toBe(12);
    expect(extra).toEqual([padRight, pillMargin]);
  });

  // The pills' widths as the sweep measured them at 360 px (YOUTUBE from 268.8 to 369.6, the row from 18), each
  // followed by its 12 px margin. The row stands alone under its label at these widths; it is as wide as its
  // content up to the column plus the allowance above, and its cells fill lines in order.
  const PILLS = [109.2, 117.6, 100.8];
  const lines = (screen: number): number[][] => {
    const column = screen - 2 * padRight;
    const content = PILLS.reduce((s, w) => s + w + pillMargin, 0);
    const width = Math.min(content, column + extra[0] + extra[1]);
    const out: number[][] = [[]];
    let used = 0;
    for (const w of PILLS) {
      if (out.at(-1)!.length && used + w + pillMargin > width + 1e-6) { out.push([]); used = 0; }
      out.at(-1)!.push(w);
      used += w + pillMargin;
    }
    return out;
  };

  it('stands whole on one line at 375 and 390 px, as before; at 360 and 320 px YOUTUBE goes down a line, whole', () => {
    expect(lines(375)).toEqual([PILLS]);
    expect(lines(390)).toEqual([PILLS]);
    expect(lines(360)).toEqual([PILLS.slice(0, 2), PILLS.slice(2)]);
    expect(lines(320)).toEqual([PILLS.slice(0, 2), PILLS.slice(2)]);
  });

  it("never lets a pill pass the screen's edge, and keeps one line wherever the pills fit the screen", () => {
    for (let screen = 280; screen <= 540; screen += 1) {
      const L = lines(screen);
      for (const line of L) {
        const right = padRight + line.reduce((s, w) => s + w, 0) + pillMargin * (line.length - 1);
        expect(right, `${screen} px`).toBeLessThanOrEqual(screen);
      }
      const whole = padRight + PILLS.reduce((s, w) => s + w, 0) + pillMargin * (PILLS.length - 1);
      if (whole <= screen) expect(L, `${screen} px`).toHaveLength(1);
    }
  });

  it('keeps a pill from breaking inside itself on touch', () => {
    const touch = blockAt(CSS, '@media (pointer: coarse) {');
    expect(decls(touch, '.c-social')['white-space']).toBe('nowrap');
  });
});
