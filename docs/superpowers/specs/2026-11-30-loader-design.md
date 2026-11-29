# The loading screen: design

Owner, 2026-11-30: "loading screen need to have fun animation. More of the style and art direction from our thumbnail
we made pls". The thumbnail is the link card (`public/og/revachol-5.jpg`, from `scripts/og/card.html`): the lime
REVACHOL over an outlined glitch twin, THE LIST's 3D-pixel figures at play round it on dotted orbits, lime "+"
sparks, the lime roles plate.

## What the owner saw and chose

Three drafts were filmed for them (A, B, C), each played as a first visit, a longer first visit and at a quarter
speed. They were told: "in these drafts only the sheep is animated in itself, in the build every figure will be".
Their answers:

- Which to build: "I love both A and C. We can switch between these two in-between the website loading".
- The first visit's length: "4 seconds".

## What plays

Both drafts ship. They take turns, one visit after the other (below).

**A · THE ORBIT WAKES.** The card come alive. The lime name and its twin stand where the ASCII logo stood. Each of the
four beats of the loading draws one of the card's four orbits round the name and brings its bodies in:

1. the moon and the prism (THE LIST's orrery), its beams thrown into the letters;
2. the rack (the LUT cube) slides in, a sheep lands on its top, its selection line crosses the twin;
3. the totem rises from behind the name, a set peeks over the O, another is flung off and tumbles round the pink
   orbit with a sheep after it;
4. the flatbed walks in under the twin, its film run back through the letters; then the roles plate wipes in, a
   sheep hangs from its far end and a set rolls onto its near end.

A sheep runs the lowest orbit from the first frame (the loading's heartbeat); another leaps from letter to letter at
every beat. A "+" spark pops at each beat.

**C · THE CAST BUILDS THE NAME.** The name stands whole from the first frame. When the picture joins, the cast takes
the eight letters out and puts them back two at each beat: R rides on a sheep's back and is tossed up; E hangs from
the moon on a dotted line that is cut; V is held sideways in the prism's beams and dropped, tumbling upright; A and H
lie tilted under the line and are head-butted up by two sheep; C is juggled through its own place; O rolls off the
flatbed; L leans on the totem and is shoved home. At the last beat the twin glitches in, the plate snaps under, the
orbits draw round.

Every figure moves in itself: each is a baked strip of THE LIST's own rig (below). The moon and the "+" are the
card's own small stills, not rigs: the moon bobs a pixel.

## The rules that hold it

- **The turns.** `localStorage` `rvl-loader-v1` notes the picture last played; the first ever is A. Only a load that
  plays the whole picture (the first page of a visit, motion on) takes the next turn. A later page of the same visit
  and a MOTION OFF load show the picture last played and write nothing. Storage that throws (a private window) gives A
  and never breaks the page.
- **The time.** The first page of a visit stands at least 4 s (it was 1.4 s). A later page (`sessionStorage`
  `rvl-booted`) and MOTION OFF stand 250 ms, as before. The tasks themselves run as before and the promise resolves
  as before: when the tasks are done and the least time is over.
- **The beats.** Four, at 0.45, 1.25, 2.05 and 2.85 s on a first visit. A page has two to four tasks (two by
  default, three on ABOUT and a film page, four on WORK); beat j comes when its time has come AND
  ceil((j + 1) x tasks / 4) tasks are truly done. A log line's OK shows with the first beat that needs its task. Slow
  tasks hold the beats back while the picture keeps moving. On a later page every beat comes with its task (the
  finale lands in three steps). All of it is `src/shell/boot-plan.ts`, pure.
- **Skip.** A press or a key closes the screen at once, whenever it comes: during the tasks, between them or during
  the hold. Tasks are never cut short. Every due beat lands and the screen fades as at the end. The words stay
  `CLICK TO SKIP` / `TAP TO SKIP`.
- **A failed task** shows FAIL at once (every done task says OK), the picture stops where it failed and is dimmed,
  and the CONTENT ERROR box stands as before.
- **MOTION OFF.** One still: the inlined name alone, with the log. The picture is not fetched.
- **The page never waits for the picture.** `src/shell/boot.ts` is the small shell every page downloads first: the
  inlined lime name (`src/shell/loader/name.ts`, a palette PNG), the log, the skip words, the clock and the beats.
  The picture (`src/shell/loader/stage.ts`, `engine.ts`, `scene-a.ts`, `scene-c.ts`) is a dynamic import. Once its
  code, its figures' sheet and the name's mask are in, it joins and the cast enters from that moment. If any of them
  never comes, the name and the log stand alone and the page boots on time. A failed import of the picture is kept
  from the page's self-heal (`vite:preloadError` would reload the page once).
- **It hangs on `<html>`**, not in `<body>`. The body carries the poster lock's CSS zoom, which can land while the
  screen fades: outside the body the screen keeps its size.
- **The look.** Canvas 2D only (no WebGL, no `ctx.filter`: dimming is baked into a second copy of the sheet). One art
  pixel is a whole number of device pixels, on the card's grid; motion on the site's 12-step clock. The lime name
  leads: the figures are lit at 0.6, the orbits at 0.55 (the card's numbers), the "+" sparks at full light. Nothing is
  drawn over the lime's letters. No gold, no bear, no human figure. One cluster with the night round it: a landscape
  screen has the card's own cluster (400 x 240 art px), an upright one a narrower cluster (220 x 330), the name at 0.8.

## The loader's own cast

`scripts/figures/loader/cast.ts` holds the loader's figures, each built from THE LIST's rig at the card's size (one
picture pixel a rig unit): the sheep (`run`, `idle`), the prism (the orrery, its planets round once a clip), the rack
(the LUT, one turn and one scan a clip), the totem, the flatbed (platters turning, film running, the splicer
cutting) and the three loose sets (the totem's televisions, built alone the way the totem builds them). Every clip
closes on itself. Each figure names its still on the card (`card`), and the bake finds where its first frame stands
against that still, so the loader puts each figure where the card has it.

`npm run figures:loader` bakes them into their own sheet, `public/content/loader/cast.png` (8-bit, 92 KB), and its
map `src/shell/loader/cast.json`. They never enter the floor's cast: `npm run figures` still writes
`public/content/figures/cast.png` and `src/lib/cast.json` byte for byte as before (checked).

## What a visit downloads for it

- Before the first paint, in the page's own chunk: about 9.5 KB more than before (7 KB gzipped): the inlined name
  (5 KB of PNG), the plan, the layout, the shell.
- Lazy, once: the picture's code (30 KB, 12 KB gzipped), the figures' sheet (92 KB), the card's name pictures at
  the screen's density (A: the lime, the twin, the plate, 45 KB at 2x; C adds the eight letters, 20 KB), the moon and
  the "+" (360 bytes). About 170 KB for A and 190 KB for C, then cached.

## Calls made on the owner's behalf

- The turns: per full play, A first; a later page of a visit and a MOTION OFF load show the picture last played and
  take no turn.
- MOTION OFF shows the name alone, still, not the whole card.
- C's letters start home (the name stands whole from the first frame, as every page's does) and are taken out by the
  cast when the picture joins; in the drafts they flew in from off screen.
- A page with two or three tasks still plays all four beats, spread over its tasks.
- The beats' times (0.45, 1.25, 2.05, 2.85 s) and each reaction given a few more steps on a first visit.
- When the tasks are slow the screen does not stay longer than its tasks and the 4 s: a beat still due at the close
  lands as the screen fades.
- The moon is the card's still, bobbing a pixel; the "+" sparks are stills.
- The card's name pictures are shipped as palette PNGs (98 KB for all, 661 KB before), the same to the eye.
- The figures' clip lengths: the prism 48 frames, the rack 72, the flatbed 60, the totem and the sheep's rest 24, the
  sheep's run 12, the tumbling sets 16.

## A known limit

The name's pictures (`src/shell/loader/name.ts`, `public/content/loader/name/`), the moon and the "+" were cut from
the link card by hand (a capture of the card's own canvases, then reduced to a palette). No script in the repo makes
them again: when the card's name or plate changes, they are remade by hand, and until then the loader shows the old
ones. The figures are not in this: `npm run figures:loader` remakes their sheet.

## Not seen

- Safari, and any real phone or tablet. Every picture was taken in headless Chrome with the phone and tablet
  profiles.
- On an upright tablet the cluster leaves the lower part of the screen empty, as the drafts did.
- On a 390 px phone the twin's glitch tears reach the screen's edge for a step or two (the name itself keeps about
  12 px a side).
