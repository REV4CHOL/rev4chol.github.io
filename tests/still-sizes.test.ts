import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { readStillSizes } from '../src/lib/content';
import { jpegSize } from '../src/lib/jpeg-size';
import { scanStillSizes } from '../vite.config';

// EACH STILL'S OWN SIZE, CARRIED FROM THE BUILD (owner, 2026-12-17, of a 4:3 film whose stills include three wide scope
// frames: "Whole, own row"). A still notably wider than its film stands whole on a full row of its own, and its slot
// takes the still's own shape BEFORE the picture arrives (the page preloads the stills under the loading screen and
// puts the visitor's place back: a slot that changed shape on load would move the page). So the build lists each
// still's width and height, read from the JPEG's own header (no program is run), beside the stills' names.

/** A JPEG's first bytes up to its frame header: SOI, an APP0 segment, then SOF0 with the given size. */
const jpegHead = (w: number, h: number, sof = 0xc0): Uint8Array =>
  new Uint8Array([
    0xff, 0xd8,
    0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01, 0x01, 0x00, 0x00, 0x01, 0x00, 0x01, 0x00, 0x00,
    0xff, sof, 0x00, 0x11, 0x08, h >> 8, h & 0xff, w >> 8, w & 0xff, 0x03, 0x01, 0x22, 0x00, 0x02, 0x11, 0x01, 0x03, 0x11, 0x01,
  ]);

describe("a JPEG's size, from its own header", () => {
  it('reads the frame header after the segments before it, baseline and progressive', () => {
    expect(jpegSize(jpegHead(1600, 670))).toEqual([1600, 670]);
    expect(jpegSize(jpegHead(1600, 1200, 0xc2))).toEqual([1600, 1200]);
  });

  it('is not fooled by a table segment (DHT) that shares the frame markers\' range', () => {
    const dht = [0xff, 0xc4, 0x00, 0x05, 0x00, 0x00, 0x00];
    const head = jpegHead(900, 1600);
    expect(jpegSize(new Uint8Array([...head.slice(0, 20), ...dht, ...head.slice(20)]))).toEqual([900, 1600]);
  });

  it('null for anything that is not a JPEG, or one cut before its frame header', () => {
    expect(jpegSize(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0, 0, 0, 0, 0, 0, 0, 0]))).toBeNull();
    expect(jpegSize(jpegHead(1600, 900).slice(0, 22))).toBeNull();
    expect(jpegSize(new Uint8Array([]))).toBeNull();
  });

  it('the real stills: KATARA 1600 x 900, THE LOVERS 1600 x 1200, GALAXY 900 x 1600', () => {
    const at = (slug: string, f: string) => jpegSize(readFileSync(`public/content/projects/${slug}/stills/${f}`));
    expect(at('katara', '01.jpg')).toEqual([1600, 900]);
    expect(at('the-lovers', '01.jpg')).toEqual([1600, 1200]);
    expect(at('galaxy-z-fold-8-ultra', '1-01.jpg')).toEqual([900, 1600]);
  });
});

describe("the build's list of still sizes (vite.config.ts scanStillSizes)", () => {
  it('every still of every film, by its file name, as its header says', () => {
    const sizes = scanStillSizes();
    const root = 'public/content/projects/';
    for (const slug of readdirSync(root)) {
      let files: string[] = [];
      try {
        files = readdirSync(`${root}${slug}/stills/`).filter((f) => /\.jpe?g$/i.test(f));
      } catch {
        continue;
      }
      for (const f of files) expect(sizes[slug]?.[f], `${slug} ${f}`).toEqual(jpegSize(readFileSync(`${root}${slug}/stills/${f}`)));
    }
  });

  it('a picture whose size it cannot read is left out (the page then treats it as before); a film without stills is not listed', () => {
    const dir = mkdtempSync(join(tmpdir(), 'rvl-stills-'));
    try {
      mkdirSync(join(dir, 'wide-film', 'stills'), { recursive: true });
      mkdirSync(join(dir, 'empty-film'), { recursive: true });
      writeFileSync(join(dir, 'wide-film', 'stills', '01.jpg'), jpegHead(1600, 1200));
      writeFileSync(join(dir, 'wide-film', 'stills', '02.jpg'), jpegHead(1600, 670));
      writeFileSync(join(dir, 'wide-film', 'stills', '03.png'), new Uint8Array([0x89, 0x50, 0x4e, 0x47]));
      writeFileSync(join(dir, 'wide-film', 'stills', 'notes.txt'), 'x');
      expect(scanStillSizes(dir)).toEqual({ 'wide-film': { '01.jpg': [1600, 1200], '02.jpg': [1600, 670] } });
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('the manifest carries it beside the stills, which keep their own shape', () => {
    const config = readFileSync('vite.config.ts', 'utf8');
    expect(config).toContain('stillSizes: scanStillSizes()');
    expect(config).toMatch(/stills: scanStills\(\)/);
  });
});

describe('the page reads the sizes the manifest lists, and nothing else', () => {
  it('per film, a still\'s name and a whole positive width and height; anything else is dropped', () => {
    expect(readStillSizes({
      'the-garden': { '01.jpg': [1600, 1200], '21.jpg': [1600, 670], 'bad.jpg': [0, 670], 'worse.jpg': [1600], 'text.jpg': ['1600', '670'] },
      'none-good': { '01.jpg': [-1, 2] },
      broken: [1, 2],
      nothing: null,
    })).toEqual({ 'the-garden': { '01.jpg': [1600, 1200], '21.jpg': [1600, 670] } });
    expect(readStillSizes(undefined)).toEqual({});
    expect(readStillSizes([])).toEqual({});
    expect(readStillSizes('x')).toEqual({});
  });
});

describe("a still's size on the page, once the manifest is read (lib/content.ts stillSize)", () => {
  afterEach(() => vi.unstubAllGlobals());
  const loaded = async (body: unknown) => {
    vi.resetModules();
    vi.stubGlobal('fetch', async () => {
      if (body === undefined) throw new Error('offline');
      return new Response(JSON.stringify(body), { headers: { 'content-type': 'application/json' } });
    });
    const content = await import('../src/lib/content');
    await content.loadLoopManifest();
    return content;
  };

  it('by the film and the still\'s address, as the wall asks for it (a listed name, or one written in the content file)', async () => {
    const c = await loaded({ projects: {}, stills: { 'the-garden': ['01.jpg', 'scope 21.jpg'] }, stillSizes: { 'the-garden': { '01.jpg': [1600, 1200], 'scope 21.jpg': [1600, 670] } } });
    expect(c.stillSize('the-garden', '/content/projects/the-garden/stills/01.jpg')).toEqual([1600, 1200]);
    expect(c.stillSize('the-garden', '/content/projects/the-garden/stills/scope%2021.jpg')).toEqual([1600, 670]);
    expect(c.stillSize('the-garden', '/content/projects/the-garden/stills/scope 21.jpg')).toEqual([1600, 670]);
    expect(c.stillSize('the-garden', '/content/projects/the-garden/stills/02.jpg')).toBeNull();
    expect(c.stillSize('katara', '/content/projects/katara/stills/01.jpg')).toBeNull();
  });

  it('an older manifest without sizes, or none at all: no size, so every slot keeps the film\'s shape as before', async () => {
    expect((await loaded({ projects: {}, stills: { katara: ['01.jpg'] } })).stillSize('katara', '/content/projects/katara/stills/01.jpg')).toBeNull();
    expect((await loaded(undefined)).stillSize('katara', '/content/projects/katara/stills/01.jpg')).toBeNull();
  });
});

describe("the film page's wall stands a wide still whole, in its own shape", () => {
  const page = readFileSync('src/pages/project.ts', 'utf8');
  const css = readFileSync('src/styles/project.css', 'utf8');

  it('the row plan is told which stills are wide; a vertical film\'s wall is not touched', () => {
    expect(page).toContain('wallRows(urls.length, p.bigStills, wideStills(sizes, ratio), narrowStills(sizes, ratio))');
    const vertical = page.indexOf('if (aspectRatio(p.aspect) < 1) {');
    const plan = page.indexOf('wideStills(sizes, ratio)');
    const sized = page.indexOf('stillSize(p.slug, u)');
    expect(vertical).toBeGreaterThan(0);
    expect(plan).toBeGreaterThan(vertical);
    expect(sized).toBeGreaterThan(vertical); // (the sizes are read only for a landscape wall, after the vertical one returned)
  });

  it("a wide still's slot carries its own shape as --sratio, set before the picture arrives; the others keep the film's", () => {
    expect(page).toContain('stillSlotRatio(');
    expect(page).toContain("wrap.classList.add('p-still--own')");
    expect(page).toContain("wrap.style.setProperty('--sratio', String(own))");
    expect(css).toMatch(/\.p-still--own img \{ aspect-ratio: var\(--sratio\); \}/);
    expect(css).toMatch(/\.p-still img \{[^}]*aspect-ratio: var\(--pratio, calc\(16 \/ 9\)\);/); // (every other slot as before)
  });

  // (owner, 2026-12-17: "for aspect ratio other than 16:9, 21:9 (mostly the wide aspect ratios), do not force them to
  //  become whole, wide rows") a narrow still left alone stands at a pair's size in the middle of its row, its sides
  //  hatched like a vertical wall's empty cell; on a phone, where a pair stacks, it is as wide as the screen like them
  it("a lone narrow still ('solo') stands at a pair's size, centred, never stretched to the full width", () => {
    expect(css).toMatch(/\.p-row-solo \{[^}]*grid-template-columns: 1fr 2fr 1fr;/);
    expect(css).toMatch(/\.p-row-solo > \.p-still \{ grid-column: 2; \}/);
    const at = css.indexOf('.p-row-pair { grid-template-columns: 1fr; }');
    const phone = css.slice(css.lastIndexOf('@media', at), at + 400);
    expect(phone.startsWith('@media (max-width: 760px) and (pointer: coarse)')).toBe(true);
    expect(phone).toContain('.p-row-solo { grid-template-columns: 1fr; }');
    expect(phone).toContain('.p-row-solo > .p-still { grid-column: 1; }');
  });
});
