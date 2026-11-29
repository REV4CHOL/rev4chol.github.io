import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// THE LINK THUMBNAIL (owner, 2026-11-29: "When I give someone a link to the website, it must have a thumbnail attached.
// Now we're gonna design the thumbnail. I definitely need my name REVACHOL on this, along with art designs around my
// name."; of four designs shown they chose "A: The plate"). A chat app or a social network reads a page's Open Graph
// tags WITHOUT running its script, so the tags stand in each page's own HTML and name one picture by its full
// address. Every address of the site shows the same card: a film's page is one HTML file for all twenty films.
const read = (f: string) => readFileSync(f, 'utf8').replace(/\r\n/g, '\n');
const SITE = 'https://rev4chol.github.io';
const IMAGE = '/og/revachol-1.jpg';
const PAGES = ['index.html', 'works.html', 'project.html', 'about.html', 'story.html', 'contact.html'];
const head = (f: string) => { const h = read(f); return h.slice(h.indexOf('<head>'), h.indexOf('</head>')); };
/** Every value a head gives for one tag (a `property` for Open Graph, a `name` for the others). */
const metas = (h: string, key: string): string[] =>
  [...h.matchAll(new RegExp(`<meta (?:property|name)="${key.replace(/[.:]/g, '\\$&')}" content="([^"]*)" />`, 'g'))].map((m) => m[1]);
const one = (f: string, key: string): string => {
  const all = metas(head(f), key);
  expect(all, `${f} ${key}`).toHaveLength(1);
  return all[0];
};

describe('every page says what a pasted link shows', () => {
  it('the six pages name the card by its full address, with its size, its kind and words for it', () => {
    for (const f of PAGES) {
      expect(one(f, 'og:image'), f).toBe(SITE + IMAGE);
      expect(one(f, 'og:image:width'), f).toBe('1200');
      expect(one(f, 'og:image:height'), f).toBe('630');
      expect(one(f, 'og:image:type'), f).toBe('image/jpeg');
      expect(one(f, 'og:image:alt'), f).toMatch(/REVACHOL/);
      expect(one(f, 'twitter:card'), f).toBe('summary_large_image'); // (the large picture, not a small square beside the words)
      expect(one(f, 'og:type'), f).toBe('website');
      expect(one(f, 'og:site_name'), f).toBe('REVACHOL');
    }
  });

  it("the card's words are the page's own: its title and its description, nothing new", () => {
    for (const f of PAGES) {
      const h = head(f);
      const title = /<title>([^<]*)<\/title>/.exec(h)![1];
      expect(one(f, 'og:title'), f).toBe(title);
      expect(one(f, 'og:description'), f).toBe(one(f, 'description'));
      expect(title, f).toMatch(/REVACHOL/);
    }
  });

  it("five pages give their own address; a film's page gives none (one file serves every film)", () => {
    expect(one('index.html', 'og:url')).toBe(`${SITE}/`);
    for (const f of ['works.html', 'about.html', 'story.html', 'contact.html']) expect(one(f, 'og:url'), f).toBe(`${SITE}/${f}`);
    expect(metas(head('project.html'), 'og:url')).toEqual([]);
  });

  it('the tags stand in the HTML itself, never written by script: a link reader runs none', () => {
    for (const f of PAGES) expect(read(f).indexOf('property="og:image"'), f).toBeLessThan(read(f).indexOf('</head>'));
    for (const f of ['src/shell/page.ts', 'src/pages/index.ts', 'src/pages/project.ts']) expect(read(f), f).not.toMatch(/og:image|og:title/);
  });

  it('the archive and the not-found page carry no card', () => {
    for (const f of ['about-old.html', '404.html']) {
      expect(read(f), f).not.toContain('property="og:');
      expect(read(f), f).not.toContain('name="twitter:card"');
    }
  });
});

/** Walk a JPEG's segments up to the start of scan: each one's marker. */
function segments(buf: Buffer): number[] {
  expect(buf[0]).toBe(0xff);
  expect(buf[1]).toBe(0xd8);
  const out: number[] = [];
  let i = 2;
  while (i < buf.length) {
    expect(buf[i], `marker at ${i}`).toBe(0xff);
    const m = buf[i + 1];
    out.push(m);
    if (m === 0xda) break;
    i += 2 + buf.readUInt16BE(i + 2);
  }
  return out;
}
/** Width and height from the frame header (SOF0..SOF2). */
function size(buf: Buffer): [number, number] {
  let i = 2;
  while (i < buf.length) {
    const m = buf[i + 1];
    if (m >= 0xc0 && m <= 0xc2) return [buf.readUInt16BE(i + 7), buf.readUInt16BE(i + 5)];
    i += 2 + buf.readUInt16BE(i + 2);
  }
  throw new Error('no frame header');
}

describe('the card itself', () => {
  const file = `public${IMAGE}`;

  it('is on file where the pages say, a JPEG of 1200 x 630 (the size the tags give)', () => {
    expect(existsSync(file)).toBe(true);
    expect(size(readFileSync(file))).toEqual([1200, 630]);
  });

  it('weighs under 300 KB (the strictest figure given for a chat app that drops a heavy picture)', () => {
    expect(readFileSync(file).length).toBeLessThan(300 * 1024);
  });

  it('carries no metadata (the repo is public): no Exif or XMP, no ICC, no comment', () => {
    const segs = segments(readFileSync(file));
    for (const [m, what] of [[0xe1, 'APP1 Exif/XMP'], [0xed, 'APP13'], [0xe2, 'APP2 ICC'], [0xfe, 'COM']] as const) expect(segs, what).not.toContain(m);
    for (const m of segs) expect([0xe0, 0xdb, 0xc0, 0xc1, 0xc2, 0xc4, 0xdd, 0xda], m.toString(16)).toContain(m);
  });

  it('opens with the plain JPEG header (JFIF), as every reader of a link expects', () => {
    const buf = readFileSync(file);
    expect(segments(buf)[0]).toBe(0xe0);
    expect(buf.subarray(6, 10).toString('latin1')).toBe('JFIF');
  });

  it('is made from a page of the site\'s own fonts and pictures, by one command', () => {
    const card = read('scripts/og/card.html');
    expect(card).toContain('REVACHOL');
    expect(card).not.toMatch(/https?:\/\//); // (nothing fetched from anywhere but the site's own files)
    expect(card).not.toMatch(/#FFC53D/i); // (gold is the DIRECTED BY line's alone)
    expect(JSON.parse(read('package.json')).scripts.og).toBe('node scripts/make-og.mjs');
    expect(read('scripts/make-og.mjs')).toContain(IMAGE.slice(1));
  });

  // THE LIST's 8-bit artwork on the card (owner, 2026-11-29: "we can incorporate the 8bit pixel elements from the film
  // LIST and integrate it into this design too"): the list's own layers, kept as small pictures beside the card.
  it("the card's 8-bit pictures are on file, each shown at two card pixels a picture pixel", () => {
    const card = read('scripts/og/card.html');
    const named = [...new Set([...card.matchAll(/art\/([a-z-]+\.png)/g)].map((m) => m[1]))].sort();
    expect(named).toEqual(['city.png', 'conduit.png', 'machines-left.png', 'machines-right.png', 'moon.png']);
    const px = (f: string): [number, number] => { const b = readFileSync(`scripts/og/art/${f}`); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };
    expect(px('city.png')).toEqual([600, 315]);
    expect(px('machines-left.png')).toEqual([120, 270]);
    expect(px('machines-right.png')).toEqual([120, 270]);
    expect(px('moon.png')).toEqual([32, 32]);
    expect(px('conduit.png')).toEqual([84, 8]);
    expect(card).toContain('.px { image-rendering: pixelated; }');
    expect(card).toMatch(/\.sky img \{[^}]*width: 1200px; height: 630px;/);
    expect(card).toMatch(/\.bay \{[^}]*width: 240px; height: 540px;/);
    expect(card).toMatch(/\.moon \{[^}]*width: 64px; height: 64px;/);
    expect(card).toMatch(/\.conduit \{[^}]*\/ 168px 16px repeat-x/);
  });

  it("the name is drawn only in the site's display face, and the card never moves", () => {
    const card = read('scripts/og/card.html');
    expect(card).toContain("const FONT = \"700 140px 'Clash Display'\", WORD = 'REVACHOL';");
    expect(card).toContain('if (!document.fonts.check(FONT, WORD)) return;'); // (never with a stand-in face)
    expect(card).not.toMatch(/@keyframes|animation:|transition:|requestAnimationFrame/);
  });

  it("the owner's guide says where the card is and how to make it again", () => {
    const guide = read('HOW-TO-EDIT.md');
    expect(guide).toContain('npm run og');
    expect(guide).toContain('revachol-1.jpg');
  });
});
