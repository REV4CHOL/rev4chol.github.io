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
export const SET = '4eae4bba';
export const SOUNDS: Partial<Record<Loop | Cue, Sounding>> = {
  'back': { secs: 1.5, db: -11.1, hit: 0.253, rate: 24000, ch: 2 },
  'call': { secs: 3.8, db: -15.9, hit: 0.13, rate: 16000, ch: 2 },
  'city': { secs: 15.2, loop: [0.166813, 15.166813], db: -14.9, hit: 0, rate: 16000, ch: 2 },
  'eclipse': { secs: 6.6, db: -7.9, hit: 3.3, rate: 16000, ch: 2 },
  'fly': { secs: 3.75, db: -1.9, hit: 2.9, rate: 24000, ch: 2 },
  'gaze': { secs: 3.4, db: -11.3, hit: 0.978, rate: 24000, ch: 2 },
  'go-in': { secs: 3.9, db: -8.9, hit: 1.7, rate: 24000, ch: 2 },
  'go-long': { secs: 7.7, db: -8.6, hit: 3.05, rate: 16000, ch: 2 },
  'go-out': { secs: 4.1, db: -8.8, hit: 1.7, rate: 24000, ch: 2 },
  'go-short': { secs: 4.2, db: -8.3, hit: 1.7, rate: 24000, ch: 2 },
  'him': { secs: 21.2, loop: [0.127521, 21.127521], db: -8.4, hit: 0, rate: 24000, ch: 2 },
  'hole': { secs: 19.2, loop: [0.133667, 19.133667], db: -6.9, hit: 0, rate: 16000, ch: 2 },
  'holo': { secs: 12.2, loop: [0.1, 12.1], db: -21.8, hit: 0, rate: 16000, ch: 2 },
  'holo-on': { secs: 2.1, db: -8.6, hit: 0.237, rate: 24000, ch: 2 },
  'house': { secs: 12.7, loop: [0.157229, 12.657229], db: -15.9, hit: 0, rate: 16000, ch: 2 },
  'knock-a': { secs: 4.8, db: -16.2, hit: 0.06, takes: [[0, 0.56], [0.6, 0.56], [1.2, 0.56], [1.8, 0.56], [2.4, 0.56], [3, 0.56], [3.6, 0.56], [4.2, 0.56]], rate: 16000, ch: 2 },
  'knock-b': { secs: 4.8, db: -20.8, hit: 0.06, takes: [[0, 0.56], [0.6, 0.56], [1.2, 0.56], [1.8, 0.56], [2.4, 0.56], [3, 0.56], [3.6, 0.56], [4.2, 0.56]], rate: 16000, ch: 2 },
  'land': { secs: 2.3, db: -10.9, hit: 0.36, rate: 16000, ch: 2 },
  'mosh': { secs: 3.4, db: -4, hit: 1.5, rate: 48000, ch: 2 },
  'press': { secs: 1.8, db: -4, hit: 0.06, rate: 24000, ch: 2 },
  'pulse': { secs: 14.1, db: -13.6, hit: 1.746, takes: [[0, 4.65], [4.7, 4.65], [9.4, 4.65]], rate: 24000, ch: 2 },
  'r-creative': { secs: 13.2, loop: [0.100896, 13.100896], db: -4.7, hit: 0, rate: 24000, ch: 2 },
  'r-cut': { secs: 12.7, loop: [0.148021, 12.648021], db: -9.9, hit: 0, rate: 24000, ch: 2 },
  'r-grade': { secs: 12.2, loop: [0.145833, 12.145833], db: -9.9, hit: 0, rate: 24000, ch: 2 },
  'r-hall': { secs: 14.2, loop: [0.166167, 14.166167], db: -9.9, hit: 0, rate: 16000, ch: 2 },
  'r-technical': { secs: 13.2, loop: [0.129604, 13.129604], db: -9.9, hit: 0, rate: 16000, ch: 2 },
  'space': { secs: 23.2, loop: [0.169729, 23.169729], db: -15.4, hit: 0, rate: 16000, ch: 2 },
  'train': { secs: 17.2, loop: [0.169729, 17.169729], db: -12.9, hit: 0, rate: 16000, ch: 2 },
  'wind': { secs: 18.2, loop: [0.15325, 18.15325], db: -14.9, hit: 0, rate: 16000, ch: 2 },
  'words': { secs: 1.68, db: -14.6, hit: 0.04, takes: [[0, 0.4], [0.42, 0.4], [0.84, 0.4], [1.26, 0.4]], rate: 24000, ch: 2 },
};
