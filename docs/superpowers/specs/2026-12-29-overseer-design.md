# The overseer: the giant god beyond the house (2026-12-29)

**The owner's words.** "an impossible giant pixelated blocky", "half robot- half something else that is incomprehensible to our universe god, sitting while floating", "looking down on the panes and everything we've built", "ethereal, mysterious", "even when the bear turn off light, he remains visibly bright", "many eyes". On the drafts: a whole body in a seated posture, isometric, no tendrils, no overflow of detail; "Just literally take the whole body and the aura stuff of A, then fuse into a redesign of our current god"; then "Even bigger, Stronger aura". His eyes: "Follow your cursor", "Look at the film you hover". His place: "more to the far right, like away from the panes … imagine his head on the right of the house by the lake, by some distance, from our viewpoint".

## What he is
- One sheet baked by `npm run overseer` (`scripts/overseer/`): 29 parts that float on their own, 19 eyes, a ring of 24 blocks that turns behind his head, and his light in dotted steps. A dot is 6 world px on COLORIST; on a smaller wall he is smaller with it.
- An eye is its white under a hole in its part and an iris that slides between the two, so a look costs a move of a small picture and no mask.

## Where he sits (`src/works/overseer/plan.ts`)
- Behind the lake's far side, right of the house: when the house is in the middle of the window, his head stands to its right with air between them. As the page opens he is off the films: only his shoulder, with an eye, watches from the corner.
- He is far away: he moves half as far as the floor. The floor may be dragged further right than before, until all of his head and his machine shoulder stand in the window.
- The lake and he count as places to rest: the floor no longer glides back to the films from there (`stray.ts` still brings a visitor back from empty floor).

## How he behaves (`view.ts`)
- Parts drift up and down by up to four dots, each at its own pace. MOTION OFF: he is still, and looks at the house.
- His eyes turn to the film that is awake; else to the pointer (a tablet: the last touch) for six seconds after it last moved; else to the house.
- The bear's lights-out leaves him as bright as he is, and his light swells. A film awake dims him with the floor.
- He comes out of the dark in about a second when his sheet is in; at a tab's flip he goes back into it. No sheet: the floor is as it was.

## What had to change round him
- The ground dims by colour, not by see-through: else he would shine through the house, the cast and the bear.
- A dark plate lies under the films, as large as the wall: he never shows through their seams or through a film that stands back.
- A shade that keeps to the window lies over him under the page's words, top and foot, as deep as the words really reach.
- PC and tablet: the phone's WORK has no floor.
