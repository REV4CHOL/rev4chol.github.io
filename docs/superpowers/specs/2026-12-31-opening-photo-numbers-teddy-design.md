# ABOUT opens on him, numbers on the scenes, the photo in one piece, the teddy on a tablet (2026-12-31, midday)

The owner's words, and what was built for each.

## The opening

"I want About page to start from this angle first, like the train start here whenever About page boot up" (with a picture:
the second scene's lens, low, his great green eye going by on the left, the hole's light breaking out behind his head).

- `story.ts`: the first two scenes changed places. Scene 1 is "up to him", scene 2 "the whole building".
- `STARTS` (55.2 s of the film's clock) is where the train is as the page boots: found by drawing the lens at every third second
  of the lap, then at every 0.4 s, beside the owner's picture.
- The clock stands still until the loading screen goes (`FilmStage.held`, `covered()` in `page.ts`): 4 to 10 s of loading would
  have moved the train on.
- MOTION OFF: scene 1 stands at the same place of the lap.
- `framing.ts`, `trail-art.ts`: the boxes and the buttons' buildings changed places with their scenes. In an upright window the
  photo hangs lower at scene 1, beside the building and not before his eye.

## Numbers

"This one should indicate numbers for each shot too": a plate of 9 x 9 dots on the car under each building, 1 to 10, figures of
3 x 5 dots. Dim ahead, bone behind, black on lime where the film is. Drawn on the same sheet (349 x 168); as text without it.

## The photo

"Why does I feel like its a mask around me? FIX!" The cause: one outline drawn by hand round the person steered five things (dots,
a line of light, haze, how much shows through, how far it stands off). Any one of them draws the cut-out. The outline is gone from the
code. Every light goes by place: the face and, softly, all round it keep the photo's own colours; the haze is half as strong; points of
light only at the sheet's edges.

## The teddy on a tablet

"The teddy still too big, not like PC/Mac"; "the teddy bear on Tablet also looks not HD enough".

- Size: the share of the window's width (or 1.44 of its height in a low one) against 2560 px, so that he is as large beside
  the films as on the owner's PC. iPad Pro 12.9 on its side 149 px (175 before), upright 113 px (177).
- Outlines: `teddy/fine.ts` draws each dot as 4 x 4, its corners filled in from its neighbours (the pixel-art doubling rule, twice),
  in his own colours. No sheet more; his desk is 3.2 MB at the most. A PC is drawn as it was.

## Traffic

"I see a city getting squeezed into the REVACHOL buildings": nothing enters the building. Trams wait at the ends of their line and ride
back; boats turn round before it. Every one keeps its full length (`traffic.ts`, and its test over the whole round).
