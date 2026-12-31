# ABOUT is a film, round two: the ride round him

Follows `2026-12-30-about-film-design.md`; where the two differ, this one holds. PC only; phones and tablets keep the page they have.

## The owner's words (2026-12-30)

"Where the hell is my animated characters? They must be moving doing stuff not … standing still" · "camerawork must not clip through objects" ·
"I prefer clicking instead. Clicking auto travel the camera to the next point where text appear" · "I prefer full screen, no black bar for the
animation" · "I want us to ACTUALLY go behind the GOD, like bruh go circle loop around the GOD and the entire universe surrounding us" ·
"Change video editing to Directing, with appropriate room" · "Change AI CREATIVE suite to Adobe After Effects, with appropriate room" · "Change
Claude's room to somekind of sci-fi room lot of computer screen more fitting for claude" · "ensure this entire animation has editable text in our
files" · "I want rumble, camera swaying handheld effect to simulate the weight of the train and the entire atmosphere around us" ·
"I want our cutscene stops to just keep playing, while the train just keep running on its own, never waiting for any cutscenes" (asked how a scene
moves on: "By click") · "Make sure our god is animated too, his eyes looking elsewhere around the universe, never at our train", and of how: "his chest only
breathing on the energy black mass particle side of his body. His other side is robotic metal, so it cannot be breathing. Also the breathing here is
more like energy pulsing, not normal human breathing. he is a god beyond our comprehension" · "Abolish the scroll up to revert back to WORK station" ·
"there are lighting glitch or texture glitch on these buildings, like they keep flickering" · "ensure the lighting on GOD looks like the lighting on GOd in the work section" · "this entire about section to have cinematic SFX Hollywood sound design, environmental too. Use my skill and access my sound
library".

## What it is now

| Part | Rule | Where |
|---|---|---|
| The ride | The train runs round him by its own clock at WORK's speed, a lap in 66 s, for ever; no stop, click or text ever slows it. Stops 0 to 7 are cameras that ride on it: his face, his side, his back and the eclipse pass behind whatever is being shown. Stops 8 and 9 (the facts, the signal) keep their heading in the world, so that the hole stays before them while the train turns below. With MOTION OFF every stop is a still at its own composed place of the lap. | `story.ts` (`lapAt`, `hold`, `lap`), `stage.ts` (`ride`, `lens`) |
| The flight | It may start at any moment of the lap: where he stands before the hole the camera goes up over his shoulder or his head. | `overHim` in `story.ts` |
| The light | It comes from the hole wherever the train is. | `uSun`, `uHome` |
| His light | WORK's own: his sheet carries it, and the film undoes its own dark curve for him before it is laid on, with a third of the haze. His lit metal goes down in lavender steps, in dots, as his roof does on WORK. | `GODF` in `shaders.ts`, `dark` in `story.ts` |
| The universe | Behind him, where the hole does not outshine it: a river of stars, two far clouds, five galaxies, a ringed world. All on the picture's own pixels, all still in the sky. | `shaders.ts` SKY, `UNIVERSE` |
| Nothing is gone through | A test walks the camera's whole way and the flight, at every two degrees of the lap, against every triangle of the building, the city (six moments of its round), him and the rails: never nearer than six dots, where the lens cuts at two. Two of his loose cubes stand a little aside in this film: every lap went through them. No near cut any more. Three houses behind the building stand lower in this film, so that the lens sees the CREATIVE rooms over their roofs. | `tests/about-film-way.test.ts`, `tests/film-solids.ts`, `world.ts` (`sink`, `aside`) |
| The hand | Slow sway, a tilt of the horizon, a little unrest, the floor's rumble, two knocks at every joint of the rails; more while the camera travels; none with MOTION OFF. | `handheld` in `story.ts` |
| The cast | Every room draws its people, screens and machines live, twelve moments a second, from one small sheet. Only what stands still is baked. | `life/` |
| He is alive | Fronts of energy set out from deep in his chest at uneven times and run outwards through the black mass alone: its blocks swell a little, its edges and stars burn up, violet sparks run over it. The metal never swells. Both halves of his head turn slowly after what his eyes follow, the metal a moment later; the raised arm drifts, its fingers curl one after another; the ring of blocks goes round his head. MOTION OFF: still. | `rig.ts`, `shaders.ts` (GODV, GODF) |
| His nineteen eyes | Each looks about on its own at what stands in the sky, blinks, and has left a place before the train comes there; twice a lap all turn to one thing and part again. None ever looks at the train: tests read it off the painted iris. | `gaze.ts`, `tests/about-film-gaze.test.ts` |
| Nothing flickers | No two faces of the building or the city lie in one plane (the baker moves them a hair apart, a test looks); the building is read at four points a pixel; the lamps burn steadily; the hand's rumble is slow and heavy, 3 to 5 a second. Nothing flashes for one picture or leaps: the hole's beams take light from inside the picture only and fade before it goes by; the clouds' wind is never thrown back; cars and trams drive in and out behind the building; rows walk on through their loop. | `tests/about-film-planes.test.ts`, `means` in `shaders.ts` |
| The name | REVACHOL on the roof reads the right way round from both sides. | `painted.ts` |
| The way out | A turn of the wheel up at the first stop leads nowhere, on every screen; the header and the browser's Back do. | `src/pages/about.ts`, `tests/about-no-way-up.test.ts` |
| The words | Everything written, on the building too, is painted at load from `about.json` and `site.json`. | `painted.ts`, HOW-TO-EDIT.md |
| The click | A click, a key or one turn of the wheel carries the camera to the next stop; a click on the way hurries it, never skips a text. A row of marks and a back button. The page does not scroll. | `page.ts`, `plan.ts` |
| The sound | Beds that never stop (space, the hole, him, the train, the wind, the city, the house, a tone for each kind of room), each as loud and as far to the side as its thing stands; cues for every move, the rails' joints, the eclipse, the holograms, the press, the fall and the picture breaking up. Mixed from the owner's own library; the site carries only finished mixes. It follows the SOUND switch and starts with the first click. | `sound.ts`, `heard.ts`, `public/content/film/sound/` |
| The back | The two walls without rooms are the back of a lived-in house: windows, stairs, neon. | `backs.ts` |
| The picture | The whole window, no bars. | `stage.ts`, `film.css` |

Rooms, A to Z on both walls: CREATIVE: Cinematography, Coding, Colorist, Directing. TECHNICAL: Adobe After Effects, Adobe Photoshop, Claude,
DaVinci Resolve. No company's mark, no words inside a room's art.

## Shot 2 in deep focus (late the same afternoon)

"Shot 2: This part of train should also be in focus", of the city beside and before the building. The stop has the last shot's `deep: 1`: everything there is sharp, only outer space a little softer; on the way
in and out it goes over evenly. The first shot keeps its lens.
