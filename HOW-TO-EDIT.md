# HOW TO EDIT YOUR SITE (no coding needed)

Everything you will ever touch lives in ONE folder: `public/content/`.
You never need to rebuild the site for content changes — edit, save, refresh.

## The map

    public/content/
      site.json         your name, menu labels, socials, email
      projects.json     the list of your films (order = order on the floor)
      projects/
        <slug>/         one folder per film
          poster.jpg    a still frame, 1280px wide (required)
          preview.mp4   3–5 s loop, 640px wide, silent (required) —
                        plays on the film's pane AND the top of its dossier.
                        ANY video filename works (mp4/webm/mov); only
                        hover.mp4 and your film file are reserved
          hover.mp4     8–15 s montage, 960px wide, silent (optional)
          film.mp4      the full film, only if you self-host it (optional)
          stills/       gallery images, 01.jpg, 02.jpg … (found by
                        themselves: no field to edit)

## Add a new film (5 steps)

1. Pick a slug: lowercase letters, digits, hyphens. Example: `midnight-run`.
2. Make the media. Easiest way — one command from any master file:
   You need ffmpeg installed once (winget install Gyan.FFmpeg).
   `powershell -ExecutionPolicy Bypass -File scripts/make-preview.ps1 -In "D:\path\master.mov" -Slug midnight-run`
   (Or export by hand using the recipes below.) Drop gallery stills into
   `projects/midnight-run/stills/` as `01.jpg`, `02.jpg`, …
3. Open `projects.json` and copy an existing entry. Change every field.
4. Save. Refresh the site. The new tile is on the floor. Before you publish,
   run `npm run walls` once (see "Change / reorder / remove" below) and
   `npm run threads` once (it makes the six small pictures the film's page
   hangs on its thread, from the film's stills).
5. If the site boots into **CONTENT ERROR**, read the message — it names the
   file, the project and the field that's wrong. Fix, save, refresh.

## Every field in projects.json

| Field | What it is | Example |
|---|---|---|
| slug | folder name, lowercase-with-hyphens | `"neon-dream"` |
| title | film title as shown. A film with a name in two languages is written `English / Vietnamese` (space, slash, space): the site stands it as two lines, the English name above and the Vietnamese name beneath it, smaller and in the film's accent colour (no slash shown). The film page's ticker and the browser tab run them with a dot between; screen readers keep the slash | `"Neon Dream"`, `"Temptation / Xiêu Lòng"` |
| short | optional: the film's name on the WORK floor only. It stands alone on the pane's strip (instead of the year and the slug) and in the caption beside the pane when you point at it (instead of the title). Leave it out normally; use it when the slug no longer names the film. When you copy an entry that has one, delete it or change it, or the new pane wears the old film's name | `"The Betrothal"` |
| year | number, no quotes | `2026` |
| role | your roles on the film, with ` / ` between them, in any order: the site shows them A to Z. Write `Director` among them when you directed the film: it is not shown as a role, the film gets the line **DIRECTED BY REVACHOL** above its roles instead (on its page and on its panes). This line also decides where the film stands in WORK: `Editor` puts it in EDITOR, `Colorist` in COLORIST (see "The categories" below) | `"Director / Colorist / Editor"` |
| runtime | free text; kept in the file, shown nowhere on the site | `"12:40"` |
| client | commissioning client — adds a CLIENT row to the spec sheet (leave out to hide) | `"Garena"` |
| artist | the performing artist — adds an ARTIST row to the spec sheet (leave out to hide) | `"Dung Hoang Pham / PHUCNAM"` |
| productionHouse | the production house that made the film: the film gets the gold line **PRODUCTION HOUSE** and that name directly under its **DIRECTED BY** line (in its place when no director is on record), everywhere that line stands: the spec sheet's row under DIRECTED BY, the readouts at the top of its page, its caption on the film wall, its row in THE LIST, its pane on a phone, and what a screen reader reads for the pane (leave it out to hide). Two names are written with ` / ` between them: the site draws its red cross there. A Vietnamese name is written with its accents | `"XPOKIT"`, `"Táo Hậu Kỳ"` |
| director | the film's director, when it is someone else: the film gets the line **DIRECTED BY** and that name above its roles, on its page and on its panes (leave it out when you directed the film yourself, or when there is no director to name). Two names are written with ` / ` between them (space, slash, space): the site draws its red cross there, as between two roles. A Vietnamese name is written with its accents | `"Khadarec [XPOKIT]"`, `"Minh Quốc / Myke"` |
| tags | list of words | `["short film","sci-fi"]` |
| accent | this film's color, hex | `"#C8FF00"` |
| tileSize | `"normal"` or `"large"` (large = FEATURED: the middle of the wall and the featured dress; its pane is no larger for it. A vertical film's pane stands two rows tall) | `"large"` |
| aspect | `"16:9"` (default), `"4:3"`, `"3:2"`, `"2.39:1"`, `"9:16"` or `"4:5"` (both vertical footage) — the floor pane AND the whole dossier (hero + stills) present in this ratio; the films of a row share its width by their shapes. A `"4:3"` or `"3:2"` film's hero stands between two rack panels. A `"9:16"` film gets the tall vertical pane (two pane rows high, its name up a spine on the left edge; featured, it stands in the right-hand column of the centre cluster), a vertical hero and a wall of portrait stills. A `"4:5"` film is vertical the same way, shown whole in its own 4:5 shape: its pane is two rows high too (a little wider than a 9:16 one, still narrower than a 16:9 pane), with the same spine, hero and portrait wall. Media for a `"4:5"` film: the poster at the loop's own picture size (never upscaled), the loop at its native size, stills 1280×1600 | `"4:3"` |
| focus | where the picture's subject sits, `"X% Y%"` — how far across, then how far down (`"0% 0%"` top-left, `"50% 50%"` the middle, the default). A phone shows each film in a pane half its screen high and crops the picture around this point; set it when the subject sits off the middle | `"60% 50%"` |
| category | the film's kind: `"machine"` for an AI film, which puts it in WORK's **AI** category, or `"human"` for any other (leave out = human). The other categories are read from its `role` | `"machine"` |
| credits | list of `{ "role": …, "name": … }` | |
| film | where the full film lives — see below | |
| stills | leave it out: the film's wall shows every picture in its `stills/` folder (up to 60) by itself. A list here would hold the wall to that list (a still added later would not show), and the tests refuse it | |
| bigStills | the stills that each take a full-width row on the film's wall, by their place on the wall, counted in number order (1 is the first picture, which is `01.jpg` when the numbers have no gaps); the others pair up between them. Leave it out for the usual two, two, one rhythm. A still wider than the film takes a full row of its own by itself, named or not | `[1, 6, 12]` |
| position | leave it out: nothing reads it since 2026-12-29. Every floor is laid out by itself: its rows all run the wall's whole width, and which films share a row is worked out so that every film gets a fair size whatever its shape, 4:3 as much as 21:9. The `large` films take the middle, a vertical film stands two rows high at the right. A film's place changes when films are added | |
| phoneOrder | the film's place on a **phone's** rolling strip in WORK, counted from 1 among the films of its kind (`category`): the films with a number come first, lowest first, and the films without one follow in this file's order. AI opens on the machine films' numbers and then the human films'; EDITOR and COLORIST on the human films' and then the machine ones'. Use each number once per kind. Leave it out for none. It changes nothing on a tablet or a computer, in THE LIST or in the next-film links | `1` |

**film** is the player that stands under the film's thread (the thin line of
film with a few of its stills), ready to play
(the platform's own thumbnail and play button; a press on it, or on the
picture at the top of the page, plays it). It is one of:
- `{ "type": "vimeo", "src": "https://vimeo.com/123456789" }`
- `{ "type": "youtube", "src": "https://youtu.be/XXXXXXXXXXX" }`
- `{ "type": "embed", "src": "<iframe …></iframe>" }` — Facebook, TikTok or
  Instagram. Facebook: paste its full Share ▸ Embed code (an `<iframe …>`)
  straight in; the player address is pulled out of it. TikTok and Instagram
  give a quote block and a script, not an iframe, so the site cannot read
  their embed code: write the player's address instead, TikTok's
  `https://www.tiktok.com/embed/v2/<video number>` (the long number at the
  end of the video's link) or Instagram's
  `https://www.instagram.com/reel/<code>/embed` (the code in the reel's
  link). A player from any other site is refused (see below); a new
  platform is one more name in `src/lib/embeds.ts` (`EMBED_HOSTS`)
- `{ "type": "local", "src": "film.mp4" }` — put `film.mp4` in the folder
- `null` — no film at all: the pane is a **placeholder** (its floor strip
  and its dossier say PLACEHOLDER). For a real film without a link, add
  one of the two flags below.
- a **list** of films, for a film in parts (two ads of one campaign, say):
  `[ { "type": "youtube", "src": "…", "label": "Digital Ad #1" },
  { "type": "youtube", "src": "…", "label": "Digital Ad #2" } ]` —
  every part stands at once, side by side on one row, numbered and
  labeled; one plays at a time, and when it ends the next one starts. Each part
  is written like a single film; `label` is optional.

For vimeo/youtube, `src` accepts a watch URL (`youtube.com/watch?v=…`,
`vimeo.com/123456789`), a share link (`youtu.be/…`), a Shorts address,
or the **full embed code** pasted straight from the platform's
Share ▸ Embed box (the video id is extracted from it either way; for
YouTube, leave privacy-enhanced mode off). An unlisted Vimeo video works
too: use its share link, `vimeo.com/123456789/abcdef1234` (the number,
then a code), or its embed code. The site keeps that code: the video
plays only with it. A link the site cannot read
a player from (a live link, say) is refused: the site's build stops with
**CONTENT ERROR**, naming the film and its `src`, so nothing is published
and the live site stays as it was until the file is fixed (on a local
preview, WORK and every film page show the same CONTENT ERROR).

No link yet but the film is coming? Set `"film": null` plus
`"filmPending": true` — where the player would stand, the dossier says
FILM LINK COMING SOON until you swap in the real link.

A film that will never be online (kept private)? Set `"film": null` plus
`"filmPrivate": true` — the dossier shows no player, and where it would
stand it says PRIVATE FILM ▪ NOT AVAILABLE TO WATCH ONLINE. The pane
stays a film on the floor. Never set both flags on one film, and never
`filmPrivate` beside a link: the site refuses both.

## The project page (the dossier)

Clicking a tile opens the film's **procedure dossier**. Everything on it comes
from the fields above — nothing extra to maintain:

- The page chrome always uses the site's fixed acid palette (green/pink/
  blue/lavender). Your `accent` is the *specimen's* color: it drives the
  pixel-dither reveals.
- The small codes on the page are made by the site — no field to edit:
  the film's place in the list (`P·03/20`, from its place in
  `projects.json`) and each still's `STL·` code (from its place on the wall).
- **The footage wall finds your stills by itself** — no field to edit. Drop
  numbered files into the film's `stills/` folder: `01.jpg`, `02.jpg`, …
  (also `.png`, `.webp`, and **`.gif` — GIFs animate right in the wall**).
  Any count, up to 60: 30 files = six full rhythm cycles, 7 files = a
  shorter wall, the layout adapts automatically. Gaps in the numbers are
  fine: every picture in the folder shows, in number order. Delete files
  to shorten.
  The rhythm: two half-width side-by-side, two side-by-side, one
  full-width, repeat — edge to edge, no gaps, every frame in the film's own
  ratio (`aspect`: 16:9, 4:3, 3:2 or 2.39:1). A lone
  leftover goes full-width.
  **Only a wide still (16:9 or wider) stands alone on a full-width row.**
  A narrower one (4:3, 3:2) is never stretched across the whole width: a
  4:3 or 3:2 film's stills simply pair up, two by two, and one left over
  stands at a pair's size in the middle of its row, its sides hatched.
  Nothing to set: the site reads each JPEG's shape. Big stills a film names
  (`bigStills`) keep their full rows.
  **A still wider than its film** (a 1600 x 670 scope frame among a
  4:3 film's stills, say: anything more than 1.15 times as wide as the
  film's own shape) stands **whole, on a full-width row of its own**, in
  its own shape, never cropped; the stills between two such frames keep
  the two, two, one rhythm, starting it again after each. Nothing to set:
  the site reads each JPEG's size when it is built. (Only JPEG stills are
  measured: a wide `.png` or `.webp` would still be cropped to the film's
  shape.)
- **A vertical film (`"aspect": "9:16"` or `"4:5"`) gets a portrait wall**: 4 stills
  across on a wide screen, 3 on a tablet, 2 on a phone. For a film in
  parts, name each still by its part — `1-01.jpg`, `1-02.jpg`, … for part 1,
  `2-01.jpg`, `2-02.jpg`, … for part 2 — and the wall stands in **pillars**
  side by side: part 1 on the left, part 2 on the right, each with its own
  number, label and still count. Every pillar takes the same column
  count — 3 stills across on a wide screen, 2 on a tablet or a phone — so
  every still is the same size; the shorter part's pillar ends in a hatch
  and its end mark (`EOF ▪` and its label). On a phone they stack, part 1
  first.
- The bottom bar is navigation: `◂ BACK TO ALL FILMS` on the left,
  `NEXT FILM ▸` and the next film's name on the right (next = the
  following entry in `projects.json`).
- `credits` stays in the schema but is not rendered on the page right now.

## The About page (the operator file)

Everything lives in `content/about/`. **The test images shipped there are
placeholders — replace them with your real photos.**

- **The portrait is found automatically — no field to edit.** Drop in
  `portrait.jpg` (or `.jpeg/.png/.webp`) for the big portrait. It is shown
  as it is: in colour, no dither, no glitch, nothing drawn on it. The frame
  is 4:5 (shaped like 1440 × 1800); a picture of another shape is
  cover-cropped to fill it (a little off the top and bottom of a 3:4
  photo). Make it about 1440 × 1800 and strip its metadata (camera,
  location) before committing: the repo is public.
  On a PC, where ABOUT is a film, the same file stands over the roof as a
  projection, lit by the scene. A new photo needs nothing else there. Glitches
  and the scene's haze keep off the face: with a new photo, off the middle of
  the picture a little above its half, so keep the face about there.
  No portrait = the frame stays black and says AWAITING SUBJECT.
- The rings, the corner ticks and the SUBJ tag stand around the picture,
  the caption under it.
- **`about.json`** (all fields optional — delete any and the page adapts):
  - `statement` — the line under your name
  - `bio` — list of paragraphs (first one renders big and italic)
  - `facts` — list of `{ "k": "BASE", "v": "Saigon / Remote" }` rows. A `/`
    with a space on both sides is the red cross; one without, as in
    `04/04/2003`, is the lightning on a computer
  - `skills` — the CAP skill board's two banks:
    `{ "creative": ["Colorist", …], "technical": ["DaVinci Resolve", …] }`, in any order: the page stands each
    bank A to Z
  - `capabilities` — list of words for the CLASS callout (defaults to your
    `site.json` tagline split on commas); also the CAP fallback chips when
    no `skills` are set
  - `film` — the words only the film has (next section)

### The film on a computer and a tablet: where every word is

On a computer and on a tablet the About page is a film; phones show the page
above. Both read the same files, so one edit changes both. Edit, save,
refresh: the words on the building are painted anew each time the film
opens, in the site's own faces, Vietnamese letters too.

| On the screen | File and field | How long |
|---|---|---|
| The sign on the roof | `site.json` → `name` (always in capitals; it is the name on every other page too) | made smaller past 8 letters or so; reads well up to 12 |
| The line under the sign | `about.json` → `statement` | made smaller past about 45 letters; keep it under 60 |
| The two boards, CREATIVE and TECHNICAL | `film` → `banks` → `creative`, `technical` | at most 14 letters |
| The name of each room | `skills` → `creative`, `technical` | made smaller past 19 letters |
| The subtitles | `bio`, or `film` → `lines` | a line: at most 170 letters |
| BASE, BORN and the others, the letters that ride out of the black hole | `facts` | any length: a long line is made smaller. The first row stands in front, so put the longest there; one to three rows look best, up to six stand as letters, more are shown as plain text |
| The cue at the foot of the screen | `film` → `cue` for a mouse, `tap` for a finger | at most 32 letters |
| NEXT ▸ on the cursor | `film` → `next` (the arrow is the site's own) | at most 14 letters |
| ◂ BACK in the row at the foot | `film` → `back` (the arrow is the site's own) | at most 14 letters |
| The signal, INITIATE CONTACT? | `film` → `signal`, one or two words, each on its own line | each at most 12 letters |

- **Too long** is never drawn over an edge: a word of the building, and a
  line out of the black hole, is made smaller until it fits. A `film` word past its limit (or empty) is refused:
  the About page still opens, the film says all its own words of today (those
  under `film`) instead of yours, and the browser's console names the field.
  The checks before publishing refuse the file, so look at the film once after
  an edit.
- **Rooms.** The building has four rooms a bank. Cinematography, Coding,
  Colorist and Directing, and Adobe After Effects, Adobe Photoshop, Claude
  and DaVinci Resolve each have their own; any other name goes on the room
  that is left over. The picture inside a room does not change with its
  name. With more than four names in a bank the first four in the file have
  rooms; with fewer, a room stands without a name.
- **Subtitles.** Your `bio` is cut into four lines, one to a stop. To cut
  them yourself add `"lines": ["first", "second", "third", "fourth"]` to
  `film` (four at most; `""` is a stop without words). The film then shows
  these, and phones go on showing `bio`.
- **`film` can be left out**, whole or in part: what is missing keeps the
  words of today.

## The site runs itself

The local site at `http://localhost:5173` is self-hosting: a launcher in
your Windows Startup folder (`revachol-site-server.vbs`) starts it hidden
at every login, and `scripts\serve-forever.cmd` restarts it within seconds
if it ever crashes. Drop content files, refresh the browser, done — no
build step, no terminal.

- **Stop it for good:** delete `revachol-site-server.vbs` from your Startup
  folder (Win+R → `shell:startup`), then end the `node` process in Task
  Manager once.
- **Start it by hand** (after stopping): double-click
  `scripts\serve-forever.vbs` in the site folder.
- **Start it at every login again:** put a shortcut to
  `scripts\serve-forever.vbs` in your Startup folder. A shortcut, not a
  copy: the launcher finds the site from the folder it sits in.
- **Publishing for the world** happens through GitHub — see the
  Publishing section at the bottom.

## Export recipes (if you don't use the script)

- **poster.jpg** — 1280×720 JPEG, quality ~80.
- **preview.mp4** — 3–5 s, 640px wide, H.264, no audio, ~24fps, target ≤ 2 MB.
  Premiere/Resolve: H.264, width 640, "match source" height, no audio track.
- **hover.mp4** — 8–15 s montage of your best moments, 960px wide, ≤ 6 MB.
- **film.mp4** — only for self-hosting; 1080p H.264 is fine. Big files =
  slow page for visitors; Vimeo/YouTube links are lighter.

## Change / reorder / remove

- **Swap media:** overwrite the file with the same name. Refresh. Done.
- **Change a pane's loop:** drop a video with **any name** (mp4/webm/mov)
  into that film's folder — the same clip is the top of its dossier page,
  so one file drives both. Any time; refresh. If several videos are in the
  folder, `preview.mp4` / `loop.mp4` win first, then A→Z decides.
  `hover.mp4` and a self-hosted film file are never picked.
- **After a film's stills change, rebuild its thread's pictures:** run
  `npm run threads` and publish what it writes (`public/content/threads.json`
  and each film's `thread/` folder). A film's page hangs six small, dim copies
  of its stills on the thin line of film above its player; this command makes
  them. Run it after you add, replace or remove any still.
- **After any loop changes, rebuild the wall videos:** run `npm run walls`
  and publish what it writes into `public/content/walls/` (three files for
  each of the two walls) and into `public/content/small/` (two small copies
  of every film's loop, which a strong computer opens WORK with; it loads the
  loop itself when a film is pointed at or zoomed in on). Weaker computers and tablets play ONE combined video
  on the floor instead of every pane's own loop; this command builds it from
  the loops. `human` holds the films of COLORIST and EDITOR, which both play
  it; `machine` holds AI's. Run it after you add or replace any pane's loop,
  and after a film joins or leaves a category. Reordering panes needs nothing. It needs
  ffmpeg (as the preview script does) and takes about two minutes. If you
  forget, nothing breaks: the pane with the new loop plays its own file on
  every computer, the others keep their place in the combined video, and `npm test` names the
  film that is waiting for a rebuild.
- **Reorder the floor:** reorder the entries in `projects.json`.
- **THE LIST orders itself, A to Z:** WORK's plain list of every film (the LIST button) stands in alphabetical order
  of the titles inside each category, on a phone, a tablet and a computer alike, whatever order `projects.json` has
  them in. A film stands under every category it belongs to, so it can have more than one row; the name a screen reader
  says for the button still counts each film once. A new film takes its place by its name. Capitals do not matter, and "The …" stands under T.
- **Feature a film:** set its `tileSize` to `"large"`. Featured films gather
  in the middle of the floor's wall and wear
  the featured dress (double frame, FEATURED tag, resting glow, photographic
  poster). A featured pane is no larger than the others: every film gets
  about the same room, whatever its shape. A vertical (`"9:16"` or `"4:5"`)
  film's stands two rows tall.
- **Remove a film:** delete its entry from `projects.json`, and delete its
  folder from `public/content/projects/` too. Every folder there is
  published whatever `projects.json` says, so a folder left behind keeps
  the film's poster, loop and stills on the live site. (To keep a copy,
  move the folder into `media-originals/`, beside `public/` in the site's
  folder: nothing in it is ever published.) Then run `npm run threads` and
  `npm run walls`, and publish what they write. The files stay in the
  site's history on GitHub: if they must go from there too, ask Claude.
- **Hold a place for a film to come:** put `{ "blank": true, "category": "human",
  "tileSize": "large" }` where the entry was. The floor shows an unlit screen in
  that exact spot (no page, not counted), and nothing else moves. To fill it,
  replace that line with the film's entry, same `category` and `tileSize`, and
  the film lands right there. (`"large"` holds a spot in the featured centre.)
- **The floor has no size limit.** Add as many films as you like — append
  entries to `projects.json` and each category's floor grows on its own:
  the band widens with the count, rows extend, the featured cluster
  re-centers. Nothing else to configure.
- **The categories:** WORK is sorted by role, and a film stands in every
  category it belongs to. The tabs sit bottom-center (on a phone, at the foot).
  They stand A to Z, and the site opens on the third one, COLORIST.

  | Tab | Who is in it | Its address |
  |---|---|---|
  | `AI` | `"category": "machine"` | `works.html?ch=machine` |
  | `CODER` | nobody yet: it is kept for your apps | `works.html?ch=coder` |
  | `COLORIST` | a `role` with `Colorist` in it, AI films left out | `works.html` |
  | `EDITOR` | a `role` with `Editor` in it | `works.html?ch=editor` |

  `?ch=human` and `?ch=colorist` open COLORIST too, and `?ch=ai` opens AI.
  A link without `?ch=` opens COLORIST.

  **CODER has no way to put an app in it yet**: how your apps come in is still
  to be decided, so no field in `projects.json` leads there, and no film can
  land there by its `role`. Until then it is an open floor: on a computer and a
  tablet the god, the train and the clouds with no screens in front, on a phone
  a black screen over the tabs. The line over its name reads `APPS`, with no
  number, and THE LIST has no heading for it.

  An AI film (`"category": "machine"`) never stands on COLORIST, even with
  `Colorist` in its `role`: its page and its pane still show the credit.

  Only the whole word counts: `AI Lead`, `1st AD`, `VFX Artist`, `Sound
  Designer` and `Art Director` put a film in no category (they still show in
  its role line). So a film that is not an AI film needs `Colorist` or `Editor`
  in its `role`, or it stands in no tab (`npm test` names it; `Director` alone
  is not enough while FILMMAKER is archived). A held place stands in COLORIST,
  or in AI when its `category` is `"machine"`.

  **FILMMAKER is archived, not deleted.** Its tab is off every screen; an old
  `?ch=filmmaker` or `?ch=director` address opens COLORIST. Directed films still
  say **DIRECTED BY**. To bring the tab back, open `src/works/channels.ts`,
  find the line with `FILMMAKER` and delete `archived: true` from it (or ask
  Claude). It returns after EDITOR, and there are five tabs then: on
  a phone four stand two and two (AI and CODER on top, COLORIST and EDITOR
  under them), and five have no arrangement of their own yet. It
  needs a new build, the checks that list the tabs need the new one added, and
  a tablet's row of five is wider than the row of four, so ask Claude to look
  at the tabs on a phone and a tablet afterwards.

  A tab's name is always set bigger than the count over it (on a computer 2.4
  times, `--ch-k` in components.css). Give each category a few `"large"` films
  so every floor gets a featured centre cluster.
- **On a phone, WORK is a rolling strip** instead of the floor: two films to a
  screen, the films with a `phoneOrder` first (1, then 2, then 3 …) and the rest
  after them in `projects.json` order (the `phoneOrder` row above says how a
  category of both kinds opens), rolling up on its own from the moment the
  page opens (one screen's height every 18 seconds, so a film passes in 9) and
  round again, endlessly. The page opens with the category's first film in the
  lower half of the screen and its last film above it. A finger drags it up
  and down and throws it, and it eases straight back into its roll. A tap
  opens the film. Each film's pane is
  half the screen, filled with its loop (its poster until the loop plays), and
  on it stand only its **title**, the gold **DIRECTED BY** line when the
  film has one, and its **`role`** — nothing else (the gold **PRODUCTION
  HOUSE** line stands under DIRECTED BY when the film has a house). The picture is
  cropped to the pane **around the film's `focus`** (the middle unless you set
  one). A `"9:16"` or `"4:5"` film's pane is half the screen like the others, so its
  picture shows as a band across its middle: give the film a `focus` (for
  example `"50% 30%"`) to move that band up or down. On a phone held sideways
  every pane is the whole screen, and a `"9:16"` or `"4:5"` film stands whole in the
  middle. Nothing to set up; a tablet and a computer keep the floor.
- **Loops on an iPhone in Low Power Mode:** iOS refuses to start videos by
  themselves there. The site then shows the same loop files as moving images,
  in WORK (and on the old homepage) — nothing for you to make.

## The landing page is WORK

Your site's address opens straight on WORK. Two files hold that page and must
stay the same: `index.html` (the site's own address, titled `REVACHOL`) and
`works.html` (every older link, and the way back from a film). A change to the
page of one is made in the other too; `npm test` says so when one is missed.

The old homepage is switched off, not deleted. It rests at `/home.html`: no
menu, page or search listing leads to it, and it still works if you type the
address. To put it back in the menu, add this as the first entry of `nav` in
`site.json`:

    { "label": "HOMEPAGE", "href": "/home.html" },

Visitors still land on WORK then. To make the old homepage the landing page
again, ask Claude: `index.html` and a few of the site's checks change with it.

## Homepage reel (the 5 loops)

(This and the next section are about the old homepage, which rests unlinked at
`/home.html`: see "The landing page is WORK" above.)

Drop short clips named `loop-1`, `loop-2`, … up to `loop-8` into
`content/home/` and the homepage becomes an endless full-bleed reel: each clip
plays ~3 seconds, then a datamosh cut jumps to the next, forever. The page's
accent color re-samples from every clip as it lands. Any number of loops works
(5 recommended); numbering order = play order; refresh, done. Underscore
names (`loop_1.mp4`) are accepted too.

Drop files exactly as they are: if a loop carries baked black bars
(letterbox or pillarbox), the site detects the active picture and crops
them out on its own.

Formats, checked in this order per slot: `.mp4`, `.webm`, `.gif`.
**Use mp4** — a 3s mp4 is ~10× smaller and cleaner than the same clip as GIF
(GIFs work, but they're capped at 256 colors and huge).

Cut a 3-second loop from one of your films with ffmpeg (change the start time
`-ss` to pick the moment):

```
ffmpeg -ss 00:01:12 -t 3 -i "MYFILM.mp4" -an -vf "scale=1280:-2" -c:v libx264 -crf 22 -pix_fmt yuv420p -movflags +faststart loop-1.mp4
```

## Homepage picture

There isn't one — by design. The homepage is loops only: the first clip to
arrive is the first paint, and hero images are never probed. (If every loop
is missing, the page stays on the void and says so in the console.)

## Motion: always on

The site plays full motion for everyone. There is no switch for it, and it
does NOT follow the operating system's "reduce animations" flag (many Windows
machines have it off without the owner knowing, which would show visitors a
frozen site).

## Site text and menu

`site.json`: `name` (the wordmark), `tagline`, `email` (contact page),
`nav` labels, `socials`. Same rule — edit, save, refresh.

## Tab icon

The little icon on the browser tab is the wordmark's **R.** in the site's
green on black, with the floor's registration crosses. Two files carry it:

    public/
      favicon.ico            the browser tab (16, 32 and 48 px in one file)
      apple-touch-icon.png   a phone's home screen (180 × 180)

To use your own, replace both with files of the same names and sizes. To
redraw this one (say, after a new green in `tokens.css`), ask Claude to run
`scripts/make-icons.py`. Browsers hold on to a tab icon: a new one can take a
hard refresh, or a day, to show.

## Link thumbnail

When someone pastes a link to the site into a chat or a post, the app shows
one picture beside it:

    public/og/revachol-5.jpg    1200 × 630

Every page shows the same picture, and so does every film's link (the "not
found" page too). It is made from the page
`scripts/og/card.html` by one command, `npm run og` (it needs Chrome and
ffmpeg on the computer). Change the card, run the command, and the picture
is made again.

Apps keep a copy of a link's picture for days. So after changing the card,
save the new picture under a new name (`revachol-6.jpg`), and change the
name in the `og:image` line of the nine pages (`index.html`, `works.html`,
`project.html`, `about.html`, `story.html`, `contact.html`, `home.html`,
`404.html`, `about-old.html`), in `scripts/make-og.mjs` and in
`tests/link-preview.test.ts`. In `scripts/make-og.mjs` also add the name
you are leaving (`revachol-5.jpg`) to the `EARLIER` list.

Never delete an older picture from `public/og/`. An app that showed a link
before the change may still ask for the picture by its name of then, and
a name that is gone leaves that link with no picture at all. `npm run og`
saves the new picture under every earlier name too, so each of them shows
the card as it is now.

If a link shows no picture somewhere, try two things before anything else:
paste a link to another site in the same place, and paste your link on the
phone. In November 2026 Messenger in a browser on the PC showed no preview
for any site's link, while Messenger on the phone showed yours as it
should: that was Messenger, not the site.

Facebook keeps its own copy of a link it has read (one was a month old)
and reads the page again when told to: open its
Sharing Debugger (developers.facebook.com/tools/debug, with your Facebook
login), paste the link, press Debug, then Scrape Again. Its
Batch Invalidator tab takes many links at once. That page also shows
exactly what Facebook reads from your link.

The words an app shows beside the picture are each page's own: its
`<title>` line and its `description` line, near the top of the page's HTML
file. Each has a twin a few lines below (`og:title`, `og:description`):
change the two together, they must say the same. Every page's
description reads `AI Generalist • Colorist • Editor • Filmmaker`. The
landing page's title is `REVACHOL`; the other pages keep their own
(`WORK — REVACHOL` and so on). The dot between the roles is the bold
raised one (•), not a full stop and not the thin dot (·). An app that
already showed the link keeps its old words for a while, as it keeps the
picture.

The small 8-bit pictures on the card are in `scripts/og/art/`. Each is
shown at exactly three times its size (`width` and `height` in the card
are three times the picture's own), at `left` and `top` numbers that
divide by three. The city at the foot is the one exception: it is shown
at twice its size.

The night at each side is part of the picture: nothing stands within
about 130 px of the left or the right edge, and the top left corner is
empty. To make room for something new, take a piece away or tuck it
behind the name; do not push pieces out toward the sides, and do not
make the name or the pictures smaller.

The pieces round the name are lit lower than the name, so the lime
leads. Two lines at the foot of the card's styles set it:
`filter: brightness(0.55)` for the orbits and the flying blocks, and
`filter: brightness(0.6)` for the 8-bit pictures (1 is full brightness;
a smaller number is darker). The name, the plate under it, the
outlined name behind it and the small plus sparks are not dimmed.

## The figures on the WORK floor

On a computer or a tablet, small 3D-pixel figures live in the dark round the
films on the WORK floor: the electric sheep and thirteen more (a clapperboard
crow, a chart moth, a camera heron, a fader frog and so on). They wander,
rest, do a trick when the pointer comes near or when you press one, and
never stand over a film. A phone shows the film strip instead, so it has
none.

Their manners are one table, `MANNERS` in `src/works/life-cast.ts`: one
line a figure. On each line `count: [1, 2, 3]` says how many of it take
the floor. The middle number is the one in use (18 figures in all); the
first is used on a weak computer. Set a figure's three numbers to `0` and
it stays off the floor. `speed` is how fast it goes. In the same file,
`CAST_LIGHT` is how bright they stand against the films (1 is full): `near`
where the black hole's light comes, `far` where it does not.

Their pictures are one sheet, `public/content/figures/cast.png`, made by
one command from the 3D models in `scripts/figures/rigs/`:

    npm run figures

It needs Chrome on the computer, opens no window, and takes about two
minutes. Run it only after a model there has changed, or a new one was
added (the guide for that is `scripts/figures/README.md`), and publish
the three files it writes: the sheet, `src/lib/cast.json` and
`scripts/figures/cast.png`, the same sheet before the black hole's light
is put on it. How strong that light is stands at the top of
`scripts/figures/light.mjs`; after a change there `npm run figures:light`
is enough and takes seconds. To look at
every figure by name, start the site locally and open
`/scripts/figures/gallery.html`.

## The meadow on WORK's floor

The green meadow with the steampunk cottage and the lake lies on the
floor of every tab, on a computer and a tablet. A phone has no
floor, so it is not there. It lives a day of 24 seconds: the robot
catches one fish in it.

Who stands where is in `src/works/meadow/plan.ts`: each line has a name
and two numbers from 0 to 1 (toward the lower right, toward the films).
After any change there, run one command and publish the files it writes
(three pictures in `public/content/meadow/` and
`src/works/meadow/scene.json`):

    npm run meadow

It needs Chrome on the computer, opens no window, and takes a few
minutes. On a weak computer the scene moves at half the pictures a
second: `LITE_EVERY = 2` in `src/works/meadow/view.ts` (1 is full).

The black hole's light is painted into those pictures. How strong it is: the
five numbers of `Q` at the top of `scripts/meadow/lit.mjs`; then `npm run meadow`.

The size of the city and the track round the god is one number, `SIZE` in
`scripts/overseer/track.py`. After a change, run `npm run overseer:deep` and
`npm run overseer:city`; the city's sign and its reach (`REACH` in
`src/works/overseer/city-plan.ts`) are drawn for 0.4, and the tests say what no
longer fits.

## STORY without graphics acceleration

The live city needs a graphics chip. A browser drawing without one (graphics
acceleration switched off, a remote desktop, an old office PC) would freeze
on it, so STORY shows a still of the city there instead, says why in one
line, and offers LOAD THE LIVE CITY ANYWAY. The still is one frame of the
city:

    public/content/story/still.jpg    1920 × 1080

To change it, replace that file with another 1920 × 1080 JPEG.

## Publishing

**The site is live at https://rev4chol.github.io/** — hosted free on GitHub
Pages from the repo https://github.com/REV4CHOL/rev4chol.github.io.

Updating the live site is one move. Edit your content locally as usual
(drop files, tweak `projects.json`, check it at localhost), then publish
everything with:

```
git add -A && git commit -m "content update" && git push
```

GitHub receives the push, rebuilds the site on its own servers (the
`deploy` workflow in `.github/workflows/`), and the live site updates
about a minute later. No build step, no uploading folders — the push IS
the publish. If you ever add a custom domain (revachol.com etc.), it plugs
into the repo's Settings ▸ Pages; the site must stay at a domain root,
which GitHub Pages handles automatically.
