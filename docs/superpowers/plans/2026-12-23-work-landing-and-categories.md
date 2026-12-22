# WORK as the landing page, sorted by role: the plan (2026-12-23)

> SHIPPED 2026-12-23 in 5c8d828 and verified live; finished in 772e7b7 (a computer opens on the whole category, a
> film's preview stays readable on a wall that opened far out). The phone's foot took two rows of tabs, so the
> phone check's floor for a film's whole name went from 8 s to 7 s.

> Built overnight by two lanes working at once, each in its own worktree, each task ending green
> (`npm run check`, `npx vitest run`, `npx vite build`) with its own commit. Design:
> `docs/superpowers/specs/2026-12-23-work-landing-and-categories-design.md`. The code as it stood is mapped in
> `.lanes/overnight/maps/work-chapters.md` and `landing.md` (project folder, outside the repo): file and line for every
> place named below, the tests that pin them, and the traps.

**Goal:** `/` shows WORK; WORK's tabs are COLORIST, EDITOR, FILMMAKER, AI; the old homepage rests at `home.html`.

## Global constraints

- Keys `human | editor | filmmaker | machine`; labels COLORIST, EDITOR, FILMMAKER, AI; indexes CH·01 to CH·04 in that order.
- Membership only through `channelsOf(p)` in `src/lib/roles.ts`. No file under `src` reads `.role` except `content.ts` and `roles.ts`.
- The two lanes own different files (below). Neither edits the other's files. Neither edits `works.html`.
- Every rule of the round's COMMON brief (no window, no harness edits, explicit `git add`, line endings kept).

## Lane `cats` (the categories)

Owns: `src/lib/roles.ts`, `src/works/**`, `src/pages/works.ts`, `src/lib/wall-scan.ts`, `src/lib/wall-files.ts`,
`src/lib/content.ts` (only `wallFor` and the `phoneOrder` uniqueness rule if it must move), `src/lib/quality.ts` (only
if the loop cap needs it), `scripts/make-walls.mjs`, `public/content/walls/**`, the `.ch-switch`, `.rl-foot`,
`.rl-chap` and `.fl-group` rules of `src/styles/components.css`, the tests of those files, and the chapter sections
of `HOW-TO-EDIT.md` (the `category` row, pins, `phoneOrder`, walls, THE LIST, "The two channels").

- [x] **C1. The rule.** `src/lib/roles.ts`: `export type ChannelKey = 'human' | 'editor' | 'filmmaker' | 'machine'` and
  `export function channelsOf(p: { role?: string; category: 'human' | 'machine' }): ChannelKey[]` (in tab order;
  `human` when the role line has the word `Colorist`, `editor` for `Editor`, `filmmaker` for `Director`, `machine`
  when `category === 'machine'`; role line split on `/`, trimmed, compared whole and without regard to capitals; an
  entry with no role line gets `[category]`). Tests first (`tests/film-roles.test.ts` or a new
  `tests/channels-of.test.ts`): `AI Lead / Colorist` in machine gives `['human','machine']`; `1st AD / Colorist /
  Editor / VFX Artist` gives `['human','editor']`; `AI Generalist` in machine gives `['machine']`; `Art Director`
  gives nothing for filmmaker; a blank gives its category; and on the real `projects.json`: 20, 12, 11, 8, every film
  in at least one.
- [x] **C2. The channels.** `src/works/channels.ts`: four `CHANNELS` (`CH·01 COLORIST` human, `CH·02 EDITOR` editor,
  `CH·03 FILMMAKER` filmmaker, `CH·04 AI` machine); `channelProjects(projects, key)` through `channelsOf`;
  `channelFromSearch` accepts the four keys and the aliases `colorist`, `ai`, `director`, anything else `human`;
  `searchForChannel` writes the four keys (no `ch` for `human`). Type fallout: `reel.ts` `firstPosters`,
  `back-state.ts` (the whitelist of `reel.ch`: all four), `works.ts`. Update `tests/channels.test.ts`,
  `tests/back-state.test.ts`, `tests/reel.test.ts`, `tests/works-page.test.ts` to the four.
- [x] **C3. The strip's order.** `stripFilms(films, key)` in `src/works/reel.ts`: numbered films of the tab's home kind
  (`machine` for `machine`, `human` otherwise) by `phoneOrder`, then the other kind's numbered films by `phoneOrder`,
  then the rest in the file's order. Tests: COLORIST opens xieu-long, philia, mien-vien, electric-fish, the-lovers,
  an-hoi, halide, far-east, deathman, jaecoo-j5, katara, then the file's order; AI unchanged; EDITOR and FILMMAKER by
  the same rule. The arrival ("film 1 in the lower half") is untouched.
- [x] **C4. The floor.** Pins: `position` is used only when the floor's key is `machine` (strip it where the stream is
  mapped for the floor; `tests/layout.test.ts` gets a case: DEATHMAN's pin moves nothing on `human`). The own-loop cap
  follows the largest category (20): move `tests/quality.test.ts`'s "cap holds the largest chapter" onto
  `channelProjects`. Move the tests that the map lists as "will stay green but stop guarding" onto the four sets where
  they describe a floor a visitor sees (`content-files` floors and counts, `reel` laps, `phone-order`, `opening`).
- [x] **C5. The walls.** `src/lib/wall-scan.ts` and `scripts/make-walls.mjs` share ONE membership rule: the `human`
  wall holds the films `channelsOf` puts in `human`; the `machine` wall is as before. `wallFor('editor')` and
  `wallFor('filmmaker')` answer the `human` wall. Run `npm run walls` (ffmpeg; several minutes: run it in the
  background with a counted wait). `human.mp4` must stay under 16 MiB and `human-s.mp4` under 6 MiB
  (`tests/walls.test.ts`): raise `WALL_CRF.human` one step at a time until it fits, and record the number and the
  weights. `machine.*` must come back byte for byte (`git status` shows no change there; a change of line ends only in
  `machine.json` is reverted). Commit `public/content/walls/human*` by explicit path. If the wall cannot be built
  inside your time, leave the old files, keep the membership by `category` for the walls only, say so loudly in the
  report (weak machines then play five own loops on COLORIST), and go on.
- [x] **C6. The tabs and the page.** `src/pages/works.ts`: four tabs from `CHANNELS`; the small line `CH·0N ▪ n FILMS`
  on every tab (`chapterTabLabel`); the kicker `BY ROLE ::` before the tabs (micro voice, `aria-hidden`, the `nav`
  keeps its accessible name); the HUD count follows the category in view; the chapter flip, `tuneTo` and the ident
  card work for all four; `history.state` is still passed through. `.ch-switch`: one row from 900 px, two rows of two
  under it; `PREVIEW_FOOT`, the captions' foot and the cast's foot read the tabs' real height. `tests/floor-video.test.ts`
  still finds `}, key);`.
- [x] **C7. The phone's foot.** `src/works/reel-view.ts` and the `.rl-foot` rules: four categories and LIST fit 320 px,
  each press area 44 px, the shown one marked, a name bigger than its `CH·0N` label (`tests/floor-ways.test.ts:349`
  keeps its meaning); four strips are built, but ONLY the shown strip loads its three eager posters (the hidden strips'
  posters are lazy). Back to a film opened in any category returns to that category's strip.
- [x] **C8. THE LIST.** `listGroups` gives four groups in tab order, each A to Z, films repeating; the heading
  `CH·0N ▪ NAME ▪ n FILMS`; the row's remembered place carries its group (`back-state` gains the field; Back from a
  film opened under EDITOR returns to the EDITOR row); opened by hand from a category it starts at that heading;
  whatever lists the films for the list's art is fed each film once. Update `tests/list-order.test.ts`,
  `tests/floor-ways.test.ts`.
- [x] **C9. The guide.** `HOW-TO-EDIT.md`: the four categories and who is in each, that a film's role line decides it,
  the addresses, pins on the AI floor only, the strip's order rule, walls (when to run `npm run walls`), THE LIST.
- [x] **C10. A look** (three browser runs at most): `works.html`, the four tabs, THE LIST and a film and Back as
  `win-1080`; the strip, its foot and the four tabs as `iphone-pro-max` and at 320 px wide (`{"viewport":[320,640]}`);
  the floor as `ipad`. Read the pictures; fix what is cut or overlapping.

## Lane `landing` (the homepage is disabled)

Owns: `index.html`, `home.html` (new, by `git mv index.html home.html`), `404.html`, `vite.config.ts` (the inputs),
`public/content/site.json` (the nav), `src/shell/shell.ts`, `src/lib/swipe-nav.ts`, `src/lib/transitions.ts`,
`src/lib/sitemap.ts`, `src/pages/lost.ts`, `scripts/make-og.mjs` (its comment), the head-list tests, and the homepage
sections of `HOW-TO-EDIT.md`. It does not touch `src/works/**`, `src/pages/works.ts` or `components.css`.

- [x] **L1. The files.** `git mv index.html home.html`. `home.html`: canonical and `og:url`
  `https://rev4chol.github.io/home.html`, `<title>HOMEPAGE — REVACHOL</title>` with `og:title` to match,
  `<meta name="robots" content="noindex">`, everything else as it was (it still runs `src/pages/index.ts`, body
  `page-home`). New `index.html`: the old index's head (title `REVACHOL`, its description, `og:url` and canonical `/`;
  without the media-manifest preload line) and `works.html`'s body and script, byte for byte. `vite.config.ts`: the
  input `home: p('home.html')`.
- [x] **L2. The drift test.** `tests/landing.test.ts`: `index.html` and `works.html` are equal from `<body` to the end;
  their heads are equal except the lines that carry the title, the description, `og:title`, `og:description`,
  `og:url`, `twitter:*` words and the canonical; `index.html`'s title is `REVACHOL`, its canonical `/`; `home.html`
  carries `noindex`, `page-home` and `src/pages/index.ts`; no page and no file under `src` links to `home.html`;
  `site.json`'s nav is WORK, ABOUT, CONTACT, STORY.
- [x] **L3. The header and the stops.** `site.json`: HOMEPAGE leaves the nav. `src/shell/shell.ts`: the brand goes to
  `/`; `HREF_FOR.home` lights nothing. `src/lib/swipe-nav.ts`: `/`, the empty path and `/index.html` are the stop
  `/works.html`. A press on a header link or the brand that leads to the page already shown (WORK at any of its three
  addresses, when the link carries no query) does nothing: no reload, no wipe (the one place that takes internal
  presses is `initTransitions`; a pure helper `samePage(href, pathname)` with tests). Update `tests/nav-current.test.ts`,
  `tests/swipe.test.ts`, the glide tests' own navs where they must describe what ships.
- [x] **L4. The 404 page and the sitemap.** `404.html`: one way on, `BACK TO ALL FILMS ▸`, to `/` (the page's words and
  `tests/not-found.test.ts` follow; everything before `<title>` stays equal to `contact.html`'s). `src/lib/sitemap.ts`:
  `/`, about, story, contact, and the films; `tests/sitemap.test.ts` follows.
- [x] **L5. The head lists.** Every test that lists the pages' heads counts `home.html` where it must
  (`link-preview`: nine heads with the tags, `home.html`'s title and `og:url`; `head-notes`; `music-boot`;
  `sound-levels`; `tab-icon`; `data-version`); the tests that read the homepage's own markup read `home.html`
  (`wayfinding`, `heading-names`); `work-clean` lists `home.html` as a page that is not `page-work` and expects
  `index.html` to be `page-work`; `content-files` expects the four-item nav. `HOW-TO-EDIT.md`: the homepage reel and
  picture sections say the page now rests at `home.html`, unlinked, and how to bring it back (the nav line in
  `site.json`); "eight pages" becomes nine where the link picture's tags are counted; the landing is WORK.
  `scripts/make-og.mjs`: the comment's count.
- [x] **L6. The build.** `npx vite build`; compare `dist/index.html` with `dist/works.html`: the same script, style and
  modulepreload tags, the same body; `dist/home.html` exists. Write what differs in the report.
- [x] **L7. A look** (two browser runs at most): `/` as `win-1080` and `iphone-pro-max` (the loader, then the floor or
  the strip; the header without HOMEPAGE; a press on WORK and on the brand changes nothing; a film and its way back;
  `/home.html` still shows the old homepage; an unknown address shows the 404 page with one way on).

## After both lanes (the orchestrator)

Land `cats` then `landing` on master, one commit at a time; run the whole suite and the build; apply the harness
changes the lanes listed (phone-check's chapter counts and `/`, verify-loader's first page, the visit tool's canvas
pages); the full gates; walkthroughs on a phone, a tablet and a computer; push; verify live; tick this plan.
