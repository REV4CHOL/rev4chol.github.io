import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// THE LINK THUMBNAIL (owner, 2026-11-29: "When I give someone a link to the website, it must have a thumbnail attached.
// Now we're gonna design the thumbnail. I definitely need my name REVACHOL on this, along with art designs around my
// name."; of four designs shown they chose "A: The plate"). A chat app or a social network reads a page's Open Graph
// tags WITHOUT running its script, so the tags stand in each page's own HTML and name one picture by its full
// address. Every address of the site shows the same card: a film's page is one HTML file for all twenty films.
// ROUND 2, the same day, of the first card: "the figures from both sides of the text need to look like they are
// interact with the titles, not slapped on top. Also right now this composition is reading like a slide, i dont like
// it. Also the titles are way too long in horizontal length and too big, should be more compact"; then "these figures
// are super lively. It can be seen playing with the titles, wrapping around it, etc. in a playful, high energy way".
// Of three compositions they chose "C: The orbit", "Wilder", and: "yes drop the black bar in the footer. But be sure
// to keep the two lines of code on top left". A changed card takes a new file name: apps keep a link's picture.
const read = (f: string) => readFileSync(f, 'utf8').replace(/\r\n/g, '\n');
const SITE = 'https://rev4chol.github.io';
const IMAGE = '/og/revachol-2.jpg';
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

  it('the card before this one is gone: no page names it and its file is not served', () => {
    for (const f of PAGES) expect(read(f), f).not.toContain('revachol-1.jpg');
    expect(existsSync('public/og/revachol-1.jpg')).toBe(false);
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
  const CARD = 'scripts/og/card.html';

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
    const card = read(CARD);
    expect(card).toContain('REVACHOL');
    expect(card).not.toMatch(/https?:\/\//); // (nothing fetched from anywhere but the site's own files)
    expect(card).not.toMatch(/#FFC53D/i); // (gold is the DIRECTED BY line's alone)
    expect(JSON.parse(read('package.json')).scripts.og).toBe('node scripts/make-og.mjs');
    expect(read('scripts/make-og.mjs')).toContain(IMAGE.slice(1));
    expect(read('scripts/make-og.mjs')).not.toContain('revachol-1.jpg');
  });

  // THE LIST's 8-bit artwork on the card (owner, 2026-11-29: "we can incorporate the 8bit pixel elements from the film
  // LIST and integrate it into this design too"): the list's own layers, each figure cut out as its own small picture
  // so it can stand among the letters (round 2: "interact with the titles, not slapped on top").
  const ART: Record<string, [number, number]> = {
    'city.png': [600, 315], 'flatbed.png': [68, 47], 'moon.png': [23, 27], 'plus.png': [10, 10], 'prism.png': [50, 65], 'rack.png': [46, 60],
    'set-blue.png': [14, 18], 'set-eye.png': [28, 39], 'set-white.png': [20, 20], 'sheep.png': [32, 34], 'totem.png': [66, 97],
  };
  /** Every 8-bit picture the card places: its file and the numbers of its style. */
  const placed = (card: string) => [...card.matchAll(/<img class="px"[^>]*src="art\/([a-z-]+\.png)"[^>]*style="([^"]*)"/g)].map((m) => {
    const n = (k: string) => Number(new RegExp(`(?:^|[; ])${k}:\\s*(-?[0-9.]+)px`).exec(m[2])?.[1]);
    return { file: m[1], left: n('left'), top: n('top'), width: n('width'), height: n('height'), style: m[2] };
  });

  it("the card's 8-bit pictures are on file, the ones it names and no others", () => {
    const card = read(CARD);
    const named = [...new Set([...card.matchAll(/art\/([a-z-]+\.png)/g)].map((m) => m[1]))].sort();
    expect(named).toEqual(Object.keys(ART).sort());
    const px = (f: string): [number, number] => { const b = readFileSync(`scripts/og/art/${f}`); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };
    for (const [f, wh] of Object.entries(ART)) expect(px(f), f).toEqual(wh);
    for (const f of ['machines-left.png', 'machines-right.png', 'conduit.png']) expect(existsSync(`scripts/og/art/${f}`), f).toBe(false);
  });

  it('every one is shown at two card pixels a picture pixel, on even numbers, turned only by quarter turns', () => {
    const card = read(CARD);
    expect(card).toContain('.px { image-rendering: pixelated; }');
    expect(card).toMatch(/\.sky img \{[^}]*width: 1200px; height: 630px;/); // (the city: 600 x 315, twice)
    const all = placed(card);
    expect(all.length).toBeGreaterThan(20);
    for (const p of all) {
      const [w, h] = ART[p.file];
      expect([p.width, p.height], `${p.file} at ${p.left}, ${p.top}`).toEqual([w * 2, h * 2]);
      expect([p.left % 2, p.top % 2], `${p.file} at ${p.left}, ${p.top}`).toEqual([0, 0]);
      for (const turn of p.style.matchAll(/rotate\((-?[0-9.]+)deg\)/g)) expect(Number(turn[1]) % 90, `${p.file} turned`).toBe(0);
    }
  });

  it("the name is drawn only in the site's display face, and the card never moves", () => {
    const card = read(CARD);
    expect(card).toContain("const FONT = `700 ${SIZE}px 'Clash Display'`, WORD = 'REVACHOL';");
    expect(card).toContain('if (!document.fonts.check(FONT, WORD)) return;'); // (never with a stand-in face)
    expect(card).not.toMatch(/@keyframes|animation:|transition:|requestAnimationFrame/);
  });

  it('the titles are compact (owner: "way too long in horizontal length and too big, should be more compact")', () => {
    const card = read(CARD);
    const size = Number(/const SIZE = (\d+),/.exec(card)![1]);
    expect(size).toBeLessThanOrEqual(100); // (it was 140: a name 802 px wide of 1200; at 92 it is about 528)
    expect(size).toBeGreaterThanOrEqual(84); // (and it is still the first thing read at a chat's size)
    expect(card).toMatch(/\.plate \{[^}]*font: 500 13px\/1 'Geist Mono'/); // (the plate shrank with it: it was 18 px)
  });

  it('the figures stand among the titles, not beside them: the two names are two layers and figures stand between', () => {
    const card = read(CARD);
    const twin = card.indexOf('<canvas id="twin"'), lime = card.indexOf('<canvas id="lime"');
    expect(twin).toBeGreaterThan(0);
    expect(lime).toBeGreaterThan(twin);
    const between = card.slice(twin, lime);
    expect(between).toContain('art/totem.png'); // (round the name's end: in front of the outlined twin, behind the lime)
    expect(between).toContain('art/set-eye.png'); // (peeks over a letter from behind it)
  });

  // NOTHING COVERS THE LIME NAME (round 1's lesson: the outlined twin drawn across it made the name unreadable). Its
  // ink is 528 x 64 px at 92 px, starting where the canvases stand plus the script's LIME numbers.
  it('nothing covers the lime name: no picture placed in front of it reaches its letters', () => {
    const card = read(CARD);
    expect(Number(/const SIZE = (\d+),/.exec(card)![1])).toBe(92); // (the box below is measured at this size)
    const at = /\.names \{ left: (\d+)px; top: (\d+)px; \}/.exec(card)!, lime = /const LIME = \{ left: (\d+), top: (\d+) \}/.exec(card)!;
    const box = { x0: Number(at[1]) + Number(lime[1]), y0: Number(at[2]) + Number(lime[2]), x1: 0, y1: 0 };
    box.x1 = box.x0 + 528; box.y1 = box.y0 + 64;
    expect(box).toEqual({ x0: 323, y0: 262, x1: 851, y1: 326 }); // (the middle of the card: 587, 294)
    const front = placed(card.slice(card.indexOf('<canvas id="lime"')));
    expect(front.length).toBeGreaterThan(12);
    for (const p of front) {
      const side = /rotate\((90|270)deg\)/.test(p.style); // (a quarter turn about its middle swaps its sides)
      const cx = p.left + p.width / 2, cy = p.top + p.height / 2, hw = (side ? p.height : p.width) / 2, hh = (side ? p.width : p.height) / 2;
      const clear = cx + hw <= box.x0 || cx - hw >= box.x1 || cy + hh <= box.y0 || cy - hh >= box.y1;
      expect(clear, `${p.file} at ${p.left}, ${p.top} stands on the lime name`).toBe(true);
    }
    expect(card).toContain('const onLime = (x, y, pad = 4) =>'); // (and what the script draws in front keeps off the letters)
  });

  it('the figures are at play (owner: "playing with the titles, wrapping around it ... playful, high energy"; "Wilder")', () => {
    const all = placed(read(CARD));
    expect(all.filter((p) => p.file === 'sheep.png').length).toBeGreaterThanOrEqual(5); // (ELECTRIC SHEEPS, plural)
    expect(all.filter((p) => /^set-/.test(p.file)).length).toBeGreaterThanOrEqual(4); // (loose sets, tumbling)
    expect(all.some((p) => /rotate\((90|180|270)deg\)/.test(p.style))).toBe(true); // (something is upside down or on its side)
    expect(read(CARD)).toMatch(/const ORBITS = \[/); // (the tracks that wrap the titles)
  });

  it('the strips are gone but for the two lines of code on top left (owner: "drop the black bar in the footer. But be sure to keep the two lines of code on top left")', () => {
    const card = read(CARD);
    const body = card.slice(card.indexOf('<body>'), card.indexOf('<script>'));
    expect(body).toContain('//SYS.HOME ▸ REVACHOL.OS_v4.3');
    expect(body).toContain('SIGNAL_LIVE');
    for (const gone of ['X:0000 Y:0000', 'RVL-77C6', 'PURPLE_DREAMS', 'class="band"']) expect(body, gone).not.toContain(gone);
    expect(card).toMatch(/\.sky \{ left: 0; top: 0; width: 1200px; height: 630px;/); // (the night runs from edge to edge)
  });

  // NOT the owner's word but a reading of it: they kept "the two lines of code on top left" out of the strips they said
  // yes to dropping and named nothing else to keep, so the ticks and the REC line on top right went with the strip.
  // Should they ask for them back, this test changes with the card.
  it('the top-right codes went with the strip (a reading of the owner\'s answer, not their word)', () => {
    const card = read(CARD);
    const body = card.slice(card.indexOf('<body>'), card.indexOf('<script>'));
    for (const gone of ['REC:', 'class="ticks"']) expect(body, gone).not.toContain(gone);
  });

  it("the owner's guide says where the card is and how to make it again", () => {
    const guide = read('HOW-TO-EDIT.md');
    expect(guide).toContain('npm run og');
    expect(guide).toContain('revachol-2.jpg');
    expect(guide).toContain('revachol-3.jpg'); // (the next name, when the card changes again)
  });
});
