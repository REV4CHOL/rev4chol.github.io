/** THE FILM'S SOUND FILES (public/content/film/sound). Written by scripts/film-sound.mjs from the lists their makers keep: run it again, do not edit. */
import type { Cue, Loop } from './sound-mix';

export interface Sounding {
  secs: number;
  /** the beds: the two points the loop goes between, s */ loop?: readonly [number, number];
  /** the gain it is played at, dB */ db: number;
  /** s from its start to its loudest moment */ hit: number;
  /** several takes in one file: where each begins and how long it is, s */ takes?: readonly (readonly [number, number])[];
  /** unpacked at this many samples a second: as few as what is in it needs */ rate: number;
  ch: 1 | 2;
}
/** The set's own mark: a file that changed is fetched anew. */
export const SET = '566c38b0';
export const SOUNDS: Partial<Record<Loop | Cue, Sounding>> = {
  'back': { secs: 1.5, db: -8.9, hit: 0.194, rate: 24000, ch: 1 },
  'call': { secs: 3.8, db: -13.6, hit: 0.088, rate: 16000, ch: 2 },
  'city': { secs: 15.2, loop: [0.068333, 15.068333], db: -11.9, hit: 0, rate: 16000, ch: 1 },
  'eclipse': { secs: 6.6, db: -6.9, hit: 4.3, rate: 24000, ch: 2 },
  'fly': { secs: 3.75, db: -1.5, hit: 2.9, rate: 32000, ch: 2 },
  'gaze': { secs: 2.6, db: -1.1, hit: 1.12, rate: 24000, ch: 2 },
  'go-in': { secs: 3.9, db: -6.2, hit: 1.7, rate: 24000, ch: 2 },
  'go-long': { secs: 7.7, db: -8.2, hit: 3.05, rate: 24000, ch: 2 },
  'go-out': { secs: 4.1, db: -8.1, hit: 1.7, rate: 24000, ch: 2 },
  'go-short': { secs: 4.2, db: -8.3, hit: 1.7, rate: 24000, ch: 2 },
  'gusts': { secs: 13.6, loop: [0.147583, 13.547583], db: -8.1, hit: 0, rate: 16000, ch: 2 },
  'him': { secs: 17.2, loop: [0.065937, 17.065938], db: -10, hit: 0, rate: 24000, ch: 2 },
  'hole': { secs: 19.2, loop: [0.085396, 19.085396], db: -9.6, hit: 0, rate: 24000, ch: 2 },
  'holo': { secs: 9.2, loop: [0.1, 9.1], db: -19, hit: 0, rate: 24000, ch: 2 },
  'holo-on': { secs: 2.1, db: -11.1, hit: 0.447, rate: 24000, ch: 2 },
  'house': { secs: 12.7, loop: [0.062792, 12.562792], db: -13, hit: 0, rate: 24000, ch: 1 },
  'knock-a': { secs: 4.8, db: -13.6, hit: 0.06, takes: [[0, 0.56], [0.6, 0.56], [1.2, 0.56], [1.8, 0.56], [2.4, 0.56], [3, 0.56], [3.6, 0.56], [4.2, 0.56]], rate: 16000, ch: 2 },
  'knock-b': { secs: 4.8, db: -17.8, hit: 0.06, takes: [[0, 0.56], [0.6, 0.56], [1.2, 0.56], [1.8, 0.56], [2.4, 0.56], [3, 0.56], [3.6, 0.56], [4.2, 0.56]], rate: 16000, ch: 2 },
  'land': { secs: 2.3, db: -7.6, hit: 0.327, rate: 24000, ch: 1 },
  'mosh': { secs: 3.4, db: -6.2, hit: 1.5, rate: 24000, ch: 2 },
  'press': { secs: 1.8, db: -1.2, hit: 0.06, rate: 32000, ch: 1 },
  'pulse': { secs: 14.1, db: -15.6, hit: 1.591, takes: [[0, 4.65], [4.7, 4.65], [9.4, 4.65]], rate: 24000, ch: 2 },
  'r-creative': { secs: 13.2, loop: [0.097896, 13.097896], db: -9.9, hit: 0, rate: 24000, ch: 1 },
  'r-cut': { secs: 12.7, loop: [0.166875, 12.666875], db: -9.9, hit: 0, rate: 24000, ch: 1 },
  'r-grade': { secs: 12.2, loop: [0.127021, 12.127021], db: -10, hit: 0, rate: 24000, ch: 1 },
  'r-hall': { secs: 14.2, loop: [0.124125, 14.124125], db: -10, hit: 0, rate: 24000, ch: 1 },
  'r-technical': { secs: 13.2, loop: [0.122938, 13.122938], db: -10, hit: 0, rate: 16000, ch: 1 },
  'space': { secs: 16.6, loop: [0.128188, 16.528187], db: -15.4, hit: 0, rate: 16000, ch: 2 },
  'train': { secs: 17.56, loop: [0.150562, 17.510562], db: -12.9, hit: 0, rate: 16000, ch: 2 },
  'wind': { secs: 18.2, loop: [0.107313, 18.107312], db: -6.9, hit: 0, rate: 16000, ch: 2 },
  'words': { secs: 1.68, db: -14.7, hit: 0.04, takes: [[0, 0.4], [0.42, 0.4], [0.84, 0.4], [1.26, 0.4]], rate: 24000, ch: 1 },
};
