import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { HAND, HAND_FRAMES, HAND_H, HAND_W, ringDots, ringsAt, TAP } from '../src/about/film/hand';
import { beamEnds, bioLines, FACE_EDGE, faceShift, faceWidth, filmFrame, follow, keyStop, LAST, placeOf, REST, scrollOf, signalSize, stopsAt, SUB_LINE, within, wordsAt } from '../src/about/film/plan';
import { filmFor } from '../src/about/film/wanted';
import { aToZ, BIO_AT, filmWords } from '../src/about/film/words';
import type { AboutContent } from '../src/lib/content';

// ABOUT AS A FILM, THE PAGE (owner, 2026-12-30; docs/superpowers/specs/2026-12-30-about-film-design.md): who gets it, where
// the picture stands, how the scroll becomes the camera's place, and that every word is the content files' and said once.
const read = (f: string) => readFileSync(f, 'utf8').replace(/\r\n/g, '\n');
const html = read('about.html'), css = read('src/styles/film.css'), about = read('src/styles/about.css'), entry = read('src/pages/about.ts'), page = read('src/about/film/page.ts'), lights = read('src/about/film/lights.ts');
const film = html.slice(html.indexOf('<section class="film"'), html.indexOf('</section>', html.indexOf('<section class="film"')));
const content = JSON.parse(read('public/content/about/about.json')) as AboutContent;
const words = filmWords('Revachol', content);
const plain = (s: string) => s.replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();

describe('who gets the film', () => {
  const card = () => ({ webgl: true, caveat: false, renderer: 'ANGLE (some card)' });
  it('a mouse and WebGL 2 on real graphics', () => {
    expect(filmFor('', true, card)).toBe(true);
    expect(filmFor('', true, () => ({ webgl: false, caveat: false }))).toBe(false);
    expect(filmFor('', true, () => ({ webgl: true, caveat: true }))).toBe(false);
    expect(filmFor('', true, () => ({ webgl: true, caveat: false, renderer: 'Google SwiftShader' }))).toBe(false);
  });
  it('a touch screen keeps the page as it was, and no context is made to find out', () => {
    expect(filmFor('', false, () => { throw new Error('asked'); })).toBe(false);
  });
  it('the checks can pin it either way', () => {
    expect(filmFor('?film=on', false, () => { throw new Error('asked'); })).toBe(true);
    expect(filmFor('?boot=quick&film=off', true, card)).toBe(false);
    expect(filmFor('?film=maybe', true, card)).toBe(true);
  });
});

describe('the frame', () => {
  const HEAD = 100;
  const sizes = [[1366, 768], [1440, 900], [1536, 864], [1920, 1080], [2560, 1300], [3440, 1440], [1280, 1300], [960, 1040]] as const;
  for (const [w, h] of sizes) {
    it(`${w} x ${h}: the header over the picture, two lines of subtitle under it, nothing on it`, () => {
      const head = Math.min(HEAD, HEAD * Math.max(w, 1366) / 1440), f = filmFrame(w, h, head), low = h - f.y - f.h;
      expect(f.y).toBeGreaterThanOrEqual(Math.floor(head) - 1);
      expect(low).toBeGreaterThanOrEqual(2 * SUB_LINE * f.sub + 0.9 * f.sub);
      expect(Number.isInteger(f.y) && Number.isInteger(f.h)).toBe(true);
      expect(f.sub).toBeGreaterThanOrEqual(17);
      expect(f.sub).toBeLessThanOrEqual(36);
      expect(f.subW).toBeLessThan(w);
    });
  }
  it('is 2.39 to 1 where the window has room for it, with even bars', () => {
    for (const [w, h] of [[1440, 900], [1536, 864], [1920, 1080]] as const) {
      const f = filmFrame(w, h, 98);
      expect(w / f.h).toBeCloseTo(2.39, 1);
      expect(Math.abs(f.y - (h - f.y - f.h))).toBeLessThanOrEqual(1);
    }
    expect(filmFrame(1920, 1080, 100)).toMatchObject({ y: 139, h: 803, sub: 27 });
  });
  it('a tall window keeps 46 % of its height for the picture, a very wide and short one gives the bars their words first', () => {
    for (const [w, h] of [[1280, 1300], [960, 1040]] as const) expect(filmFrame(w, h, 100).h).toBeGreaterThanOrEqual(Math.floor(0.46 * h));
    const wide = filmFrame(3440, 1440, 100);
    expect(3440 / wide.h).toBeGreaterThan(2.39);
    expect(wide.y).toBeGreaterThanOrEqual(100);
  });
  it("browser zoom changes nothing: half the window's px at half the lock's zoom is the same frame, halved", () => {
    const a = filmFrame(1920, 1080, 100), b = filmFrame(960, 540, 50, 0.5);
    for (const k of ['y', 'h', 'sub', 'subW'] as const) expect(Math.abs(b[k] * 2 - a[k])).toBeLessThanOrEqual(1);
  });
});

describe('the scroll and the camera', () => {
  it('is whole at every stop and round it: 40 % of each span is rest', () => {
    for (let n = 0; n <= LAST; n++) for (const d of [-0.19, 0, 0.19]) expect(placeOf(n + d)).toBe(Math.min(LAST, Math.max(0, n)));
    let rest = 0;
    for (let i = 0; i < 1000; i++) if (Number.isInteger(placeOf(3 + i / 1000))) rest++;
    expect(rest / 1000).toBeCloseTo(REST, 2);
  });
  it('never goes back, and leaves no gap', () => {
    let was = -1;
    for (let r = 0; r <= LAST; r += 0.001) { const p = placeOf(r); expect(p).toBeGreaterThanOrEqual(was); expect(p - Math.max(0, was)).toBeLessThan(0.01); was = p; }
    expect([placeOf(-3), placeOf(99)]).toEqual([0, LAST]);
  });
  it('a stop has a place on the page and the page a stop, at any height; a page that cannot scroll is at its start', () => {
    for (const max of [5000, 6804.5]) for (let n = 0; n <= LAST; n++) expect(stopsAt(scrollOf(n, max), max)).toBeCloseTo(n, 9);
    expect(stopsAt(50, 0)).toBe(0);
  });
  it("a notch of the wheel never skips a stop: the way between two is over five of them, a stop's rest over two", () => {
    const span = 0.7 * 768; // (the shortest usual window; film.css --f-span)
    expect(css).toContain('--f-span: max(70svh, 520px)');
    expect(span / 100).toBeGreaterThan(5);
    expect((REST * span) / 100).toBeGreaterThan(2);
  });
  it('the spring walks the same path whatever the frames: two halves are one whole', () => {
    const m = { x: 2, v: 1.3 }, one = follow(m, 3, 0.04), two = follow(follow(m, 3, 0.02), 3, 0.02);
    expect(two.x).toBeCloseTo(one.x, 12);
    expect(two.v).toBeCloseTo(one.v, 12);
  });
  it('it arrives without going past, stands exactly there, and a long pause is no jump beyond it', () => {
    let m = { x: 0, v: 0 }, t = 0;
    for (; t < 4 && m.v + m.x !== 1; t += 1 / 60) { m = follow(m, 1, 1 / 60); expect(m.x).toBeLessThanOrEqual(1); }
    expect(m).toEqual({ x: 1, v: 0 });
    expect(t).toBeLessThan(3);
    expect(follow({ x: 0, v: 0 }, 5, 90)).toEqual({ x: 5, v: 0 });
  });
  it('the keys go stop to stop, from between two to the one that lies their way', () => {
    for (const k of ['ArrowDown', 'ArrowRight', 'PageDown', ' ']) expect([keyStop(k, false, 3), keyStop(k, false, 3.4), keyStop(k, false, 2.7), keyStop(k, false, LAST)]).toEqual([4, 4, 3, LAST]);
    for (const k of ['ArrowUp', 'ArrowLeft', 'PageUp']) expect([keyStop(k, false, 3), keyStop(k, false, 3.4), keyStop(k, false, 2.6), keyStop(k, false, 0)]).toEqual([2, 3, 2, 0]);
    expect([keyStop(' ', true, 3), keyStop('Home', false, 6.2), keyStop('End', false, 0.1)]).toEqual([2, 0, LAST]);
    for (const k of ['a', 'Enter', 'Tab', 'Escape']) expect(keyStop(k, false, 3)).toBeNull();
    expect(keyStop('ArrowDown', true, 3)).toBeNull(); // (a selection being drawn)
  });
  it('one line is up at a time, only at a stop the camera has come to, and gone before the camera leaves', () => {
    expect(wordsAt(3, 3)).toBe(3);
    expect(wordsAt(4, 3.2)).toBe(-1); // (still on its way)
    expect([wordsAt(3.4, 3.02), wordsAt(3.4, 3.04), wordsAt(2.6, 2.96)]).toEqual([3, -1, -1]); // (it sets out)
    expect([wordsAt(3, 2.9), wordsAt(3, 2.93), wordsAt(3, 3.07)]).toEqual([-1, 3, 3]); // (it comes to rest, from either side)
    for (let r = 0; r <= LAST; r += 0.01) { const n = wordsAt(r, placeOf(r)); expect(n === -1 || Math.abs(n - r) < 0.3).toBe(true); }
  });
});

describe('the photo and the signal', () => {
  it('the photo is at least 1.5 times the old board at the opening, the wide shot and the end, about 250 px in the last', () => {
    // the board and the distance (px a dot) as measured in the approved stills, 1920 wide; the foot as the shift hangs it
    for (const [place, board, k, foot] of [[0, 149, 10.2, 223], [5, 87, 5.77, 480], [9, 125, 8.36, 536]] as const) expect(faceWidth(k, foot + faceShift(place)[1] * k, 1) / board, String(place)).toBeGreaterThanOrEqual(1.5);
    expect(faceWidth(8.36, 536, 1)).toBe(250);
  });
  it('it never leaves the picture by its top', () => {
    for (const foot of [60, 200, 312, 500]) expect(foot - faceWidth(12, foot, 1) * 1.25).toBeGreaterThanOrEqual(Math.min(foot, FACE_EDGE));
    expect(faceWidth(12, 5, 1)).toBe(0);
  });
  it('the words keep the still\'s size within a tenth', () => {
    expect(signalSize(10, 1)).toBe(92);
    expect([signalSize(1, 1), signalSize(99, 1)]).toEqual([84, 100]);
    expect(signalSize(10 * 0.5, 0.5)).toBe(46);
  });
  it('a hologram stays inside the window, in its middle where it cannot fit', () => {
    expect([within(10, 100, 0, 1000), within(500, 100, 0, 1000), within(990, 100, 0, 1000), within(5, 100, 0, 120)]).toEqual([100, 500, 900, 60]);
  });
  it('a beam opens to the edges of what it shows, from under it and from beside it', () => {
    const q = { l: 100, t: 100, r: 200, b: 200 };
    expect(beamEnds(150, 300, q).sort((a, b) => a - b)).toEqual([100, 200, 200, 200]); // its two lower corners
    const side = beamEnds(300, 150, q);
    expect([side[0], side[2]]).toEqual([200, 200]); // its right edge
  });
  it('nothing lies on the photo: no filter, no blend, no pixels, no lines, and the slip stays off the face', () => {
    const img = /\.f-face img \{([^}]*)\}/.exec(css)![1];
    for (const banned of ['filter', 'blend', 'pixelated', 'opacity', 'mask']) expect(img, banned).not.toContain(banned);
    expect(css).toContain('html.rvl-film :is(#grain, .scan-layer, .hud-bl, .hud-br) { display: none; }');
    const sheen = /\.f-sheen::before \{[^}]*rgba\(\d+, \d+, \d+, ([\d.]+)\)/.exec(css)!;
    expect(Number(sheen[1])).toBeLessThanOrEqual(0.06);
    for (const m of css.matchAll(/\.f-slip[^{]*\{[^}]*\btop: (\d+)%/g)) expect(Number(m[1])).toBeGreaterThan(60);
    expect(lights).toContain('aboutPortrait()');
    expect(lights).not.toMatch(/drawImage|createImageBitmap/);
  });
});

describe('the hand', () => {
  it('is one shape of lime with a dark edge, inside its frame in every step', () => {
    expect(new Set(HAND.map((r) => r.length))).toEqual(new Set([14]));
    expect(HAND.join('')).toMatch(/^[.#o]+$/);
    expect(TAP).toHaveLength(HAND_FRAMES);
    for (let f = 0; f < HAND_FRAMES; f++) {
      expect(15 + TAP[f] + HAND.length).toBeLessThanOrEqual(HAND_H);
      for (const [r, a] of ringsAt(f)) {
        expect(a).toBeGreaterThan(0);
        for (const [x, y] of ringDots(r)) { expect(18 + x).toBeGreaterThanOrEqual(0); expect(18 + x).toBeLessThan(HAND_W); expect(16 + y).toBeGreaterThanOrEqual(0); }
      }
    }
    expect(css.match(/f-tap 1\.56s steps\(12, jump-none\)/g)).toHaveLength(2);
  });
});

describe('the words', () => {
  it("the bio's three paragraphs are four lines, one to a stop, no word lost or added", () => {
    const lines = bioLines(content.bio);
    expect(lines).toHaveLength(4);
    expect(lines.join(' ')).toBe(content.bio.join(' '));
    expect(lines[1]).toBe('Trained as an editor, converted by color, extended by machines.');
    expect([...words.bio.matchAll(/data-at="(\d)"/g)].map((m) => Number(m[1]))).toEqual([0, 1, 2, 3].map((i) => BIO_AT + i));
  });
  it('a longer or a shorter bio still makes lines', () => {
    expect(bioLines([])).toEqual([]);
    expect(bioLines(['One line without an end'])).toEqual(['One line without an end']);
    expect(bioLines(['A. B. C. D.'])).toEqual(['A.', 'B.', 'C.', 'D.']);
    expect(bioLines(['a', 'b', 'c', 'd', 'e', 'f'])).toEqual(['a', 'b', 'c', 'd e f']);
  });
  it('all of them come from the content files, the skills A to Z', () => {
    expect(words.name).toBe('REVACHOL');
    expect(words.statement).toBe(content.statement);
    expect(plain(words.creative)).toBe(aToZ(content.skills.creative).join(' '));
    expect(plain(words.technical)).toBe(aToZ(content.skills.technical).join(' '));
    expect(aToZ(['Claude', 'adobe', 'AI', 'DaVinci'])).toEqual(['adobe', 'AI', 'Claude', 'DaVinci']);
    expect(plain(words.facts)).toBe(content.facts.map((f) => `${f.k} ${f.v}`).join(' '));
    expect(words.facts).toContain('class="rvl-x"');
  });
  it('the markup itself says only the two banks and the way on', () => {
    expect(plain(film.replace(/<!--[\s\S]*?-->/g, ''))).toBe('CREATIVE TECHNICAL INITIATE CONTACT?');
  });
  it('nothing is said twice', () => {
    const all = [words.name, words.statement, words.bio, words.creative, words.technical, words.facts, film].map(plain).join(' ');
    for (const s of [content.statement, ...bioLines(content.bio), ...content.skills.creative, ...content.skills.technical, ...content.facts.map((f) => f.k), 'INITIATE', 'CONTACT?']) expect(all.split(new RegExp(`(?<![\\w-])${s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\w-])`)).length - 1, s).toBe(1);
  });
  it('what stands on the building is hidden from the eye, not from a reader, and lies at its own stop of the scroll', () => {
    for (const at of [0, 6, 7]) expect(film).toContain(`class="visually-hidden f-at" style="--at:${at}"`);
    expect(css).toContain('.f-at { top: calc(var(--at) * var(--f-span) + 50svh);');
    expect(film).toMatch(/id="f-box" aria-hidden="true"/);
  });
  it('the way on is one real link', () => {
    expect(film.match(/<a /g)).toHaveLength(1);
    expect(film).toContain('id="f-signal" href="/contact.html"');
    expect(film).not.toContain('data-internal'); // (the site's wipe is not its way: page.ts takes the press)
    expect(page).toContain('if (e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;');
  });
});

describe('one ABOUT is shown', () => {
  it('the choice is made before anything is painted, and the film is code of its own', () => {
    expect(entry.indexOf('filmWanted()')).toBeLessThan(entry.indexOf('startPage('));
    expect(entry).toContain("root.classList.toggle('rvl-film', film);");
    expect(entry).toContain("import('../about/film/page')");
    expect(entry).not.toMatch(/^import [^;]*about\/film\/(?!wanted)/m);
    expect(page).toContain("import '../../styles/film.css';");
  });
  it('the page as it was knows nothing of the film but how to stand down for it', () => {
    expect(about).toContain('#film { display: none; }');
    expect(about).toContain('html.rvl-film .about-main > :not(#film) { display: none; }');
    expect(css).toContain('html.rvl-film #film { display: block; }');
    // every rule of the film's sheet is on the film's own names, or on a page that is the film
    for (const m of css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/@keyframes[^{]*\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, '').matchAll(/([^{};]+)\{[^{}]*\}/g))
      for (const sel of m[1].trim().split(/,(?![^(]*\))/)) expect(sel.trim()).toMatch(/^(html\.rvl-film |html\.rvl-narrow \.film |\.film\b|\.f-|\.rvl-(calm|lite) )/);
  });
  it('a film that does not open gives way to it', () => {
    const at = entry.indexOf('if (film) {'), block = entry.slice(at, entry.indexOf('armPosterLock(', at));
    expect(block).toMatch(/try \{[\s\S]*mountFilm\(site, about\);\s*return;\s*\} catch \(e\) \{[\s\S]*classList\.remove\('rvl-film'\)/);
  });
  it('no pointer-gated block: the sheet is only read where a mouse is', () => expect(css).not.toMatch(/\(pointer:/));
});
