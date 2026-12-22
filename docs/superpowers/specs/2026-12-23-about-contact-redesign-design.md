# ABOUT and CONTACT, redesigned: the operator's room and the uplink (design, 2026-12-23)

## The owner's words

"re-design the ABOUT+ CONTACT PAGE. Make it more artsy, with more animated motions and stuff, in line with our overall
art direction." And: "Just auto go with your recommended options, but be sure to record the other options." The owner
was asleep while this round ran: each choice below is the recommended option; the options not taken close each part.

## What "our overall art direction" gives us to build with

Full maximalist hardware (plates, rails, codes), the lime lead on black, stepped motion at 12 frames a second, and the
pieces the owner chose when offered: the 8-bit cast, the dotted orbits and the lime-over-outline name of the link
picture ("C: The orbit", "Wilder"), the two loading screens, the machines of THE LIST. Against that stand two rules
that still hold on these pages: ABOUT's portrait is shown as it is (nothing drawn on it, ever), and the type leads
(the cast is lit lower than the words, as on the link picture: figures at 0.6).

An earlier rule says new decoration on the site's own pages is quiet. For ABOUT and CONTACT the owner's new word asks
for more ("more artsy, with more animated motions"): this design is livelier than that rule on these two pages only,
and says so in the round's report as a call for the owner to judge.

## The three directions weighed

- **A. Instruments and the cast (taken).** Each page gets working-looking instruments drawn in pixels (a colourist's
  scope on ABOUT, a radar on CONTACT), the loading screen's cast riding dotted orbits behind the content, kinetic type
  bands, and a choreographed entrance. It reuses the loader's own drawing kit and sprite sheet (already downloaded by
  the loading screen), steps at 12 frames a second, and costs a phone little.
- B. Instruments only, no figures: the scope, the radar and the kinetic type without the cast. Quieter; loses the
  playfulness the owner picked for the link picture and the loaders.
- C. The poster treatment: the link picture's full composition (figures at play round a lime and outlined name) as
  each page's hero. Loudest; crowds the portrait and the address, which are the two things these pages are for.
- D. A 3D scene (three.js, as STORY has): heavy on a phone, a second city would compete with STORY.

## Shared rules for both pages

- Every new picture is a `src/lib/pixel-stage.ts` stage: 12 steps a second (6 at LITE), drawn only when the step
  changes, stopped when off screen or when the page is hidden, one good still frame with MOTION OFF, never a layout
  read or an allocation in the loop. New art moves at every tier (the owner's own phone opens at LITE): only MOTION
  OFF stills it.
- The art is decoration: `aria-hidden`, no pointer events, loaded by a lazy import after the page's own content is
  up; if it fails to load or draw, the page is whole without it.
- Nothing new is drawn over the portrait, over a word, or over a control. Figures use the dimmed sheet.
- Entrances play once, begin after the loading screen has faded (about 450 ms into the page's start), use transform,
  opacity and clip-path only, never change a box's size, and end in exactly the layout the page has with MOTION OFF.
- Words: only the site's own (its codes, labels and content files), plus instrument codes in the same voice
  (`SCOPE :: WFM`, `RGB PARADE`, `VECTOR`, `RANGE`, `BEARING`).
- Phones first for the checks: no sideways overflow from 320 to 430 px, press areas 44 px, hover only inside
  `(hover: hover)`, every pointer-gated block marked for the narrow window.

## ABOUT: the operator's room

Top to bottom. Every existing element keeps its words, its class and its place in the order; what is new is marked.

1. **The hero.**
   - NEW, the orrery (`#a-orrery`, a stage as large as the hero, under the hero's content): three dotted orbits
     (lime, lilac, blue; dim) centred on the portrait and tilted as on the link picture; the cast rides them and
     passes BEHIND the portrait (the canvas lies under it): the sheep runs the outer orbit, the two small sets turn on
     the middle one, the prism and the eye stand in the free field with a trail between them, the moon and a few
     stars and plus sparks fill the corner. On a computer the orbits sweep the empty field left of the portrait above
     the name; on a phone they are tall, so the figures show above and below the photo. Nothing of it is drawn inside
     the boxes of the status line, the name, the plate, the tagline, the caption or the callouts (the stage is handed
     those boxes at each layout and skips what would meet them).
   - NEW, the entrance: the status line scrambles in (as now); the name's stack wipes up from its baseline in six
     steps; the plate slides in; the tagline scrambles in; the portrait's corner ticks draw themselves, the caption
     scrambles in, the side tag fades in; the callouts' leaders draw and their words follow, staggered; the orrery
     fades up last. The photo itself stands from the first paint, untouched. When the entrance ends the page re-reads
     the photo's hole and the HUD's yield once.
2. NEW, **the roles ticker** (`.a-ticker`, full width, directly above the calibration band): the tagline's four roles
   in capitals, parted by the red cross, on two rows running opposite ways (one filled, one outlined and dimmer),
   in the display voice. A screen reader gets the roles once from a hidden line; the moving rows are `aria-hidden`.
   MOTION OFF: both rows stand still.
3. **The calibration band**: as it is; NEW: its six swatches wipe in left to right when it comes into view, and its
   codes scramble in once.
4. **OP:**
   - NEW: the lead paragraph lights up word by word as it comes into view (once); the facts' values wipe in.
   - NEW, **the scope** (`#a-scope`): the portrait read as a colourist reads a picture. The photo's pixels are sampled
     once into a small hidden canvas and plotted as a waveform (luma), an RGB parade (the house red, lime and blue)
     and a vectorscope whose targets are the calibration band's six colours; the three modes turn every seven
     seconds, each trace scanning in from the left, under a micro header (`SCOPE :: WFM ▪ RAW FEED`). It reads the
     photo; it draws nothing on it. On a computer it is a framed panel standing in the free field right of the bio,
     sticky while OP is read. On a tablet, a phone and a narrow window it is a full-width band (waveform and parade
     only) between the calibration band and OP. If the photo cannot be read, a seeded stand-in trace is drawn: the
     panel is never empty.
5. **CAP:** as it is; NEW: each bar slides in with the stamp's stagger and its dotted meter fills in steps; the two
   group plates flick once. Still no hover on a bar.
6. **TRANSMIT** and EOF: as they are; NEW: the courier (the sheep) waits on the finale's rule and trots toward
   `YES ▸ INITIATE CONTACT` when the finale comes into view (once), tying ABOUT's end to CONTACT.

The foot readouts go on stepping aside from the page's words: the ticker, the scope and the courier are added to the
page's hand-kept word list.

Options not taken for ABOUT: a split screen with the portrait pinned while the file scrolls (the photo's hole and the
HUD's yield follow scroll events, and the glide reads the page's height: too much to re-prove overnight); sideways
chapters (fights the glide between pages); the scope with invented data (the real photo's trace is truer to a
colourist); the ticker with the skills list (too long to read in motion); figures in front of the portrait's frame
(the rule says no); the name redrawn as the link picture's lime-over-outline pair (the name's fit, its scramble and
its two glitch plates are pinned and already lively).

## CONTACT: the uplink

1. **The address** (`#c-freq`): as it is, lime; NEW: an outlined twin stands behind it, a little down and to the
   right (the link picture's pair), stepping into place after the address has scrambled in, and jolting once when the
   address is copied.
2. **COPY EMAIL and the line**: as they are (the three outcomes and the spoken answer untouched); the button gets its
   44 px press area on touch.
3. NEW, **the radar** (`#c-radar`): a square pixel instrument. Dotted range rings, a graticule, a sweep arm turning
   once in six seconds, and one blip per channel: the address (lime, labelled `FREQ`) and each AUX channel (lilac,
   labelled with its own name from the content file). A blip brightens as the arm passes it, and stands lit while its
   link or pill is pointed at or focused. The eye sits at the hub; the sheep runs the rim. On COPY a ring pings out
   from the address's blip. On a computer the radar fills the empty right third, level with the address; on a phone
   and a tablet held upright it stands, centred, between the line and the meter.
4. **The meter**: the same 24 bars, now a stepped instrument: a seeded carrier wave walks along the bars at 12 steps a
   second, the page's own sounds push it higher, and it rests when it is off screen, when the page is hidden and with
   MOTION OFF (the switch is followed live). A bar is written only when its level changes.
5. **The callouts**: NEW: each leader draws from its dot, then its words follow, staggered.
6. **AUX channels**: as they are (links only from the content file, new tab, `noopener`); the pills step in.
7. **The hazard stripe** marches slowly in steps. NEW, **the courier** (`#c-courier`): the sheep waits on the stripe at
   the left; on COPY it dashes the stripe's length once, carrying a pixel envelope. MOTION OFF: it stands.
8. The plus marks move to places clear of every word on a phone. The status line no longer meets the address on a
   small phone. The dead `.c-index` rule goes.

Nothing sends a message: the page still has only the mail link and the copy. The glide to STORY keeps its rule (the
page is scrolled to its end first).

Options not taken for CONTACT: an oscilloscope driven only by the page's sounds (still when the visitor is silent);
patch-bay cables drawn from the address to each channel (pretty, says less than a radar and needs measuring every
pill on each layout); a contact form (the site's policy forbids sending anything); a full-screen radar behind the
address (words over moving art); the cast at full brightness.

## Checks

The type gate, the whole suite, the build; new tests for the pure parts (the scope's sampling, the orrery's and the
radar's plans, the meter's levels) and source pins for the rules (the art is `aria-hidden`, MOTION OFF stops each
loop, the portrait's figure holds no canvas); pictures on a phone, a tablet and a computer with motion on and off;
the portrait's flat-photo proof (a flat grey stand-in must read unchanged through the frame); no sideways overflow.
Not provable here: Safari, a real phone, and how the motion feels (the headless browser draws with software).
