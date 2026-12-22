# WORK is the landing page, sorted by role (design, 2026-12-23)

## The owner's words

"ALso i have had feedbacks from people, they told me: 1. I should sort my work through categories (Colorist, editor,
etc.). Please no 1st AD and Sound Designer tho, cuz those are not my mains. 2. My Works are being organised in
jumbled-up organisation, so they dont know wtf they should be looking at. 3. I believe we should disable the HOMEPAGE,
and let our viewers land straight on the WORK page instead. Now the WORK page has become our landing page."

"Just auto go with your recommended options, but be sure to record the other options." The owner was asleep while
this round ran: every choice below is the recommended option, and each section ends with the options not taken.

## 1. Four categories

WORK's chapters become the four roles of the site's own tagline ("AI generalist, colorist, editor, filmmaker"). A film
stands in every category it belongs to.

| Tab | Key (address) | Who is in it | Films today |
|---|---|---|---|
| CH·01 COLORIST | `human` (the default; no `ch` in the address) | the role line has `Colorist` | 20 |
| CH·02 EDITOR | `editor` | the role line has `Editor` | 12 |
| CH·03 FILMMAKER | `filmmaker` | the role line has `Director` (the films DIRECTED BY the site's name) | 11 |
| CH·04 AI | `machine` | `category` is `machine` | 8 |

- The role line is split on `/` and compared word for word, whatever the capitals: `AI Lead`, `1st AD`, `VFX Artist`,
  `Sound Designer` and `AI Generalist` match nothing. 1st AD and Sound Designer are never categories (the owner's
  word). They stay in a film's own credit line, as the owner wrote them.
- A held place (a blank entry without a role) stands in the category of its `category` field: `human` in COLORIST,
  `machine` in AI.
- The rule lives in `src/lib/roles.ts` (`channelsOf(p)`): no other file reads `.role` (a test pins that).
- The keys `human` and `machine` stay: every shared link (`works.html?ch=machine`), history entry, wall file and
  remembered place keeps working. On reading an address, `colorist` means `human`, `ai` means `machine` and
  `director` means `filmmaker`; the page always writes the four keys of the table.
- The tab's small line reads `CH·0N ▪ n FILMS` on every tab (it read `n MORE FILMS` on the tab not shown: false once
  films repeat). The big toggle still reads `LIST ALL 23 FILMS`: 23 films, each counted once.
- The label is FILMMAKER, not DIRECTOR: the owner took Director out of the role lines on 2026-11-25 ("I dont want it
  to be in ROLE anymore") and their tagline says filmmaker. Each pane in that tab carries its gold `DIRECTED BY` line.

Options not taken: tabs A to Z (AI first: the landing would open on 8 films instead of 20); AI second as today;
exclusive categories (each film in one tab only, by its first role: hides most of the editing and directing work);
filter chips that dim panes in place inside the two old chapters; an ALL tab; a tab named DIRECTOR; a tab AI
GENERALIST holding only the three films with that role; renaming the keys to `colorist` and `ai`; removing 1st AD and
Sound Designer from the films' credit lines too.

## 2. What a visitor sees first

- The floor (computer, tablet): the tabs stand as before at the foot, with a small kicker before them, `BY ROLE ::`,
  in the micro voice (the site's own `LABEL ::` way), so a first-time visitor knows the tabs are the sorting. The four
  tabs stay on one row from 900 px of width; under it they wrap to two rows of two and the rooms that assume one row
  (`PREVIEW_FOOT`, the captions' foot, the cast's foot) follow the tabs' real height.
- The phone's strip: the foot holds the four categories and LIST. All five controls fit 320 px of width with press
  areas of 44 px, no sideways scroll, the shown category clearly marked (a chapter's name still stands bigger than its
  `CH·0N` label).
- Order inside a category:
  - the floor keeps its way (the file's order, the featured cluster in the middle);
  - the phone's strip: the films of the tab's home kind that carry a `phoneOrder`, in that order; then the other kind's
    numbered films in their order; then the rest in the file's order. Home is `machine` for AI and `human` for the
    other three. So COLORIST opens on the owner's eight (TEMPTATION, PHILIA, ...), then DEATHMAN, JAECOO J5, KATARA,
    then the rest; AI opens on its four as before;
  - THE LIST: four groups in the tabs' order, each A to Z, a film repeating under each category it belongs to; opened
    from a category it starts at that category's heading; a row remembers its group, so Back returns to the same row
    in the same group.
- A `position` pin counts only on the AI floor (all three pins were made there).
- Every screen still opens on the whole category (the tablet's fit, the computer's zoom floor).
- The loops: the rule stands (a machine that is not weak plays every pane's own loop), so the cap rises with the
  largest category: 20. A weak machine plays the wall video: `human.mp4` is rebuilt with the 20 Colorist films,
  `machine.mp4` stays byte for byte, and EDITOR and FILMMAKER borrow the `human` wall (their films are in it; a pane
  without a tile plays its own loop).

Options not taken: the floor A to Z; the floor in the strip's order; THE LIST showing only the category in view; THE
LIST as one flat A to Z list of 23 with roles; THE LIST as the landing view; four wall videos; no wall for EDITOR and
FILMMAKER (weak machines would show posters); keeping the loop cap at 15 (five panes would stand still); new
per-category order fields in the content file.

## 3. The homepage is disabled

- `/` (`index.html`) serves the WORK page itself: the same body and the same script as `works.html`, with the landing's
  own head (title `REVACHOL`, its description, `og:url` and canonical `/`), so a pasted link to the site still reads
  REVACHOL. No redirect. A test holds the two documents equal outside those head lines.
- `works.html` stays (every old link, the film pages' way back).
- The old homepage is kept whole at `home.html`, linked from nowhere, with `noindex`, its own canonical and `og:url`,
  title `HOMEPAGE — REVACHOL`. Nothing of its code is deleted: one line in `site.json` and one page input bring it
  back.
- HOMEPAGE leaves the header (`site.json`). The header reads WORK, ABOUT, CONTACT, STORY. The brand goes to `/`.
- A press on the brand or on WORK while WORK is the page changes nothing (no reload through the loading screen).
- The glide between pages starts at WORK: ABOUT's way back is WORK; `/`, `/index.html` and `/works.html` are one stop.
- The 404 page keeps one way on, `BACK TO ALL FILMS ▸`, to `/`.
- The sitemap lists `/` once for WORK (not `/works.html` too), and never `home.html`.
- Every head list in the tests and in HOW-TO-EDIT counts `home.html` (nine heads with the link picture's tags, eight
  with the music boot).

Options not taken: `index.html` as an instant redirect to `works.html` (a second load, link readers see the redirect
page); `/` as the one address with every WORK link rewritten to it; deleting the homepage and its code; keeping
HOMEPAGE in the header pointing at WORK; a statement of the name and roles added on top of WORK (the four tabs already
say the tagline).

## 4. Not changed

The film page (its `P·NN/NN`, its next-film chain over all 23 films in the file's order, its way back), the loading
screen, the wall's transition glitches, the cast on the floor, `phoneOrder` in the content file, every film's credit
line.

## 5. Checks

Type gate, the whole test suite, the build; the harness gates (phone, routes, tablet, the loaders, the hold rigs) with
their expectations moved to the four categories from a list written before the run; walkthroughs of `/`, the four
tabs, THE LIST, a film and Back, on a phone, a tablet and a computer; the live site after the push.
Not provable here: Safari, a real device, the load of 20 loops on a middling computer.
