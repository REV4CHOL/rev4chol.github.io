# The link thumbnail: design

## What the owner asked for

2026-11-29: "When I give someone a link to the website, it must have a thumbnail attached. Now we're gonna design the
thumbnail. I definitely need my name REVACHOL on this, along with art designs around my name."

Four designs were drawn and shown side by side, each at full size and at the size a small chat preview shows it. The
owner chose "A: The plate" and steered it twice:

1. "Go for A. But pls remove the whole element bar CH 01 02 20 film and website link beneath it. Also the idea here is
   good, But I prefer the two texts to be more aesthetically overlap each other in an artsy way. The lime REVACHOL can
   be placed a bit to the left, and the outlined a bit to the right. The outline text also need more glitch effects and
   dithering effects to make it stand out. ALso we can incorporate the 8bit pixel elements from the film LIST and
   integrate it into this design too"
2. Shown that revision: "The titles need to go to the center middle of the composition, no wide gap at the base
   please. Also remove the faint grey line on top"

## How a pasted link gets its picture

A chat app or a social network fetches the page's HTML and reads its Open Graph tags. It runs no script. So:

- the tags stand in each page's own static `<head>`, never written by script;
- `og:image` is a full `https://` address;
- the picture is 1200 x 630 px (the common wide card), a JPEG, and light: under 300 KB, the strictest figure any guide
  gives for a chat app that drops a heavy picture (no official figure was found);
- the picture carries no metadata (the repo is public): the plain JFIF header and the image data, nothing else.

## The tags

Six pages carry them, directly after the page's own description: `index.html`, `works.html`, `project.html`,
`about.html`, `story.html`, `contact.html`.

| Tag | Value |
|---|---|
| `og:type` | `website` |
| `og:site_name` | `REVACHOL` |
| `og:title` | the page's own `<title>` |
| `og:description` | the page's own `<meta name="description">` |
| `og:url` | the page's own address; none on `project.html` |
| `og:image` | `https://rev4chol.github.io/og/revachol-1.jpg` |
| `og:image:width`, `og:image:height`, `og:image:type` | `1200`, `630`, `image/jpeg` |
| `og:image:alt` | `REVACHOL: AI generalist, colorist, editor, filmmaker` |
| `twitter:card` | `summary_large_image` (the large picture, not a small square beside the words) |

- The words are the page's own: nothing new is written for the card.
- `project.html` is one file for all twenty films, so it cannot name one address, and every film's link shows the
  same card with the words "PROJECT — REVACHOL". A card per film would need a page per film at build time: not built.
- The archive (`about-old.html`) and the not-found page (`404.html`) carry no card.

## The card

One page, `scripts/og/card.html`, exactly 1200 x 630 px, photographed once. Nothing in it moves; nothing comes from
outside the site.

- **The name is the subject.** `REVACHOL` in the display face, lime, with its pink and blue split and one slipped
  band, a little to the left. Its outlined twin stands a little to the right and lower, behind it: the lime is never
  cut. The pair and the roles plate stand in the middle of the card.
- **The twin's effects**: torn into shifted bands, a pink and a blue ghost, an ordered dither rising from its foot
  (the site's own 4 x 4 matrix, 4 px cells), its end broken into 8 px blocks, loose blocks and bars beside it.
- **The plate**: the roles as the homepage writes them, black mono on lime, centred under the names.
- **THE LIST's 8-bit artwork**, its own layers: the night city low across the base; left, the grade bay (the moon,
  the prism's beam, the orrery, the swatch rack); right, the cut bay (the totem of sets, the sheep, the flatbed); the
  conduit between the two bays. One picture pixel is one city pixel, shown at two card pixels.
- **Kept from design A**: the header's codes and ticks, the big `&` behind, the blue ring (now round the totem), the
  foot's codes, the colour chips, the corner crosses, scan lines, grain, the corners' fall-off.
- **Gone**: the bar under the plate (the owner's word); the rule under the header, the grid, the measure line and
  the twin's line printed over the lime (every faint line: the owner's word named one); the frame's corners, the
  ruler, the arrows and the old dither columns (their places are the machines' now).

Rules the card keeps:

- At 360 px wide the name is the first thing read; everything else may dissolve into texture.
- The whole name stands inside the middle 960 px of the width.
- Only words the site itself uses. No real name, no address, no running time.
- No gold: that colour is the DIRECTED BY line's alone. (The swatch rack's own yellows are THE LIST's artwork as it
  stands on the site.)
- No picture made by an image generator.

## The 8-bit pictures

`scripts/og/art/` holds five small PNGs: `city.png` (600 x 315), `machines-left.png` and `machines-right.png`
(120 x 270 each), `moon.png` (32 x 32), `conduit.png` (84 x 8, one length of the conduit, repeated across the gap
between the two bays). They are THE LIST's own canvases (`#list-deco`: the city and the machines), read back from the
built site in a headless browser at their own size, then cut. They are a still of how THE LIST looked on the day: if
its city or machines are redrawn, the files are taken again by hand.

## Making it

`npm run og` (`scripts/make-og.mjs`): serves the card with `public/fonts` and `public/content` beside it, photographs
it with headless Chrome (no window) at 1200 x 630, encodes the JPEG with ffmpeg (full-resolution colour, no
metadata, the JFIF header), refuses a picture of the wrong size, a missing file, a stray segment or 300 KB and more,
and writes `public/og/revachol-1.jpg`.

Apps keep a link's picture for days. A changed card is saved under a new name (`revachol-2.jpg`), and the six pages,
the script and the test change with it.

## Tests

`tests/link-preview.test.ts`: the six heads' tags and their values; the words are the page's own; `og:url` on five
pages and none on a film's; the tags stand in the HTML, never in `src`; none on the archive or the not-found page;
the JPEG's size, weight, segments and header; the card's own rules (no outside address, no gold, the display face,
nothing that moves); the 8-bit pictures and the size each is shown at; the owner's guide.

## Not proven

- No chat app or social network was asked for the card: only the raw HTML and the picture were read back from the
  live site. How each app crops or caches it is theirs.
- The 300 KB figure is from guides, not from any app's own documentation.

## Calls made on the owner's behalf

- Each page's own title and description are the card's words; every film link shows the same card.
- The lime name stands over the outlined one (drawn the other way round, the outline cut the name's letters apart).
- Every faint line went, since the owner's word named one without saying which.
- The roles plate is centred under the names (it stood at the left in design A).
- Which of THE LIST's elements stand on the card, and where: all four machines, the sheep, the moon and the conduit.
- The city's sky is continued upward with its own first rows, turned round, so the stars reach the header.

## Round 2 (the same day): a new composition

The owner, of the card above once it was live: "the figures from both sides of the text need to look like they are
interact with the titles, not slapped on top. Also right now this composition is reading like a slide, i dont like it.
Also the titles are way too long in horizontal length and too big, should be more compact". While three new
compositions were being drawn: "these figures are super lively. It can be seen playing with the titles, wrapping
around it, etc. in a playful, high energy way". Shown the three beside the live card (A the playground, B the film
loop, C the orbit), each large and at a chat's size, they chose "C: The orbit", "Wilder", and of the strips of codes:
"yes drop the black bar in the footer. But be sure to keep the two lines of code on top left".

What this round changes, and what of the sections above it replaces:

- **The picture's name.** `public/og/revachol-2.jpg` (apps keep a link's picture, so a changed card takes a new
  name); the six heads, `scripts/make-og.mjs`, the test and the guide name it. `revachol-1.jpg` is deleted.
- **Compact titles.** The name is set at 92 px (it was 140): about 528 px wide of 1200 (it was 802). The twin's
  offset and the plate (13 px, it was 18) shrank with it. The titles stay in the card's middle.
- **Two layers.** The lime name and the outlined twin are drawn on two canvases of one size at one place. A figure
  placed between them in the file stands between them in the picture: in front of the twin, behind the lime.
  Nothing covers the lime: what is drawn in front keeps off its letters (`onLime` in the card's script).
- **The orrery.** The name is the sun; four tilted orbits of dots (drawn in code on the pictures' 2 px grid, in lilac,
  blue and pink) pass behind the lime on their far halves and in front of the twin on their near halves.
- **The figures at play.** Each of THE LIST's figures is its own small picture now (`scripts/og/art/`: the prism,
  the rack, the totem, the sheep, the flatbed, the moon, a plus, and three loose sets cut from the totem), shown at
  twice its size on even numbers, turned only by quarter turns or mirrored. The prism stands half behind the R and
  throws its beams into the letters; the totem stands round the name's end; a set peeks over the O; one sheep leaps
  over the name, one hangs upside down from the plate and tips it, one dives off the rack, one chases a flung set,
  one races the lowest track with a comet's tail; sets tumble; the flatbed walks the twin's foot with its film run
  back through the twin's letters; the rack's selection line crosses the twin's R; 8-bit blocks and plus sparks fly.
- **The strips.** The footer's bar with its codes and chips is gone and the night city runs to the card's edges. Of
  the top, the two lines of code on top left stay (`//SYS.HOME ▸ REVACHOL.OS_v4.3`, `SIGNAL_LIVE`) with their corner
  cross; the ticks and the `REC` line on top right went with the strip. The big ampersand and the ring are gone.

Calls made on the owner's behalf in this round:

- The top-right ticks and `REC` line went: their word kept "the two lines of code on top left" out of the strips
  they said yes to dropping, and named nothing else to keep. They can come back on a word.
- Of the four corner crosses only the top-left one stays, with the two lines it belongs to.
- How wild "Wilder" is: five sheep, four loose sets, a fourth orbit, the plate tipped to 5 degrees, a scatter of
  8-bit blocks.
- Everything drawn in code in the 8-bit manner is new: the orbits, the beams, the trails, the dust, the film, the
  flying blocks. The three loose sets are cut from the totem's own picture, not drawn.
- The old picture's file is deleted rather than left beside the new one.

Not proven, as before: no chat app or social network was asked for the card.
