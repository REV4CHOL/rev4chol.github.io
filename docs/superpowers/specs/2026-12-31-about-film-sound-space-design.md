# ABOUT's film: its sound has places (2026-12-31, midday)

The owner's words: "The SFX need to pay attention to the energy pulsing of the GOD too, with sci-fi energy pulsing sounds"; "if its on my
left side and from a distance, then it should be appopriately designed. When I get closer, then the SFX get louder, like real environmental
sound"; "evoke the scale of GOD, like every of his movements sent rumbling sounds"; "when the texts fly in at scene 9, I want SFX design for
them. Its entrance, the energy pulsing, electrictiy lighting"; "The black hole also need soun design"; and for the way into CONTACT "more of
a build-up way before, like just after pressing initiate contact".

Nobody could listen where this was made: every number below was measured on renders of the film's whole mix.

## The places

Four places have a strip of their own (`sound-strips.ts`); all that belongs to one goes through it, a sound under way too.

| Place | How loud | How bright | From where |
| --- | --- | --- | --- |
| HIM | by the nearest block of his body: 19 dB from the farthest he ever is to the nearest | 900 Hz to 18 kHz | where the picture has him |
| THE HOLE | endlessly far: by how much we look into it | by the same | its true direction |
| THE LINE (scene 9) | as far as it stands from the lens | darker behind us | where the line in the open stands |
| THE HOUSE | by its nearness | open | drawn to the middle: we ride on it |

- Which way is worked out for two ears (`PannerNode`, HRTF). A thing stands a little farther to its side for the ears than for the lens (30
  degrees are heard as 41): at the wide stops he is 12 to 33 degrees to the left, and from there two ears hardly part.
- Under 120 Hz nothing has a side: it goes round that node, straight to the middle, 7.6 ms late, as late as the node is itself.
- Behind the lens it is darker and a little lower. In a room he and the hole go on, low and dull.
- THE OPEN SPACE: one answer of 4.2 s, made in idle moments from a seed, never fetched. From afar he is mostly space, close by hardly.
- The strips are told where they stand 15 times a second, 30 while the camera travels; every number glides.

## What is heard when

- **His pulse** hits as a front of light sets out over him (`rig.ts`), the echo fronts too, lower. `pulse-near` is the same take at the same
  moment, only close by.
- **His movements**: `mass` follows how fast head, arm, hand and ring turn; `heave` as his head sets off, `settle` as it arrives; `grip` as
  his fingers close (once in 19 s); `gaze` small.
- **The hole**: two beds; `surge` when the camera comes to rest facing it and as the light comes back after the eclipse, never twice in 20 s.
- **Scene 9**, by the letters' own clock (`facts-ride.ts`): each line flies in and lands on its moment, the last the heaviest; a great stroke
  with the first landing and with the last; each lightning that is drawn, quiet, never two alike, a great one in its place at least 9 s
  apart; a ring over the disc; the leap over his head; their way back. The camera leaves: what is under way goes with it.
- **The way into CONTACT** hangs on FLIGHT and FALL (`story.ts`). From the press the world sinks, slowly at first, and still moves with the
  picture; it is gone at TAKEN (FLIGHT + 0.6 s). Then a vacuum until the break-through, which lets the flight's sound go at once. The
  break-through's swarm stands back a little and its landing comes forward, for small speakers.

## Rules

- A timed sound begins its own `hit` ahead of the moment. One that is late begins in its middle; one silenced before its moment is given back
  and told again; one that was heard is never told twice. While the clock stands, under the loading screen, nothing is begun.
- At most 10 of what comes by itself at once. MOTION OFF: none of it, the beds alone.
- The files are made for the same sound in both ears; one channel is always handed on as two, or a panner plays it 3 dB lower.
- No true peak over -1.5 dB. One bell only (`call`). The wind stays strong. Any file may be missing.
- A tablet has the ears and the open space, with coarser files. A machine the site calls weak has left and right alone, no space, no near layer.
- The letters' sounds are held in memory only round their scene.

## Making the list

`node scripts/film-sound.mjs <folder>` reads `beds`, `cues`, `god`, `facts` and `flight` .json (the last three win and may be missing), measures the
files, writes `sound-map.ts`; 5 MB at most.

## Quieter changes, one train (the same evening)

"THE SFX when changing scenes are too loud and hurt my ears / THe train noise is loud too. In scenes like scene 3, the train noise is actually very ok, so we can benchmark on this". Measured on
renders of the whole film, in parts (loudness over 400 ms, LUFS):

| | before | now |
|---|---|---|
| the camera's own sound on a way | -17 | -27 |
| the whole mix on a way at its loudest, against the louder of the two scenes beside it | up to 11 dB over | under it, to 4 dB over |
| train and wheels: scene 3 | -32.1 | -32.3 |
| the same in the other scenes | -29.4 to -34.5 | -31.4 to -34.7 |
| the same on the ways, at the loudest | -23.3 | -30.0 |
| the train over 2 kHz: scene 3; the wide scenes | -67; -55 to -61 | -70; -67 to -70 |
| the flight into CONTACT, at the loudest | -10 | -15 |

- The camera's own sounds play at a third of their level (`WAY`, `LANDS_BY`, `BACKS_BY`) and through one filter that takes their sharp top (`SOFT_HZ`).
- What carries us has a most (`RIDE`) and is nearly as dull in the open as behind scene 3's walls (`RIDE_HZ`). While the camera travels, all that stands somewhere, his beats and
  the hole too, steps back by 7 dB (`TRAVELS`): a beat of his that fell on a way was the loudest thing left there.
- The wind hardly rises with the camera any more, and is 2.5 dB lower on the wide stops: it lay over the train there and read as its noise. It is still the loudest bed outside.
- The flight keeps its shape and stays the loudest thing of the film: 8 dB over the scene it leaves, not 13.
