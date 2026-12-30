# The god's railway, part 1: the build

**Goal:** the storm round the overseer and the railway in it, on WORK, PC and tablet (`specs/2026-12-30-gods-railway-ring-design.md`).
**Shape:** a baker (numpy) makes light and dots; a pure plan says where everything is; one file draws it; the deep holds it.

- [x] `scripts/overseer/clouds.py`: twelve clouds as light and cover, four puffs of haze. `scripts/overseer/track.py`: the ring's numbers, the track in two halves, its loose stones, the lamps' light. `deep.py` calls both and writes three sheets and `deep.json`.
- [x] `src/works/overseer/ring-plan.ts` (pure): `onRing`, `cloudsOf`, `cloudAt`, `puffsOf`, `puffAt`, `strikeAt`, `LAYS`, `SIDES`, `DRAWN`. `tests/overseer-ring.test.ts`.
- [x] `src/works/overseer/ring.ts`: the two pictures, the shader, one side a step; `cut.ts`: one cut for both files of the deep.
- [x] `deep.ts` holds the ring at his own distance, behind him over the hole and before him over `dark`; `bank` and `lap` leave `LAYERS`; `designs.ts` asks for the third sheet under the loading screen.
- [x] Tests changed on purpose: `overseer-deep` (three sheets, no strips), `designs` (`OPENING`).
- [x] Measure against the live build: a frame at the god on a slowed machine at FULL, BALANCED, LITE; memory on the card; after tabs and Back.
- [x] Suite, gates, the overseer harness on six kinds of device, pictures at four sizes and on a tablet.
- [x] Merge, publish, verify live, clean up.
