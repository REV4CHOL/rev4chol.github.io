/** THE CITY ON ITS RAIL, in dots: the row of the stops (trail.ts) as ten buildings on their cars, each what its scene shows,
 *  and the machine house that goes back. Drawn once, a dot to a px, as one sheet: a column a car, a row for how it stands to
 *  the visitor. Pure but for `trailSheet`; the letters below are inks, `INK` says which. */

/** A car's cell, dots; the building's first row in it. Under the building come the deck, the wheels and the rail. */
export const CELL_W = 22, CELL_H = 27, TOP = 2;
/** The machine house, dots: its cap on the left, a column that repeats under its word, its cab on the right. */
export const CAP_W = 3, CAB_W = 9;
/** How a car stands to the visitor, a row of the sheet each. */
export const STATES = ['ahead', 'been', 'here'] as const;
export type State = (typeof STATES)[number];

/** The ten buildings, in the story's order. #: the dark edge, b B r: body, its lit side, its rim. The rest are lights: w windows,
 *  k bone, y lime, m amber, p red, a c blue and cyan, v lavender; and l the lamp, lime where the visitor is. */
export const CITY: readonly (readonly string[])[] = [
  /* up to him */ [
    '..#################...',
    '..#rrrrrrrrrrrrrrr#...',
    '..#rpkpBBBBBBBkakb#.l.',
    '..#rBpBBBBBBBBBkBb#.#.',
    '..#rBBBvvvvvvvBBBb#.#.',
    '..#rBBvaaaaaaavBBb#.#.',
    '..#rBvaacccccaavBb#.#.',
    '..#rBvackk##ccavBb#.#.',
    '..#rBvackk###cavBb#.#.',
    '..#rBvac#####cavBb#.#.',
    '..#rBvacc###ccavBb#.#.',
    '..#rBvaacccccaavBb#.#.',
    '..#rBBvaaaaaaavBBb#.#.',
    '..#rBBBvvvvvvvBBBb#.#.',
    '..#rBBBBBBBBBBBBBb####',
    '..#rByyByyByyByyBb#rr#',
    '#######BBBBBBBBBBb#Bw#',
    '#rwBwb#BBBBBBBB####Bb#',
    '#rwBwb#BBBBBBBB#rwBwb#',
  ],
  /* the whole building, his photo over its roof */ [
    '.yy#####yy............',
    '.y#######y............',
    '.###kkk###..........l.',
    '.###kkk###..........#.',
    '.###kkk###.yyyyyyyy.#.',
    '.####k####.yyyyyyyy.#.',
    '.y#kkkkk#y..#....#..#.',
    '.yykkkkkyy..#....#..#.',
    '...#....#############.',
    '...#....#rrrrrrrrrrrr#',
    '...#....#rBwwBwwBwwbb#',
    '...#....#rBwwBwwBwwbb#',
    '...#....#rBBBBBBBBBbb#',
    '.########rppBaaBmmBbb#',
    '.#rrrrrr#rppBaaBmmBbb#',
    '.#rwwBwB#rBBBBBBBBBbb#',
    '.#rwwBwB#rBwwBwwBwwbb#',
    '.#rBBBBB#rBwwBwwBwwbb#',
    '.#rBBBBB#rBBBBBBBBBbb#',
  ],
  /* the dark room */ [
    '......................',
    '......................',
    '................l.....',
    '................#.....',
    '....####........#.....',
    '....#vv#........#.....',
    '..##################..',
    '.#rrrrrrrrrrrrrrrrrr#.',
    '.#b################b#.',
    '.#b#kkkkkkkkkkkkkk#b#.',
    '.#b#m#k#mm#k#mm#k##b#.',
    '.#b#m#p#mm#a#mm#y##b#.',
    '.#b#m#k#mm#k#mm#k##b#.',
    '.#b#m#p#mm#a#mm#y##b#.',
    '.#b#m#k#mm#k#mmmmm#b#.',
    '.#b#m#p#mmmmmmmmmm#b#.',
    '.#b#mmmmmmmmmmmmmm#b#.',
    '.#b################b#.',
    '.#bbbbbbbbbbbbbbbbbb#.',
  ],
  /* the cutting room */ [
    '..........l...........',
    '..#####...#....#####..',
    '.#kkkkk#..#...#kkkkk#.',
    '#kk#k#kk#.#..#kk#k#kk#',
    '#k##k##k#.#..#k##k##k#',
    '#kkkpkkk#.#..#kkkpkkk#',
    '#k##k##k#.#..#k##k##k#',
    '#kk#k#kk#.#..#kk#k#kk#',
    '.#kkkkk#..#...#kkkkk#.',
    '..#####...#....#####..',
    '.####################.',
    '.#rrrrrrrrrrrrrrrrrr#.',
    '.#kpkakmkykpkakmkykp#.',
    '.#kpkakmkykpkakmkykp#.',
    '.#rrrrrrrrrrrrrrrrrr#.',
    '.#rBBBBBBBBBBBBBBBBb#.',
    '.#rBwwBBwwBBwwBBwwBb#.',
    '.#rBwwBBwwBBwwBBwwBb#.',
    '.#rBBBBBBBBBBBBBBBBb#.',
  ],
  /* the great eye in the hall */ [
    '..........ll..........',
    '..........##..........',
    '.......########.......',
    '.....##rrrrrrrr##.....',
    '....#rrBBBBBBBBrr#....',
    '...#rBBBBBBBBBBBBr#...',
    '..#rBBBvvvvvvvvBBBr#..',
    '..#rBvvkkaaaakkvvBr#..',
    '.#rBvkkkacccckkkkvBr#.',
    '.#rvkkkac##k#ckkkkvr#.',
    '.#rvkkkac####ckkkkvr#.',
    '.#rBvkkkacccckkkkvBr#.',
    '.#rBBvvkkaaaakkvvBBr#.',
    '.#rBBBBvvvvvvvvBBBBr#.',
    '.#rBBBBBBBBBBBBBBBBr#.',
    '######################',
    '.#pk#rwwBwwwwBwwr#pk#.',
    '.#kp#rwwBwwwwBwwr#kp#.',
    '.#pk#rBBBBBBBBBBr#pk#.',
  ],
  /* behind him: he comes apart in blocks */ [
    '..............#####...',
    '..............#krv#...',
    '..............#rvv#...',
    '.##########...#vvv#...',
    '.#kkkkkkkk#...#####...',
    '.#rrvrvrvb#.####......',
    '.#rvrvrvvb#.#rv#.####.',
    '.#rrvrvrvb#.#vv#.#rv#.',
    '.#rvrvrvvb######.#vv#.',
    '.#rrvrvrvb#kk#...####.',
    '.#rvrvrvvb#rv#.l......',
    '.#rrvrvrv####..#yy##yy',
    '.#rvrvrvvb#....#y####y',
    '.#rrvrvrvvbkkk###.kk#.',
    '.#rvrvrvvvbrrv##.#kk#.',
    '.#rrvrvrvvbrvv##y#kk#y',
    '####vrvrvvbvv###ykkkky',
    '#rwB#vrvvvb######kkkk#',
    '#rwB#rvrvvb#rwwBwwBwb#',
  ],
  /* CREATIVE: its four rooms under a clapper */ [
    '.................####.',
    '.............####kk##.',
    '.........####kk##kk##l',
    '.....####kk##kk##kk###',
    '.####kk##kk##kk####..#',
    '.#k##kk##kk####......#',
    '.#k##kk####..........#',
    '.####################.',
    '.#rrrrrrrrrrrrrrrrrr#.',
    '.#rppppppppB#yyy#a##b#',
    '.#rpppmmpppB##kkkk##b#',
    '.#rppmmmmppB#aa#mmm#b#',
    '.#rp######pB##yyyy##b#',
    '.#rBBBBBBBBBBBBBBBBBb#',
    '.#r#pp#yy#aB#mmmmmm#b#',
    '.#r#pp#yy#aB#mm##mm#b#',
    '.#r#pp#yy#aB#m####m#b#',
    '.#r#pp#yy#aB#m####m#b#',
    '.#rBBBBBBBBBBBBBBBBBb#',
  ],
  /* TECHNICAL: layers over a screen of keys */ [
    '..........##..........',
    '.......##pppp##.....l.',
    '....##pppppppppp##..#.',
    '...#pppppppppppppp#.#.',
    '....##pppppppppp##..#.',
    '...#kk##pppppp##kk#.#.',
    '....##kkk####kkk##..#.',
    '...#aa##kkkkkk##aa#.#.',
    '....##aaa####aaa##..#.',
    '......###aaaa###....#.',
    '.####################.',
    '.#rrrrrrrrrrrrrrrrrr#.',
    '.#r##########k###Bwb#.',
    '.#r#aaaaaa###k###BBb#.',
    '.#r####yyyyyyk###Bwb#.',
    '.#r#mmmm#####kmm#BBb#.',
    '.#r######ppppkpp#Bwb#.',
    '.#r##########k###BBb#.',
    '.#rBBBBBBBBBBBBBBBBb#.',
  ],
  /* the facts, over the black hole */ [
    '......................',
    '......vvvvvvvvv.......',
    '....vvvvkkkkkvvvv.....',
    '...vvvkk#####kkvvv....',
    '..vvvk#########kvvv...',
    '..vvk###########kvv...',
    '.vvk#############kvv..',
    '.vvk#############kvvkk',
    '.vvk###########kkkkkkk',
    '.vvk#####kkkkkkkkkkkv.',
    'vvkkkkkkkkkkkkkkkvvv..',
    'kkkkkkkkkkkkkvvv#kvv..',
    'kkkkkvvvvv######kvv...',
    '..vvvk#########kvv....',
    '...vvvkk#####kkvvv....',
    '....vvvvkkkkkvvvv....l',
    '..#####vvvvvv#######.#',
    '..#rrrrrrrrrrrrrrrr#.#',
    '..#rBwwBwwBwwBwwBwb#.#',
  ],
  /* the board, and the hand that presses it */ [
    '.####################.',
    '.#yyy############yyy#.',
    '.#y######yy########y#.',
    '.#y######yy########y#.',
    '.########yy##########.',
    '.########yyyy########.',
    '.######y#yy#yy#y#####.',
    '.#####yy#yy#yy#yy####.',
    '.#####yyyyyyyyyyy####.',
    '.######yyyyyyyyyy####.',
    '.#y#####yyyyyyyy###y#.',
    '.#y######yyyyyy####y#.',
    '.#yyy############yyy#.',
    '.####################.',
    '....#r#........#r#..l.',
    '....#r#........#r#..#.',
    '..##################..',
    '..#rrrrrrrrrrrrrrrr#..',
    '..#rBwwBwwBwwBwwBwb#..',
  ],
];

/** The car: the legs its building stands up on (behind the building until it does), the deck with its light (o), the couplings
 *  to the next car, the wheels. Its first row is LEGS rows over the deck. */
export const LEGS = 3;
export const CAR: readonly string[] = [
  '......oo......oo......',
  '......oo......oo......',
  '......oo......oo......',
  '.oooooooooooooooooooo.',
  'r####################r',
  '.#rv#rv#......#rv#rv#.',
  '.#vb#vb#......#vb#vb#.',
];

/** THE NUMBER OF THE SCENE (owner, 2026-12-31: "This one should indicate numbers for each shot too"), on a plate that hangs from the deck in front of the
 *  wheels, as on a locomotive: every number at the same height, on its own dark ground whatever goes by behind it. 3 x 5 dots a figure (the 1 of 10 is 2). */
export const PLATE_W = 9, PLATE_H = 9, CAR_H = CELL_H + 2;
const FIGURES: Readonly<Record<string, readonly string[]>> = {
  0: ['###', '#.#', '#.#', '#.#', '###'], 1: ['.#.', '##.', '.#.', '.#.', '###'], 2: ['###', '..#', '###', '#..', '###'], 3: ['###', '..#', '.##', '..#', '###'], 4: ['#.#', '#.#', '###', '..#', '..#'],
  5: ['###', '#..', '###', '..#', '###'], 6: ['###', '#..', '###', '#.#', '###'], 7: ['###', '..#', '.#.', '.#.', '.#.'], 8: ['###', '#.#', '###', '#.#', '###'], 9: ['###', '#.#', '###', '..#', '###'],
};
const SLIM = ['.#', '##', '.#', '.#', '.#'];
/** The plate of the number `n`: its rim (q), its ground (s) and the figures (d). */
export function plateOf(n: number): readonly string[] {
  const figures = n < 10 ? [FIGURES[n]] : [SLIM, FIGURES[n % 10]], rows = Array.from({ length: 5 }, (_, y) => figures.map((f) => f[y]).join('.')), side = (PLATE_W - 2 - rows[0].length) / 2;
  const ground = 's'.repeat(PLATE_W - 2), inside = [ground, ...rows.map((r) => ('s'.repeat(Math.floor(side)) + r.replace(/#/g, 'd').replace(/\./g, 's')).padEnd(PLATE_W - 2, 's')), ground];
  return [`.${'q'.repeat(PLATE_W - 2)}.`, ...inside.map((r) => `q${r}q`), `.${'q'.repeat(PLATE_W - 2)}.`].slice(0, PLATE_H);
}

/** The machine house at the head of the train, that goes back: its cap, the column under its word (s: the plate the word
 *  stands on), its cab. Each from the building's first row down to the wheels. */
const none = (n: number, w: number): string[] => Array.from({ length: n }, () => '.'.repeat(w));
export const CAP: readonly string[] = [...none(6, 3), '.##', '#rr', ...Array.from({ length: 10 }, () => '#rs'), '#rr', '.oo', '.##', '..#', '..#'];
export const PLATE: readonly string[] = [...none(6, 1), '#', 'r', ...Array.from({ length: 10 }, () => 's'), 'r', 'o', '#', '.', '.'];
export const CAB: readonly string[] = [
  '.....l...', '.....#...', '#######..', '#rrrrr#..', '#rBBBb#..', '#rwwBb#..', '#rwwBb##.', '#rwwBbrr#',
  '#rBBBbBw#', '#rBBBbBw#', '#rpBpbBb#', '#rpBpbBb#', '#rpBpbBb#', '#rpBpbBb#', '#rpBpbBb#', '#rpBpbBb#',
  '#rBBBbBb#', '#rBBBbBb#', '#rrrrrrr#', 'oooooooo.', '########r', 'rv#..#rv#', 'vb#..#vb#',
];

/** The inks, [ahead, been, here]. Ahead all is asleep: no windows and no lamp on its mast, and what glows later is a violet
 *  shape; been, they are there, lit and gold; here, everything burns and the lamp and the deck are lime. */
const LIME = '#C8FF00', GOLD = '#F0B03A';
const INK: Readonly<Record<string, readonly [string, string, string]>> = {
  '#': ['#07050F', '#07050F', '#07050F'],
  b: ['#120D26', '#1D1645', '#2B2070'],
  B: ['#1B1539', '#2A2063', '#3F2F9E'],
  r: ['#5D4F93', '#8876CB', '#D2C6FF'],
  w: ['#1B1539', GOLD, '#FFD968'],
  k: ['#7265A6', '#CFC8DE', '#F6F2FF'],
  y: ['#4F437F', '#8AA636', LIME],
  m: ['#42376F', '#C9782C', '#FF9F3D'],
  p: ['#3E336B', '#B93A63', '#FF4A78'],
  a: ['#3E336B', '#3C78D0', '#4AA3FF'],
  c: ['#5D4F93', '#7CC4E0', '#A6ECFF'],
  v: ['#4A3E7C', '#7462BC', '#A08CFF'],
  s: ['#0B0818', '#0B0818', '#0B0818'],
  q: ['#4A3E7C', '#8876CB', LIME],
  d: ['#A79BD8', '#F6F2FF', LIME],
  o: ['#30275B', '#7A66AE', LIME],
  l: ['', GOLD, LIME],
};

/** Every dot of the sheet, one by one: a row a state; the ten buildings, the machine house's long side (cap and plate, as long as
 *  a word may be) and its cab; and under those rows the ten cars, each with its number, a row a state, CAR_H high. */
export const LONG_W = 120, CARS_Y = CELL_H * STATES.length, SHEET_W = CELL_W * CITY.length + LONG_W + CAB_W, SHEET_H = CARS_Y + CAR_H * STATES.length;
export function sheetDots(dot: (x: number, y: number, colour: string, a: number) => void): void {
  STATES.forEach((_, s) => {
    const draw = (rows: readonly string[], x: number, y: number, from = s * CELL_H) => rows.forEach((row, j) => [...row].forEach((c, i) => { if (c !== '.' && INK[c][s]) dot(x + i, from + y + j, INK[c][s], 1); }));
    CITY.forEach((rows, n) => {
      draw(rows, n * CELL_W, TOP);
      draw(CAR, n * CELL_W, TOP + CITY[0].length - LEGS, CARS_Y + s * CAR_H);
      draw(plateOf(n + 1), n * CELL_W + Math.ceil((CELL_W - PLATE_W) / 2), CAR_H - PLATE_H, CARS_Y + s * CAR_H);
      // (the lamp's light round it)
      if (s === 2) rows.forEach((row, j) => [...row].forEach((c, i) => {
        if (c === 'l') for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if ((row[i + dx] ?? '#') === '.' && (dy === 0 || (rows[j + dy]?.[i] ?? '.') === '.')) dot(n * CELL_W + i + dx, s * CELL_H + TOP + j + dy, LIME, 0.45);
      }));
    });
    const at = CITY.length * CELL_W;
    draw(CAP, at, TOP);
    for (let i = CAP_W; i < LONG_W; i++) draw(PLATE, at + i, TOP);
    draw(CAB, at + LONG_W, TOP);
  });
}

/** The sheet as a picture's address ('' where a canvas gives none: film.css has a plain mark for that). */
export function trailSheet(): string {
  const c = document.createElement('canvas');
  c.width = SHEET_W; c.height = SHEET_H;
  const g = c.getContext('2d');
  if (!g) return '';
  sheetDots((x, y, colour, a) => { g.globalAlpha = a; g.fillStyle = colour; g.fillRect(x, y, 1, 1); });
  return c.toDataURL('image/png');
}
