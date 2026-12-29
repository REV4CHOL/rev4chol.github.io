# WORK's wall: larger films, a fair share for every shape

Owner, 2026-12-29, of WORK on a tablet and a computer, with a picture. The two openings (point 4 below) were shown
to them as pictures and picked in a questionnaire.

## What the owner asked for
1. "I want all panes' size bigger, cuz right now 4:3 get hit the hardest (too small from the other ratios)."
2. The list button "LIST ALL 23 FILMS" reads "LIST"; the hint "DRAG TO MOVE AROUND" reads "LEFT-CLICK DRAG TO MOVE".
3. "Pull this row of panes back a bit so it would not eat into the sea patch", then: "I want it to still be connected
   to each other, not clearly divided."
4. Picked: a computer "B: Fills the window", a tablet "A: Whole wall on screen".
5. "The default page when open the website for the first time would be the Colorist section."

## The wall (`src/works/layout.ts`, `wallPlan`)
- Before: every pane had one height on a lattice of equal slots. A 4:3 film had 56% of a scope film's room, and a row ended
  where its films took it, so one ran into the lake.
- Now: every row runs from one side of the wall to the other, and its films share that width by their shapes. A row of 4:3
  films stands taller than a row of scope films. No film is cut or stretched.
- Which films share a row is worked out: dealt by shape, then moved and swapped between rows while that brings every film
  nearer to its fair room, a film under its share counting three times one over it.
- Featured films take the middle rows and the inside of theirs. A vertical film stands two rows high at the right end.
- `position` in projects.json is no longer read. DEATHMAN still stands in front of JAECOO J5, as the owner asked on 2026-11-24.

## The opening (`src/works/opening.ts`, `wholeOpening`)
- One rule for both: the whole wall, as large as it can stand clear, wherever on the screen that is, as near the middle as it can.
- A computer keeps clear of the header's corners only; the hint, the list button and the tabs lie over the films on a soft
  shade. A tablet keeps clear of every word.
- The old 0.5 no longer holds a large window back. The wheel goes no further out than the opening.
- A film's area against before, on the average (4:3 films in brackets): 1.5 times at 1440 x 790 (1.9), 1.5 at 1920 x 950 (1.9),
  1.8 at 2560 x 1300 (2.0). On an iPad 1.06 (1.25): the wall already ran the screen's whole width there, so the 4:3 films
  gain and the widest give up a twelfth.

## The sea (`src/works/slab.ts`)
The slab lies along the right end of the wall's back edge as one more tile, the panes' own seam between them. Nothing lies over it.

## The bear and the robots
Owner: "can you make the bear have a hitbox detection, so he would automatically avoid colliding and phasing through the robots?"
See 2026-12-28-teddy-on-work-design.md, "Solid to each other".

## Proof
`tests/layout.test.ts` (the wall for 1 to 30 films, the fairness, the seam, the sea, the sizes against before),
`tests/opening.test.ts` (whole and clear on every size, and no larger wall fits), `tests/content-files.test.ts` (who stands where).
