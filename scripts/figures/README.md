# The figures: how one is made

The site's 3D-pixel figures (the electric sheep and its kin) are real three.js rigs. THE LIST draws its own live
(`src/works/list-machines.ts`). Everything else plays them as baked sprite frames: `npm run figures` photographs every
clip of every figure in `rigs/` with THE LIST's own shader and writes one atlas (`cast.png`, here) and its map
(`src/lib/cast.json`); `light.mjs` then puts it in the black hole's light, and that is the one the floor shows
(`public/content/figures/cast.png`). `npm run figures:light` does the second half alone, in seconds. Nothing in this
folder ships.

## A figure is one file in `rigs/`

It exports `figure` (a `FigureDef`, see `figures.ts`). `rigs/sheep.ts` is the shortest example (a rig THE LIST already
builds, given clips); `rigs/beetle.ts` is a whole one (its own parts, a painted face, legs that step, a light that
blinks, a trick).

```ts
export const figure: FigureDef = {
  name: 'beetle',      // the files' and the map's name: lower case, one word
  scale: 1.5,          // picture pixels a rig unit
  ground: -2.3,        // where it meets the ground, rig units from its pivot (a flier: where its shadow falls)
  build,               // (k: Kit) => Rig
  rest,                // every part back as it rests, before each frame (undo what any clip's apply changes)
  clips: { idle, 'move.sw', 'move.se', 'move.ne', 'move.nw', act, turn },
};
```

## The kit (import from `../../../src/works/list-machines`)

- `new Rig('name')`, then `r.add(mesh, base, boom)`: a part at `base` (rig units: x to the screen's lower right, z to
  its lower left, y up) that floats to `base + boom * open`. `r.add` returns the object: keep the ones a clip moves.
  `rig.place(open)` puts every part back on whole pixels before each frame, so a clip's `apply` may add to a part's
  position; rotations, visibility and anything else are yours to put back in `rest`.
- `k.solid(geometry, ink)`: a part in one of the eleven inks (`RAMPS` in `src/works/machines.ts`): `body` (the
  ultramarine), `deep`, `bone`, `steel`, `glass` (lavender), `sgn` (lime), `alt` (pink), `fld`, `rubber`, `wool`,
  `brass`. Each call is its own part: the ink pass draws a one-pixel void line where two parts meet.
- Geometry: `boxG(w, h, d)`, `cylG(radius, height, 'x' | 'y' | 'z', sides)`, `ballG(radius)`,
  `ringG(radius, tube, axis)`; any three.js geometry works (`TubeGeometry` over a `CatmullRomCurve3` for a cable or a
  tentacle: rebuild it in `apply` if it must bend).
- `k.skinned(boxG(...), ink, F.pz, { map: tex(canvas) })`: a box with one face painted from a small canvas
  (`canvas2d(w, h)` gives `[canvas, context]`; draw whole pixels with `fillRect`). `F.pz` is the face toward +z, the
  way a figure looks at turn 0. This is how a face, a screen, a label is drawn.
- `k.beam(geometry, '#C8FF00', keep)`: light. One flat colour, dithered see-through (`keep` 0.3 faint to 0.9 nearly
  solid), no ink line. Beams, glows, a projector's cone.
- `k.mat(tonesOf('#rrggbb'), k.id())` for a colour outside the inks (three tones are made from it): only the site's
  own colours.

## Clips

`{ frames, pose(i, n), apply?(i, n) }`. `pose` gives `open` (0 whole, 1 flung apart), `turn` (radians about the
upright axis: 0 faces the screen's lower left, `Math.PI / 2` its lower right, `Math.PI` its upper right,
`-Math.PI / 2` its upper left), `rise` (whole pixels off the ground). `apply` is the acting: swing a leg, snap a beak,
blink. Helpers in `figures.ts`: `breathe`, `hop`, `swing`, `TAU`.

- EVERY CLIP CLOSES ON ITSELF: frame `n` would be frame 0 again. Drive everything by `i / n` with whole numbers of
  beats. The site plays them at 12 frames a second.
- The names the floor knows: `idle` (always: the figure alive at rest), `move.sw` / `move.se` / `move.ne` / `move.nw`
  (travelling toward the screen's lower left, lower right, upper right, upper left: a figure that walks the floor has
  all four; one that floats may have `move` alone or none), `act` (one trick, played once: it starts and ends where
  `idle` starts), `turn` (a full turn in place, for what tumbles).
- All of a figure's frames share one box, so keep its reach modest: a trick that flings a part far makes every frame
  that much larger.

## The look (it must be THE LIST's own)

- Parts float a little apart and breathe: the exploded drawing is the family's manner. `open` between about 0.05 and
  0.45; never a rigid lump, never a cloud of loose bits.
- The floor is the void (#060606) and so is the ink line: a dark part against the void has no edge. Build the
  silhouette from inks that read on black (`body`, `steel`, `bone`, `glass`, `wool`, the three accents); keep `rubber`
  and `deep` inside the shape.
- One accent leads on each figure; lime is the site's signal and wants a reason (a light, an eye, a mark).
- No gold (leave `brass` to the orrery). No bear, no human figure. Only what a colourist, an editor, a camera, sound
  or light crew, or a computer would recognise, made strange.
- Sizes: a part thinner than one picture pixel shimmers from frame to frame: keep parts at 1 unit x scale or more.

## Looking at it

```
bash <harness>/browser-slot.sh node scripts/make-figures.mjs --only beetle --out <a scratch folder>
```

writes `sheet.png` there (every frame at three times on the void, a pink tick at the ground point), `cast.png`,
`cast-full.png` (the canvas's own full-colour picture, to hold the 8-bit sheet against), `cast.json` and
`strips/<figure>.<clip>.png`. `--scale 1` bakes at another size (the loader takes its figures at the link card's).
Read the sheet, change the rig, bake again. `npm run check` must pass. When the cast is right: `npm run figures`,
and commit both atlases and the map. The whole cast by name, moving: `/scripts/figures/gallery.html` on the dev server.

## On the floor

A baked figure needs its manners before the floor takes it: one line in `MANNERS` (`src/works/life-cast.ts`): how
it goes (`walk` along the floor's grain, or `float`), its temper (`shy`, `curious`, `calm`, `show`), its speed in
floor units a second (a rig's stride in picture pixels a frame along the floor, times 42.4, keeps its feet from
skating), its rests, its legs, and how many of it there are. `tests/life-plan.test.ts` fails while a baked figure
has none.

## The loading screen's own cast

`loader/cast.ts` holds the figures of the loading screen (the link card's cast: the sheep, the prism, the rack, the
totem, the flatbed, three loose sets), each marked `loader: true` and naming its still on the card (`card`, a file in
`scripts/og/art/`). `npm run figures:loader` bakes them alone into `public/content/loader/cast.png` and
`src/shell/loader/cast.json`; `npm run figures` never reads `loader/` and the loader's bake never writes the floor's
files. Commit both after a change there.

## The meadow's own cast

`patchhouse/`, `patchlake/` and `patchmeadow/` hold everything that stands, swims or flies in the living scene on
WORK's floor (`src/works/meadow/`). `npm run meadow` (`scripts/make-meadow.mjs`) bakes the three folders with
`make-figures.mjs --set <folder>`, takes the sheep from the floor's sheet, finds the swimmers' loops, paints the ground
(`scripts/meadow/`), and writes `public/content/meadow/{cast,ground,light}.png` and `src/works/meadow/scene.json`: commit
all four. To try one folder: `node scripts/make-figures.mjs --set patchlake --out <a scratch folder>`. Who stands and
swims where is `src/works/meadow/plan.ts`, read by the baker and the site alike; `tests/meadow.test.ts` holds it.
