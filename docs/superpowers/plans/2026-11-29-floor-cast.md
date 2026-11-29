# The floor's cast: plan

Design: `docs/superpowers/specs/2026-11-29-floor-cast-design.md`.

## Steps

- [x] Prove baked sprites on the floor: binary alpha, even pixels at in-between zooms (0.62, 0.73, 1.4) with the
      whole-pixel snap.
- [x] The bake: `scripts/figures/studio.ts` (THE LIST's shader and ink pass in its own renderer), `figures.ts` (what a
      figure is), `bake.ts` and `bake.html` (shoot, cut, pack, sheet), `scripts/make-figures.mjs` (`npm run figures`).
- [x] `src/works/list-machines.ts`: the kit's parts exported, nothing changed.
- [x] The guide for whoever adds a figure: `scripts/figures/README.md`; `rigs/beetle.ts` as the worked example.
- [x] Twelve more rigs, three each by four builders, each looked at on its own sheet.
- [x] The plan (`src/works/life-plan.ts`) and its tests.
- [x] The cast's table and the furniture's places (`src/works/life-cast.ts`).
- [x] The layer (`src/works/life.ts`) and its place in the floor (`src/works/world.ts`): under the panes, the
      pointer, a press, the awake film, the view clear of the page's chrome, the chapter flip, the dimming.
- [x] The sheet as an 8-bit PNG (835 KB to 234 KB, no pixel changed: held against the full-colour one).
- [x] The bake's own package cache, one a checkout (sharing the dev server's made that server's packages stale).
- [x] Drafts to the owner: a film of the floor, the gallery by name (`scripts/figures/gallery.html`), three densities.
- [x] The owner's picks: every family, the usual 18.
- [x] Routes, in a headless visit to the dev server and to the built site: a chapter flip, THE LIST and back,
      MOTION OFF. The cast's own probe each time: 18 figures, none over a film.
- [x] The draft's address switches removed; LITE takes the few.
- [x] Gates, publish, the live read: live at 072f388 (the bake at cad6146); on the live site, headless, the cast
      through a chapter flip, THE LIST and back and MOTION OFF, and as a tablet: 18 figures, none over a film.
- [x] Seen in the live film and changed after it (28992ed): no figure begins behind the page's own type.

## Adding a figure later

1. One file in `scripts/figures/rigs/` (the README there).
2. Its manners in `MANNERS` (`src/works/life-cast.ts`): gait, temper, speed, how many.
3. `npm run figures`, look at `scripts/figures/gallery.html` on the dev server, commit the sheet and its map.
4. `tests/life-plan.test.ts` holds that every baked figure has manners and every walker its four ways.
