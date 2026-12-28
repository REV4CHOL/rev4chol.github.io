# The teddy on WORK's floor

Approved by the owner on 2026-12-28 after two rounds of moving previews.

## What he is
A plush bear who lives on WORK's floor: curious and clumsy like a baby cub, a small giant beside the robots, who are his toys.
PC and tablet only (the phone's WORK has no floor). ABOUT and CONTACT are not touched.

## What the owner asked for
- All of it stays: 3 walks (toddler waddle, cub on all fours, bottom bounce), 3 moves (happy run, trips over, sneak and pounce),
  8 idles (looks around, waves, peekaboo, sniffs a trail, butterfly on his nose, watches a film, rolls over, dozes off).
- "Each time the section is loaded a different animation plays": the opening act and the opening walk go round their lists from one
  load to the next (kept in localStorage; at random where that is closed); after them the acts come shuffled, none twice in a row.
- No side angle in any animation: front, three-quarter, back.
- His arms are short: no act stretches them.
- Size BIGGER: 160 dots sitting (the robots are 28 to 90), a dot of his the size of a dot of theirs.
- He plays with the robots: follows one, wiggles, pounces, it gets away, he sits and watches.

## Rules kept
- He never stands over a film: his whole picture keeps clear of every pane (`mayStand`), and his layer lies under the panes.
- Never on the meadow; never stopping behind the page's own type.
- MOTION OFF: he sits, one picture.
- The 12-step clock; whole pixels at rest.

## Parts
- `scripts/teddy/`: his four stills and the Python (Pillow) that takes them apart, poses them and bakes the sheet
  (`python scripts/teddy/bake.py`): `public/content/teddy/teddy.png` and `src/works/teddy/sheet.json`.
- `src/works/teddy/plan.ts`: his mind. Pure: where he may stand, the way there, what comes next, what he makes of the pointer,
  a waking film and a robot near by.
- `src/works/teddy/view.ts`: one sprite on the cast's layer.
- `src/works/life-plan.ts` gains `startle` (a robot runs from a point); `src/works/life.ts` says where the robots are.

## Proof
Unit tests on the plan (thousands of steps: always on free ground, every act and walk seen, openings differ), the usual gates,
and the built page on a PC, a tablet, with MOTION OFF, before and after publishing.
