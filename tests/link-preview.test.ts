import { existsSync, readdirSync, readFileSync } from 'node:fs';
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
// ROUND 3, the same day, of that card as a chat showed it: "art direction is good I confirmed. However, looking at
// this, I can see that the title and graphics are way too small. Also, too much negative space at the foot of the
// image, so we can consider shorten the length of the city to let our main attactions have more space to fill".
// ROUND 4, the same day, of round 3's card: "The negative space are currently not respected, like for example on both
// sides the design literally took over all the negative space, which now make the thumbnail feel clogged up". Of three
// versions that gave the night back they chose "B", and: "Also remove the two lines in top left".
// ROUND 5, the same day, of round 4's card: "I feel like the lime texts and motion graphics and titles (our main
// attraction) should pop out more. But currently, the surrounding elements are drowning them out. WE can try playing
// with brightness, etc." Of three steps of dimming round the titles they chose "3: Figures further".
// ROUND 6, the same day, the card unchanged: "https://rev4chol.github.io/works.html?ch=machine For example, this link
// doesnt have the thumbnail attached. EVERY LINKS that came from this website in every section imaginable, must have
// the thumbnail attached"; then "https://rev4chol.github.io/ Even this link doesnt have the thumbnail attached. For
// your context, these links were sent over Facebook Messenger". Both pages were serving the tags and the picture.
// WHAT IT WAS, by the owner's own tests: pasted in Messenger on the phone the links show the card as they should;
// pasted in Messenger in a browser on the PC a link stands as plain text with no card, AND SO DOES A LINK TO ANOTHER
// SITE. In that place Messenger made no preview for any site: nothing on this site decides it.
// Two causes were named before that test and neither was it: (1) the picture's name had changed five times that day
// and each older file had been deleted, so the four older names answered 404; (2) Facebook's own record of the
// homepage, read in its Sharing Debugger, was a month old, from before the site had these tags (the chat did not go
// through those records: a link sent in it that day "hasn't been shared on Facebook before").
// What the look turned up on the site's side stays mended: no name is ever taken away again (every name the card has
// had answers with the card as it is now), and the two pages of the site without the tags carry them: the not-found
// page, and the archive (asked, the owner: "Yes, tags only").
const read = (f: string) => readFileSync(f, 'utf8').replace(/\r\n/g, '\n');
const SITE = 'https://rev4chol.github.io';
const IMAGE = '/og/revachol-5.jpg';
/** Every name the card had before this one: `revachol-1.jpg` up to the one before `IMAGE`. */
const EARLIER = Array.from({ length: Number(/revachol-(\d+)\.jpg$/.exec(IMAGE)![1]) - 1 }, (_, i) => `revachol-${i + 1}.jpg`);
/** The six pages, and the old homepage at home.html (disabled 2026-12-23, linked from nowhere, still an address). */
const PAGES = ['index.html', 'works.html', 'project.html', 'about.html', 'story.html', 'contact.html', 'home.html'];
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
  it('the seven pages name the card by its full address, with its size, its kind and words for it', () => {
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

  // THE WORDS BESIDE THE CARD (owner, 2026-11-29, of the homepage's link as a chat showed it: 'First line: Remove
  // "- Filmmaker"  Second line: Rewrite to AI Generalist - Colorist - Editor - Filmmaker'; then: 'for the second line,
  // i want to replace "-" with bold dots. The kind of dots that sit in the center elevated, not the grounded dots').
  // The bold raised dot is the bullet, U+2022: not the full stop on the line and not the thin middle dot U+00B7.
  // (since 2026-12-23 the bare address is the WORK page itself: its link still reads as the owner wrote it here)
  it("the landing page's link reads REVACHOL, then the four roles parted by bold raised dots", () => {
    expect(one('index.html', 'og:title')).toBe('REVACHOL');
    expect(one('index.html', 'og:description')).toBe('AI Generalist • Colorist • Editor • Filmmaker');
    const h = head('index.html');
    expect(h).toContain('<title>REVACHOL</title>'); // (the tab says the same: the card's words are the page's own)
    expect(h).not.toMatch(/— Filmmaker|filmmaker\. Films/);
    expect(one('index.html', 'og:description')).not.toMatch(/[·.-]/); // (no thin dot, no grounded dot, no dash)
  });

  // Asked whether the other pages' links should carry the roles line too, the owner: "Other pages: Keep the title
  // intact. Only change the description to be just like homepage".
  it('the other pages keep their titles and take the same second line as the landing page', () => {
    const TITLES: Record<string, string> = {
      'works.html': 'WORK — REVACHOL', 'project.html': 'PROJECT — REVACHOL', 'about.html': 'ABOUT — REVACHOL',
      'story.html': 'STORY — REVACHOL', 'contact.html': 'CONTACT — REVACHOL',
      'home.html': 'HOMEPAGE — REVACHOL',
    };
    for (const [f, title] of Object.entries(TITLES)) {
      expect(one(f, 'og:title'), f).toBe(title);
      expect(head(f), f).toContain(`<title>${title}</title>`);
      expect(one(f, 'og:description'), f).toBe('AI Generalist • Colorist • Editor • Filmmaker');
      expect(one(f, 'description'), f).toBe('AI Generalist • Colorist • Editor • Filmmaker');
    }
  });

  it("six pages give their own address; a film's page gives none (one file serves every film)", () => {
    expect(one('index.html', 'og:url')).toBe(`${SITE}/`);
    for (const f of ['works.html', 'about.html', 'story.html', 'contact.html', 'home.html']) expect(one(f, 'og:url'), f).toBe(`${SITE}/${f}`);
    expect(metas(head('project.html'), 'og:url')).toEqual([]);
  });

  it('the tags stand in the HTML itself, never written by script: a link reader runs none', () => {
    for (const f of PAGES) expect(read(f).indexOf('property="og:image"'), f).toBeLessThan(read(f).indexOf('</head>'));
    for (const f of ['src/shell/page.ts', 'src/pages/index.ts', 'src/pages/project.ts']) expect(read(f), f).not.toMatch(/og:image|og:title/);
  });

  // THE NOT-FOUND PAGE IS A PAGE OF THE SITE TOO (owner, round 6: "EVERY LINKS that came from this website in every
  // section imaginable, must have the thumbnail attached"). It answers for every unknown address, so it gives no
  // address of its own. Its first line is its own title; its second is the line every page carries (a call made on
  // the owner's behalf: its own description says "This page does not exist" in the dashes they had removed elsewhere).
  it('the not-found page carries the card too, under its own title and with no address of its own', () => {
    const f = '404.html';
    expect(one(f, 'og:image')).toBe(SITE + IMAGE);
    expect(one(f, 'og:image:width')).toBe('1200');
    expect(one(f, 'og:image:height')).toBe('630');
    expect(one(f, 'og:image:type')).toBe('image/jpeg');
    expect(one(f, 'og:image:alt')).toBe(one('index.html', 'og:image:alt'));
    expect(one(f, 'twitter:card')).toBe('summary_large_image');
    expect(one(f, 'og:type')).toBe('website');
    expect(one(f, 'og:site_name')).toBe('REVACHOL');
    expect(one(f, 'og:title')).toBe('SIGNAL LOST — REVACHOL');
    expect(head(f)).toContain(`<title>${one(f, 'og:title')}</title>`);
    expect(one(f, 'og:description')).toBe('AI Generalist • Colorist • Editor • Filmmaker');
    expect(metas(head(f), 'og:url')).toEqual([]);
    expect(read(f).indexOf('property="og:image"')).toBeLessThan(read(f).indexOf('</head>'));
    expect(read('src/pages/lost.ts')).not.toMatch(/og:image|og:title/);
  });

  // THE ARCHIVE. No `about-old.*` file is ever touched (the owner's standing word), and nothing on the site links to
  // it; it was the one live page without the card. Asked whether it should get the tags, the owner: "Yes, tags only".
  // So the tags stand directly after its own description and NOTHING ELSE of the page changes: its title, its
  // description and its head's other lines are as they were (it still has no music boot: tests/music-boot.test.ts).
  it('the archive carries the card too, by the owner\'s yes: the tags only, after its own description, nothing else changed', () => {
    const f = 'about-old.html';
    expect(one(f, 'og:image')).toBe(SITE + IMAGE);
    expect(one(f, 'og:image:width')).toBe('1200');
    expect(one(f, 'og:image:height')).toBe('630');
    expect(one(f, 'og:image:type')).toBe('image/jpeg');
    expect(one(f, 'og:image:alt')).toBe(one('index.html', 'og:image:alt'));
    expect(one(f, 'twitter:card')).toBe('summary_large_image');
    expect(one(f, 'og:type')).toBe('website');
    expect(one(f, 'og:site_name')).toBe('REVACHOL');
    expect(one(f, 'og:title')).toBe('ABOUT_OLD — REVACHOL');
    expect(one(f, 'og:description')).toBe('AI Generalist • Colorist • Editor • Filmmaker');
    expect(one(f, 'og:url')).toBe(`${SITE}/about-old.html`);
    // its own two lines are as they were, and the tags are the head's last eleven lines, in the six pages' order
    const lines = head(f).split('\n').map((l) => l.trim()).filter(Boolean);
    const at = lines.indexOf('<meta name="description" content="About REVACHOL — colorist, editor, AI generalist." />');
    expect(lines[at - 1]).toBe('<title>ABOUT_OLD — REVACHOL</title>');
    expect(lines.slice(at + 1).map((l) => /(?:property|name)="([^"]+)"/.exec(l)?.[1])).toEqual([
      'og:type', 'og:site_name', 'og:title', 'og:description', 'og:url', 'og:image', 'og:image:width', 'og:image:height',
      'og:image:type', 'og:image:alt', 'twitter:card',
    ]);
    expect(read('src/pages/about-old.ts')).not.toMatch(/og:image|og:title/);
  });

  // EVERY NAME THE CARD HAS HAD STILL ANSWERS (round 6). A changed card takes a new name so that an app shows the new
  // picture; the older names were deleted, and a link an app had already read was left pointing at nothing. Now each
  // older name is the card as it is now, byte for byte, and no name is ever removed.
  it('every name the card has had still answers with the card as it is now: no link is left pointing at a deleted picture', () => {
    const now = readFileSync(`public${IMAGE}`);
    expect(EARLIER.length).toBeGreaterThanOrEqual(4);
    for (const old of EARLIER) {
      expect(existsSync(`public/og/${old}`), `${old} is on file`).toBe(true);
      expect(readFileSync(`public/og/${old}`).equals(now), `${old} is the card as it is now`).toBe(true);
    }
    // the pages give the newest name only (that is what makes an app take the new picture)
    for (const old of EARLIER) for (const f of [...PAGES, '404.html', 'about-old.html']) expect(read(f), `${f} ${old}`).not.toContain(old);
    // and the folder holds the card's names and nothing else
    expect(readdirSync('public/og').sort()).toEqual([...EARLIER, IMAGE.slice('/og/'.length)].sort());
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
  });

  it('the command saves the new picture under every earlier name too (never when it only tries a card elsewhere)', () => {
    const maker = read('scripts/make-og.mjs');
    expect(maker).toContain(`const OUT = 'public${IMAGE}';`);
    expect(maker).toContain(`const EARLIER = [${EARLIER.map((n) => `'${n}'`).join(', ')}];`);
    expect(maker).toMatch(/const also = arg\('--out'\) \? \[\] : EARLIER\.map\(\(name\) => join\(dirname\(outPath\), name\)\);/);
    expect(maker).toMatch(/for \(const p of also\) copyFileSync\(jpg, p\);/);
    expect(maker).not.toMatch(/rmSync\([^)]*og|unlinkSync/); // (it never removes a picture)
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

  // ROUND 3 ("the title and graphics are way too small"): every figure went from twice its picture's size to three
  // times. A pixel picture is only ever shown at a whole number of card pixels a picture pixel, so three is the step.
  it('every figure is shown at three card pixels a picture pixel, on numbers that divide by three, turned only by quarter turns', () => {
    const card = read(CARD);
    expect(card).toContain('.px { image-rendering: pixelated; }');
    const all = placed(card);
    expect(all.length).toBeGreaterThan(14); // (round 4 took the outer ring away: 17 where round 3 had 23)
    for (const p of all) {
      const [w, h] = ART[p.file];
      expect([p.width, p.height], `${p.file} at ${p.left}, ${p.top}`).toEqual([w * 3, h * 3]);
      expect([p.left % 3, p.top % 3], `${p.file} at ${p.left}, ${p.top}`).toEqual([0, 0]);
      for (const turn of p.style.matchAll(/rotate\((-?[0-9.]+)deg\)/g)) expect(Number(turn[1]) % 90, `${p.file} turned`).toBe(0);
    }
    // the outlined name's own 8-bit parts stand on the same grid: the canvases' place divides by three, and so does
    // every number its dither, its blocks, its bits and the bands that tear it are set by (`g3`, `band`)
    const at = /\.names \{ left: (\d+)px; top: (\d+)px; \}/.exec(card)!;
    expect([Number(at[1]) % 3, Number(at[2]) % 3]).toEqual([0, 0]);
    expect(card).toContain('const CELL = 3, dots = layer();');
    expect(card).toContain('const g3 = (n) => Math.round(n / 3) * 3, band = (n) => g3(T + s(n));');
    expect(card).toContain('blocks(line, g3(R - s(72)), band(66), s(80), s(40), 9, 0.2);');
    expect(card).toContain('gt.fillRect(g3(x), g3(y), w, h); };');
    expect(card).toContain('const BANDS = [[0, band(60), 0], [band(60), band(66), g3(s(14))], [band(66), band(76), 0], [band(76), band(80), -g3(s(12))], [band(80), band(88), 0], [band(88), H, -g3(s(8))]];');
  });

  // ROUND 4: THE NIGHT AT EACH SIDE IS PART OF THE PICTURE (owner: "The negative space are currently not respected,
  // like for example on both sides the design literally took over all the negative space, which now make the thumbnail
  // feel clogged up"). Round 3 ran the figures to 30 px from each side, and a test in this place asked for it: that was
  // a misreading of "more space to fill". Of three versions the owner chose "B": about 130 px of plain night a side,
  // the name and every figure at the size they had. What was cleared was taken away or tucked in, never made smaller.
  const SIDE = 130;
  /** The orrery's numbers are the first layout's; the card sets each one so (the test below holds the line). */
  const cardX = (x: number) => 600 + (x - 587) * (120 / 92);

  it("the night keeps its sides: no figure stands within 130 px of the card's left or right edge", () => {
    const all = placed(read(CARD));
    for (const p of all) {
      const side = /rotate\((90|270)deg\)/.test(p.style); // (a quarter turn about its middle swaps its sides)
      const cx = p.left + p.width / 2, hw = (side ? p.height : p.width) / 2;
      expect(cx - hw, `${p.file} at ${p.left}, ${p.top}: its left`).toBeGreaterThanOrEqual(SIDE);
      expect(cx + hw, `${p.file} at ${p.left}, ${p.top}: its right`).toBeLessThanOrEqual(1200 - SIDE);
    }
  });

  it('nor does what the script draws: no orbit swings into the sides, no trail, beam or dust starts there, and the thrown blocks keep out', () => {
    const card = read(CARD);
    expect(card).toContain('const GROW = 120 / 92, U = 3, X = (x) => 600 + (x - 587) * GROW, Y = (y) => 305 + (y - 294) * GROW;');
    expect(card).toContain('wob = 1 + (o.w || 0) * Math.sin(3 * t + (o.ph || 0)) + (o.w || 0) * 0.5 * Math.sin(5 * t + 2);');
    const orbits = [...card.matchAll(/\{ cx: (\d+), cy: \d+, rx: (\d+), ry: (\d+), rot: (-?\d+), c: C\.\w+, w: ([0-9.]+), ph: ([0-9.]+)/g)];
    expect(orbits.length).toBe(4);
    for (const o of orbits) {
      const [cx, rx, ry, rot, w, ph] = o.slice(1).map(Number);
      const r = rot * Math.PI / 180;
      let lo = Infinity, hi = -Infinity;
      for (let k = 0; k <= 4000; k++) { // (the card's own walk round the ellipse, wobble and all)
        const t = k / 4000 * Math.PI * 2, wob = 1 + w * Math.sin(3 * t + ph) + w * 0.5 * Math.sin(5 * t + 2);
        const x = cx + rx * wob * Math.cos(t) * Math.cos(r) - ry * wob * Math.sin(t) * Math.sin(r);
        lo = Math.min(lo, x); hi = Math.max(hi, x);
      }
      expect(cardX(lo), `the orbit round ${cx}: its left end`).toBeGreaterThanOrEqual(SIDE);
      expect(cardX(hi), `the orbit round ${cx}: its right end`).toBeLessThanOrEqual(1200 - SIDE);
    }
    // every trail, beam and puff of dust is written by its numbers: the x of each end (dust: its middle, give or take its width)
    const calls = [...card.matchAll(/\b(trail|beam|dust)\((?:near|far|mid), ([^)]*)\)/g)];
    expect(calls.length).toBeGreaterThan(12);
    for (const c of calls) {
      const n = c[2].split(',').map((v) => Number(v));
      const xs = c[1] === 'trail' ? [n[0], n[2], n[4]] : c[1] === 'beam' ? [n[0], n[2]] : [n[0] - n[2], n[0] + n[2]];
      for (const x of xs) {
        expect(Number.isFinite(x), c[0]).toBe(true);
        expect(cardX(x), c[0]).toBeGreaterThanOrEqual(SIDE);
        expect(cardX(x), c[0]).toBeLessThanOrEqual(1200 - SIDE);
      }
    }
    // the thrown blocks: the scatter leaves out whatever falls outside these four numbers
    const keep = /if \(y < [0-9.]+ \|\| y > [0-9.]+ \|\| x < ([0-9.]+) \|\| x > ([0-9.]+)\) continue;/.exec(card)!;
    expect(cardX(Number(keep[1]))).toBeGreaterThanOrEqual(SIDE);
    expect(cardX(Number(keep[2])) + 9).toBeLessThanOrEqual(1200 - SIDE); // (a block is 9 px at the most, set from its left)
    // round 3's outer ring is gone from the script too: the comet's tail on the lowest track, the two trails at the edges
    expect(card).not.toMatch(/const o = ORBITS\[2\]|trail\(near, 199, 398|trail\(near, 962, 404/);
  });

  // THE CITY IS A LOW BAND AT THE FOOT (owner: "too much negative space at the foot of the image, so we can consider
  // shorten the length of the city"). It is the one layer still at two card pixels a picture pixel: it is far away.
  // The sky over it is the city picture's own first rows, shown twice more. ONLY rows 0 to 91 of that picture are
  // plain night with stars; its blue haze begins at row 92. A strip that ran into the haze drew a hard blue edge
  // across the whole card (seen while this round was drawn), so no strip may show a row from 92 on.
  it('the city is a low band at the foot, and the sky over it never shows a row of the haze', () => {
    const card = read(CARD);
    expect(card).toMatch(/\.sky img \{[^}]*width: 1200px; height: 630px;/); // (600 x 315, twice)
    const HAZE = 92;
    const cityTop = Number(/\.sky \.city \{ top: (\d+)px; \}/.exec(card)![1]);
    expect(cityTop).toBeGreaterThanOrEqual(230); // (it was 150: the tallest roof stood near 424 of 630, now near 510)
    const stripH = Number(/\.sky \.more \{[^}]*height: (\d+)px;/.exec(card)![1]);
    expect(/\.sky \.more img \{ top: 0; transform: scaleX\(-1\); \}/.test(card)).toBe(true);
    expect(stripH / 2).toBeLessThanOrEqual(HAZE); // (the first strip: rows 0 up to its height)
    const second = /\.sky \.more\.b \{ top: (\d+)px; \}\n\.sky \.more\.b img \{ top: (-?\d+)px; transform: scaleY\(-1\); \}/.exec(card)!;
    expect(Number(second[1])).toBe(stripH); // (directly under the first)
    expect(Number(second[1]) + stripH).toBe(cityTop); // (and the city directly under it: no gap, no overlap)
    const lastRow = (630 + Number(second[2])) / 2; // (upside down: the picture's row at the strip's own top edge, exclusive)
    expect(lastRow).toBeLessThanOrEqual(HAZE);
    expect(lastRow - stripH / 2).toBeGreaterThanOrEqual(0);
    expect((card.match(/<div class="more(?: b)?"><img class="px" src="art\/city\.png" alt=""><\/div>/g) ?? []).length).toBe(2);
  });

  it("the name is drawn only in the site's display face, and the card never moves", () => {
    const card = read(CARD);
    expect(card).toContain("const FONT = `700 ${SIZE}px 'Clash Display'`, WORD = 'REVACHOL';");
    expect(card).toContain('if (!document.fonts.check(FONT, WORD)) return;'); // (never with a stand-in face)
    expect(card).not.toMatch(/@keyframes|animation:|transition:|requestAnimationFrame/);
  });

  // THE NAME'S SIZE has the owner's word from both sides. Round 1's card had it at 140 px (802 px wide of 1200): "way
  // too long in horizontal length and too big, should be more compact". Round 2's at 92 px (528 px wide), seen in a
  // chat: "the title and graphics are way too small". 120 px (687 px wide) is between the two: a call, not their number.
  it('the titles are between the two sizes the owner turned down: larger than "way too small", smaller than "too big"', () => {
    const card = read(CARD);
    const size = Number(/const SIZE = (\d+),/.exec(card)![1]);
    expect(size).toBeGreaterThanOrEqual(112); // (92 was "way too small")
    expect(size).toBeLessThanOrEqual(128); // (140 was "way too long in horizontal length and too big")
    expect(card).toMatch(/\.plate \{[^}]*font: 500 17px\/1 'Geist Mono'/); // (the plate grows with the name: 18, then 13, now 17 px)
  });

  it('the figures stand among the titles, not beside them: the two names are two layers and figures stand between', () => {
    const card = read(CARD);
    const twin = card.indexOf('<canvas id="twin"'), lime = card.indexOf('<canvas id="lime"');
    expect(twin).toBeGreaterThan(0);
    expect(lime).toBeGreaterThan(twin);
    const between = card.slice(twin, lime);
    expect(between).toContain('art/totem.png'); // (round the name's end: in front of the outlined twin, behind the lime)
    expect(between).toContain('art/set-eye.png'); // (peeks over a letter from behind it)
    expect(between).toContain('art/rack.png'); // (round 4: tucked behind the R's foot, where it stood clear of the name before)
  });

  // NOTHING COVERS THE LIME NAME (round 1's lesson: the outlined twin drawn across it made the name unreadable). Its
  // ink is 687 x 84 px at 120 px (the page's own reading), starting where the canvases stand plus the script's LIME
  // numbers. What the script draws in front keeps 6 px off the letters; a picture placed in front keeps 6 px off the box.
  it('nothing covers the lime name: no picture placed in front of it comes within 6 px of its letters', () => {
    const card = read(CARD);
    expect(Number(/const SIZE = (\d+),/.exec(card)![1])).toBe(120); // (the box below is measured at this size)
    const at = /\.names \{ left: (\d+)px; top: (\d+)px; \}/.exec(card)!, lime = /const LIME = \{ left: (\d+), top: (\d+) \}/.exec(card)!;
    const box = { x0: Number(at[1]) + Number(lime[1]), y0: Number(at[2]) + Number(lime[2]), x1: 0, y1: 0 };
    box.x1 = box.x0 + 687; box.y1 = box.y0 + 84;
    expect(box).toEqual({ x0: 257, y0: 262, x1: 944, y1: 346 }); // (its middle: 600, 304 of 1200 x 630)
    const PAD = 6;
    const front = placed(card.slice(card.indexOf('<canvas id="lime"')));
    expect(front.length).toBeGreaterThanOrEqual(10); // (12 since round 4: the rack went behind the name, the outer ring away)
    for (const p of front) {
      const side = /rotate\((90|270)deg\)/.test(p.style); // (a quarter turn about its middle swaps its sides)
      const cx = p.left + p.width / 2, cy = p.top + p.height / 2, hw = (side ? p.height : p.width) / 2, hh = (side ? p.width : p.height) / 2;
      const clear = cx + hw <= box.x0 - PAD || cx - hw >= box.x1 + PAD || cy + hh <= box.y0 - PAD || cy - hh >= box.y1 + PAD;
      expect(clear, `${p.file} at ${p.left}, ${p.top} stands on the lime name`).toBe(true);
    }
    expect(card).toContain('const onLime = (x, y, pad = 6) =>'); // (and what the script draws in front keeps off the letters)
  });

  // ROUND 5: THE LIME LEADS (owner: "the lime texts and motion graphics and titles (our main attraction) should pop out
  // more. But currently, the surrounding elements are drowning them out. WE can try playing with brightness"). The
  // lime is at full strength already, so the pop comes from what stands round it being lit lower. Of three steps shown
  // the owner chose "3: Figures further": the orbits, trails and thrown blocks at 0.55 of their brightness, the 8-bit
  // figures at 0.6. THESE TWO NUMBERS ARE THEIR PICK OF THE THREE SHOWN, not a rule read out of their sentence. The
  // lime name, the plate and the outlined twin are not dimmed. Nothing moved: the layout is round 4's.
  // The step shown had dimmed the small lime plus sparks with the rest; the owner, as it was being built: 'the "+"
  // icons are allowed to be bright too'. So the sparks keep all their light.
  it('what surrounds the titles is lit lower than they are (owner, round 5: step 3 of three); the titles and the "+" sparks are not dimmed', () => {
    const card = read(CARD);
    const css = card.slice(card.indexOf('<style>'), card.indexOf('</style>'));
    const dim = (sel: string) => Number(new RegExp(`(?:^|\\n)${sel.replace(/[.[\]$*>#"=():]/g, '\\$&')} \\{ filter: brightness\\(([0-9.]+)\\); \\}`).exec(css)?.[1]);
    const FIGURES = 'body > img.px:not([src$="plus.png"])'; // (every figure but the sparks; the city's pictures are inside .sky and are not touched)
    expect(dim('#far, #mid, #near')).toBe(0.55); // (the orbits, the beams, the trails, the thrown blocks)
    expect(dim(FIGURES)).toBe(0.6);
    // the brightest a figure can now show is under the lime's own brightness (lime #C8FF00: 225 of 255)
    const lime = 0.2126 * 0xc8 + 0.7152 * 0xff;
    expect(255 * dim(FIGURES)).toBeLessThan(lime * 0.75);
    expect(255 * dim('#far, #mid, #near')).toBeLessThan(lime * 0.75);
    // the sparks are on the card and nothing dims them: these two rules are the only filters in the card
    expect(placed(card).filter((p) => p.file === 'plus.png').length).toBeGreaterThanOrEqual(4);
    expect([...css.matchAll(/filter:/g)].length).toBe(2);
    // (none set in a tag's style or by the script either; the grain's own SVG filter and the font probe's `opacity: 0` are not dimmings)
    expect(card.slice(card.indexOf('<body>'))).not.toMatch(/style="[^"]*filter|\.style\.filter|filter\s*=\s*['"`]b|opacity:\s*0?\.[0-9]/);
    // the titles keep all their light: no filter and no opacity on the two names, their canvases or the plate
    for (const rule of css.matchAll(/([^{}]*)\{([^}]*)\}/g)) {
      if (/#lime|#twin|\.names|\.plate/.test(rule[1])) expect(rule[2], rule[1].trim()).not.toMatch(/filter|opacity/);
    }
    const body = card.slice(card.indexOf('<body>'), card.indexOf('<script>'));
    expect(body).toMatch(/<div class="sky">.*<img class="px city" src="art\/city\.png" alt=""><\/div>/); // (the city is no child of the body)
    for (const id of ['lime', 'twin']) expect(body, id).toMatch(new RegExp(`<canvas id="${id}" class="names" width="910" height="260"></canvas>`)); // (no inline style on them either)
  });

  it('the figures are at play (owner: "playing with the titles, wrapping around it ... playful, high energy"; "Wilder")', () => {
    const all = placed(read(CARD));
    // (round 4 gave the sides back by taking the outer ring away, one sheep and two loose sets with it: the play stays)
    expect(all.filter((p) => p.file === 'sheep.png').length).toBeGreaterThanOrEqual(4); // (ELECTRIC SHEEPS, plural)
    expect(all.filter((p) => /^set-/.test(p.file)).length).toBeGreaterThanOrEqual(3); // (loose sets, tumbling)
    expect(all.some((p) => /rotate\((90|180|270)deg\)/.test(p.style))).toBe(true); // (something is upside down or on its side)
    expect(read(CARD)).toMatch(/const ORBITS = \[/); // (the tracks that wrap the titles)
  });

  // THE TWO LINES OF CODE ON TOP LEFT. Round 2 kept them by the owner's word ("drop the black bar in the footer. But be
  // sure to keep the two lines of code on top left"); round 4 took them away by the owner's later word, choosing the
  // card: "Also remove the two lines in top left". The later word stands. Their small corner cross went with them: it
  // had stayed only as part of them (a reading, not the owner's word).
  it('the strips are gone, and so are the two lines of code on top left (owner, round 4: "Also remove the two lines in top left")', () => {
    const card = read(CARD);
    const body = card.slice(card.indexOf('<body>'), card.indexOf('<script>'));
    for (const gone of ['SYS.HOME', 'REVACHOL.OS', 'SIGNAL_LIVE', 'class="m ', 'class="hw"']) expect(body, gone).not.toContain(gone);
    for (const gone of ['X:0000 Y:0000', 'RVL-77C6', 'PURPLE_DREAMS', 'class="band"']) expect(body, gone).not.toContain(gone);
    expect(card).toMatch(/\.sky \{ left: 0; top: 0; width: 1200px; height: 630px;/); // (the night runs from edge to edge)
    // the plate is the only writing on the card besides the name
    expect(body.replace(/<!--[\s\S]*?-->/g, '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim()).toBe('REVACHOL AI_GENERALIST · COLORIST · EDITOR · FILMMAKER ▮');
    // and nothing is thrown into the corner they left: it is plain night
    expect(card).toContain('if (x < 388 && y < 134) continue;');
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
    expect(guide).toContain('revachol-5.jpg');
    expect(guide).toContain('revachol-6.jpg'); // (the next name, when the card changes again)
    expect(guide).not.toContain('revachol-4.jpg');
    // an older picture is never deleted: the guide says so, names the list the maker keeps, and counts all nine pages
    expect(guide).toMatch(/Never delete an older picture/);
    expect(guide).not.toMatch(/delete the\s+old picture/);
    expect(guide).toContain('`EARLIER`');
    expect(guide).toMatch(/nine pages\s+\(`index\.html`,\s+`works\.html`,\s+`project\.html`,\s+`about\.html`,\s+`story\.html`,\s+`contact\.html`,\s+`home\.html`,\s+`404\.html`,\s+`about-old\.html`\)/);
    // and what round 6 found: Facebook keeps its own copy of a link and must be told to read it again
    expect(guide).toMatch(/Sharing Debugger/);
    expect(guide).toMatch(/Scrape Again/);
    expect(guide).toMatch(/Batch Invalidator/);
    expect(guide).toMatch(/brightness\(0\.6\)/); // (where the figures' brightness is set, should the owner want it changed)
    expect(guide).toMatch(/three times its size/); // (how a small picture is sized on the card, as the test above holds)
    expect(guide).toMatch(/130 px/); // (and how much plain night each side keeps, as the tests above hold)
    expect(guide).toContain('`og:title`, `og:description`'); // (where the words beside the picture are, and their twins)
    expect(guide).toContain('AI Generalist • Colorist • Editor • Filmmaker');
  });
});
