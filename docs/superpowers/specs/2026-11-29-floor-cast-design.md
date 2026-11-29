# The floor's cast: design

Owner, 2026-11-29: "WORK section: I want more of those 3D pixel animated elements (think more designs other that our
existing design element from the thumbnail and film list) to be floating around in the Work section in the dark
space, completely with idle animations and moving around and interacting with their surrounding environment".

## What the owner saw and chose

They were shown a film of the working floor, a gallery of the fourteen figures by name, and one picture of three
densities. Their answers (2026-11-30):

- Which families join: all four (fliers, walkers, crawlers, floaters).
- How many at once: "The usual · 18" (of a few 11, the usual 18, a crowd 30).

Calls made on their behalf, said to them with the drafts:

- No figure is ever drawn over a film.
- The cast stands at 80 % brightness and dims with the carpet when a film wakes: the films lead.
- MOTION OFF holds the cast still.
- A phone's WORK page is unchanged: a phone builds no floor.

## The figures

Thirteen new figures and the electric sheep. Each is a real three.js rig built from THE LIST's own kit
(`src/works/list-machines.ts`): the same 3-tone dither shader, the same ink line, the same eleven inks, the 12-step
clock. Only what a colourist, an editor, a camera, sound or light crew or a computer would recognise, made strange.
No gold, no bear, no human figure.

| Name in the code | What it is |
|---|---|
| `sheep` | the electric sheep, as on THE LIST and the link thumbnail |
| `beetle` | a chip that walks, its status light blinking |
| `slatebird` | a crow whose beak is a clapperboard |
| `chartmoth` | a moth whose wings are colour charts; it carries its own lamp |
| `dronefly` | a drone dragonfly: four rotors, a gimbal eye, a REC dot |
| `camheron` | a cine camera wading on tripod legs |
| `ballcrab` | a grading panel that scuttles sideways, three trackballs on its back |
| `scopeturtle` | a turtle whose shell is a waveform monitor |
| `reelsnail` | a snail whose shell is a film reel, trailing film |
| `cutworm` | a caterpillar of timeline clips with a playhead for a head |
| `faderfrog` | a channel strip; its croak runs the meter into the red |
| `lensjelly` | a lens with an iris, cables and film for tentacles |
| `micfish` | an anglerfish whose lure is a boom mic with a record light |
| `saucer` | a projector saucer that beams the NO SIGNAL bars onto the floor |

Every figure has `idle`, four ways of going (`move.sw`, `.se`, `.ne`, `.nw`) and one trick (`act`); the sheep has
`turn` in place of a trick.

## How they reach the floor

The approach chosen: bake the rigs at build time, play them as sprites. The floor is a PixiJS scene; a second WebGL
renderer for live three.js on it was ruled out (two contexts, a second render loop, the weak machines the floor
already has to carry).

- `npm run figures` (`scripts/make-figures.mjs`) opens `scripts/figures/bake.html` in a headless Chrome, shoots every
  clip of every rig in `scripts/figures/rigs/` with THE LIST's shader, cuts each figure to one box (so its frames swap
  in place round one ground point) and writes `public/content/figures/cast.png` (one sheet, an 8-bit PNG: the cast
  uses 34 colours) and `src/lib/cast.json` (where each frame stands).
- `src/works/life.ts` loads the sheet once and shows each figure as one sprite on ONE layer under the panes. The
  layer takes no pointer events.
- Whole pixels: at rest every art pixel is a whole number of the screen's own pixels and every figure stands on a
  whole one; while the zoom moves the figures scale with the floor and settle 140 ms after it stops. An art pixel is
  4 world units: two CSS pixels at a PC's opening.

## How they behave

`src/works/life-plan.ts` is pure and seeded; it works in floor coordinates (u along the panes' long edges, v across),
where every pane is an upright box and the four ways along the floor's grain are the four baked facings.

- **Place.** A figure's picture rises from its ground point, so a pane's box grows toward the eye by the picture's
  height and at the back by a little: outside that box no pixel of the picture lies over the film. Behind a film a
  figure comes right up to the edge. The plan allows for the size a figure is really drawn at (up to a third larger
  than nominal after the whole-pixel snap). An open gap in the carpet is free ground; a held place counts as a film.
- **Wandering.** Journeys of one or two legs between rests. A walker goes along the grain, one axis at a time; a
  floater may also go aslant (never cutting a film's corner). They favour what the visitor can see, clear of the
  page's header and chapter tabs, near the films, apart from one another, and each kind its own piece of the
  furniture (the slab, the lime ring, the arcs, the rails).
- **The pointer.** Within 150 world px a figure answers once, then is quiet for 7 s: it does its trick, then a shy
  one runs, a curious one comes to where the pointer was, a calm one stays. A press on a figure makes it perform at
  once (a touch screen's way in).
- **A film wakes.** The showmen within 1500 px perform; the moth goes toward its light; the whole cast dims with the
  carpet.
- **Each other.** Two that rest side by side may greet each other with their tricks before going on.
- **Speed.** A walker's speed is its rig's stride where the rig's author gave one, so feet do not skate; the frog
  covers ground only while it is in the air.

## What it must never do

- Draw over a film (the layer lies under the panes; the plan keeps the pictures clear; `census()` counts any that
  touch one: 0).
- Take a pointer event, or wake, block or delay a film.
- Run under MOTION OFF (the cast stands on its first frame), or while the floor is paused under THE LIST.
- Depend on a chapter's shape: it reads the panes it is given.

## Where it stands in the page

- A chapter flip: the cast leaves and arrives with the furniture it stands on.
- THE LIST: the floor's ticker stops, and the cast with it.
- A floor built at LITE takes the few (11).
- The sheet is 2048 x 2058 px (234 KB to download, about 17 MB as a texture). It is loaded after the floor is built
  and the floor is whole without it.

## Tests

`tests/life-plan.test.ts`: the floor's coordinates; no picture over a film wherever a figure may stand, and through
three minutes of wandering with the pointer and waking films; the open gap; the cast in view and apart; wandering
and resting; a walker faces the way it goes; shy, curious, press, a film waking; the same seed plays the same way;
every baked figure has its manners and every walker its four ways; the three densities; room for the usual cast.

## Not done, not seen

- Safari and a real tablet (headless Chrome only).
- The sheep, the beetle, the snail and the worm walk at speeds set by eye, not by a measured stride.
- A figure may rest behind a line of the page's own type (the header's hint, a chapter tab): the plan prefers the
  clear part of the view but does not forbid the rest.
