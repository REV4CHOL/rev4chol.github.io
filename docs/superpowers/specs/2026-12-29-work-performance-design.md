# WORK on tablet and PC: the same picture for less work

Owner, 2026-12-29: "Work section (tablet and PC): Now please optimise overall performance, prevent memory leak, and other
stuff etc. especially for older devices or low-end devices." Of three depths they took "Same look, deeper fix", and allowed
the quality level to be corrected ("Yes, ignore loading freezes"). Then: "never leave any things behind from now on": every
finding below is fixed or shown false in this round.

## The rule

THE ART DOES NOT CHANGE. Nothing is simplified, dimmed, softened or left out, on any device. The god, his deep, the cast,
the teddy, the meadow, the films and the page's words stand as they stood, dot for dot. The one thing a careful eye could
name: a weak device draws 30 pictures a second while nothing is touched.

## What was measured (build c2371a3; this PC, and this PC slowed to act as weaker devices)

- MEMORY: no floor stays alive after nine tab changes, four rounds of hovering, six openings of THE LIST, four films and
  Back, or a long rest. A tab change leaves some KB: Pixi's text-measurement cache (1000 entries) keyed by each text's own
  style. What is held for nothing: the blur's full-size buffers (three of 4096 x 2048 beside the three it uses, 96 MB) on a
  2560 px screen; full-window buffers of the flip and hover effects.
- THE PAGE'S OWN THREAD, simulated old laptop: 48 to 59 % busy at rest; 30 to 36 % without two things nobody sees: the
  slicing animation of the chapter ident, which runs while the ident is hidden, and the foot readouts, which lay the page
  out again 34 times a second.
- A TAB CHANGE builds a new graphics context, compiles every shader and uploads every sheet again: frames up to 217 ms on
  this PC, 417 on a mid laptop, 850 to 917 on the slowed old laptop and tablet.
- THE QUALITY LEVEL takes those frames for a slow machine: this strong PC goes FULL to BALANCED after its first tab change
  (twice of two), a mid laptop and an iPad-sized screen BALANCED to LITE.

## What changes

1. ONE ENGINE FOR THE PAGE. The Pixi application, its canvas, its camera and the small scenes drawn off screen (the
   meadow's, the teddy's) are made once and kept; a tab change swaps what stands in them. (Pixi keeps the batch buffers of
   every scene it has drawn for as long as the renderer lives, so a scene that is drawn is never thrown away and remade.)
2. A BUILD IN SLICES. Posters are dithered and handed to the card a few a frame; the floor's parts are built with a frame
   between them. On a computer the other tabs' posters are made ready while the page rests.
3. THE CAST'S PLACES are worked out with the same draws and the same result, without measuring every pair again.
4. BUFFERS ARE GIVEN BACK the moment an effect ends: the blur's other size, the flip's, the hover's, under THE LIST, and on
   the way to a film, where the sheets and posters are let go too and come back from memory on Back.
5. A LOST GRAPHICS CONTEXT is waited for, then the floor is built anew on a fresh engine; failing that, THE LIST.
   A floor whose building fails half-way leaves nothing behind.
6. NOTHING IS DRAWN UNDER SOMETHING THAT HIDES IT: a poster under its own playing film while the wall is at full light; the
   god when the films fill the window.
7. NOTHING IS DONE TWICE FOR THE SAME PICTURE: stars, cast and teddy are placed again only when they or the view moved; the
   ident's slicing runs only while the ident shows; the readouts write only what changed, inside boxes of their own.
8. A WEAK DEVICE AT REST draws 30 a second; the first touch, drag, wheel, hover or flight brings its full rate back.
9. THE QUALITY LEVEL: a floor's build, and four seconds after it, say nothing about the machine; a resting floor cannot
   prove that a machine could do more; integrated graphics under names the site did not know open as the known ones do.
   (Pixi's 60 a second dropped one frame in forty on a 60 Hz screen: it is given 63.)
10. THE LIST: the city's unchanging windows, stars and signs are drawn when they change; the flatbed's film is written into
    one geometry; thumbnails load as the reader comes near them.
11. SMALL THINGS KEPT FOR NOTHING are let go: the loading screen's figures, a dead floor's handles, filters, listeners.

## What stays as it is, and why

- Smoothed edges, the haze, LITE's resolution and the hover's grey: each would be seen.
- The blur's passes: 0.13 ms on this PC's card, and the god's softness is approved as it is.
- A mask that keeps the god from being drawn under the films' plate: measured, it cost more than it saved.
- The sheets stay decoded in memory: they are what lets a card forget them and get them back without the network.

## Proof

Against c2371a3, with the same tools, one browser at a time where time is read: the thread's share at rest; the longest
frame of a tab change; the level's path over a load and four tab changes; pictures and buffers held; nine tab changes, six
lists, four films and Back; and the picture itself, both builds with motion off and chance fixed, compared px by px on every
tab. Safari, a real tablet and an old graphics chip cannot be run here.
