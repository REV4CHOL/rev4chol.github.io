# The site's safeguards: design

Owner, 2027-01-01: "Improve and safeguard my website against hacker attacks and DDOS or whatever. I need top security
measures cuz many people are going to see my web". Of the plan shown: "Yes, all of it"; the hosting: "Stay on GitHub";
the archived ABOUT: "Take it offline".

## What the site is

Static files on GitHub Pages: no server of its own, no accounts, no forms, no cookies, no secrets in the build. What is
guarded is therefore what goes out (the publishing), what a page may run or open (its policy), and what it is built
with (the packages).

## The page's policy (`src/lib/csp.ts`, written into every built page)

- Scripts from this site only, each inline one by its sha256; no eval, no plug-ins, no `<base>`, no forms; nothing is
  fetched from or sent to another address (ASVS 3.4.3, 1.2).
- `frame-src` is `'none'` on every page but a film's. A film's page names the players its films play from, read from
  `projects.json` by the build (`playerSources`, `src/lib/embeds.ts`), so the list follows the content by itself. A
  platform whose player moves between names of its own (Facebook sends a phone on to another) brings all its names.
- A visitor who comes by plain http is moved to the same address on https before anything else of the page runs
  (`HTTPS_FIRST`; ASVS 12.2.1, as far as a page can).
- Messages from a player count only from the player's own window and address (ASVS 3.5.5, `src/project/parts.ts`).

## The publishing (`.github/workflows/deploy.yml`)

- GitHub's own actions only, each pinned to a full commit, the ones they run inside themselves too (ASVS 15.2.4).
- `npm ci --ignore-scripts`: the locked packages, by their checksums, and none runs a script of its own.
- Reads by default; only the deploy job may publish, and it runs no package. It starts from a push to `master` or by
  hand, never from a pull request. Each job stops after ten minutes.

## What goes out

- Eight pages. `about-old.html` is no longer built; its files stay in the repo, untouched, and `npm run dev` opens it.
- A quality level pinned by an address (`?gfx=`) holds for that page alone and is kept nowhere.
- `.gitignore` refuses `.env*`, `*.pem` and `*.key` (ASVS 13.3.1).

## Held by

`tests/safeguards.test.ts` (the workflow, the lock file, the list of pages, the players), `tests/csp.test.ts`,
`tests/embeds.test.ts`, `tests/quality-expects.test.ts`.
