# From ABOUT's film into CONTACT: glitch, datamosh, gaussian splats, pixels

The owner, 2026-12-31: "The transition from ABOUT TO Contact should be more of a combination between glitching, datamosh,
gaussian splat and pixelated." And for its sound: "have more of a build-up way before, like just after pressing initiate contact".
Of three mixtures shown as stills they chose A, all four in balance.

## The clock (picture and sound both keep it; s from the press)

| s | seen |
|---|---|
| 0 to 2.4 | over the roofs, slowly faster. From 0.5 on the film's own picture is disturbed: a row slips, red and blue part, a patch falls to coarse pixels, blocks stay behind. One at a time first, closer and closer together |
| 2.4 to 4.2 | the pull. From 2.9 the disc's light streams past |
| 4.2 | through the ring (`FLIGHT`) |
| 4.2 to 5.2 | the fall (`FALL`); from 4.8 only the hole's walls of light. No break in the two steps from 4.33 to 4.42: a held breath |
| B = 5.2, at most 1.2 later | the break-through, 2.6 s |

| B + s | |
|---|---|
| 0 to 0.7 | the last picture tears in rows and is dragged in blocks round the hole (a picture fed back into itself) |
| 0.45 to 1.7 | it comes apart into splats: soft ellipses, blended over one another by depth, that dive into the hole, swirl and come out past the lens |
| 1.2 to 2.4 | they land as squares of the new page (64 px at 1080), that split into 32, 16 and 8 and then clear, so that the page itself shows |
| 2.2 | CONTACT can be read |
| 2.6 | nothing is left on the glass |

## Files

- `breaks.ts`: the build-up, pure, and the few lines of GLSL it needs; `shaders.ts` gives them to the film's last pass (a program of its own, `finalTorn`) and to the walls.
- `mosh-plan.ts`: the break-through's plan, pure. `mosh-shaders.ts`, `mosh-draw.ts`: its drawing. `mosh.ts`: its glass, its clock, and the fade where there is no WebGL 2.
- `handover.ts` prepares it (programs, plan) as the camera comes to the last stop, the plan a step at a time so that the film is not held; only the two pictures are left for the hand-over.

## Rules

- Under the splats something whole always lies: the old picture, a square of the new page, or the page at rest. There is no hole to fall through, however few splats there are.
- The splats are put in order by depth at every picture, on the page's thread (a count, not a comparison: about half a ms for 22 000).
- Splats by tier: 6 000, 12 000, 22 000; the glass at most 1.2, 2.4 and 4.2 million px.
- Nothing flashes: a break moves the picture, it never lights it, and none covers a quarter of it. The limit is three flashes a second over a quarter of the picture.
  Measured at twelve moments of the lap: 23.6 % of it at the worst, 1.4 s after the press, and that is the camera's own turn past the city (23.5 % without a break; the
  shorter flight before this one had 28.4 %); the break-through 10 % at most. All of it at 1280 x 720. The room left is small: measure again after any change to the flight's first two seconds.
- MOTION OFF has no flight: the link is a plain link.

## The two mixtures not chosen

| | A (built) | B, the splats lead | C, pixels and tearing lead |
|---|---|---|---|
| drag, tearing | 1, 1 | 0.45, 0.5 | 1.5, 1.9 |
| share of the splats, size, stretch | 1, 1, 1 | 1, 1.35, 1.5 | 0.5, 0.8, 0.8 |
| turns, depth, close by the lens | 0.85, 3.4, 5 % | 1.35, 5, 9 % | 0.6, 2.6, 3 % |
| flying as squares | 16 % | 3 % | 50 % |
| coarse square, px at 1080 | 64 | 32 | 96 |
| time from coarse to clear, last clusters by | 1, 1.72 s | 0.75, 1.85 s | 1.4, 1.5 s |
