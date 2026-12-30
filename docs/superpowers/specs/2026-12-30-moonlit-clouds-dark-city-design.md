# Moonlit clouds, a dark city, a wider track

Owner, 2026-12-30, of the grey-black storm and the violet city that went live that morning:

- "maybe letting the cloud be black like this was a mistake of mine. I want the cloud to feel puffy, dreamy, ethereal and beautiful, with dreamy haze. Our current clouds read like smoke"
- "I want the clouds to feel really pixelated tho. I get that our current clouds are already pixelated, but I need it to be more pixelated"
- "the whole color palette of the train and the god might be too similar, so it hurts my eye and looks really confusing cuz its hard to distinguish what from what"
- "Our train tracks need to also run larger, because this is disporportioate"

## What was wrong, measured on the page

| | before | after |
|---|---|---|
| tones and hues the city shares with the god | 35 % | 12 % |
| light against dark from dot to dot in the city (the god: 0.020) | 0.056 | 0.045 |
| the track's bed against the city's 118 dots | 66 dots | 119 dots |

The god is violet, calm and large, and stays exactly as he is. Everything round him borrowed his colour.

## What they picked (three worlds shown as stills on the real page)

- **C: a dark city with golden windows, moonlit clouds.** A and B (sandstone and teal, ivory and terracotta) are not built.
- **A cloud's pixel is three of the god's dots.**
- **Clearer film counts** on the tabs.
- **The meadow is not touched**: they liked neither of the two dimmed ones and will give the direction.
- Not picked, so left: the blurred blocks before the city, the loose blocks at the right, the black hole's place.

## How it is made

- `scripts/overseer/clouds.py`: a cloud is domes budding on domes, seen as a surface, softly lit, its foot melting into veils; averaged into pixels of `PX = 3` dots. The sheet holds light alone; its map carries `px`.
- `src/works/overseer/ring-plan.ts`: fewer clouds (99), standing higher, more haze between the rows, none of the lightning. `hole` says how near the black hole's light a cloud is.
- `src/works/overseer/ring.ts`: the four layers are painted at a ninth of their area; one shader gives eight tones (`MOON`, and `HOLE` by the black hole) and their dots. The track is tinted quieter (`TRACK`).
- `src/works/overseer/city.ts`: the nine ramps are slate, petrol, concrete, one gold for every window; lime, pink and gold give way unless they glow; the light range is narrower and the black line stands only where one body is well before another.
- A cloud steps a whole pixel less than twice a second, so a layer is painted 4 times a second at FULL and 2 at BALANCED (it was 8 and 4).

## What it costs (one machine, slowed four times, against the build before)

| | before | after |
|---|---|---|
| the card's memory | 115.8 MB | 109.5 MB |
| the god's own work a frame, FULL | 2.89 ms | 2.27 ms |
| the same, BALANCED | 2.84 ms | 1.92 ms |
| the clouds' sheet | 28 KB | 14 KB |

At LITE the clouds stand still and the city rides, as before.

## The films keep the spotlight (owner, later that day)

"i want this half of the clouds under the panes here to be of a darker, dimmer colours. One reason is to not take away the panes'
spotlight. Make sure the transition to the brighter clouds are seamless with gradient"

The cloud shader knows where along the ring a px of a cloud is (`SPOTLIGHT` in ring-plan.ts, dots from his middle): up to -500,
under the films, it takes the tones of `NIGHT`; from there to 0, by the lake's far corner, it goes over to moonlight in 24 steps
whose edges are lost in the dots. A cloud that rides through grows lighter px by px, never at once. No picture more, no memory more.
