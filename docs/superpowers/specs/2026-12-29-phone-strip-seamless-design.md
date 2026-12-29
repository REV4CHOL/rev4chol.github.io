# WORK on a phone: the films touch (2026-12-29)

Owner: "Work section on phone: REmove the strips on both left and right. And also remove the bluish border between films. I want the border to be seamlessly connected together instead"

Shown two joins on the real page (A: the pictures touch, B: each film dissolves into the next), they chose "A: Clean cut".

- The sprockets down the left and the scrub rail down the right are gone, with their code. A finger still drags and throws the strip; LIST is the way to jump to a film.
- The blue hairline is gone. Each pane runs one pixel under the next and each picture two pixels past its pane, so no dark line shows while the strip rolls, on a screen of an odd height, or from a film whose own last row is black.
- The dark behind the words fades out again at the pane's foot, so the picture itself meets the next one. The foot of the screen keeps its own dark.
- The words stand on the tabs' own left edge (18 px); they stood 34 px in to clear the sprockets.
- Tests: `tests/phone-round.test.ts` (built nor styled, no line, no overflow), `phone/phone-check.mjs` in the harness.

# No AI film on COLORIST (the same day)

Owner: "all the AI Films must not be in Colorist, despite I wrote Colorist in the description. This is my directive"

- One rule, `channelsOf` in `src/lib/roles.ts`: a film whose `category` is `machine` never stands on COLORIST, whatever its role line says. It keeps EDITOR, and its credit still reads Colorist on its pane and page.
- COLORIST holds 15 films (20 before), EDITOR 12, AI 8. `walls/human.mp4` holds the films of COLORIST and EDITOR.
