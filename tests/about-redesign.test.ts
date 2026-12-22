import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ABOUT_ART_HOSTS, ART_KEEP } from '../src/about/art-contract';
import { ENTRANCE_MS, wordSpans, wordStep } from '../src/about/entrance';
import { tickerLine, tickerSets } from '../src/about/ticker';
import { crossedHtml } from '../src/lib/cross';
import { escapeHtml } from '../src/lib/escape';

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

describe('ABOUT: the entrance and the reveals', () => {
  const motion = css.slice(css.indexOf('/* THE HERO COMES IN'), css.indexOf('-- phone -- */'));
  /** each rule of the block as [selector, body], the comments and the keyframes' own steps left out */
  const rules = [...motion.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/^([^@}\s][^{]*)\{([^}]*)\}/gm)].map((m) => [m[1].trim(), m[2]]);

  it('what is held back is held back only with motion on: MOTION OFF shows the page in its final place', () => {
    const held = rules.filter(([s]) => /\.is-wait|\.is-in|'wait'|:not\(\.in\)/.test(s));
    expect(held.length).toBeGreaterThan(12);
    for (const [s] of held) expect(s, s).toMatch(/^html:not\(\.rvl-calm\) /);
    const entrance = read('src/about/entrance.ts');
    expect(entrance).toContain("if (reducedMotion() || typeof IntersectionObserver === 'undefined') return;");
    expect(entrance.slice(entrance.indexOf('export function playEntrance'))).toMatch(/^[^\n]*\n {2}if \(reducedMotion\(\)\) return;/);
  });
  it('nothing in it sizes a box: clip-path, opacity, translate and visibility only', () => {
    for (const [s, body] of rules) {
      const props = body.split(';').map((d) => d.split(':')[0].trim()).filter(Boolean);
      for (const p of props) expect(['clip-path', 'opacity', 'translate', 'visibility', 'transition', 'animation'], `${s} ${p}`).toContain(p);
    }
  });
  it('the status line stays one line while it scrambles, whatever a phone draws its glyphs with', () => {
    expect(rule('.is-in .a-status {')).toContain('white-space: nowrap; overflow-x: clip;');
  });
  it('the photo is never named, and its frame takes no opacity, no translate and no clip', () => {
    expect(motion.replace(/\/\*[\s\S]*?\*\//g, '')).not.toContain('a-photo');
    const frame = rules.filter(([s]) => s.includes('.a-portrait')).map(([s]) => s);
    for (const s of frame) expect(s, s).toMatch(/\.a-portrait(::after| figcaption)$/);
  });
  it('it runs at every tier: no rule of it asks for one', () => {
    expect(motion).not.toMatch(/rvl-(lite|balanced|full)/);
  });
  it("the lead's words in their spans read as the line they were", () => {
    const line = 'One <two>  three & four.\nFive';
    const out = wordSpans(line);
    expect(out.match(/class="a-lead-w"/g)).toHaveLength(6);
    expect(out.replace(/<[^>]+>/g, '')).toBe(line.split(/(\s+)/).map(escapeHtml).join(''));
  });
  it('a long paragraph is lit within about 1.2 s, a short one 40 ms a word', () => {
    expect(wordStep(26)).toBe(40);
    expect(wordStep(120) * 120).toBeLessThanOrEqual(1260);
    expect(wordStep(0)).toBe(40);
  });
  it('the entrance ends past its last step, and the page then reads its boxes once more', () => {
    const ends = rules.filter(([s]) => s.includes('.is-in')).map(([, b]) => {
      const [dur, , delay] = /animation: \S+ ([\d.]+)s steps\(\d+\)(?: calc\([^)]*\) \+ | )?(calc\(var\(--d, 0ms\) \+ )?([\d.]+)?/.exec(b)!.slice(1);
      return (Number(dur) + Number(delay ?? 0) + (b.includes('--d') ? 0.18 : 0)) * 1000;
    });
    expect(Math.max(...ends)).toBeLessThanOrEqual(ENTRANCE_MS);
    expect(page).toContain('playEntrance(main, () => { resyncHole(); art?.resync(); });');
  });
});

describe('ABOUT: the pictures measure again when the portrait\'s caption is written', () => {
  // (the orrery keeps clear of every worded box, and the caption under the photo is empty until the photo has decoded:
  //  a photo that lands after the entrance's end left riders passing under the caption's words until a resize)
  it('the caption\'s two writers ask the pictures to measure again', () => {
    const body = page.slice(page.indexOf('async function mountPortrait('));
    expect(body).toContain("cap.textContent = 'AWAITING SUBJECT // DROP PORTRAIT.JPG'; resync(); art?.resync(); };");
    expect(/cap\.textContent = `SUBJECT :: [^\n]*\n\s*resync\(\);[^\n]*\n\s*art\?\.resync\(\);/.test(body)).toBe(true);
  });
});
