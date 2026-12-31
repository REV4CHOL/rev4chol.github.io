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
export const SET = 'ce4765f7';
export const SOUNDS: Partial<Record<Loop | Cue, Sounding>> = {
  'aura': { secs: 11.7, loop: [0.166937, 11.666937], db: -13.3, hit: 0, rate: 24000, ch: 2 },
  'back': { secs: 1.5, db: -8.9, hit: 0.194, rate: 24000, ch: 1 },
  'bolt': { secs: 13.8, db: -3.6, hit: 0.06, takes: [[0, 3.4], [3.45, 3.4], [6.9, 3.4], [10.35, 3.4]], rate: 32000, ch: 1 },
  'call': { secs: 3.8, db: -13.6, hit: 0.088, rate: 16000, ch: 2 },
  'city': { secs: 15.2, loop: [0.068333, 15.068333], db: -11.9, hit: 0, rate: 16000, ch: 1 },
  'eclipse': { secs: 7, db: -1.8, hit: 4.3, rate: 32000, ch: 2 },
  'fly': { secs: 10, loop: [5.4, 8.8], db: -4.8, hit: 0, rate: 24000, ch: 2 },
  'gaze': { secs: 2.6, db: -1.1, hit: 1.12, rate: 24000, ch: 2 },
  'go-in': { secs: 3.9, db: -6.2, hit: 1.7, rate: 24000, ch: 2 },
  'go-long': { secs: 7.7, db: -8.2, hit: 3.05, rate: 24000, ch: 2 },
  'go-out': { secs: 4.1, db: -8.1, hit: 1.7, rate: 24000, ch: 2 },
  'go-short': { secs: 4.2, db: -8.3, hit: 1.7, rate: 24000, ch: 2 },
  'grip': { secs: 10, db: -5, hit: 2.4, takes: [[0, 5], [5, 5]], rate: 24000, ch: 1 },
  'gusts': { secs: 13.6, loop: [0.147583, 13.547583], db: -8.1, hit: 0, rate: 16000, ch: 2 },
  'heave': { secs: 10.8, db: -5.5, hit: 0.9, takes: [[0, 3.6], [3.6, 3.6], [7.2, 3.6]], rate: 24000, ch: 1 },
  'him': { secs: 16.2, loop: [0.167271, 16.167271], db: -13.4, hit: 0, rate: 24000, ch: 2 },
  'hole': { secs: 18.2, loop: [0.139604, 18.139604], db: -9.9, hit: 0, rate: 24000, ch: 2 },
  'hole-deep': { secs: 14.2, loop: [0.098562, 14.098562], db: -15.1, hit: 0, rate: 16000, ch: 1 },
  'holo': { secs: 9.2, loop: [0.1, 9.1], db: -19, hit: 0, rate: 24000, ch: 2 },
  'holo-on': { secs: 2.1, db: -11.1, hit: 0.447, rate: 24000, ch: 2 },
  'house': { secs: 12.7, loop: [0.062792, 12.562792], db: -13, hit: 0, rate: 24000, ch: 1 },
  'knock-a': { secs: 4.8, db: -13.6, hit: 0.06, takes: [[0, 0.56], [0.6, 0.56], [1.2, 0.56], [1.8, 0.56], [2.4, 0.56], [3, 0.56], [3.6, 0.56], [4.2, 0.56]], rate: 16000, ch: 2 },
  'knock-b': { secs: 4.8, db: -17.8, hit: 0.06, takes: [[0, 0.56], [0.6, 0.56], [1.2, 0.56], [1.8, 0.56], [2.4, 0.56], [3, 0.56], [3.6, 0.56], [4.2, 0.56]], rate: 16000, ch: 2 },
  'land': { secs: 2.3, db: -7.6, hit: 0.327, rate: 24000, ch: 1 },
  'leap': { secs: 6.9, db: -7.2, hit: 1.6, takes: [[0, 3.4], [3.45, 3.4]], rate: 32000, ch: 1 },
  'line-back': { secs: 1.2, db: -7.8, hit: 0.5, rate: 32000, ch: 1 },
  'line-fly': { secs: 6.6, db: -7.1, hit: 1.29, takes: [[0, 1.6], [1.65, 1.6], [3.3, 1.6], [4.95, 1.6]], rate: 32000, ch: 1 },
  'line-land': { secs: 18.3, db: -6.4, hit: 0.05, takes: [[0, 3], [3.05, 3], [6.1, 3], [9.15, 3], [12.2, 3], [15.25, 3]], rate: 32000, ch: 1 },
  'mass': { secs: 12.4, loop: [0.088875, 12.288875], db: -5.3, hit: 0, rate: 24000, ch: 1 },
  'mosh': { secs: 13, db: -6.7, hit: 2.2, rate: 24000, ch: 2 },
  'press': { secs: 1.9, db: -11.4, hit: 0.06, rate: 16000, ch: 2 },
  'pulse': { secs: 22.4, db: -2.9, hit: 1, takes: [[0, 5.6], [5.6, 5.6], [11.2, 5.6], [16.8, 5.6]], rate: 32000, ch: 1 },
  'pulse-near': { secs: 22.4, db: -2.1, hit: 1, takes: [[0, 5.6], [5.6, 5.6], [11.2, 5.6], [16.8, 5.6]], rate: 32000, ch: 1 },
  'r-creative': { secs: 13.2, loop: [0.097896, 13.097896], db: -9.9, hit: 0, rate: 24000, ch: 1 },
  'r-cut': { secs: 12.7, loop: [0.166875, 12.666875], db: -9.9, hit: 0, rate: 24000, ch: 1 },
  'r-grade': { secs: 12.2, loop: [0.127021, 12.127021], db: -10, hit: 0, rate: 24000, ch: 1 },
  'r-hall': { secs: 14.2, loop: [0.124125, 14.124125], db: -10, hit: 0, rate: 24000, ch: 1 },
  'r-technical': { secs: 13.2, loop: [0.122938, 13.122938], db: -10, hit: 0, rate: 16000, ch: 1 },
  'ripple': { secs: 9.15, db: -11.6, hit: 0.7, takes: [[0, 3], [3.05, 3], [6.1, 3]], rate: 32000, ch: 1 },
  'settle': { secs: 13.5, db: -2, hit: 0.25, takes: [[0, 4.5], [4.5, 4.5], [9, 4.5]], rate: 32000, ch: 1 },
  'space': { secs: 16.6, loop: [0.128188, 16.528187], db: -15.4, hit: 0, rate: 16000, ch: 2 },
  'strike': { secs: 5.5, db: -8.1, hit: 0.03, takes: [[0, 0.5], [0.55, 0.5], [1.1, 0.5], [1.65, 0.5], [2.2, 0.5], [2.75, 0.5], [3.3, 0.5], [3.85, 0.5], [4.4, 0.5], [4.95, 0.5]], rate: 32000, ch: 1 },
  'surge': { secs: 16, db: -3.6, hit: 4, takes: [[0, 8], [8, 8]], rate: 32000, ch: 1 },
  'train': { secs: 17.56, loop: [0.150562, 17.510562], db: -12.9, hit: 0, rate: 16000, ch: 2 },
  'wind': { secs: 18.2, loop: [0.107313, 18.107312], db: -6.9, hit: 0, rate: 16000, ch: 2 },
  'words': { secs: 1.68, db: -14.7, hit: 0.04, takes: [[0, 0.4], [0.42, 0.4], [0.84, 0.4], [1.26, 0.4]], rate: 24000, ch: 1 },
};
