# The Link Thumbnail, Round 2: Implementation Plan

**Goal:** The link thumbnail takes the composition the owner chose in round 2 (the orbit, wilder, the footer's bar
dropped, the two lines of code on top left kept), under a new file name.

**Architecture:** As round 1: Open Graph tags in the six static heads name one JPEG, a photograph of
`scripts/og/card.html` taken by `npm run og`. The card now draws the two names on two canvases and places THE LIST's
figures, each its own small PNG, between and around them.

Spec: `docs/superpowers/specs/2026-11-29-link-thumbnail-design.md`, section "Round 2".

## Global Constraints

- The picture is `public/og/revachol-2.jpg`: 1200 x 630 px, a JPEG under 300 KB, no metadata, the JFIF header.
  `public/og/revachol-1.jpg` is deleted.
- Every 8-bit picture is shown at exactly twice its size, at even left and top numbers, turned only by quarter turns.
- Nothing covers the lime name. The card uses only the site's own fonts, pictures and words, and no gold.
- No window is opened: Chrome runs headless. Sources keep their line ends. No formatter.

### Task 1: The test

- [x] **Step 1:** In `tests/link-preview.test.ts` name `/og/revachol-2.jpg`; add: no page names `revachol-1.jpg` and
  its file is gone; the card's pictures are exactly the eleven of the spec, each at its size, and every placed one is
  shown at twice its size on even numbers with only quarter turns; `SIZE` between 84 and 100 and the plate at 13 px;
  the totem and the peeking set stand between the two canvases; five sheep or more, four loose sets or more, one
  figure turned, the orbits; the two lines of code present and the footer's and top-right codes absent; the guide
  names `revachol-2.jpg` and the next name.
- [x] **Step 2:** Run it. Expected: the new and changed tests fail (no such file, the old card).

### Task 2: The card, its pictures, the names

- [x] **Step 1:** Write `scripts/og/card.html` to the spec's round 2 and put the figures' PNGs in `scripts/og/art/`
  (the two bays' sheets and the conduit go).
- [x] **Step 2:** `og:image` in the six heads, `OUT` in `scripts/make-og.mjs`, the guide's section: `revachol-2.jpg`.
- [x] **Step 3:** Delete `public/og/revachol-1.jpg`; run `npm run og`. Expected: `public/og/revachol-2.jpg: 1200 x
  630 px`, under 300 KB.
- [x] **Step 4:** Look at the picture at full size and at 360 px wide: the name is the first thing read at both.
- [x] **Step 5:** Run the test file. Expected: all pass.

### Task 3: The gates, the publish

- [x] **Step 1:** `npm run check`, `npm test`, `npx vite build`: all clean; the built pages name the new picture and
  the built folder holds it and not the old one.
- [x] **Step 2:** Commit the explicit paths and push.
- [x] **Step 3:** On the live site, without running script: each page's HTML names the new picture; it answers 200
  as `image/jpeg` and matches the committed file byte for byte; the old address answers 404.
