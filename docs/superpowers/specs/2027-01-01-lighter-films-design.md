# WORK's films, made lighter

2027-01-01. The owner was asked whether WORK's video should be made lighter without a visible drop in quality: "yep". On the
stills: PC and Mac "Yes, small first", iPad "Yes, half-size first".

## What it was

At the opening a whole category lies in the window. A strong computer fetched every film's loop for it (COLORIST: fifteen files,
21.5 MB) though a pane there is 180 to 400 of the screen's rows tall and a loop 534 to 1280. Tablets and weaker computers
play one wall video (14.3 MB, AI's 16.6).

## What it is

- **Small loops** (`src/lib/small-loops.ts`, `scripts/make-small-loops.mjs`, `public/content/small/`): each loop has copies of
  270 and 400 rows (a vertical film's 540 and 800), the same frames at the same times. On a floor of own loops a pane opens with the
  lightest copy that fills it, drawn at most a tenth over its size, or with the loop itself where none does (a very large window).
- **The step up** (`src/works/tile.ts` refine, `src/works/catch-up.ts`): a pane that has stood larger than its copy can show
  for 200 ms (pointed at, zoomed in on) fetches its loop beside the copy, which plays on. Once the loop plays the same moment it
  is drawn instead. At most three at a time; called off if the pointer leaves first; never back down.
- **When something is missing**: a copy made from another loop than the one on disk is not listed; a copy that will not load
  gives way to the loop; a loop that fails beside its copy leaves the copy playing.
- **The wall videos** are packed harder (x264 `veryslow`, CRF 26 and 27, a key frame every 4 s): 8.7 and 12.0 MB, same size,
  same layout. The half-size wall the owner had picked on a still was visibly softer on a tablet when looked at three times enlarged
  (VMAF 85 against 98), so the tablet keeps the full-size wall, lighter (95), with nothing to swap when one zooms in.
- **Unchanged**: the loops, the film pages, the phone's strip (there a film fills the screen's width and uses every row it
  has), and the pointed pane beside a wall, which plays its loop.

## Checks

The copies are tested against the loops on disk (`tests/small-loops.test.ts`), the pane on stand-in videos
(`tests/pane-poster.test.ts`), and the built floor in a browser, frame by frame: no blink, the picture's time within a frame or
two, on a fast line and on a slow one.
