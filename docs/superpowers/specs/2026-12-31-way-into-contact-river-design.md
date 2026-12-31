# The way into CONTACT is one river of sound

The owner, 2026-12-31, of the sound from ABOUT's film into CONTACT: "Dont make it hurt my ear. Also I want the SFX constant. Also I prefer if the SFX at
the end has more reverb, and a more gradual end rather than abrupt cut".

## What was wrong, measured on the site's own mix

| | before | now |
|---|---|---|
| loudest 0.1 s, from the press to CONTACT | -11.9 LUFS | -21.8 (-20.0 when the scene itself is loud) |
| 2 to 5.5 kHz, where an ear is touchiest, at its loudest | -23 dB | -34 |
| from the loudest to the quietest between 1 s and CONTACT standing | 48 dB | 2 |
| the greatest fall in 0.2 s | 45 dB (a cut to a vacuum behind the ring) | 1.9 |
| the greatest rise in 0.2 s | 27 dB | 1.3 to 3.1 (at the press) |
| the sound is over, after CONTACT stands | 2.4 s | about 10 s |

It had been turned down once already (the same day) and still hurt: three swells with holes between them, a burst at the ring, a cut, and a landing that hit
12 dB over what went before it. So this is not a level: it is another sound.

## The design

ONE RIVER of wind and water from the press to the end. It never swells and never drops; what moves in it moves in colour (it opens towards the ring) and in
place (it turns round the listener, faster and faster).

- `press`: a small warm switch and a soft major note. No thud: a low thud with the wind behind it reads as an explosion.
- `fly`: comes up as the world goes down (`ledBy` in sound-mix.ts), so that the two together stand still. The train and the gale sink in it on a tape that is held
  back. The digital part stays, inside it: short pieces of the river itself, held and said again from side to side, with bits of data that have a note. From 5.4 s
  on it goes round (`loop`), because nobody knows when CONTACT is ready (5.2 s after the press at the earliest): the old file simply ran out.
- `mosh`: the same river. The two hand over by curves that belong together (`OVER_TO` in sound-desk.ts, `TAPE` in the recipe): the sum stands still. Pieces that
  hang, grains that go round, a patter, a warmth as CONTACT stands. Then everything near goes and what it woke stays: a great open space of eight seconds, bright, with
  nothing under 260 Hz in it, that fades for ten. The space is in the file, so weak machines and phones have it too.

The level is the scenes' own: -23.5 LUFS in the mix (the train shot, the owner's measure, plays at -26, the last scene at -19 to -26.5). At -22 the press stepped 4 dB
over a quiet moment of the scene: tried, and taken back. Measured with the press at a quiet and at a loud moment, with CONTACT four seconds late, and on a weak machine's desk. The note is A major, no longer bare fifths.

## The long fade has soft ways out

SFX off, a hidden tab and a way on from CONTACT end it within a third of a second; by a link under the wipe, not when the page is already going (`isLeaving`).
The browser's Back takes the page away at once, and the fade with it. As the fade begins everything else of the film's sound is let go: what fades is all that is held.

## Held by

`tests/about-way-in-sound.test.ts` reads the three files themselves (it fails on the old ones in all four of its parts); `about-film-sound-space.test.ts` the hand-over, five
seconds late; `about-film-sound-opens.test.ts` the ways out.
