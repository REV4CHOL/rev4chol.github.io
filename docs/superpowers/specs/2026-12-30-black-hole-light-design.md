# The black hole is the light of it all

Owner, 2026-12-30:

- "I want this whole area has revamped cinematic lighting and shader. The central light came from our black hole, illuminate everything around it"
- "i want this half of the clouds under the panes here to be of a darker, dimmer colours. One reason is to not take away the panes' spotlight. Make sure the transition to the brighter clouds are seamless with gradient"
- "since the cinema light has been chosen, I want the meadow land and lake to also have this kind of lighting. Of course the light still comes from the black hole, affecting the meadow land"
- "Also scale down the size of the train and track. So it would not overpower the god's monumental size."

## What they picked (stills of the real page)

- The light: **B: Cinema** (of four). His crown, his shoulders and his arm catch it, the faces he turns to us stay in shade.
- What moves: **the beams breathe, the disc turns, the city passes through the light.**
- The meadow and the lake: **B: Cinema** (of dusk, cinema, deep night).
- The city and its track: **40 %** of what they were (of 70, 55 and 40).

## One light, in two places

A true light behind him would leave every face we see in the dark, so it is brought up and forward: 170 dots up, 130 towards us.

- **Baked** (costs the page nothing): `scripts/overseer/holelight.py` lights him, the track and its stones dot by dot, with shadows and burning edges. `bake.py` leaves his depth in `god-depth.npz`, so that he lays his shadow on the track (`npm run overseer`, then `npm run overseer:deep`; the second refuses the depth of another god). `scripts/meadow/lit.mjs` does the same to the meadow's two sheets: rims, long shadows to the lower left, a road of light on the lake, lamps, panes and the fire left burning.
- **On the page**: `src/works/overseer/light.ts` for what moves through it, the clouds and the city: `comes()` how much of it reaches a place, `towards()` the way to it. A test ties its place to the baker's.
- **In the air**: `scripts/overseer/shafts.py`, beams with shadows in them, cut out over the hole; they swell and thin once in nine seconds, stand still at their middle with MOTION OFF and are not there at LITE.
- **On the films' wall: none.** The clouds under it are dark, and melt into the lit ones.

## The disc turns

- Once round in 160 seconds, at FULL alone; BALANCED, LITE, a phone and MOTION OFF keep the still one and fetch nothing of it.
- The light moves first and its tones and dots are made of it after (`src/works/overseer/disc.ts`), so it stays pixel art; at the start of its turn it is the still one, dot for dot, and a card that reckons otherwise keeps the still one.
- Its numbers (`disc.bin`, 181 KB) come from `npm run overseer:disc`, about two minutes; run it after any change to `hole.py`.

## The city at 40 %

- One number: `SIZE` in `scripts/overseer/track.py`. The line is baked at it. The city is drawn at its first size and made smaller by its baker, a texel a dot again: a window that fills a third of a dot lights it, else the stuff there is most of; what is thinner than a dot goes. So it does not shimmer, as a scaled one does.
- The sign is drawn for the size it is seen at: ten dots high, strokes two dots wide.
- It goes **50 dots a second**, once round in 67 seconds (owner, the same day: "The train need to go x2.5 faster"; it was 20 in that morning's version of this size). It is drawn 50 times a second at FULL, 25 at BALANCED, 10 at LITE: steps of one, two and five dots, each as long as the last (`stepAt()`): it is drawn at its steps and stands where the step is, not where the clock is.
- It is drawn into a picture of its own size, not of the ring's.

## The train, the critters and the floor's marks (the same day, later)

Owner: "the train should also have our cinema lighting effect too, as well as the critters and our bear around the panes"; of the arrows, the rings, the arcs, the checkerboard, the crosses, the ticks and the grid: "These elements should also get the cinematic lighting treatment". Shown stills of three strengths each beside the page as it was, they picked:

- The train: **B: Cinema**. The critters and the marks: **C: Deep**. The bear: **"Ok i change my mind. Keep current lighting on the bear"**: nothing of his was touched.

How:

- **The train** (`CITYLIGHT`, `onCity()` in `overseer/light.ts`, `overseer/city.ts`): it was lit since that morning and did not read as lit, because he stands between it and the hole where it is nearest. In front of him it now gets most of that light back; its roofs and right edges burn the length of it; its upper floors turn to the hole's colour, its streets stay dark, its windows keep their gold.
- **The critters** (`scripts/figures/light.mjs`): the light is painted into their sheet, so it costs the page nothing. The sheet as photographed stays in `scripts/figures/cast.png` (the meadow's sheep and the teddy's toys are cut from that one). No outline changes: presses, hitboxes and hands read it. How bright each stands goes by where it walks (`castLight`): three quarters by the meadow, about half at the far left.
- **The marks** (`works/fields.ts`, `works/debris.ts`): flat shapes became plates a few px thick, with a lit side, a dark side and a burning edge; the arrows are folded along their middle. Colour in the shapes, reckoned once. The grid is drawn in a few steps of strength, its faintest a little above what it was before. Pixi mirrors a gradient that runs down one axis and up the other: these run straight down one.
- `floorLight()` is the one answer to how much light comes to a place of the floor; all of them ask it.

## Rules that hold

Nothing is seen through the hole. The god holds still. Violet is his alone: the line is graphite, its lamps lime. The phone fetches none of it.
