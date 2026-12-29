# The deep round the overseer

The owner, 2026-12-29: "I want the area portion around the god to have more cinematic effects, like depth of fields, and etc.
to really emphasise the total immersive monumental scale and the depth of this god sitting against the deepest depths of the
universe surrounding our work section".

Four looks were drafted on the real page and shown moving. Picked: **D, all in one; around him only; the focus pull on hover,
a comet now and then, the focus comes to him.**

## What stands there, from the farthest

| | follows the floor by | |
|---|---|---|
| stars | .05 to .22 | whole px, over the whole floor, faint far from him |
| a comet | .44, with the black hole | one fixed line through the sky behind the hole, from past the right edge to past the left; once a minute or so, 30 s for the whole way, some 4 to 9 s of it through a window. The camera goes by it, it never hangs in the window (owner: "the comet should not move with the camera, but rather stay fixed to its movement and trajectory in the background") |
| haze, small lights out of focus | .14 to .34 | on his side of the floor only |
| the black hole | .44 | behind his head, as large as he is; light traced round it (`scripts/overseer/hole.py`), drawn in his dots and ten flat tones (owner: "I want the black hole to be pixelated"), and nothing seen through it |
| a bank of clouds | .46 | in dots |
| **he** | .50 | as he was approved: not a dot of him changes |
| the dark under the clouds, the clouds at his lap, tiny ships | .55 to .56 | in dots; the ships say how large he is, and under the clouds he goes down into the dark |
| blocks out of focus | .70 to .76 | nearer than he is |

- Depth is what follows how far. A near thing also grows more than a far one when the visitor zooms.
- What is in his plane is drawn in his dots, and so is the black hole; what is nearer or farther is out of focus. The blur is baked (a small picture
  drawn large), so it costs a sprite.
- THE FOCUS is the one live filter (`BlurFilter` over him and the deep together): a film that is awake takes it (9 px), and as
  WORK opens it rests on the films and he is a little soft (2 px), sharp by the time the house is in the middle. FULL only.
  The stars and the comet are out of it (a blurred point is nothing); they dim while a film is awake.
- His own wide light gives way to the black hole's (28 % of it stays), or the air round him would be one flat violet.

## Rules it keeps

- All of it is under the dark plate and the films, under the lake, the cast and the teddy, and under the shade behind the
  page's words. No haze over the rest of the floor: the void is the ground (works/fields.ts).
- It comes, dims and leaves with him; with the lights out it stays, as he does. Without its pictures he is as before.
- MOTION OFF: nothing drifts, turns, twinkles or crosses. The phone fetches none of it. BALANCED (tablets): fewer stars and
  lights, no live blur. LITE: the black hole, the clouds and a few still stars.
- Two pictures, under 200 KB together. No grain, no scan lines.
