# The MOTION switch leaves the site

Owner, 2026-12-31: "remove the motion on-off button entirely from our website", then "along with the motion on-off
function too".

## What goes

- The `MOTION ON / OFF` button in the top-right row of every page. The row reads `SFX · MUSIC`.
- What it did: the still version of every page, the class it set on `<html>`, the choice it kept in the visitor's
  browser, the line in each page's head that applied that choice before the first paint, and `src/lib/motion.ts`.
- Every branch that asked "is the page still?", in the code and in the styles, together with what only that branch used.

## What stays

- Things that stand still for another reason: the weak-machine tier (LITE), a page out of sight, a film that is awake on
  the floor, lost graphics, a browser that asks to save data.
- Back and Forward still open quickly, with no loading picture to wait for.
- The site still does not follow the system's "reduce animations" flag (the owner's standing rule).

## Someone who once chose MOTION OFF

Nothing reads the old choice any more, and the shared shell deletes it on their next visit: they get the moving site.
The archived ABOUT (`about-old.html`) is never edited and its head still reads that choice; it is cleared before a second
look.

## How it is checked

- `tests/always-moves.test.ts`: no switch, no still page and nothing that asks for one in any page or file; the old
  choice named once, where it is cleared; the system flag never asked.
- Every page opened headless as a visitor with the old choice kept: no switch, no still page, the page moves.
- Computed styles of every element, the build before against the build after: only the switch row may differ.
