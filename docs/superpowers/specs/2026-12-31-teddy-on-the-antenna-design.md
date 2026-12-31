# ABOUT's film: the teddy plays at the base of the god's antenna

The owner, 2026-12-31: "I want my Teddy to be 2.5D, playing on GOD's atenna", then "the bear is moving and playing at the BASE of the
antenna, and GOD's metal head. Bear never play on the other head". Of three sizes shown as stills they chose A, the small one.
The same afternoon, on a picture of him hugging the mast: "bruh I see in the picture my bear is clipping thru the damn antenna. FIX / please dont let my
bear no-clip pls".

## What it is

- His own pictures from WORK, frame for frame (`scripts/teddy/film.py` packs them): nothing of him is drawn anew. One sheet of colour
  numbers, 190 KB, and 39 colours.
- He sits 26 dots tall (`TALL`), about a third of the mast: 32 to 80 px in a window 900 px high.
- A flat figure in the 3D scene: upright on the roof of the metal head, turned to the lens by his feet. The mast can stand before him as
  he walks behind it. The head's sway carries him.

## His round

One lap of the train (66 s), and another for the next lap (`teddy-plan.ts`): bats at a little cube, giggles, waves, runs to the mast, peek-a-boo beside
it, walks behind it and out on its other side, hugs his little cube there, naps, rolls. No act twice in a row. The round is tied to the lap
because most cameras see the roof from below and its edge hides whoever stands far back on it: he is at the edge the train sees.

## He never goes into the mast

- What was wrong: a flat picture that turns to the lens needs half its width free on every side, and he hugged the mast, played peek-a-boo at it and
  napped against it from closer than that, so it stood through his tummy.
- `clear(at)` is the room between his feet and the mast's nearest side. The test asks for more than half his picture's width, hearts and "z z" and all,
  at every picture of both laps, on every way, and with MOTION OFF.
- He cannot put his arms round the mast: they are too short, and nothing thinner stands on the roof. He hugs a little cube (`HELD`), painted
  between his tummy and his paws. His three layers are pushed towards the lens by less than there is between him and the mast (`HUGS`).
- In an act the mast stands beside him, not straight behind his head, where it seemed to grow out of him. He only runs across that line.

Best seen in scenes 1, 6, 9 and 10. In scene 10 the board covers him for a moment at about 62 s on a PC.

## Rules

- On the metal head's roof, round the mast, never on the other head: `tests/about-film-teddy.test.ts` holds him there at every moment.
- He keeps his own colours; of the hole's light only a line burns along his outline. No side angle, short arms, arms joined.
- MOTION OFF: he sits and waves, one still place a scene.
- The sheet missing, or its programs: the film goes on without him.
- The sheet is RGB, each number in the middle of its four values: a browser that turns a picture into its own colours moves a value by one or
  two, and he would lose his outline. Raise `?v=` in `teddy.ts` when it is made again.
- His arrival holds the card for a moment, under the loading screen: that is no measure of the machine (`stage.ts`).

Cost: at most 0.2 ms a picture on built-in graphics, 1.4 MB on the card.
