/** THE CONTRACT between the film's engine (stage.ts), its page (page.ts) and its way out (handover.ts). */
import type { AboutFact } from '../../lib/content';
import type { Fit } from './framing';
import type { Heard } from './heard';
import type { PaintedWords } from './painted';
import type { Shot } from './story';

/** Where something of the building's stands on the picture, CSS px from the stage box's top left, as of the last frame drawn. */
export interface Mark { x: number; y: number; /** CSS px a dot there */ k: number; /** 0 not there, 1 wholly */ on: number }
/** What the roof throws into the air: written by the page, read by the stage at every frame; css px of the stage box. */
export interface Throw { /** 0..1 */ on: number; /** the middle of what it shows */ x: number; y: number; /** the projector */ fromX: number; fromY: number; /** how bright it burns, about 1 */ power: number }
/** The photo's light (holo.ts), and with it the board's. */
export interface Glow extends Throw {
  w: number; /** how the sheet is turned, radians: to the side, back */ lean: [number, number]; /** the photo, 48 x 60: the colours of its light */ small: HTMLCanvasElement | null;
  /** INITIATE CONTACT?: half its width and height, and the width its cone is measured by */ board: Throw & { hw: number; hh: number; unit: number };
}
/** The one light as the photo needs it: written by the stage before `place` is called. */
export interface Sky {
  /** the stage box and the lens, css px; the film's second */ w: number; h: number; focal: number; clock: number;
  /** the hole on the picture and its disc's radius, css px; how far ahead of the lens; which way it is: right, down, ahead */ x: number; y: number; disc: number; ahead: number; toHole: [number, number, number];
  bright: number; eclipse: number; light: readonly [number, number, number]; shade: readonly [number, number, number];
}
export interface FilmStage {
  readonly canvas: HTMLCanvasElement;
  /** face: the middle of the photo's foot; signal: the middle of the words; roofFace, roofSignal: the projectors on the roof */
  readonly marks: Record<'face' | 'signal' | 'roofFace' | 'roofSignal', Mark>;
  /** where things stand round the lens, for the sound: written anew at every frame drawn */
  readonly heard: Heard;
  /** the facts stand in the picture as letters; if not, the page says them in plain text */
  readonly told: boolean;
  /** the train waits where it is: the loading screen still stands over it (page.ts) */
  held: boolean;
  /** the photo's light and the board's, or null for none; `place` is called once a frame when the marks are known, before anything is painted */
  glow: Glow | null; place: (() => void) | null; readonly sky: Sky;
  /** after every frame drawn */
  onFrame: (() => void) | null;
  /** the graphics are gone for good */
  onLost: (() => void) | null;
  /** a tablet that cannot hold the film's lowest grade */
  onTired: (() => void) | null;
  /** The stops' lenses for the window as it is now (framing.ts), said before `resize`; never said on a PC, whose picture is as composed. `says`: how much larger the
   *  facts' small words are (a phone) */
  frame(fits: readonly Fit[], says?: number): void;
  /** the story's place, 0 (the opening) to 9 (the signal), the stop the camera is on its way to (without it: the nearest), and where the way is a leap its shot, and a tablet's lens there */
  go(place: number, to?: number, shot?: Shot, lens?: Fit): void;
  /** how far the train has turned from its nearest whole round, degrees */
  readonly turned: number;
  /** the canvas's CSS box changed */
  resize(): void;
  run(on: boolean): void;
  /** leaves for the hole; settles when all is black but the walls' light, and goes on drawing it until destroy() */
  fly(): Promise<void>;
  destroy(): void;
}
export type OpenStage = (canvas: HTMLCanvasElement, opts: { calm: boolean; /** what is written on the building (paintedWords() of painted.ts); nothing without it */ words?: PaintedWords; /** the facts that come out of the hole (about.json) */ facts?: readonly AboutFact[]; /** opened, measured and drawn as a tablet's (tablet.ts) */ tablet?: boolean; /** called as its pictures have come: the line is free for the sound */ pictured?: () => void }) => Promise<FilmStage>;
export const STOPS = 10;
