# The teddy: petting, his home area, the cardboard box (2026-12-29)

The owner, in three messages:

- "make a feature where each time user touch the bear, they can pet the bear and it will react in cute ways, before playing the acompanying animation whenever user click on it. Eventually Phone will have this feature too, but wait for my signal first"
- "Dont let the bear go too far from the center. Keep him around in a prefix vicinity. Also give the bear a teleportation animation and features, in a playful, cute way to go around all sides"
- "before the bear teleport, I want him to have a cardboard box over his head and his body [...] before teleporting"

Picked from moving drafts: both ways of vanishing, by turns; the home area "B: Round the whole wall"; all four reactions.
PC and tablet only. The phone's WORK has no teddy, and waits for the owner's word.

## Petting

- A hand that moves over him pets him: the mouse with or without its button, a finger or a pen on a tablet. A hand that only
  crosses him, or lies still, does not.
- Head: he leans into the hand, eyes closed, small hearts. Kept up for 5 seconds he takes the hand in both paws, 8 seconds
  later he melts asleep under it, and wakes with a start and a yawn when it leaves.
- Tummy: he rolls over laughing and kicking for as long as it goes on.
- Nose: a hand that stays on it, not one that strokes his whole face. He blinks, sneezes, laughs; not again for 8 seconds.
- A click or a tap: a quick cuddle (the boop on his nose), then his trick (wave, peek-a-boo, roll).
- A press that begins on him is his: the wall stays where it is. A second finger makes it a pinch, as everywhere.
- On a PC the cursor over him is a small hand.
- He stops for a hand whenever he rests, walks or idles, in a mischief too, unless he holds something (a film, a robot, the
  lights' cord), hides behind a film, or is in the middle of a leap or a fall.

## Home

- He keeps to a band round the wall of films: as near as his picture allows, and 160 dots of floor beyond that. Every place
  he walks to, sits at, leaps to or lands at lies in it.
- The lime ring and the water's edge count only where they lie in it.

## The box

- He looks left and right, takes a cardboard box from behind his back, pulls it over himself, looks out through the hand
  hole (his own eyes, level), tiptoes, sits down. Then, by turns: a soft cloud, or the box lifts by itself and nobody is in it.
- It lands on another side of the wall, he looks out, throws it over his shoulder and is glad.
- Of the sides where the visitor can see him and no robot stands he takes the one he has been away from longest, at the
  place where the box hides the fewest of the page's words.
- About once a minute; at once when the visitor has moved on and he is out of sight. It is one of the nine openings.
- Touched while he hides in it, the box jumps with an exclamation mark, and he is off.
- All in his own drawing (`scripts/teddy/box.py`, `pets.py`); no name, mark or sound of any game.

## Kept

One size (188 px; 330 since 2026-12-30: `2026-12-30-teddy-bigger-roster-design.md`), under every film, solid to the robots, no side view, arms joined, eyes level. MOTION OFF: he sits, no petting.

## Tests

`tests/teddy-pets.test.ts`: petting (strokes, crossings, regions, the long pet, the click), home (an hour on every floor), the
box (nothing of him shows while he changes place; all four sides; robots; the found box). The picture tests of
`tests/teddy.test.ts` read the new sheets too. Pages: `teddy/pets.mjs` in the harness on a PC and a tablet, with the pinch.
