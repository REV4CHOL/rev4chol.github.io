# ABOUT's film: the teddy plays at the base of the god's antenna

The owner, 2026-12-31: "I want my Teddy to be 2.5D, playing on GOD's atenna", then "the bear is moving and playing at the BASE of the
antenna, and GOD's metal head. Bear never play on the other head". Of three sizes shown as stills they chose A, the small one.
The same afternoon, on a picture of him hugging the mast: "bruh I see in the picture my bear is clipping thru the damn antenna. FIX / please dont let my
bear no-clip pls".

## What it is

- His own pictures from WORK, frame for frame, and six acts for this roof alone (`scripts/teddy/roof.py`); `scripts/teddy/film.py` packs them all. One sheet of
  colour numbers, 1024 x 2047, 430 KB, and 53 colours; what is said of it (`teddy-sheet.json`) is 17 KB packed.
- He sits 26 dots tall (`TALL`), about a third of the mast: 32 to 80 px in a window 900 px high.
- A flat figure in the 3D scene: upright on the roof of the metal head, turned to the lens by his feet. The mast can stand before him as
  he walks behind it. The head's sway carries him.

## His round

One lap of the train (66 s), three of them by turns (`teddy-plan.ts`). No act twice in a row. The round is tied to the lap because most cameras see the roof
from below and its edge hides whoever stands far back on it: he is at the edge the train sees.

1. Catches a spark of the god as the film opens and lets it go; hops as an astronaut before the mast; ...
2. Toasts a bit of cloud at the hole; listens to the mast in his headphones; ...
3. Flies his kite; hugs his little cube at the mast's foot, walks behind it and naps on its other side; ...

## Dealt anew for every lap (late the same afternoon)

"About page: Randomise the bear's animation". The three fixed laps above are gone: what he does in a lap is dealt (`openLaps` in `teddy-plan.ts`), by a number the page rolls once a visit.

- Fixed is only WHERE HE HAS TO BE WHEN, or he would play where nobody sees him: at the front edge as the film opens, before the mast as the lens comes by, over it as the lens passes, at the back edge
  before the lens is round and across it after, home while the black head hides him. In each of these times he plays acts drawn by the die until the time is up, and he runs or toddles between them. Out by the
  mast or at its foot is drawn too.
- An act is dealt only where it reaches less far than the mast is (`REACHES`, `may`), so no act of his can go into it, whatever is dealt.
- No act twice in a lap. Of the six for this roof a lap has three to choose from and the next lap the other three; it begins with one of them and ends with none, so no act comes twice running.
- 4,000 laps dealt: 3,269 different ones; 0.02 ms a lap, 0.7 at the worst, once in 66 s. Nothing more on the card, no picture more.
- The checks (`film-grade=` in the address) always look at the same visit (`STEADY`).
- Ways weighed: the three laps in a random order (still three laps), acts at any time in any place (the mast, the lens).

## The six acts for this roof (the same afternoon)

"give the bear some 3 special cute animations inside About page"; of six shown as stills they ticked all six. What he plays with is of this world: the god's
metal and eyes, the black hole, the clouds, the mast.

- Each frame is up to three cards, from behind to the front (what is behind him, he, what he holds, his arms), each painted a hair (`HAIR`) before the last.
- Six whole acts would need three sheets. So `film.py` takes every frame apart into its separate shapes and keeps each look once: he is the same in many frames while
  a small thing moves. Shapes more than 5 dots apart never share a px, so the acts from WORK are
  painted from the same dots as before (a look's new place on the sheet moves a few px at his edges by a rounding). Long thin things (a string, a ring) are cut into
  shorter ones that overlap by 3 dots. He himself is never cut. The kite holds each picture for two frames; he does not.
- The black line burns in the hole's light only where it stands against the air: where an arm lies over his tummy it is another number of the same black.
- A px is his where he has half of it; of his things a fifth will do (`uLeast`), or the kite's string would break up at his size.
- They are wide, up to a whole one of him to a side: he does them at the edge, or at `OUT1` and `OUT2` by the mast with 25 dots of room and more.

## He never goes into the mast

- What was wrong: a flat picture that turns to the lens needs half its width free on every side, and he hugged the mast, played peek-a-boo at it and
  napped against it from closer than that, so it stood through his tummy.
- `clear(at)` is the room between his feet and the mast's nearest side. The test asks for more than half his picture's width, hearts and "z z" and all,
  at every picture of all laps, on every way, and with MOTION OFF. A second test asks the same of the black head and the cubes that float about him.
- He cannot put his arms round the mast: they are too short, and nothing thinner stands on the roof. He hugs a little cube (`HELD`), painted
  between his tummy and his paws. His three layers are pushed towards the lens by less than there is between him and the mast (`HUGS`).
- In an act the mast stands beside him, not straight behind his head, where it seemed to grow out of him. He only runs across that line. (That is why the film
  opens on him at `l` 26 of the front edge, and why the kite and the wave of the back edge are done at `LEADS`, before he runs on to `TRAILS`.)

Best seen in scenes 1, 6, 9 and 10. In scene 10 the board covers him for a moment at about 62 s on a PC.

## Rules

- On the metal head's roof, round the mast, never on the other head: `tests/about-film-teddy.test.ts` holds him there at every moment.
- He keeps his own colours; of the hole's light only a line burns along his outline. No side angle, short arms, arms joined.
- MOTION OFF: he sits and waves, one still place a scene.
- The sheet missing, or its programs: the film goes on without him.
- The sheet is RGB, each number in the middle of its four values: a browser that turns a picture into its own colours moves a value by one or
  two, and he would lose his outline. Raise `?v=` in `teddy.ts` when it is made again.
- His arrival holds the card for a moment, under the loading screen: that is no measure of the machine (`stage.ts`).

Cost: at most twelve small draws a picture, 2 MB on the card.
