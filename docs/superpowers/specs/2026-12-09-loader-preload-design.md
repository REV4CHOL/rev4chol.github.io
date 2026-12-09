# The loading screen preloads the page; the stills lose their pixel reveal: design

Owner, 2026-12-09, from their phone: "The individual work pages has this loading still animation: Remove it cuz it
looks too distracting for me. ALso is it possible to make the loading screen longer (minimum 4 seconds). I want to
implement a preload feauture (while the loading screen is loading, the whole next page has already been preload with
no lag), so when the loading screen finish, user will go to the next page and dont have to wait for anything to load".
Then, mid-round: "remove that pixel reveal effect on pc and tablet too".

## What the owner saw and chose

They were shown a sheet of the two pixel effects of a film page, pictured on an iPhone Pro Max profile
(`.lanes\shown\still-veil\sheet.png`): A, each still starting as pink pixels and fading to the photo in 0.7 s; B, the
top loop's dithered poster until the loop plays (1.1 s). Their answers, by questionnaire:

- Which effect goes: "A: the stills only". Where: "Phones only", then in their own words "remove that pixel reveal
  effect on pc and tablet too". So: **A goes on every screen; B stays.**
- Which loads get the 4 s: "Every new page; Back stays quick".
- A slow line: "Up to 10 s, then open".
- Skip: "No skip".
- Screens: "Every screen".
- The design as presented: "Approve, write the spec".
- Pictures A and C: "Switch on every page".

They were told plainly before approving: every film opened now takes at least 4 s with no way to skip, and a film
page downloads all its stills up front (2.5 to 7 MB) where today they load as the visitor scrolls.

## 1. The stills show the photo as it is

On every screen a film page's still is the plain photo: no dithered canvas over it, no fade. In
`src/pages/project.ts` `figureFor` no longer makes the veil canvas (`veilC`, the `ditherImageToCanvas(im, ...)` call
on load); in `src/styles/project.css` the `.p-still canvas` rules go (`.p-still canvas`, `.p-still.revealed canvas`,
`.rvl-calm .p-still canvas`). The `revealed` class and its observer go too if nothing else reads them (a grep decides;
today only the veil's CSS does). The still's hover push-in, its number, its caption and the missing-still retry stay.
`tests/stills-clean.test.ts` gains: no canvas inside `.p-still`, no `.p-still canvas` rule in any sheet.

The top loop's veil (B, `#p-hero-veil`) stays exactly as it is: the owner kept it, and it is also what hides iOS's
start glyph while the page loads (the 2026-11-25 law: never let the video show before it is playing).

This part ships on its own, first, as soon as it is built and checked: it does not wait for the loader's round.

## 2. The loading screen

### When it shows and for how long

| The load | Least time | Picture | Log | Waits for the preload |
|---|---|---|---|---|
| A new page (a link, a typed address, a new tab, a reload), motion on | 4 s | the full picture (`first`) | shown | yes, 10 s at most |
| A new page with MOTION OFF | 250 ms | none (the name alone, still) | shown | yes, 10 s at most |
| Back or Forward that rebuilds the page | 250 ms | as today's later page | hidden | no |
| Back or Forward from the browser's back cache | no screen at all (no script runs), as today | | | |

- "A new page" is every load whose navigation type (`PerformanceNavigationTiming.type`) is not `back_forward`. The
  tab's note `rvl-booted` no longer sets the least time, and `laterPage`'s blocked-storage fallback retires with it:
  the navigation type is read the same way whether site data is blocked or not.
- **The closing rule** (motion on): the screen closes at the LATER of 4 s after it began and 1.15 s after the page
  is ready (`FINALE_MS`, the room the picture's finale has today: the last beat at 2.85 s, the close at 4 s). "Ready"
  is: every required task done and the preload done. The preload is released at 8.85 s (`10 000 - FINALE_MS`), so
  the screen is gone by 10 s. With MOTION OFF there is no finale: it closes when the page is ready, not before 250 ms,
  the preload released at 10 s.
- **The required tasks are never cut short**, as today (the site's manifest, the faces, the page's own data such as
  `LOAD PROJECT INDEX`): the page cannot run without them. On a line so slow that they take longer than 10 s, the
  screen waits for them, as it does today. Only the preload has the cap.
- **Failures stay as they are**: a required task that fails shows CONTENT ERROR or SYSTEM ERROR and the self-heal
  runs as today. **The preload never fails the boot**: a file that does not come is counted and skipped; the preload
  never rejects, so no rejection of it reaches `heal()`. One path still reaches it: a module item (the homepage's reel, STORY's
  city) that fails to load still raises Vite's `vite:preloadError`, and the page's self-heal answers it exactly as it
  would answer the page's own import of that chunk (one reload).

### No skip

The press and the key that closed the screen at once go (`skip()`, its `pointerdown` and `keydown` listeners). A tap,
a click or a key on the screen does nothing. The words `CLICK TO SKIP` / `TAP TO SKIP` go; in their place, in the same
quiet micro line (`.boot-skip` becomes `.boot-count`, the same look), the preload's count:

- `PRELOADING 14 / 24` while the files come (a file that failed counts as done; the total names every file from the
  moment the list comes, the second phase's too (§3), so the count climbs and never jumps);
- `READY` once every file is in;
- `OPENING` when the cap released the preload with files still out, or before its list had even come.

A page with nothing to preload (CONTACT, 404) shows `READY` when its tasks are done. The log line of the preload task
reads `> PRELOAD PAGE MEDIA` and takes its OK when the preload ends (released or done). The count stands under the log
and shows only where the log does: on Back, Forward and `?boot=quick` both are hidden.

### The beats and the picture

- Every new page with motion on plays the full picture (`first: true` in `shownAt` and the scenes), with its log: the
  four beats on their times (0.45, 1.25, 2.05, 2.85 s). Today only the first page of a visit did.
- The preload counts as the page's LAST task in `needFor`, so the last beat waits for the page to be ready: the
  picture's finale lands as the page becomes ready, and while it waits the picture stays alive as it already does when
  a task is slow (A's runner circles the lowest orbit and a sheep leaps every 2 s once the beats are in; C's cast
  idles). Nothing new is drawn for the wait.
- `rushAt` is set only at the close and at a failure (no press sets it any more).
- The picture's 15 s hold (`STAGE_HOLD_MS`, 2026-12-09) is untouched.

### A and C take turns on every page

Every load that plays the full picture (a new page, motion on) takes the next turn: home A, WORK C, a film A, and on
(`pickScene(store, full)` with `full` true for every such load; `localStorage` `rvl-loader-v1` as today). Back,
Forward and MOTION OFF take no turn. This replaces the visit-after-visit rule of 2026-11-30, by the owner's own choice
("Switch on every page"). The reason that rule was kept (a later page lasted 250 ms, so its turn was never seen) is
gone: every new page now shows its picture for at least 4 s.

## 3. The preload

### How it works

The page still builds at the close, as today: `startPage` calls `mountShell` and the page's `main` only after
`runBoot` resolves, so the strip's arrival, the floor's opening, a film page's timers and keep-place are untouched.
What changes is that under the screen each page's files are fetched (and the first screen's decoded), then handed to
the page when it mounts:

- **Pictures** are fetched as `Image` objects held in a registry for the page's life, so the page's own `<img>` with
  the same address is served from the browser's memory cache. Only the first screen's pictures are decoded up front
  (`img.decode()`); the rest are fetched only, so fifty stills never sit decoded in a phone's memory at once.
- **A video** is a real `<video>` element, muted and `playsinline`, started with `play()` (phones fetch a video's bytes
  only once it plays) and paused on its first `playing`. The page adopts that element: it never makes a second one for
  the same file.
- A `play()` refused under the screen (iOS Low Power Mode) is noted (`noteRefusal()`, as the page does today), and the
  loop's file is fetched as an image instead (what the page's image mode asks for in that case). A video the preload
  made that failed or was refused is never handed to the page (a refused one's download is stopped too): the page
  makes its own.
- **The first screen first, in two phases.** The order of a list only sets the order its requests are made, not the
  order their bytes arrive: a film's sixty stills started beside its top loop share the line with it, and on a slow
  line the one moving thing on the first screen may come last. So a picture may be marked `later`: it starts only once
  every counted item NOT marked later has answered (connections are not counted and hold nothing back; a list of later
  pictures alone starts them at once). The count's total names every counted item from the moment the list comes.
  Released (or ended) before the first phase has answered, no later picture ever starts: the page's own lazy pictures
  take over.

One new module, `src/shell/preload.ts`: `preloadTask(label, list, opts)` returns the boot task (never rejects,
resolves when every file has answered or when released by the cap), keeps the count for the screen's line, and offers
`takeVideo(url)` to the page (a video it made, handed out once; the page's own element, given as `el`, is never handed
out). There is no `heldImage`: the pictures are held inside the module for the page's life, and the page's own `<img>`
of the same address is served from the browser's memory cache. The lists are pure functions per page (testable without
a document).

Save-Data or a 2g line (`dataSaver` in `src/lib/quality.ts`): only the first screen is preloaded (a film's poster and
top loop; the homepage's first loop); a film's stills load as the visitor scrolls, as today.

### Each page

- **A film page** (`project.html?p=<slug>`), after `LOAD PROJECT INDEX`:
  - the poster (decoded: the veil is dithered from it at mount);
  - **the top loop, in the page's own element.** `#p-hero-video` is in `project.html` from the first byte, so the
    preload starts THAT element (the loop chain's first name, `loopSrcChain`). THE ONE EXCEPTION TO "nothing of the page
    runs under the cover": this element's media loads and holds its first frame under the screen; nothing else of the
    page runs. `mountHero` adopts it as it stands: it keeps the address if it is already the chain's first name, runs
    its `canplay` step at once when the element is already ready (`readyState >= 3`), and walks the chain as today when
    the first name failed. Ready = the element's first `playing`, or its error, or (refused) the image's load or error;
  - the player's host warmed: a `<link rel="preconnect">` to the host of each part of the film's address (from
    `film.src`, only hosts in `EMBED_HOSTS`). The player itself cannot load before the page exists; with the loop ready
    at the close, `wakeFrames` sends for it at once (its first rule: the hero's video already at `readyState >= 3`),
    where today it waited for the loop's first frame;
  - then, the second phase (`later`: started only once the poster and the top loop have answered), the thread's frames
    (`threadFrames(slug)`, small) and every still in wall order, fetched only, never decoded up front (the wall is below
    the first screen on every screen: the hero fills it). Released before the poster and the loop have answered, they
    are never started under the screen: the wall's own pictures load as the visitor scrolls.
- **The homepage**: the reel's module (`import('../home/hero')`, which the page awaits anyway) and the reel's first
  clip in slot order (the loop manifest), as a video element `loadVideoClip` adopts through `takeVideo(url)` (it runs
  its `loadedmetadata` step at once when the element already has it). The other clips load after the close, as today.
- **ABOUT**: the portrait (decoded: it is on the first screen).
- **STORY**: the city's module (`import('../about/city3d')`, the chunk the page awaits anyway). Not the city's build:
  three.js still links its programs after the close (about 3 s of a held main thread on this PC's measurement,
  2026-11-25). STORY is NOT lag-free after this round, and nothing says it is.
- **WORK**: as today (`CACHE FLOOR POSTERS`: the first posters and the floor's module). The panes' loops are not
  preloaded: the floor's graphics engine makes and plays them (`src/lib/video-texture.ts` and its laws), and handing it
  elements made elsewhere would put those laws at risk. WORK has no preload task: `CACHE FLOOR POSTERS` is one of its
  required tasks, so it is not under the 10 s cap (it was not before either); a line slow enough holds WORK's screen
  past 10 s as any required task does.
- **CONTACT, 404**: nothing beyond the faces and the manifest.
- **Back or Forward**: no preload list is fetched (the files are in the browser's cache from the first open).

### The readout

`?stats=1` gains a line, `PRELOAD`, so the owner's phone can settle what cannot be tested here:
`PRELOAD 24 OF 24 IN 3.4 S · TOP LOOP READY` (or `TOP LOOP AS A PICTURE`, `TOP LOOP NOT READY`), `· RELEASED AT 8.8 S`
when the cap opened the page, `· FIRST SCREEN ONLY (DATA SAVER)` where that applies, and `PRELOAD NOT RUN (BACK,
FORWARD OR ?boot=quick)` where it was not run. The numbers come from the module itself; the checks read the same
reading through `window.rvlPreload.state()` (`ran`, `done`, `total`, `endedAt`, `releasedAt`, `loop`,
`firstScreenOnly`). `rvlBoot` carries no preload.

## 4. Tests and checks

- **Unit tests** (vitest, node): the closing rule as a pure function in `src/shell/boot-plan.ts` (new page, MOTION OFF,
  Back; the preload done early, late, released; a required task slower than 10 s); the turns on every page; the
  preload lists per page (order, data saver, Back); the two phases (a later picture waits for the first screen;
  released first, it never starts); the count line's words; the preload never rejecting; the stills without a canvas. The cases that pinned the old behaviour change with it: `tests/chrome.test.ts` and
  `tests/loader.test.ts` (the skip words; the skipped-page cases; the later page's 250 ms), `tests/boot-storage.test.ts`
  (the blocked-storage fallback retires).
- **Browser checks** (headless, through `browser-slot.sh`):
  - the screen's times read from `rvlBoot` on the build: a new page closes at or after 4 s and at least 1.15 s after
    ready; a slowed line (the visit tool's `net=slow4g`) closes by 10 s with `OPENING`; Back closes at 250 ms;
  - a film page opened on an iPhone and a PC profile: at the close the hero's video is at `readyState >= 3` (or the
    image shown), every still's request is a cache hit when scrolled to (the network log), the player's frame is sent
    for within a second of the close;
  - `hold-rig.mjs` keeps its `later` case as `back` and drops `skip`;
  - the gates, phone-check, keywake-click and the modulepreload grep as always.
- **The checks' own time.** Every page a tool opens now costs at least 4 s. A tool whose subject is not the loader
  passes `?boot=quick` on the addresses it opens itself (a check pin like `?gfx=`: 250 ms, no preload awaited, read
  only from the address and never stored); a page reached by a tap shows the real screen and the tool waits on
  `rvlBoot.closedAt` (never a fixed sleep). phone-check, gates.sh and the visit journeys are measured once after the
  change and must still finish inside their slots.

## 5. What cannot be proven here

Safari is not on this PC, and no real device: that a warmed `<video>` on an iPhone arrives with its frame and plays at
the close; what Low Power Mode does with a `play()` under the screen and with the image fetched in its place; Safari's
memory with a film's stills held in its cache. The `PRELOAD` line is how the owner's phone answers it: one `?stats=1`
COPY of a film page opened from WORK, Low Power Mode off and on.

## 6. Calls made on the owner's behalf (for their feedback)

- A reload counts as a new page: 4 s and the preload.
- MOTION OFF has no fixed 4 s: the still name waits for the page to be ready (10 s at most), at least 250 ms.
- Only the first screen's pictures are decoded up front; the other stills are fetched and decoded as they near the
  screen (a phone's memory).
- The count's words: `PRELOADING n / N`, `READY`, `OPENING`.
- Data saver and 2g lines preload the first screen only.
- WORK's pane loops and STORY's city build are not preloaded (above).

## 7. Records to change when it ships

`SITE\CLAUDE.md` (local only): the 2026-11-30 loader section's TURNS, TIME and SKIP bullets and its "NOTHING OF THE PAGE
RUNS UNDER THE COVER" bullet (now with the top loop's one exception); the stills' reveal; the new pin `?boot=quick`;
the handoff's Update; the memory's loader line.
