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
- It goes 20 dots a second (30 before): slow, as something large is.
- It is drawn into a picture of its own size, not of the ring's.

## Rules that hold

Nothing is seen through the hole. The god holds still. Violet is his alone: the line is graphite, its lamps lime. The phone fetches none of it.
