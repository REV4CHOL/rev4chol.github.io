# CODER: a fourth category in WORK (2026-12-31)

Owner: "Work section: Develop a new section call "Coder". This section still retains the same UI/UX as other sections
within WORK. / I code a lot of apps. This section is supposed to bring them onto our platform. But we will get into this
later. Just make the section for me first".

Asked, with three pictures of the real page, what its wall shows until the apps come (A: nine dark screens, B: nine screens
that say so, C: no screens at all), the owner chose "C: Open floor".

## What it is

- A fourth tab, CODER, after AI, with the same floor, wheel, drag, teddy, god, meadow, robots, sounds and addresses as the
  others: `?ch=coder`. The site still opens on COLORIST.
- On a computer and a tablet: the floor with no screen on it. On a phone: a black strip over the tabs.
- On a phone's foot the tabs stand two and two: AI and CODER on top, EDITOR and COLORIST under them, as the owner placed
  those ("EDITOR AND COLORIST SHOULD BE BOTTOM, and AI on top"). On its side: EDITOR, COLORIST, AI, CODER, LIST in one row.

## What it is not

- No way for an app to come in: no field, no rule, no page. `channelsOf` leads nothing to `coder`, whatever a film's role
  says. That is the owner's to open.
- No made-up app, no "coming soon", no number: the small line over the name reads `APPS` until there is one, then `1 APP`,
  `7 APPS` (`countLine`).

## How

- `works/open-floor.ts` `floorStream(items)`: a category's own entries, or nine gaps when it has none. The meadow, the
  teddy's home, the god's seat, the opening's scale and the reach of a drag are all measured from the wall, so an empty
  category keeps the room of one, three by three; the gaps are measured and never drawn. The first entry takes its place.
- `world.ts` hands the gaps to what measures (the opening, the teddy's `round`) and nothing to what draws or avoids: no
  pane, no dark plate, `mid` null for the god.
- With no film to have the focus, the god, his rails and the clouds are sharp from the opening (a computer's opening gives
  the films the focus elsewhere).
- The legend keeps its first two pieces there (how to move and to zoom): there is no film to preview or open.
- THE LIST has no heading for a category with nothing in it, as before.
- The teddy keeps to the ground he has on the other tabs, round the room of the wall (`round` in teddy/plan.ts). Let into the
  open middle he sat on the god's rails at a quarter of his places there, and the city ran through him; now it is as on the
  other tabs, and nothing of his covers the god or the train. He leaves out the four acts that need a film's edge.

## Design calls made on the owner's behalf

The tab's place (last) and the phone's pairs; `APPS` with no zero; the shorter legend; the sharp god; the room of nine kept; the teddy
round the edge, not in the middle.

## Checked

Headless Chrome, never Safari or a real device. The row of four is 505 px: one line from 641 px up, 50 px clear of the
timecode at 1048. A frame on a 2561 x 1301 canvas at FULL: 20 draw calls against COLORIST's 29, 30 texture binds against
96, no picture uploads, the main thread 5 % busy against 12. On a machine slowed six times and on a slowed tablet: 60
frames a second, 39 % against 47 and 29 against 37. Eight tab changes: one floor alive, the heap 11.2 to 12.7 MB.
