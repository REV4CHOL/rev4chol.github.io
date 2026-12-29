# WORK performance Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** WORK on tablet and PC shows the same picture for less work and holds no memory it does not use.

**Architecture:** one Pixi engine for the page's life; floors built in slices; work skipped when nothing it shows has moved; idle buffers given back; the quality level blind to a floor's own building.

**Tech Stack:** TypeScript, PixiJS 8.20.1, GSAP, three.js (THE LIST), vitest.

## Global Constraints

- Spec: `docs/superpowers/specs/2026-12-29-work-performance-design.md`. THE ART DOES NOT CHANGE, on any device, by one px. A change that would be seen is not made: it is reported.
- The phone's strip (`src/works/reel*.ts`) is not touched. `about-old.*` and `CLAUDE.md` are never touched or committed.
- Comments and commit subjects in the house style of the file (plain words, why before what). No names, addresses or local paths in the repo.
- Pixi 8.20.1: the renderer keeps the batch buffers of every root or render group it has drawn, for ever. A container given to `renderer.render`, or marked `isRenderGroup`, must live as long as the engine.
- Never `TexturePool.clear()`; `dropSpare()` (`src/works/spare.ts`) only, never inside a render.
- Never show a video sprite before its first frame; never give a VideoSource an `updateFPS`; never destroy the wall's shared source from a pane.
- Nothing here gates a film's player on the tier.
- `npm run check` and the lane's tests pass before every commit; a behaviour gets its test first.

## Lane 1, THE ENGINE

**Files:** Create `src/works/engine.ts`, `tests/engine.test.ts`. Modify `src/works/world.ts` (`create`, `destroy`, `pause`, `resume`, `watchPage`, `armFailsafe`, `enter`'s and `resetBurst`'s filters), `src/works/flipfx.ts`, `src/works/meadow/view.ts`, `src/pages/works.ts` (`mount`, `flip`, `tuneTo`), `src/shell/loader/engine.ts` and its caller.

**Interfaces:** consumes `dropSpare()`, `breath()`, `inTurn(job)` (`src/lib/turns.ts`). Produces
`takeEngine(host: HTMLElement): Promise<{ app: Application; camera: Container }>`, `clearEngine(): void`, `dropEngine(): void`.

- [x] 1.1 `takeEngine` makes the application once (the options `create` has today; `dropPixiTouchHook`) and hands the same one out afterwards; its `stage` and its `camera` (the floor's `worldC`, `isRenderGroup = true`) are never destroyed. `clearEngine` empties them for the next floor: children out (the floor has destroyed its own), listeners off stage, camera, ticker and renderer that the floor put on, filters, position, scale, alpha, pivot, sort back to new, one render of the empty stage so no old picture stands, `dropSpare()`. `dropEngine` destroys it as `destroy()` does today; the next `takeEngine` makes another. (NOT a render group: the design, "As built".)
- [x] 1.2 `WorksWorld` takes both from it. Everything a floor adds to the engine it takes off again in `destroy()`: ticker callbacks, `renderer.on('resize')`, stage and canvas listeners. The floor's own children are destroyed with `{ children: true }`; posters, videos and texts as today. `create` in try/catch: a build that throws takes itself down and rethrows.
- [x] 1.3 The build in slices: the panes a few a frame through `inTurn` (each poster handed to the card in its own turn: `renderer.texture.initSource`), a `breath()` between furniture, cast, meadow, teddy and overseer. The floor goes onto the camera whole, at the end. Nothing may act on a half-built floor (a tab, THE LIST, Back, a lost context, the page hidden).
- [x] 1.4 The meadow's drawn scene, its shaders, its picture and its check (`looksRight`) once per engine; a new floor takes the same scene, a new quad's place. The quad and all it needs stay legal after the floor before it has gone.
- [x] 1.5 `dropSpare()` at the end of the flip's rig, the hover's filter (when it has come off), `resetBurst`, `pause()`, and on `pagehide` with `persisted`, where the floor's sheets, posters and videos' pictures are let go by the card too (`source.unload()`) and come back by themselves on Back. `GlitchFilter` and `RGBSplitFilter` are destroyed with their textures. (The sheets stay for a page kept for Back: "As built".)
- [x] 1.6 A lost context: `webglcontextlost` starts a wait of 3 s for `webglcontextrestored`; without it `hooks.onLost()`: `works.ts` drops the engine and builds the chapter anew, once; a second loss within a minute shows THE LIST as a failed first floor does. After a restore the pictures stand again (posters over their films until the first new frame).
- [x] 1.7 `armFailsafe`'s `pagehide` listener goes with `offEnter`; `window.rvlWorld`, the hidden list's links and `world` let go of a floor that has been destroyed; on WORK the loading screen's sheet and small pictures go when it closes (a flag to `releaseName`: pages that draw from them keep them).

## Lane 2, THE FRAME

**Files:** Create `src/works/rest.ts`, `tests/rest.test.ts`. Modify `src/lib/quality.ts`, `src/lib/env.ts`, `src/home/hero.ts` (its two `maxFPS` lines), `src/works/world.ts` (the ticker's callback, the two `maxFPS` lines, `quality.floorBuilt()` calls), `src/works/overseer/deep.ts`, `view.ts`, `plan.ts`, `src/works/life.ts`, `src/works/teddy/view.ts`, `src/shell/hud.ts`, the ident's and the foot readouts' rules in `src/styles/components.css`.

**Interfaces:** consumes `dropSpare()`. Produces `tickFps(fps: number): number` in `quality.ts` (0 stays 0, else 1.05 of it: Pixi drops frames that come a hair early), `quality.rest(on: boolean)`, `restCap(...)`.

- [x] 2.1 THE LEVEL. `floorBuilt()` also silences the verdict for its 4 s: frames are not collected and the window starts afresh; also called as a tab is pressed (`tuneTo`, one line). `quality.rest(true)`: a verdict of "fast" is not acted on while a floor draws under its own cap; each change starts the window afresh. `INTEGRATED_GPU` also knows `Radeon Graphics` without its mark, `Radeon Vega 8 Graphics`, `Radeon 680M/780M/890M Graphics`, `Intel(R) Arc(TM) Graphics` and `Arc 140V/130V`, and not a card of its own (`Radeon RX 6600`, `Arc A770`, `GeForce`).
- [x] 2.2 `tickFps` at every place that sets a Pixi ticker's `maxFPS`.
- [x] 2.3 REST. A pure rule: a weak device (`quality.report().weak !== null`), at BALANCED or FULL, 900 ms after the last touch, move, wheel, drag, glide, hover, zoom, flight or burst, draws 30; anything of those brings the tier's own cap back at the next tick. Others never rest.
- [x] 2.4 THE GOD: hidden (`space` and `shade`) while the plate stands and the window's four corners lie inside the wall's plane (his time goes on); stars made for the tier's own count, placed only when the view or the tier changed, their twinkle ten times a second; no text work in the loop (`driftOf` by name once). THE BLUR at the window's half resolution until the deep is all there; `dropSpare()` at the next tick after its resolution changed or it came off.
- [x] 2.5 THE CAST and THE TEDDY placed again only when a step was taken or the view, their layer or the canvas's resolution moved.
- [x] 2.6 THE READOUTS: `setCoords` writes only another text; both write a text node's data, each in a box of its own (`contain: strict` or the strictest that keeps every px where it stood: proven by pictures of both corners on a PC, a narrow window and a tablet). THE IDENT's slices run only under `.ch-static.on`.
- [x] 2.7 `finePointer()` and `isMobile()` keep their media queries (a test that puts another `matchMedia` in place must still be heard).

## Lane 3, THE PICTURES

**Files:** Modify `src/works/tile.ts`, `src/works/blank.ts`, `src/works/poster.ts`, `src/works/life-plan.ts` (`createLife`), `src/works/wall.ts`, `src/works/world.ts` (one line each in `hover`, `unhover`, `enter`, `resetBurst`, `exit`, `arrive`: `cover`), `src/works/list-deco.ts`, `src/works/list-machines.ts`, the list's thumbnails where they are made; tests beside each.

**Interfaces:** consumes `inTurn(job)`. Produces `tile.cover(on: boolean)`: may the poster be left undrawn; `readyPosters(films: Project[]): void` in `poster.ts` (makes posters ready while the page rests; a fine pointer only).

- [x] 3.1 `cover(true)` leaves the poster undrawn while the wall's tile, or the pane's own loop with a frame seen, stands over it; it is drawn again the moment neither does, and before any dim, fade or burst of the films' layer (each film's alpha is multiplied into its own children: a poster under a film at 0.62 shows). Off until the floor has landed; on again when the light is back at 1.
- [x] 3.2 ONE STYLE PER LOOK: the panes' texts share their `TextStyle`s (by face, size, ink, spacing), so Pixi measures each line once for the visit. A pane never destroys a shared style.
- [x] 3.3 A poster's own canvas is emptied (0 x 0) once its texture has gone. Dithering goes through `inTurn`. `readyPosters`: one film at a time in idle time, never under a drag, never while a page is hidden.
- [x] 3.4 `createLife`: every cell's distance to the nearest figure is kept and lowered by each new figure; what does not depend on the kind is worked out once. THE SAME DRAWS, THE SAME NUMBERS: a test holds the old way beside the new over 40 seeds and three real floors, equal to the last bit; and says how many times faster.
- [x] 3.5 `wall.destroy` pauses its video before its source goes.
- [x] 3.6 THE LIST: the city's windows, stars and signs on a canvas of their own, touched only where one changed; searchlights, train, cars and craft over them in the same order as today: a test counts the px that differ over 240 frames: none. The flatbed's film written into one geometry (`needsUpdate`). `--ld-accent` written when it changes. Thumbnails `loading="lazy" decoding="async"`, each with its box kept.

## Merge and proof (the orchestrator)

- [ ] 4.1 Lanes into `lane/perf`, conflicts by hand, then `npm run check`, the whole suite in shards, the build, phone-check, the privacy sweep.
- [x] 4.2 THE OTHER TABS: `works.ts` calls `readyPosters` with the other tabs' films once the first floor stands.
- [ ] 4.3 Before against after with the harness's `floor/` tools, and the picture px by px.
- [x] 4.4 A second reader over the whole diff; every finding closed.
- [ ] 4.5 Published, read live, cleaned up, records.
