# The Link Thumbnail Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A pasted link to any page of the site shows one picture, the REVACHOL card, with the page's own title and description beside it.

**Architecture:** Open Graph tags stand in the six static page heads and name one JPEG by its full address. The JPEG is a photograph of one HTML page, `scripts/og/card.html`, taken by a script with headless Chrome and encoded by ffmpeg. The card's 8-bit pictures are THE LIST's own layers kept as small PNGs beside it.

**Tech Stack:** Vite 7 multi-page site (files under `public/` are served as they are), vitest in the `node` environment, headless Chrome, ffmpeg.

Spec: `docs/superpowers/specs/2026-11-29-link-thumbnail-design.md`.

## Global Constraints

- The picture is `public/og/revachol-1.jpg`: 1200 x 630 px, a JPEG under 300 KB, no metadata segment, the JFIF header.
- `og:image` is `https://rev4chol.github.io/og/revachol-1.jpg` on six pages; `about-old.html` and `404.html` carry no tag; `project.html` carries no `og:url`.
- The tags are static HTML. Nothing under `src/` writes them.
- The card uses only the site's own fonts and pictures, only words the site uses, and no gold.
- No window is ever opened: Chrome runs headless. The script names no install path: Chrome comes from the `CHROME` variable or the system's own variables, ffmpeg from the PATH.
- Sources keep their line ends (the pages and the guide are CRLF). No formatter. `about-old.*` is never touched.
- Type check: `npm run check`. Tests: `npx vitest run tests/link-preview.test.ts` for this round's file, `npm test` for all. Build: `npx vite build`.
- Commits: explicit paths only, ending with the `Co-Authored-By` line of the model that wrote them. Nothing private in the repo.

## File Structure

| File | Task | Responsibility |
|---|---|---|
| `tests/link-preview.test.ts` (new) | 1 | The tags, the JPEG, the card's rules, the 8-bit pictures, the guide. |
| `index.html`, `works.html`, `project.html`, `about.html`, `story.html`, `contact.html` | 2 | The tags, after each page's own description. |
| `scripts/make-og.mjs` (new), `package.json` | 3 | `npm run og`: the card photographed and encoded. |
| `scripts/og/card.html` (new), `scripts/og/art/*.png` (new) | 4 | The card and THE LIST's layers on it. |
| `public/og/revachol-1.jpg` (new) | 4 | The picture the tags name. |
| `HOW-TO-EDIT.md` | 5 | Where the picture is, how to make it again, why a changed card takes a new name. |

### Task 1: The test

- [ ] **Step 1:** Write `tests/link-preview.test.ts`: for each of the six pages one `og:image` (the full address), `og:image:width` 1200, `og:image:height` 630, `og:image:type` image/jpeg, an `og:image:alt` naming REVACHOL, `twitter:card` summary_large_image, `og:type` website, `og:site_name` REVACHOL; `og:title` equal to the page's `<title>` and `og:description` equal to its meta description; `og:url` on five pages and none on `project.html`; the tags before `</head>` and never in `src/shell/page.ts`, `src/pages/index.ts`, `src/pages/project.ts`; no `property="og:` and no `name="twitter:card"` in `about-old.html` or `404.html`.
- [ ] **Step 2:** In the same file, for `public/og/revachol-1.jpg`: it exists, its frame header says 1200 x 630, it weighs under 300 KB, its segments up to the start of scan are only APP0, DQT, SOF0 to SOF2, DHT, DRI, SOS, and it opens with APP0 holding `JFIF`.
- [ ] **Step 3:** In the same file, for the card: `scripts/og/card.html` holds `REVACHOL`, no `http://` or `https://`, no `#FFC53D`; `package.json`'s `og` script is `node scripts/make-og.mjs` and the script names `og/revachol-1.jpg`; the card names five pictures in `art/` and each is on file at its size (600 x 315, 120 x 270 twice, 32 x 32, 84 x 8) and shown at twice that; the name is drawn only once the display face is there (`document.fonts.check`), and the card holds no animation, transition or frame loop; `HOW-TO-EDIT.md` names `npm run og` and `revachol-1.jpg`.
- [ ] **Step 4:** Run `npx vitest run tests/link-preview.test.ts`. Expected: every test fails (no tag, no file).

### Task 2: The six heads

- [ ] **Step 1:** In each page, directly after its `<meta name="description" ... />` line and in the same style, add the tags of the spec's table. `project.html` gets no `og:url`.
- [ ] **Step 2:** Run the test file. Expected: the tag tests pass; the picture's and the card's still fail.
- [ ] **Step 3:** Run `npm test`. Expected: nothing else changed.

### Task 3: The command

- [ ] **Step 1:** Write `scripts/make-og.mjs`: serve `scripts/og/` at `/`, `public/fonts` at `/fonts/`, `public/content` at `/content/` on a loopback port (no path may leave its root); find Chrome (`CHROME`, then the system's usual places built from its own variables, then the PATH); photograph `card.html` headless at 1200 x 630 with a 90 s limit; stop loudly on a missing file or a wrong size; encode with ffmpeg (`-vf setsar=1 -c:v mjpeg -pix_fmt yuvj444p -q:v 3 -map_metadata -1`, the bitexact flags); walk the segments and stop on a stray one or on 300 KB and more; write `public/og/revachol-1.jpg`. Optional `--card <html>` and `--out <jpg>` for a card not yet in the repo.
- [ ] **Step 2:** Add `"og": "node scripts/make-og.mjs"` to `package.json`.

### Task 4: The card and its picture

- [ ] **Step 1:** Put THE LIST's layers into `scripts/og/art/` (the city, the two bays' machines, the moon, one length of the conduit), each at one picture pixel a city pixel.
- [ ] **Step 2:** Write `scripts/og/card.html` to the spec: the two names and the plate in the middle, the twin's effects, THE LIST's layers at two card pixels a picture pixel, design A's header and foot, no faint line.
- [ ] **Step 3:** Run `npm run og`. Expected: `public/og/revachol-1.jpg: 1200 x 630 px`, under 300 KB.
- [ ] **Step 4:** Look at the picture at full size and at 360 px wide: the name is the first thing read at both.
- [ ] **Step 5:** Run the test file. Expected: all pass but the guide's.

### Task 5: The guide, the gates, the publish

- [ ] **Step 1:** Add the "Link thumbnail" section to `HOW-TO-EDIT.md`.
- [ ] **Step 2:** `npm run check`, `npm test`, `npx vite build`: all clean; the six built pages carry the tags, the built `404.html` and `about-old.html` carry none, the built folder holds `og/revachol-1.jpg`.
- [ ] **Step 3:** Commit the explicit paths and push.
- [ ] **Step 4:** On the live site, without running script: each page's HTML carries its tags; the picture answers 200 as `image/jpeg` and matches the committed file byte for byte.
