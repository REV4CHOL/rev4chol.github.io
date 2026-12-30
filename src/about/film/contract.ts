/** THE CONTRACT between the film's engine (stage.ts), its page (page.ts) and its way out (handover.ts). */
import type { AboutFact } from '../../lib/content';
import type { Heard } from './heard';
import type { PaintedWords } from './painted';

/** Where something of the building's stands on the picture, CSS px from the stage box's top left, as of the last frame drawn. */
export interface Mark { x: number; y: number; /** CSS px a dot there */ k: number; /** 0 not there, 1 wholly */ on: number }
export interface FilmStage {
  readonly canvas: HTMLCanvasElement;
  /** face: the middle of the photo's foot; signal: the middle of the words; roofFace, roofSignal: the projectors on the roof */
  readonly marks: Record<'face' | 'signal' | 'roofFace' | 'roofSignal', Mark>;
  /** where things stand round the lens, for the sound: written anew at every frame drawn */
  readonly heard: Heard;
  /** the facts stand in the picture as letters; if not, the page says them in plain text */
  readonly told: boolean;
  /** after every frame drawn */
  onFrame: (() => void) | null;
  /** the graphics are gone for good */
  onLost: (() => void) | null;
  /** the story's place, 0 (the opening) to 9 (the signal), and the stop the camera is on its way to (without it: the nearest) */
  go(place: number, to?: number): void;
  /** the canvas's CSS box changed */
  resize(): void;
  run(on: boolean): void;
  /** leaves for the hole; settles when all is black but the walls' light, and goes on drawing it until destroy() */
  fly(): Promise<void>;
  destroy(): void;
}
export type OpenStage = (canvas: HTMLCanvasElement, opts: { calm: boolean; /** what is written on the building (paintedWords() of painted.ts); nothing without it */ words?: PaintedWords; /** the facts that come out of the hole (about.json) */ facts?: readonly AboutFact[] }) => Promise<FilmStage>;
export const STOPS = 10;
