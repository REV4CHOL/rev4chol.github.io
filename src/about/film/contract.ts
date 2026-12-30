/** THE CONTRACT between the film's engine (stage.ts), its page (page.ts) and its way out (handover.ts). */
import type { Heard } from './heard';
import type { PaintedWords } from './painted';

/** Where something of the building's stands on the picture, CSS px from the stage box's top left, as of the last frame drawn. */
export interface Mark { x: number; y: number; /** CSS px a dot there */ k: number; /** 0 not there, 1 wholly */ on: number }
export interface FilmStage {
  readonly canvas: HTMLCanvasElement;
  /** face: the middle of the photo's foot; signal: the middle of the words; facts: their top left; roofFace, roofSignal: the projectors on the roof */
  readonly marks: Record<'face' | 'signal' | 'facts' | 'roofFace' | 'roofSignal', Mark>;
  /** where things stand round the lens, for the sound: written anew at every frame drawn */
  readonly heard: Heard;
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
export type OpenStage = (canvas: HTMLCanvasElement, opts: { calm: boolean; /** what is written on the building (paintedWords() of painted.ts); nothing without it */ words?: PaintedWords }) => Promise<FilmStage>;
export const STOPS = 10;
