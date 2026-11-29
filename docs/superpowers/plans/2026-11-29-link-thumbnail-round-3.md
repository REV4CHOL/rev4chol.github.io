# The Link Thumbnail, Round 3: Implementation Plan

**Goal:** The link thumbnail keeps round 2's composition and is set larger: the name at 120 px, every figure at three
times its picture's size, the city a low band at the foot, under a new file name.

**Architecture:** As rounds 1 and 2: Open Graph tags in the six static heads name one JPEG, a photograph of
`scripts/og/card.html` taken by `npm run og`. The card's layout is round 2's, spread by the name's own growth about
the name's middle; all that is drawn in code stands on the figures' 3 px grid.

Spec: `docs/superpowers/specs/2026-11-29-link-thumbnail-design.md`, section "Round 3".

## Global Constraints

- The picture is `public/og/revachol-3.jpg`: 1200 x 630 px, a JPEG under 300 KB, no metadata, the JFIF header.
  `public/og/revachol-2.jpg` is deleted.
- Every figure is shown at exactly three times its picture's size, at left and top numbers that divide by three,
  turned only by quarter turns. The city alone is shown at twice its size.
- No strip of sky shows a row of the city picture from 92 on (its haze begins there).
- Nothing covers the lime name: a picture placed in front of it keeps 6 px off its ink box.
- The two lines of code on top left stay. The card uses only the site's own fonts, pictures and words, and no gold.
- No window is opened: Chrome runs headless. Sources keep their line ends. No formatter.

### Task 1: The test

- [x] **Step 1:** In `tests/link-preview.test.ts` name `/og/revachol-3.jpg`; no page and no script names
  `revachol-1.jpg` or `revachol-2.jpg` and neither file is served; every placed figure at three times its size on
  numbers that divide by three, the names' canvases and their cell on the same grid; the figures span over 90 % of
  the card's width and 85 % of its height; the city's top at 230 or lower on the card, the two strips of sky directly
  over it and neither showing a row from 92 on; `SIZE` between 112 and 128 and the plate at 17 px; the lime's ink box
  (257, 262) to (944, 346) at `SIZE` 120 and every picture in front of it 6 px clear; `onLime`'s 6 px; the guide
  names `revachol-3.jpg` and `revachol-4.jpg`, not `revachol-2.jpg`, and says "three times its size".
- [x] **Step 2:** Run it. Expected: the new and changed tests fail (13 of 23: no such file, the old card).

### Task 2: The card and the names

- [x] **Step 1:** Put the enlarged card in `scripts/og/card.html` (the pictures in `scripts/og/art/` do not change).
- [x] **Step 2:** `og:image` in the six heads, `OUT` in `scripts/make-og.mjs`, the guide's section: `revachol-3.jpg`,
  the next name `revachol-4.jpg`, "three times its size".
- [x] **Step 3:** Delete `public/og/revachol-2.jpg`; run `npm run og`. Expected: `public/og/revachol-3.jpg: 1200 x
  630 px`, under 300 KB.
- [x] **Step 4:** Look at the picture at full size and at 360 px wide: the name is the first thing read at both, no
  edge across the sky.
- [x] **Step 5:** Run the test file. Expected: all pass. Then watch two of its tests fail on purpose: a sheep moved
  onto the name; a strip of sky moved into the haze. Put the card back.

### Task 3: The gates, the publish

- [x] **Step 1:** `npm run check`, `npm test`, `npx vite build`: all clean; the six built pages name the new picture
  and the built folder holds it byte for byte and not the old one. The phone checks pass on that build.
- [ ] **Step 2:** Commit the explicit paths and push.
- [ ] **Step 3:** On the live site, without running script: each page's HTML names the new picture; it answers 200
  as `image/jpeg` and matches the committed file byte for byte; the old address answers 404.
