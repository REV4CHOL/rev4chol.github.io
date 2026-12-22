# ABOUT and CONTACT, redesigned: the plan (2026-12-23)

> SHIPPED 2026-12-23 in 772e7b7 and verified live. Built by FOUR lanes, not two: `about` and `contact` (layout and
> motion without a canvas), then `about-art` and `contact-art` (the pictures), each reviewed and repaired before it
> landed. After the reviews: the entrance plays once per visit, the MOTION switch reloads the page, and the art is
> resized with its host. Nothing is drawn on the portrait (proven pixel by pixel at five sizes).

> Built overnight by two lanes working at once (one page each), each in its own worktree, each task ending green
> (`npm run check`, the tests touched; before the last commit the whole `npx vitest run` and `npx vite build`) with
> its own commit. Design: `docs/superpowers/specs/2026-12-23-about-contact-redesign-design.md`. The pages as they stood
> are mapped in `.lanes/overnight/maps/about.md`, `contact.md` and `motion-art.md` (project folder, outside the repo):
> every element, every animation, every test that pins the page, what must survive.

**Goal:** both pages more artful and more animated in the site's own language, on every screen, with the portrait
untouched and nothing that worked broken.

## Global constraints

- The stage for every pixel picture is `src/lib/pixel-stage.ts` (`mountPixelStage(host, { spec, draw, stillAt, cast, fit })`,
  already on master). Do not edit it, nor `src/shell/loader/*`: draw with the loader's kit (`fig`, `sq`, `orbit`,
  `onOrbit`, `trail`, `dust`, `stars`, `C`, `D`, `hash`, `rng` from `src/shell/loader/engine.ts`), always passing `t`
  in `fig`'s options. Figures are drawn dim (never `lit: true`) except a blip or a spark of a few pixels.
- Art modules are lazy: the page's entry imports them with `import()` after its content is built, inside a `try`,
  and only in a real browser (`typeof IntersectionObserver !== 'undefined'`): the page's unit tests run the entry
  over a stub document and must stay green.
- Each lane owns its page's files and nothing else: ABOUT `about.html` (body only), `src/pages/about.ts`,
  `src/about/**` except `city*.ts`, `operator.ts` and `specimen.ts`' behaviour for `about-old`, `src/styles/about.css`,
  new tests; CONTACT `contact.html` (body only), `src/pages/contact.ts`, `src/contact/**` (new), `src/styles/contact.css`,
  new tests. Shared sheets (`components.css`, `base.css`, `tokens.css`), `src/lib/**` and `src/shell/**` are NOT
  edited (if a shared rule is truly needed, write it in your page's sheet and say so in the report). The two heads
  are not edited at all.
- Every test the maps list as pinning the page stays green with its pins unchanged, unless the design changes the
  very thing pinned (then: the pin, old and new, in the report).
- MOTION OFF (`reducedMotion()`, `html.rvl-calm`): the final composition, still. LITE: everything still moves.
- Order of work: layout and motion without any canvas first (the page must be shippable after every task), the
  pictures after.

## Lane `about`

- [x] **A1. Layout and hosts.** `about.html` (body): `div.a-orrery#a-orrery[aria-hidden]` as the hero's first child;
  `div.a-ticker[aria-hidden]` (two `.a-ticker-row`) and a `p.visually-hidden` roles line directly above `.a-cal`;
  `aside.a-scope#a-scope[aria-hidden]` with its micro header inside the OP section (a computer: the free field right
  of the bio, sticky at the rail tags' top; a tablet, a phone and a narrow window: a full-width band between `.a-cal`
  and OP; one element, placed by CSS); `div.a-courier#a-courier[aria-hidden]` on the finale's top rule. CSS in
  `about.css`: sizes, z-order (the orrery under `.a-hero-grid`), no overflow at 320 to 430 px, `/* narrow: layout */`
  marks on every new pointer-gated block and the block added to `tests/narrow-marks.test.ts`. `src/pages/about.ts`:
  fill the ticker from `site.tagline` (roles upper-cased, parted through `crossedHtml`, repeated so each row is at
  least twice the screen's width), add the new worded boxes to `WORD_BOXES`. Tests: `tests/about-redesign.test.ts`
  (hosts present and `aria-hidden`; no canvas inside `#a-portrait`; the ticker rule stops under `.rvl-calm`; the
  entry imports the art lazily).
- [x] **A2. The ticker's motion and the entrance.** CSS keyframes only: the two rows run opposite ways (about 40 s and
  56 s a lap, `translate` in percent), still under `.rvl-calm`. The hero's entrance as the design lists it, driven by
  one class on `<main>` set 450 ms after the page's `main` starts (`is-in`), each step a CSS transition or stepped
  animation with its own delay; under `.rvl-calm` everything is in its final state at once; when the last transition
  ends call the page's sync (the photo's hole and the HUD's yield) once. The name keeps `fitName`, `scrambleEl` and
  its two glitch plates exactly; the entrance wraps `.a-name-stack` (clip-path), it does not split letters.
- [x] **A3. Reveals on scroll.** The calibration band's swatches wipe in and its codes scramble once; the lead
  paragraph's words light up in order (spans, 40 ms apart, once; the paragraph's text for a screen reader is
  unchanged); the facts' values wipe in (clip-path: `scrambleEl` would destroy the red crosses); the rack's bars
  slide in and their dotted meters fill in steps; the two group plates flick once. One `IntersectionObserver`
  (the stamps' own way: threshold .15, once). Nothing here changes a box's size.
- [x] **A4. The scope.** `src/about/scope-data.ts` (pure, tested first): from RGBA pixels of a `w x h` picture,
  `waveform(px, w, h, cols, levels)` (per column, how many pixels at each luma level, Rec. 709), `parade(...)` (the
  same per channel) and `vector(px, w, h, size)` (a `size x size` count of Cb/Cr), each returning typed arrays
  normalised 0 to 255; `standIn(seed, ...)` for when the photo cannot be read. `src/about/scope.ts`: `mount(host)`
  loads the portrait's address (`aboutPortrait()`), draws it once into a hidden 128 x 160 canvas, samples it at idle
  time, and runs a pixel stage that plots the three modes in turn (seven seconds each; on the band only waveform and
  parade), each scanning in from the left over 18 steps, with a dotted graticule and the micro header's mode word
  following. Colours from the kit's `C` and `D`; the vector's six targets are the calibration colours.
- [x] **A5. The orrery and the courier.** `src/about/orrery-plan.ts` (pure, tested first): from the hero's box, the
  portrait's box and the worded boxes (all in art pixels) give the three orbits and, for a time `t`, each figure's
  place, with nothing placed inside a worded box (padding 3 art px) and a different plan for an upright stage
  (tall orbits). `src/about/orrery.ts`: `mount(host, boxes)` runs the stage (`cast: true`, `fit: 'cover'`); the page
  hands it the boxes at mount and on resize (measured outside the loop, divided by the stage's scale). The courier:
  a small stage on the finale's rule; the sheep idles, then trots once toward the YES link when the finale enters.
- [x] **A6. Looks and proofs** (four browser runs at most): `about.html` as `win-1080` (top, each section, motion on,
  then `rvl-calm`), `iphone-pro-max` (top to foot; also `{"viewport":[320,640]}`), `ipad` and `win-4k-150` (the
  owner's screen). In each run an `eval` returns the right edges of every new element against `innerWidth` and the
  page's `scrollWidth`. The flat-photo proof named in `maps/about.md` ("Verification aids") must still pass: the
  photo reads unchanged. Fix what the pictures show.

## Lane `contact`

- [x] **K1. Layout and hosts.** `contact.html` (body): `div.c-radar#c-radar[aria-hidden]` (with four micro labels made
  by the entry), `div.c-courier#c-courier[aria-hidden]` above the hazard stripe. `contact.css`: on a computer `.c-body`
  becomes two columns (the content as it is, and the radar's square of about 440 px level with the address); on a
  phone and an upright tablet the radar is a centred square (`min(78vw, 320px)`) between the line and the meter;
  `#c-freq` gets its outlined twin (`data-text` and one pseudo-element; no overflow at 320 px); the button's 44 px
  press area on touch; the status line clear of the address at 320 to 390 px; the plus marks clear of every word;
  `.c-index` removed; marks and `tests/narrow-marks.test.ts` for any new pointer-gated block. The pins of
  `tests/contact-socials.test.ts`, `chrome.test.ts`, `head-notes.test.ts`, `wayfinding.test.ts`, the font tests and
  `swipe.test.ts` all hold. Test: `tests/contact-redesign.test.ts` (hosts `aria-hidden`, the twin's rule, the copy
  button's press area inside the touch block, no `<form`, the entry still arms the glide with `scrollEdge`).
- [x] **K2. Motion without a canvas.** The twin steps into place after the address's scramble and jolts on COPY (a
  class for 600 ms); the callouts' leaders draw from their dots and their words follow (`--d`); the pills step in;
  the hazard stripe marches in steps (still under `.rvl-calm`).
- [x] **K3. The meter.** `src/contact/meter.ts` (pure, tested first): `meterLevels(step, seed, n, push)` gives `n`
  levels 0 to 7 (a carrier wave walking along the bars plus seeded noise; `push` raises them). The entry's loop: one
  rAF that runs only while the meter is on screen, the page is visible and motion is on (followed live), reads
  `sound.level()` at most once a step, and writes a bar's `scaleY` only when its level changed; the still pattern
  under MOTION OFF is today's seeded one.
- [x] **K4. The radar.** `src/contact/radar-plan.ts` (pure, tested first): the blips' places for the address and `n`
  channels (seeded bearings, kept apart, on the middle ring), the arm's angle at a step (one turn in 72 steps), how
  lit a blip is as the arm passes (lit for 6 steps). `src/contact/radar.ts`: `mount(host, channels)` runs the stage
  (`cast: true`): rings, graticule, arm with a short fading wake, blips, the eye at the hub, the sheep on the rim;
  `hot(key | null)` lights a blip while its link is pointed at or focused; `ping()` sends one ring out from the
  address's blip. The entry positions the four micro labels over the blips from the stage's geometry (outside the
  loop) and wires `pointerenter` / `pointerleave` / `focus` / `blur` of the address and the pills.
- [x] **K5. The courier.** A small stage above the hazard stripe: the sheep idles at the left; `dash()` runs it across
  once with a pixel envelope (`sq`), called when a copy succeeds, together with the radar's `ping()` and the twin's
  jolt. With MOTION OFF nothing moves and the copy's own answer is unchanged.
- [x] **K6. Looks and proofs** (four browser runs at most): `contact.html` as `win-1080` (motion on, a COPY press, then
  `rvl-calm`), `iphone-pro-max` (top to foot, and `{"viewport":[320,640]}`), `ipad-portrait`, `macbook-air-13` (the
  page taller than the screen: the foot reachable, the glide's cue). In each run an `eval` returns the right edges of
  every new element against `innerWidth`. Fix what the pictures show.

## After both lanes (the orchestrator)

Land `about` then `contact` on master, one commit at a time; the whole suite and the build; the full gates;
walkthroughs on a phone, a tablet and a computer, motion on and off; push; verify live; tick this plan.
