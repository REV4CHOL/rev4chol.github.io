# The teddy has one size on every screen: the owner's PC is the measure

Owner, 2026-12-31: "I just have a check on other laptops, particularly a Macbook. ... the bear was too large too, same problem as tablet. We need to develop
some ways to ensure all bear's size, taking my PC as benchmark, to look the same".

## What was wrong

He was 283 px tall in every PC window, while the films shrink with the window. Beside them he was 1.4 times too large at 1920 px, 1.7 to 1.8 on a MacBook, twice on a
1366 px laptop. Tablets had a rule of their own, near the mark but not on it (0.91 to 1.12).

## The rule

His size is a part of the floor, like a film's: a dot of his is 1.8 px of the page at the scale THIS wall would open at in the owner's window (2560 x 1300, `atHome` in
`works/opening.ts`), whatever the window is. So he is the same share of a film on every screen, in every chapter, by mouse or by touch, and there is no number to add for a
new device. Ways weighed: a table of devices (never whole), a share of the window's area or width (tried for tablets, wrong by up to a tenth where a low window is what
limits the wall).

| screen | px tall |
|---|---|
| the owner's PC, 2560 | 283 |
| 1920 x 1080 | 206 |
| MacBook Pro 16 / 14 | 190 / 166 |
| MacBook Air 13 | 161 |
| 1366 x 768 | 140 |
| iPad Pro 12.9 on its side / upright | 149 / 111 |

A larger screen than theirs shows larger films, and a larger bear with them. This replaces the older word that he keeps one number of px on every PC window.

## With it

- Where the films are under nine tenths of their size on that PC, his outlines are drawn finer, as on a tablet (`works/teddy/fine.ts`): at so few px a dot he would look soft.
- The band round the wall that is his home, his steps and the room he keeps to the films go by his size, as before.
- Held by `tests/teddy.test.ts` over eighteen screens and three chapters, to a hundredth.
