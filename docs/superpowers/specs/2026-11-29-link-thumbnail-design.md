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
  (Round 4 took the two lines and their cross away, by the owner's later word: see below.)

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

## Round 3 (the same day): the same picture, set larger

The owner, of round 2's card as a chat showed it: "art direction is good I confirmed. However, looking at this, I can
see that the title and graphics are way too small. Also, too much negative space at the foot of the image, so we can
consider shorten the length of the city to let our main attactions have more space to fill".

The composition stays: they confirmed it. What this round changes:

- **The picture's name.** `public/og/revachol-3.jpg`; the six heads, `scripts/make-og.mjs`, the test and the guide
  name it. `revachol-2.jpg` is deleted. The next change takes `revachol-4.jpg`.
- **The name's size.** 120 px: 687 px wide of 1200 (57 %). The owner has spoken from both sides: at 140 px (802 px
  wide, 67 %) it was "way too long in horizontal length and too big", at 92 px (528 px wide, 44 %) "way too small".
  120 is a call between the two. The twin's offset, the outline's width (3 px), the glitch's steps and the plate
  (17 px, it was 13) grow with it.
- **The figures.** Every figure is shown at three times its picture's size (it was twice), at left and top numbers
  that divide by three, turned only by quarter turns or mirrored. A pixel picture is shown only at a whole number of
  card pixels a picture pixel, so three is the next step after two: the figures grew by half, the name by 30 %.
- **The spread.** The layout is spread by the name's own growth (120 / 92) about the name's middle, which moves from
  (587, 294) to (600, 305). The figures now reach across 95 % of the card's width and 90 % of its height (they
  reached 80 % and 69 %).
- **One grid.** All that is drawn in code in the 8-bit manner stands on the figures' 3 px grid: the orbits, the
  beams, the trails, the dust, the film and the flying blocks (the orrery's numbers in the script are still the first
  layout's; `sq` sets each on the card as it is now, through `X`, `Y`, `on`), and the outlined name's dither, blocks,
  bits and the bands that tear it (the two canvases stand at (162, 210), numbers that divide by three, and those
  parts are set through `g3`). The lime name's own tear and colour fringes are not 8-bit parts and are not on it.
- **The city.** A low band at the foot: its picture's top stands at 236 (it was 150), so its roofs begin 86 px
  lower, near 510 of 630 (they began near 424). The lit city takes about a fifth of the card's height (it took about
  a third). It is the one layer still at two card pixels a picture pixel: it is far away. The dim layer that stood
  over the city's top is gone: no orbit runs over the lit city any more.
- **The sky's strips.** The sky over the city is the city picture's own first rows, shown twice more: rows 0 to 58
  mirrored, then rows 32 to 90 upside down. Only rows 0 to 91 of that picture are plain night with stars; its blue
  haze begins at row 92. This round's first draft used one strip of 118 rows, which ran into the haze and drew a hard
  blue edge across the whole card at 236. No strip may show a row from 92 on; the test holds it.
- **Nothing covers the lime name**, as before. Its ink is x 257..944, y 262..346. What the script draws in front
  keeps 6 px off the letters (`onLime`); a picture placed in front keeps 6 px off the box.
- **The weight.** 275.1 KB at ffmpeg's quality 3 (round 2's card weighed 233 KB): 25 KB under the line the make
  script refuses at. A trial at quality 4 weighed 233 KB; go there if a later change comes near 290 KB.

Calls made on the owner's behalf in this round:

- 120 px for the name: between the two sizes they turned down, nearer the larger.
- The figures at three times, so they grew more than the name did.
- How low the city stands.
- After the spread, by hand: the hanging sheep moved to the plate's far end, the racing sheep clear of the totem's
  white set, the diving sheep off the left edge, the chasing sheep down off the top edge; one plus moved off a
  sheep's ear into the open corner on the right, two a grid step further off the lime's letters; the widest orbit
  narrowed (its half-width 448 to 410 in the first layout's numbers) so it stays on the card.
- The dim layer over the city's top removed.

Not proven, as before: no chat app or social network was asked for the card. The name at 120 px has not been seen in
any chat.

## Round 4 (the same day): the negative space given back

The owner, asking for a critique of round 3's card: "The negative space are currently not respected, like for example
on both sides the design literally took over all the negative space, which now make the thumbnail feel clogged up".

Round 3 caused it. It read "let our main attactions have more space to fill" as "fill the card": the figures ran to
30 px from each side (round 2 kept about 120), and a test asked for a spread over 90 % of the width. That test is gone.

Three versions were shown beside the live card, all with the name at 120 px and every figure at three times its
picture's size; they differed only in how much was cleared. The owner: "go with B. Also remove the two lines in top
left".

- **The sides.** About 130 px of plain night stand at each side. Measured on the photograph against the same card
  with everything but the night hidden: nothing is drawn left of x 135 or right of x 1067, so 135 px and 132 px
  (round 3: 30 and 33). Above the city, the share of lit pixels in the outer 150 px a side fell from 14.4 % and 9.5 %
  to 0.9 % and 1.2 % (round 2: 3.0 % and 1.6 %).
- **How.** Nothing was made smaller. Round 3's outer ring went: the sheep racing the lowest track at the right edge,
  the two loose sets at the edges, three sparks, the comet's tail and the two edge trails. The rack moved 39 px in and
  stands behind the lime R's foot (between the two names, as the totem does); the totem moved 33 px in; the prism
  24 px, with its beams; the sheep that dived off the rack to the left stands on the rack's top; the blue set moved
  30 px along the plate. The two widest orbits were drawn in about the name's middle (half-widths 404 to 326 and 410
  to 322, in the first layout's numbers). The thrown blocks: 80 tries where there were 120, a narrower ring, and none
  outside the sides.
- **The two lines of code on top left are gone**, by the owner's word. Round 2 had kept them by their earlier word
  ("be sure to keep the two lines of code on top left"); the later word stands. The top left corner is plain night
  and nothing is thrown into it. The name and the plate are the only writing on the card.
- **The file was `public/og/revachol-4.jpg`** (252.1 KB at quality 3); `revachol-3.jpg` was deleted. (Round 5's
  picture is `revachol-5.jpg`: see below.)
- **Tests.** No figure stands within 130 px of the left or right edge; no orbit swings into the sides (the test
  walks each ellipse as the card does); no trail, beam or dust is written there; the thrown blocks' bounds keep them
  out; the two lines and their cross are not in the card. The pixel measure above is made by hand, not by a test:
  the tests read the card's numbers, not the photograph.

Calls made on the owner's behalf in this round:

- The small red corner cross on top left went with the two lines: it had stayed in round 2 only as part of them.
- The top and the foot are as version B showed them: a sheep stands 36 px from the top, the one hanging from the
  plate reaches 27 px from the foot, over the city. The owner's example was the sides; B is what they chose.
- The guide (HOW-TO-EDIT) now says to keep about 130 px of night a side and to make room by taking away or tucking
  behind the name, never by pushing outward or shrinking.

Not proven, as before: no chat app or social network was asked for the card.

## Round 5 (the same day): the lime leads

The owner, asking for a critique of round 4's card: "I feel like the lime texts and motion graphics and titles (our
main attraction) should pop out more. But currently, the surrounding elements are drowning them out. WE can try
playing with brightness, etc."

What the card measured, layer by layer (each layer photographed alone on the night, then read off the whole card):

| Layer | Area of the card | Its brightest parts (0 to 255) | Its share of the card's light |
|---|---|---|---|
| The lime name and the plate | 7.9 % | 225 | 48 % |
| The 8-bit figures | 9.0 % | 226 | 30 % |
| The orbits, trails and thrown blocks | 3.0 % | 236 | 12 % |
| The outlined twin | 2.2 % | 236 | 10 % |

The lime was the largest bright area but not the brightest thing: the figures' highlights matched it, the white of
the orbits' dots stood above it, and the figures covered more of the card than it did. The lime is at full strength
already, so it cannot be turned up; what stands round it is lit lower instead.

"Motion graphics" could mean the glitch treatment under the name or the 8-bit figures, so the three steps shown were
built to let the pick say which: 1, only the orbits, trails, blocks and sparks dimmed; 2, the figures too, by a fifth;
3, the figures by two fifths. The owner chose "3: Figures further", and while it was being built: 'the "+" icons are
allowed to be bright too'.

- **What is lit lower.** Two rules at the foot of the card's styles: `#far, #mid, #near { filter: brightness(0.55); }`
  (the orbits, beams, trails, thrown blocks) and `body > img.px:not([src$="plus.png"]) { filter: brightness(0.6); }`
  (every figure but the sparks). These numbers are the owner's pick of the three shown, not a rule drawn from their
  sentence.
- **What keeps all its light.** The lime name, the plate, the outlined twin, and the plus sparks (by the owner's
  word). The city is not touched: its pictures are inside `.sky`, out of the figures' rule.
- **Nothing moved.** The layout, the sizes and the sides are round 4's (nothing drawn left of x 135 or right of
  x 1067, measured again).
- **The result, measured the same way.** The lime name and plate hold 81 % of the card's bright pixels (60 % before)
  and 57 % of its light (48 %). The figures' brightest parts stand at 143 (226 before; that figure now includes the
  full-strength sparks), the orbits' at 131 (236). At 360 px wide, the size a chat shows, 85 % of what is bright is
  lime (71 % before).
- **The file is `public/og/revachol-5.jpg`** (222.7 KB at quality 3); `revachol-4.jpg` is deleted. The next change
  takes `revachol-6.jpg`.
- **Tests.** One test holds the two rules and their numbers, that they are the card's only filters, that the sparks
  are on the card and outside them, and that no rule, tag or script dims the two names or the plate.

Calls made on the owner's behalf in this round:

- The outlined twin was left at full brightness in every step: under either reading it is part of the titles. Its
  white outline (236) is still the brightest thing on the card, directly under the lime's letters.
- The small lime dots on the orbits, the prism's lime beam and the rack's dotted lime line are drawn with the
  orbits, so they are dimmed with them. The owner's word named the "+" icons only.
- The moon is dimmed with the figures.

Not proven: no chat app or social network was asked for the card. The percentages are measurements made by hand on
the photograph, not tests.

## The words beside the card (the same day)

The owner, of the homepage's link as a chat showed it ("REVACHOL — Filmmaker" over "REVACHOL — filmmaker. Films,
direction, cinematography."): 'First line: Remove "- Filmmaker"  Second line: Rewrite to AI Generalist - Colorist -
Editor - Filmmaker'; then: 'for the second line, i want to replace "-" with bold dots. The kind of dots that sit in
the center elevated, not the grounded dots'.

- The homepage's title is `REVACHOL`; its description is `AI Generalist • Colorist • Editor • Filmmaker`. The dot is
  the bullet, U+2022: bold and raised to the middle of the line. Not the full stop, not the thin middle dot U+00B7.
- The rule above stands: a card's words are the page's own. So the homepage's `<title>` and `description` change with
  their `og:` twins, and the browser's tab and a search result read the same words as the pasted link.
- The other five pages, by the owner's next word ("Other pages: Keep the title intact. Only change the description
  to be just like homepage"): their titles stay (`WORK — REVACHOL` and so on) and their descriptions are the same
  roles line, in the page's own `description` and in its `og:description`. The not-found page and the archive carry
  no card and keep their own descriptions.

Calls made on the owner's behalf: the homepage's tab title changes with the link's first line; the not-found page's
description is left as it is.

Not proven: no chat app was asked. One that already showed the link keeps its old words for a while.

## Round 6 (the same day): every link keeps its picture

The owner, the card unchanged: "https://rev4chol.github.io/works.html?ch=machine For example, this link doesnt have
the thumbnail attached. EVERY LINKS that came from this website in every section imaginable, must have the thumbnail
attached"; then: "https://rev4chol.github.io/ Even this link doesnt have the thumbnail attached. For your context,
these links were sent over Facebook Messenger".

What was found, in the order it was looked for (two causes were named too early; the third is the owner's own test):

- Both addresses were serving the tags and the picture, to a plain reader and to one calling itself each chat app's
  own (the same HTML, the picture 200 as a JPEG). So were all the site's address forms. Nothing was missing there.
- NAMED FIRST, AND NOT IT: the same day the picture's name had changed five times, and each older file had been
  deleted (the lines above that say "is deleted"). The four older names answered 404. A real hole (anything holding
  an older address was left with no picture), mended below; not what the owner met.
- NAMED SECOND, AND NOT IT: Facebook's Sharing Debugger, read by the owner, showed its record of the homepage last
  read on October 29, a month before the site carried these tags: the old title and description, no picture. After
  "Scrape Again" it held the card. But sent again in Messenger the homepage link still had no card, and for
  `works.html?ch=machine`, sent in that chat the same day, the debugger said "This URL hasn't been shared on
  Facebook before": the chat does not go through those records.
- WHAT IT WAS, by the owner's own tests: pasted in Messenger on the phone, the links show the card as they should.
  Pasted in Messenger in a browser on the PC, a link stands as plain text with no card, and so does a link to
  another site. In that place Messenger made no preview for any site, so nothing on this site decides it. (The owner
  recalls a card from the PC that morning; why the PC showed one then and none that evening is not known.)
- THE ORDER TO LOOK IN NEXT TIME: where was the link pasted, and does another site's link show a card in that same
  place? Then what the page serves. Then an app's own record. Only then the site's own files.
- From Meta's own pages on shared links, read that day: pictures are kept by their address, so a replaced picture
  needs a new one; the first person to share an address may see no picture unless the picture's width and height
  are given (these pages give both); the tags must stand in the first 1 MB of the page.

What changes on the site:

- **No name is ever taken away.** `public/og/` holds every name the card has had: `revachol-1.jpg` to
  `revachol-4.jpg` are the card as it is now, byte for byte the same file as `revachol-5.jpg`. This overturns every
  "is deleted" above. A changed card still takes a new name (Meta's page: pictures are kept by their address), and
  the name it leaves joins the `EARLIER` list in `scripts/make-og.mjs`, which saves the new picture under every
  earlier name too. The pages give the newest name only.
- **The not-found page carries the card.** `404.html` has the same tags as the six pages, under its own title
  (`SIGNAL LOST — REVACHOL`), with the roles line as its second line and no `og:url` (it answers for every unknown
  address). An app may show nothing for an address that answers "not found" whatever its tags say, and the host
  gives no way to answer otherwise.
- **The archive carries the card.** `about-old.html` was the one live page left without, under the standing word
  that no `about-old.*` file is touched. Asked, the owner: "Yes, tags only". The eleven tags stand after its own
  description (its own title, the roles line, its own address); nothing else of the page changes. Eight heads
  carry the tags.
- **The guide** says never to delete an older picture, counts the eight pages, says what to try first when a link
  shows no picture (another site's link in the same place; the phone), and how Facebook is made to read a link
  again.

Tests: every earlier name is on file and equal to the current picture, the folder holds nothing else, no page gives
an older name; the maker's `EARLIER` list and its copy (never for a card tried with `--out`); the not-found page's
tags; the archive's tags, after its own two lines, in the six pages' order; the guide.

Calls made on the owner's behalf: the older names show the card as it is now (not the cards they once were); the
not-found page's and the archive's second line is the roles line, and their own `description` lines are left as
they are; the archive gives its own address as `og:url`.

Not proven: why Messenger on the PC showed a card that morning and none that evening; any app but Messenger; what
Facebook holds for links other than the two the owner read there.
