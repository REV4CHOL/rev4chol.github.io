# ABOUT as a film: the plan

Spec: `docs/superpowers/specs/2026-12-30-about-film-design.md`. Lane: `lane/about-film`.

- [ ] 1. The bake (by the design folder's own tools, which are not part of the site: they replay the building's drawings, kept outside the repo): the building, the city, the railway and him as one set of small files, `public/content/film/`
- [ ] 2. The engine (`src/about/film/`: `story.ts` the camera, pure; `shaders.ts`; `stage.ts`), a bench page, frame times by grade
- [ ] 3. The page (`src/about/film/page.ts`, `film.css`, `about.html`): the scroll, the words, the photo, the signal, who gets it; the old page as it was
- [ ] 4. The way out (`src/contact/mount.ts`, `src/about/film/mosh.ts`, `handover.ts`): CONTACT mounted in the same document, the datamosh, Back
- [ ] 5. Together: every stop against its still, the flight, the hand-over, MOTION OFF, no WebGL2, a lost context, a small window, touch untouched
- [ ] 6. Optimise with numbers; clean up; publish; verify live

## The contract between the parts

```ts
// src/about/film/contract.ts
/** Where something of the building's stands on the picture, CSS px from the stage box's top left, as of the last frame drawn. */
export interface Mark { x: number; y: number; /** CSS px a dot there */ k: number; /** 0 not there, 1 wholly */ on: number }
export interface FilmStage {
  readonly canvas: HTMLCanvasElement;
  /** face: the middle of the photo's foot; signal: the middle of the words; facts: their top left; roofFace, roofSignal: the projectors on the roof */
  readonly marks: Record<'face' | 'signal' | 'facts' | 'roofFace' | 'roofSignal', Mark>;
  /** after every frame drawn */
  onFrame: (() => void) | null;
  /** the graphics are gone for good */
  onLost: (() => void) | null;
  /** the story's place, 0 (the opening) to 9 (the signal) */
  go(place: number): void;
  /** the canvas's CSS box changed */
  resize(): void;
  run(on: boolean): void;
  /** leaves for the hole; settles when all is black but the walls' light, and goes on drawing it until destroy() */
  fly(): Promise<void>;
  destroy(): void;
}
export type OpenStage = (canvas: HTMLCanvasElement, opts: { calm: boolean }) => Promise<FilmStage>;
export const STOPS = 10;
```
