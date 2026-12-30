/** THE FACTS AS THE SITE'S OWN FACE CUTS THEM (src/about/film/facts-cut.ts, read off in a browser): no face can be cut in these tests. A line: how wide its
 *  small word is, in heights of its capitals, then its letters: left cell, width, cells over a capital, cells under the foot. */
import type { RideGlyph, RideLine } from '../src/about/film/facts-ride';
export interface Cut { lines: RideLine[]; glyphs: RideGlyph[] }
const line = (word: number, letters: string): [number, number[][]] => [word, letters.split(' ').map((g) => g.split(',').map(Number))];
export function cut(rows: [number, number[][]][]): Cut {
  const lines: RideLine[] = [], glyphs: RideGlyph[] = [];
  rows.forEach(([word, row], l) => { lines.push({ word, first: glyphs.length, count: row.length, wide: Math.max(...row.map(([x, w]) => x + w)) }); for (const [x, w, over, under] of row) glyphs.push({ line: l, x, w, over, under }); });
  return { lines, glyphs };
}
const PLACE = line(4.08, '0,28,2,2 23,24,0,2 45,12,1,1 53,26,0,7 76,25,0,2 98,25,0,1 135,19,0,0 167,27,1,1 190,25,0,2 212,37,0,1 245,25,0,2 266,18,0,1 281,25,0,2');
const DATE = line(4.08, '0,28,2,2 25,28,1,1 54,17,3,3 71,28,2,2 96,28,1,1 124,17,3,3 141,27,2,1 164,28,2,2 189,28,2,2 214,28,2,2');
const YEAR = line(12.69, '0,27,2,1 23,28,2,2 48,27,2,1 71,27,1,2');
/** what about.json says today; a longer place; Vietnamese; one fact; a letter or three; as many as there is room for */
export const CUTS = {
  today: cut([PLACE,
    DATE,
    YEAR]),
  long: cut([line(4.08, '0,28,1,1 24,25,0,2 51,30,2,2 78,25,1,1 100,12,1,1 114,35,1,1 147,12,1,1 156,25,0,1 178,25,1,1 204,30,2,2 231,12,1,1 240,18,0,1 253,28,0,7 293,19,0,0 325,27,1,1 348,25,0,2 370,37,0,1 403,25,0,2 424,18,0,1 439,25,0,2 476,19,0,0 507,31,2,2 535,25,0,1 561,23,0,2 580,25,0,2 602,18,0,1 620,37,0,1 653,25,0,2 675,22,0,1 694,12,1,1 702,27,1,2 724,37,0,1 758,12,1,1 766,27,1,2 789,25,0,2'),
    DATE,
    YEAR]),
  viet: cut([line(5.11, '0,32,1,1 27,25,2,2 55,24,1,1 76,25,0,7 99,18,0,1 130,19,0,0 161,28,1,1 186,25,1,1 206,25,2,2 229,25,0,1 251,25,1,1 278,26,0,7 301,25,1,1 323,26,7,2 352,28,1,1 378,26,7,2 406,30,2,2 433,25,1,1 455,19,2,1 470,35,1,1 503,12,1,1 512,25,0,1 534,25,1,1'),
    line(9.47, '0,28,2,2 25,28,1,1 54,17,3,3 71,28,2,2 96,28,1,1 124,17,3,3 141,27,2,1 164,28,2,2 189,28,2,2 214,28,2,2'),
    line(12.61, '0,28,1,1 25,25,1,1 46,25,2,2 68,25,0,1 89,26,0,7 117,27,1,1 141,24,2,2 163,37,0,1 201,27,2,1 223,28,2,2 248,27,2,1 272,27,1,2')]),
  one: cut([line(4.08, '0,28,2,2 23,24,0,2 45,12,1,1 53,26,0,7 76,25,0,2 98,25,0,1')]),
  short: cut([line(0.86, '0,12,1,1'),
    line(0.86, '0,28,1,1 29,17,3,3 46,28,1,1'),
    line(0.86, '0,18,1,1')]),
  six: cut([PLACE,
    DATE,
    YEAR,
    line(9.47, '0,33,1,1 29,12,1,1 37,25,0,2 58,18,0,1 74,25,0,1 95,24,0,2 116,37,0,1 149,25,0,2 170,23,0,2 190,25,0,2 227,19,0,0 259,25,1,1 281,25,0,1 302,26,0,7 326,12,1,1 335,12,1,1 343,23,0,2 364,25,1,1'),
    line(5.17, '0,27,2,1 23,28,1,1 51,17,3,3 68,25,1,1'),
    line(7.33, '0,25,1,1 22,12,1,1 31,12,1,1 40,37,0,1 73,23,0,2 109,19,0,0 141,35,1,1 173,25,0,2 195,23,0,2 216,12,1,1 224,25,0,2 249,29,0,1 274,12,1,1 282,27,1,2 305,25,0,2 326,25,0,2 347,23,0,2')]),
};
