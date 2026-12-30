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
- Mischief ("interact with various elements ... breaking the fourth wall", "Just make sure the panes are not being visually
  obstructed"), seven of it: in under a film and out somewhere else; peeks up from behind a
  film; tugs a film from behind, it slips back and he sits down; walks the lime ring like a tightrope; hugs the sheep; pulls the
  lights' cord (the films stay lit, his eyes show); splashes in the lake.
- After he was live (2026-12-29): his nose on the visitor's glass is gone ("I dont like the enlarge nostrils animation, remove it").
  Whenever he faces the visitor his eyes are those of the sitting picture ("I want his eye to always be like this, not being
  slanted"): the pair never turns with a tilted head, and a clip he faces the visitor in is never shown mirrored (`FACING`).
  His arms grow out of his shoulders ("I dont like his arm looking detached"). He had three arms at the lake: the bake now counts
  his limbs in every picture and refuses one with more or fewer.
- He plays with the robots: follows one, wiggles, pounces, it gets away, he sits and watches.

## Rules kept
- He never stands over a film: his whole picture keeps clear of every pane (`mayStand`), and his layer lies under the panes.
- For a mischief at a film's edge the panes lie over him, so a film hides him and never the other way round; a mask keeps him out
  of the seams.
- The films cut the floor in two on EDITOR and AI: under them is his way from the front to the back.
- Never on the meadow; in front of it he is drawn over it. He plays where all of him is seen, clear of the page's own type.
- What he takes he gives back: a tugged film stands exactly where it stood (and none is tugged while awake), the lights come on
  the moment a film wakes, the sheep is let go.
- MOTION OFF: he sits, one picture.
- The 12-step clock; whole pixels at rest.

## Parts
- `scripts/teddy/`: his four stills and the Python (Pillow) that takes them apart, poses them and bakes the sheet
  (`python scripts/teddy/bake.py`): `public/content/teddy/teddy-0..3.png` (four sheets of 2048 px at
  most, fetched as he needs them) and `src/works/teddy/sheet.json`. Also `npm run teddy`.
- `src/works/teddy/plan.ts`: his mind. Pure: where he may stand, the way there, what comes next, what he makes of the pointer,
  a waking film and a robot near by.
- `src/works/teddy/view.ts`: one sprite on the cast's layer, or on `front`, over the meadow and under the films.
- `src/works/life-plan.ts` gains `startle` (a robot runs from a point); `src/works/life.ts` says where the robots are,
  keeps one waiting and lends him one; `src/works/world.ts` holds a tugged film's place and the floor's lights.

## Proof
Unit tests on the plan (thousands of steps: always on free ground, every act and walk seen, openings differ), the usual gates,
and the built page on a PC, a tablet, with MOTION OFF, before and after publishing.

## His size, settled (owner, 2026-12-28, later)

Owner, with two pictures: "I prefer the bear size like this tho. Other times he got way too big (Photo 2) / I want the bear size to always be like photo 1."

Measured: the same tab at the same zoom in both; a dot of his was 1.5 screen pixels in photo 1 and 2 in photo 2. His dots were rounded to whole pixels of the canvas, and the canvas is finer or coarser by the quality tier.

- `dotFor(opened)` in `plan.ts`: a dot of his is 1.2 px of the page at the scale the floor opened at (1 px until 2026-12-29). He sits 188 px tall on every tab, window and tier. (SINCE 2026-12-30 2.1 px, 330 px tall: `2026-12-30-teddy-bigger-roster-design.md`.)
- Owner, 2026-12-29, after the films grew: "since the panes got bigger, the bear should be bigger too". Shown 157, 188 and 212 px on the page, they chose 188. A zoom takes him along with the floor, with no steps.
- Everything he does is measured by that size (`Den.z`): his step, his leap, how near a film he stands, where a press finds him.
- Drawn exactly: where a dot is not a whole number of canvas pixels, his picture is drawn larger first and brought down (`big` in `view.ts`).
- The robots keep their own rule. He takes the sheep in his arms only while it is about as large there as on the floor.

## Solid to each other (owner, 2026-12-29)

"can you make the bear have a hitbox detection, so he would automatically avoid colliding and phasing through the robots?"

- Each has a round body on the floor. His is 54 dots to either side; a robot's is its picture's width (`body`).
- He plans round them (`route`, `detour`), checks each stretch before he takes it (`barred`: the whole of a hop or a leap), waits
  a second at most (three until the evening of 2026-12-29), then goes round or does something else. He comes out from under a film only where the way out is free.
- They go round him (`shut`), stop short of him (`stopped`) and leave the ground he is about to need (`makeWay`), never across him.
- What is his, from the firmest: his body, his next steps, the ground his act needs. None enters a firmer one from outside it.
- One that already stands on the ground his act needs may cross that to get out. Without it a robot between a film and his path
  had no way out: it stood there, he waited up to 27 seconds, and once he came up from behind a film through it.
- Hidden behind a film, he comes up where the way is free; if none is for 12 seconds, out of the visitor's sight.
- The one robot he may touch is the sheep in his arms. The one he stalks is as solid as the rest: he lands beside it.
- Measured on simulated floors, 30,000 steps each: 391 to 708 overlaps an hour before, none after; he still walks about as much.
- The lake lies past the screen's edge at the opening since the wall fills the window: he plays there once the view is dragged to it.

### Neither holds the other up (owner, 2026-12-29)

"These two just keep pushing at each other hit boxes, and they cant move for around 6-7 seconds of just pushing each other and not doing
and anything and just keep being re-suspended mid animation."

- What it was: he stalked a robot whose place lay on his own way to it. It stood still for him, so he stood before it for nine seconds, and
  at every step it set out and was put back. And at the heels of a slow robot every stride let through began his patience anew: he set out
  and stopped again up to five times a second, for up to 35 seconds.
- One count for all of a hold-up (`bar`): a second in all (`PATIENCE`), however many strides are let through between.
- He stands in one picture, lays claim to nothing ahead of him, tells the robot once, and sets out again only with room for more than a stride.
- After that he gives way (`giveWay`): he sits down, looks at it, waves now and then, and does something else. At a film's edge he steps back
  onto free ground first. Held up again at the same spot, he takes the box.
- No way of his is laid through a robot any more, near by or stalked.
- A robot he keeps waiting stays quite still; one on its way out is not begun again; none sets out on a way it is stopped on at once.
- Measured over 72 simulated hours: hold-ups of over three seconds from 5 an hour to none, starts that stopped at once from 123 an hour to
  under one; he gives way about 12 times an hour and walks as much as he did.
