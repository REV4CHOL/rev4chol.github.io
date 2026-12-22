import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ABOUT_ART_HOSTS, ART_KEEP } from '../src/about/art-contract';
import { tickerLine, tickerSets } from '../src/about/ticker';
import { crossedHtml } from '../src/lib/cross';

// ABOUT, THE OPERATOR'S ROOM (owner, 2026-12-23: "re-design the ABOUT+ CONTACT PAGE. Make it more artsy, with more
// animated motions and stuff, in line with our overall art direction."). The page owns the pictures' hosts and the
// motion of its own type; the pictures are drawn by about/art.ts, loaded after the page is up. The portrait stays as
// it is (tests/about-portrait.test.ts): nothing here reaches into its frame.
const read = (f: string) => readFileSync(f, 'utf8').replace(/\r\n/g, '\n');
const html = read('about.html');
const page = read('src/pages/about.ts');
const css = read('src/styles/about.css');
const tag = (id: string) => new RegExp(`<\\w+[^>]*\\bid="${id}"[^>]*>`).exec(html)?.[0] ?? '';
const rule = (head: string) => {
  const i = css.indexOf(head);
  expect(i, head).toBeGreaterThan(-1);
  return css.slice(i, css.indexOf('}', i) + 1);
};

describe('ABOUT: the hosts of the pictures', () => {
  it('stand in the page, hidden from a screen reader', () => {
    for (const id of Object.values(ABOUT_ART_HOSTS)) expect(tag(id), id).not.toBe('');
    for (const id of ['a-orrery', 'a-scope', 'a-courier', 'a-ticker']) expect(tag(id), id).toContain('aria-hidden="true"');
  });
  it('the orrery is the first thing in the hero, under everything else in it, deaf to the pointer', () => {
    expect(html).toMatch(/<section class="a-hero">\s*<div class="a-orrery" id="a-orrery" aria-hidden="true"><\/div>/);
    expect(rule('.a-orrery {')).toContain('position: absolute; inset: 0; z-index: 0; overflow: hidden; pointer-events: none;');
    expect(css).toContain('.a-hero > :not(.a-orrery) { z-index: 1; }');
  });
  it('the scope and the courier hold their own size: what is drawn in them never sizes the page', () => {
    for (const h of ['.a-scope-screen {', '.a-courier {']) expect(rule(h), h).toContain('position: relative; overflow: hidden; pointer-events: none;');
    expect(rule('.a-scope-screen {')).toContain('aspect-ratio: 3 / 1');
    expect(rule('.a-courier {')).toContain('height: 44px');
  });
  it('the worded elements of the hero ask the orrery to keep clear', () => {
    const hero = html.slice(html.indexOf('<section class="a-hero">'), html.indexOf('</section>'));
    expect(hero.split(ART_KEEP).length - 1).toBe(5); // the status line, the name, the plate, the statement, the side tag
    expect(page).toContain('class="a-callout" data-art-keep');
    expect(page).toContain("cap.dataset.artKeep = ''");
  });
  it("the portrait's figure holds the caption and nothing else, no canvas and no host", () => {
    const fig = html.slice(html.indexOf('<figure class="a-portrait"'), html.indexOf('</figure>'));
    expect(fig.replace(/\s+/g, ' ').trim()).toBe('<figure class="a-portrait" id="a-portrait"> <figcaption class="micro" id="a-portrait-cap"></figcaption>');
  });
  it('the pictures are loaded lazily, in a real browser only, and may fail', () => {
    expect(page).toContain("import('../about/art')");
    expect(page).not.toMatch(/^import (?!type)[^;]*about\/art['"]/m);
    const load = page.slice(page.indexOf('function loadArt()'), page.indexOf('/** ABOUT\'s words and controls'));
    expect(load).toContain("if (typeof IntersectionObserver === 'undefined') return;");
    expect(load).toContain('.catch(');
    expect(load).toContain('art?.resync()');
  });
  it('the foot readouts step aside for what is new', () => {
    const boxes = /const WORD_BOXES = '([^']+)'/.exec(page)![1].split(', ');
    for (const w of ['.a-ticker', '.a-scope', '.a-courier']) expect(boxes).toContain(w);
  });
});

describe('ABOUT: the roles ticker', () => {
  it('every role is followed by the red cross, the last too', () => {
    const line = crossedHtml(tickerLine(['ONE', 'TWO WORDS', 'THREE']));
    expect(line.match(/rvl-x"/g)).toHaveLength(3);
    expect(line.replace(/<[^>]+>/g, '')).toBe('ONE / TWO WORDS / THREE / ');
  });
  it('a row never shows its end: the sets but one cover the widest the band can be', () => {
    for (const [cover, w] of [[1920, 1800], [2560, 1800], [430, 1100], [5120, 900]]) {
      expect((tickerSets(cover, w) - 1) * w, `${cover}/${w}`).toBeGreaterThanOrEqual(cover);
    }
    expect(tickerSets(0, 100)).toBe(4);
    expect(tickerSets(1920, NaN)).toBe(4);
    expect(tickerSets(5000, 1)).toBe(12);
  });
  it('a screen reader hears the roles once, from a line of their own', () => {
    expect(html).toContain('<p class="visually-hidden" id="a-roles"></p>');
    expect(page).toContain("document.getElementById('a-roles')!.textContent = site.tagline;");
  });
  it('it stands still with MOTION OFF and off the screen; no tier stops it', () => {
    expect(css).toContain('.rvl-calm .a-ticker-row { animation: none; }');
    expect(css).toContain('.a-ticker.is-off .a-ticker-row { animation-play-state: paused; }');
    expect(css).not.toMatch(/\.rvl-lite[^{]*a-ticker/);
  });
});
