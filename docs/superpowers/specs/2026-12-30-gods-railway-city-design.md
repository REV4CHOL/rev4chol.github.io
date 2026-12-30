# The god's railway, part 2: the shifting city (WORK, PC and tablet)

The owner, 2026-12-30, on the first trains drawn: "the train must not look like literal train. This train is special cuz it's carrying a whole shfting city on it. This city will have some cosmic vibe fusing with filmic equipment that create some real fusion beautiful architecture". On the first three cities (sculptures on round plates): "This city doesnt feel like a bustling lively city. Cuz those architecture is impossible to live in. This architecture need to functinally make sense, like we are combining realism with ethereal stuff". Before that: the REVACHOL building is "our main building", "actual liveable buildings with ample spaces for citizens", "no leg this time", "riding the other way on the train track", "make it run infinitely in a loop". Of three real cities shown as stills they took A, THE STREETS.

## What rides
- ONE CITY ON SEVEN PLATES, 756 dots long, nose to tail over the rails: no engine, no wagons. From its front: a terminus with a camera crane; the bridge street; the square with an open-air cinema; the REVACHOL building; a corner block on a turntable; a library under a lens observatory and a market hall under an iris; a park with a lighthouse.
- REALISM FIRST: blocks of flats over shops, wall to wall, floors on floors, doors on streets, balconies, awnings, stairs, water tanks, roof gardens; most windows lit; stalls and a crowd. THEN THE ETHEREAL, AND WITH A USE: the canal is night sky with stars and boats, the elevated tram is a strip of film whose frames are its windows, the observatory a lens barrel, the lighthouse a lamp house, the clock a reel.
- IT SHIFTS, every part once in 16 seconds: the bridge street parts for the boats, the corner block turns, trams and boats go through, the lens and the crane swing, a lift runs, people walk.
- It rides from left to right before him and back behind him, 30 dots a second, once round in a minute and a half, for ever. As the floor opens its front comes out from the left; ten seconds on, all of it stands before him.

## How it is drawn, and what it costs
- A city that turns as it goes round cannot be a sheet of pictures. The baker (`scripts/overseer/city/bake.py`) turns the drawn city into little solids: `city.bin` (corners, triangles, the ways of the moving parts at 64 moments), `city.webp` (their faces: how light, of what stuff) and `city.json` (what is where).
- The page draws those of its plates that are on one side of him at ONE PX A DOT into one small picture that keeps how light, what stuff, which body and how near; a second step makes dots of it: twelve flat tones a stuff, light edges, a shade under what stands above, a black line round every body. It lies in the ring's two pictures, over the track and under the nearer storm.
- 30 pictures a second at FULL (a dot each), 15 at BALANCED, 10 at LITE (there the storm stands and the city rides on). None while he is out of sight, while a film is awake, or under MOTION OFF.
- One for the engine, as the ring is. Without WebGL 2, or if its files never come, the line lies empty and all else stands. The phone fetches none of it.

## Done when
The suite, the types and the gates pass; every solid stays inside its pictures all the way round (a test over the real files); frame times and memory at FULL, BALANCED and LITE, on a graphics card and without one, beside the live build; pictures at 1366, 1600, 1920, 2560 and a tablet; live and looked at.
