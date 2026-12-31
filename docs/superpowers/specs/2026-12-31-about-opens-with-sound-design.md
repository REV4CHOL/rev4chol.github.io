# ABOUT opens with its sound

Owner, 2026-12-31: "the moment our About page spring up, i want SFX playing immediately".

## What stood in the way

Measured on the live site, coming from WORK: the first sound came 871 ms after the loading screen had gone, and the
scene was at its own loudness about three seconds after it. Three causes:

1. No sound file was asked for before the film stood, and then they came one after another.
2. Timers: 300 ms, an idle moment, and up to 66 ms to the next look.
3. Three fade-ins on top of each other: the film's rise, each bed's own, each place's own.

And a click made during the loading screen was lost, because nothing listened yet.

## What it does now

- **Under the loading screen**: the sounds the film opens with (`opensWith`: every bed heard at the stop it opens at,
  and the wheels) are fetched, four at a time, unpacked, and laid out on the desk. They are asked for once the film's own
  pictures have come, never beside them: on a line of 2 Mbit/s the two together held the film up until it was given up. The loading screen waits for them the way it
  waits for the pictures, never longer than its own limit of 10 seconds.
- **At the film's first picture** (`lift`): heard at once. After a silence every level, place and cut-off stands where it
  belongs, and the film's own rise (0.3 s) is the only fade.
- **The rest of the files** come after that, one at a time, as before.
- **A press during the loading screen counts** (`sound.listen()`): click, tap or key.
- A weak machine still gets the plain mix: `quality.expects()` says the level the page will open at before the page has
  started its own measuring.
- Save-Data, SFX off, a hidden tab, a missing file, a film that cannot open: nothing is waited for.

## What no code can do

A browser lets a page be heard only after the visitor has touched it. Chrome and Edge carry a click over from WORK or
CONTACT to ABOUT. A page opened by its address or reloaded has had no touch, and stays silent until the first one.
Safari may ask for one on every arrival (not proven here).

## Checked by

`tests/about-film-sound-opens.test.ts`, the desk's first look in `tests/about-film-sound-space.test.ts`, and
`opensound.mjs` in the harness, under the browser's real autoplay rule: from WORK, from CONTACT, a tap during loading, a
line of 5 Mbit/s, a processor four times slower, an iPad and an iPhone profile.
