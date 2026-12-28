# The floor's meadow: the blue patch becomes a living scene

Owner, 2026-12-27: "I want this patch to have (all must be modeled and designed in our overall art direction), with idle
constant anmations: 1. A steampunk house on the top right of the patch. 2. The patch will consist of beautiful meadow
(around the house, on the top half of the patch) 3. a beautiful clear lake with diverse and lively marine life (on the
lower half of patch, near the videos) 4. A humanoid robot on a boat in the middle of the lake, fishing for robot fishes,
and periodically catch one". Three drafts were shown; on 2026-12-28 they picked "A: Green meadow" with the "Boiler
cottage" in copper, and that pick is the go-ahead to build it and to publish it once it is checked.

## What a visitor gets
- On WORK's floor, on all three tabs, the flat ultramarine slab is the picture they picked: the same place and size.
- One day of 24 seconds, 288 frames at 12 a second, that closes on itself: a robot koi comes to the hook, is struck at
  4 s, fights, is out of the water at 8 s; he rests, casts again. Everything else idles all the time.
- MOTION OFF: it stands still on the frame of the catch (99). Phones build no floor, so it is not there.
- If its files do not come, the ultramarine slab stays as it is today.

## How it is drawn
- ONE SMALL PICTURE, 782 x 510 art pixels, drawn by the graphics card twelve times a second into a texture of its own,
  and laid on the floor as one quad. The floor's own 60 frames cost one quad more; every art pixel lands where the
  approved draft had it, whatever the zoom.
- One size for every tab: the slab is 1.45 R by 1.62 R of its carpet on each, so the picture is scaled to it
  (347 x 387 art px along its sides). No ground is worked out in the visitor's browser.
- Inside, from the bottom: the ground with the net of light on the lake's bed (a small shader), what swims under the
  water, the ground again without the lake but with the glints, the foam and the wind (the same shader), what stands up,
  by its ground point.
- The quad is scaled with even pixels at any zoom (linear within half a screen pixel of a seam, else the art pixel).
- Order on the floor: furniture, debris, the cast, THE MEADOW, the panes. Nothing of it can lie over a film. The cast
  keeps off it whole; one that stands behind it is behind its trees. It dims with the cast when a film wakes.

## Units
- `src/works/meadow/plan.ts`: pure. The slab's place, the picture's geometry, the shore, who stands where, who is where at
  frame f. No Pixi. The baker and the site read the same one.
- `src/works/meadow/scene.json` (baked): the frames of the sheet, the swimmers' loops, the files' version.
- `src/works/meadow/light.ts`: the ground's shader and the quad's.
- `src/works/meadow/view.ts`: `mountMeadow(app, worldC, slab)`: `layer`, `tick(ms)`, `ready`.
- `public/content/meadow/{cast,ground,light}.png` (baked).
- `scripts/figures/{patchhouse,patchlake,patchmeadow}`: the rigs; `scripts/make-meadow.mjs` + `scripts/meadow/`: the baker
  (`npm run meadow`).
- `fields.ts` keeps the slab as a piece of its own, which the meadow hides once it stands.

## Decisions made on the way
- THE LIGHT IS A SHADER, WebGL 2 only. Worked out on the processor it took about 10 ms a picture on a strong PC, a
  stutter on a weak one. The scene looks at its own first picture before the slab goes: no WebGL 2, no files, or shaders a
  machine will not build, and the slab stays.
- LITE plays every second picture (`LITE_EVERY` in `meadow/view.ts`).
- The files are fetched once the floor stands, never by the loading screen's preload.
- THE TEXT OVER THE FLOOR gets a hard dark edge round its letters, not a plate: "no plates, black boxes clog the design".
- The day goes on from floor to floor: a flip of the tab does not send the robot back to the start.

## Proof
- The picture in the browser against the approved draft's own frames, pixel for pixel, at eight moments of the day.
- Unit tests: the day adds up and closes; one catch a day; every figure and clip named exists; nothing swims out of the
  water at any frame; no figure of the cast can stand on it.
- The floor's cost before and after on each tier; the site's own gates; the live page.

## Not in it
- Presses on the scene. Sound. Phones (they have no floor).
