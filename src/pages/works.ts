import gsap from 'gsap';
import { isPlaceholder, loadFloor, loadLoopManifest, loadProjects, projectAssetUrl, type Project } from '../lib/content';
import { finePointer, reducedMotion, touchLayout } from '../lib/env';
import { fillCrossed } from '../lib/cross';
import { softBreaks } from '../lib/escape';
import { within } from '../lib/list-wait';
import { settleAll, titleSpan } from '../lib/title';
import { armPosterLock, NARROW_EVENT, posterZoom } from '../lib/poster-lock';
import { quality } from '../lib/quality';
import { scrambleEl } from '../lib/scramble';
import { sound } from '../lib/sound';
import { CAP_MS, FINALE_MS } from '../shell/boot-plan';
import { startPage } from '../shell/page';
import { preloadTask } from '../shell/preload';
import { oneFloor } from '../lib/one-floor';
import { dataSaverNow } from '../lib/quality';
import { CHANNELS, ChannelKey, channelFromSearch, channelProjects, searchForChannel } from '../works/channels';
import { entryOf, listStartTop, restoredTop, returning, rowLeft, viewOnLoad, wallByBack, type ReelPlace } from '../works/back-state';
import { floorKey } from '../works/floor-keys';
import { chapterTabLabel, listGroups, searchForView, toggleName, toggleText, type WorkView } from '../works/index-list';
import { floorOpened, legendText } from '../works/legend';
import { listPointer, listTight } from '../works/list-art';
import { mountWorksOverlay } from '../works/overlay';
import { firstPosters, REEL_QUERY, restPosters } from '../works/reel';
import { mountReel, type Reel } from '../works/reel-view';
import type { WorksWorld } from '../works/world';

/** THE FLOOR'S MODULE (works/world.ts, and Pixi with it), loaded once and only where a floor is built: a phone has its
 *  strip and never fetches or evaluates Pixi. A static import put Pixi's chunk in the page's own preload, so a phone
 *  opening WORK cold downloaded it before its loading screen could show. The boot's poster task asks for it on a floor
 *  (it loads under the loading screen), and the floor's mount waits for it. A load that failed is asked for again by
 *  the next mount, never kept as failed. Vite announces the failure to the page's self-heal (shell/page.ts); while the
 *  loading screen's picture is on its way (up to 15 s: shell/boot.ts STAGE_HOLD_MS, past the screen's close on a later
 *  page or after a skip), boot.ts holds that announcement and Vite then hands the import nothing, which is taken here
 *  as the failure it is, so the mount fails. The self-heal hears of it once the picture has come or the 15 s are out;
 *  if the picture itself fails meanwhile, what was held is dropped with it (the first page has always had this). */
let engine: Promise<typeof import('../works/world')> | null = null;
const floorEngine = () => (engine ??= import('../works/world').then((m) => {
  if (!m) throw new Error('[revachol] the floor did not load');
  return m;
}).catch((e: unknown) => {
  engine = null;
  throw e;
}));

/** The media manifest (lib/content.ts), asked for once: beside the project index while the loading screen stands, so the
 *  page mounts its floor, strip and list the moment the screen closes instead of a round trip later. */
let listing: Promise<void> | null = null;
const mediaList = () => (listing ??= loadLoopManifest());

/** The time left before the loading screen must open the page to be gone by 10 s (shell/boot-plan.ts; the screen's own
 *  start is on its handle, window.rvlBoot). */
const timeLeft = (): number => {
  const start = (window as unknown as { rvlBoot?: { start: number } }).rvlBoot?.start ?? performance.now();
  return Math.max(0, CAP_MS - FINALE_MS - (performance.now() - start));
};

oneFloor(() => window.matchMedia(REEL_QUERY).matches); // (a phone builds no floor: its strips stay kept, as they were)
startPage(
  'work',
  async ({ hud }) => {
    // the DOM chrome (nav, HUD, switcher, ident, label, corner marks) is a
    // fixed 1440px plate; the FLOOR is exempt — panes and background keep
    // their true full-viewport world, untouched by the lock
    armPosterLock({ exempt: '#floor', narrow: true });
    // WORK ON A PHONE (owner, 2026-10-20: "on Phone, its completely overwhelming and disorienting … a complete redesign
    // … specifically for Phones"): the reel (works/reel.ts), decided once as the page loads; a phone builds no floor
    const reelOn = window.matchMedia(REEL_QUERY).matches;
    // (and it sounds only when something is pressed, never as a finger swipes: owner, 2026-10-20, "I prefer the only SFX
    // is when pressing any text or buttons in the work section. No SFX when scrolling pls its too much", then "that
    // quiet only go with PHONE" — the floor on a tablet or a desktop keeps its blips)
    if (reelOn) document.body.dataset.sfx = 'press';
    // A LAPTOP'S LIST (owner, 2026-11-24; works/list-art.ts columnFor): under a 1,792 plate THE LIST's column narrows,
    // each row its name over its details, so the side machines fit. Set here, the plate and the pointer known and the
    // list not yet drawn, from the plate alone (never the tier: one device, one layout); a monitor hop sets it again.
    // A TABLET'S LIST (owner, of THE LIST on an iPad: "The film list does not have the animations appear"): a touch
    // screen held on its side narrows the same way on its own screen, down to a narrower column (`rvl-list-touch`)
    const tight = () => {
      const pointer = listPointer(!touchLayout(), reelOn); // (a narrow PC window lays THE LIST out as a tablet does)
      const on = listTight(window.innerWidth / posterZoom(), pointer);
      document.documentElement.classList.toggle('rvl-list-tight', on);
      document.documentElement.classList.toggle('rvl-list-touch', on && pointer === 'touch');
    };
    tight();
    window.addEventListener('resize', tight);
    const projects = await loadProjects();
    const floor = reelOn ? [] : await loadFloor(); // the films AND the held places, in json order
    // tiles build their loop chains synchronously, so the list is waited for; but never past the loading screen's own
    // ceiling (the review's scan, 2026-12-23): without it a pane plays its loop by the accepted names, and a pane built
    // after a late list reads it
    await within(mediaList(), timeLeft());
    mountWorksOverlay();
    // THE LEGEND (owner's testers, 2026-09-27: "not knowing what to do … what to click on"): the floor's controls in
    // one line, lit until the visitor has opened a pane once (world.enter dims it), then a quiet reminder
    const hint = document.getElementById('floor-hint');
    // …and under its words the control that turns the floor into a plain list of every film (works/index-list.ts;
    // owner's testers, 2026-09-30: "they dont know how to navigate … they feel lost")
    const toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.className = 'view-toggle';
    if (hint) {
      const words = document.createElement('span');
      words.className = 'fh-text';
      // a touch screen's legend is set in pieces (one per ▪, which stays with the piece before it) so a tablet too
      // narrow for one line breaks between them (components.css); the pieces and the spaces between join back to the
      // same words. A fine pointer's legend stays one text (its measure is the lock's, to the pixel). A narrow PC window
      // (owner, 2026-11-25: "Tablet layout") takes a tablet's pieces with a mouse's words, again whenever it crosses the
      // floor (lib/window-fit.ts)
      const fillLegend = () => {
        const legend = legendText(finePointer());
        if (!touchLayout()) { words.textContent = legend; return; }
        words.replaceChildren();
        const pieces = legend.split(' ▪ ');
        pieces.forEach((s, i) => {
          const seg = document.createElement('span');
          seg.className = 'fh-seg';
          seg.textContent = i < pieces.length - 1 ? s + ' ▪' : s;
          words.append(seg, i < pieces.length - 1 ? ' ' : '');
        });
      };
      fillLegend();
      window.addEventListener(NARROW_EVENT, fillLegend);
      hint.replaceChildren(words, toggle);
      let opened = false;
      try { opened = floorOpened(localStorage); } catch { /* no storage: stays lit */ }
      hint.classList.toggle('is-fresh', !opened);
    }
    const host = document.getElementById('floor')!;

    let world: WorksWorld | null = null;
    let reel: Reel | null = null;
    let active: ChannelKey = channelFromSearch(location.search);
    let flipping = false;
    let queued: ChannelKey | null = null; // (the phone's strip: the last tab tapped while it was changing: flip)
    let broken = false; // (a floor failed to build, at load or in a flip: none stands, and a press on its own tab may build it again)
    let first: Promise<void> | null = null; // (the floor the page opens on, being built)

    // THE TWO VIEWS: the floor, or the list. The address decides first, then what this history entry showed, then what
    // this visit chose (works/back-state.ts: the list has an entry of its own, so the browser's Back returns to the wall)
    const VIEW_KEY = 'rvl-work-view';
    let remembered: string | null = null;
    try { remembered = sessionStorage.getItem(VIEW_KEY); } catch { /* no storage: the address alone decides */ }
    /** this entry's state, the patch merged in; its address kept unless given */
    const stamp = (patch: Record<string, unknown>, url: string = location.href) => {
      const s = history.state && typeof history.state === 'object' ? history.state as Record<string, unknown> : {};
      try { history.replaceState({ ...s, ...patch }, '', url); } catch { /* (a browser that refuses: the address alone) */ }
    };
    let view: WorkView = viewOnLoad(location.search, entryOf(history.state), remembered);
    // THE STRIP'S PLACE, HOWEVER THE VISITOR LEAVES (the review's scan, 2026-12-23: only a tap on a pane kept it, so a
    // Back after leaving by the header, or from THE LIST, stood on an older film or on film 1). Kept as the page goes,
    // and in both entries when THE LIST opens over it; read only by a Back or a Forward (reelBack below)
    /** the strip's place as an entry holds it; nothing on the film wall, or for a strip with no panes */
    const reelPlace = (): { reel?: ReelPlace } => { const at = reel?.place(); return at ? { reel: at } : {}; };
    window.addEventListener('pagehide', () => { if (view === 'floor' && reel) stamp(reelPlace()); });
    // an address that names a tab takes the name of the tab it opened: a plain word becomes its key, and an archived
    // tab (works/channels.ts) or an unknown one leaves it, so what the page writes next names what it shows
    stamp({ view }, new URLSearchParams(location.search).has('ch') ? searchForChannel(location.search, active) || location.pathname : location.href);
    const main = document.getElementById('app')!;
    main.classList.toggle('is-reel', reelOn);
    document.documentElement.classList.toggle('rvl-reel', reelOn);
    const listEl = document.getElementById('film-list')!;
    buildFilmList(listEl, projects);
    // THE LIST'S CITY AND ITS MACHINES (works/list-deco.ts): loaded the first time the list opens, painted while it shows
    let deco: { start(): void; stop(): void } | null = null, decoWanted = false, decoLoading = false;
    const listDeco = (on: boolean) => {
      decoWanted = on;
      if (deco) { if (on) deco.start(); else deco.stop(); return; }
      if (!on || decoLoading) return;
      decoLoading = true;
      import('../works/list-deco').then(({ mountListDeco }) => {
        // (each film once, in the list's order: a film has a row under each category it belongs to)
        const slugs = new Set([...listEl.querySelectorAll('.fl-row')].map((a) => a.getAttribute('href')?.match(/[?&]p=([a-z0-9-]+)/)?.[1]));
        const films = [...slugs]
          .map((slug) => projects.find((p) => p.slug === slug))
          .filter((p): p is Project => !!p)
          .map((p) => ({ slug: p.slug, title: p.title, accent: p.accent, aspect: p.aspect }));
        deco = mountListDeco(listEl, films);
        if (decoWanted) deco.start();
      }).catch(() => { /* the list stands on its own black */ });
    };
    /** `keep` false: a view the page fell back on, not one the visitor chose, so this visit does not remember it */
    const setView = (v: WorkView, byHand = false, keep = true) => {
      const left = v === 'list' && byHand ? reelPlace() : {}; // (read while the strip still shows)
      view = v;
      if (v === 'list') queued = null; // (a tab still waiting is not changed to under THE LIST)
      // (leaving THE LIST hides whatever held the focus in it, and on a phone the button pressed too: noted first)
      const held = v === 'floor' && (document.activeElement === toggle || listEl.contains(document.activeElement));
      main.classList.toggle('is-list', v === 'list');
      listEl.hidden = v !== 'list';
      if (v === 'list') settleAll(listEl); // (a two-language name's lockup measures itself once it shows: lib/title.ts)
      listDeco(v === 'list');
      document.getElementById('sr-projects')?.toggleAttribute('hidden', v === 'list'); // (the list says it all)
      toggle.textContent = toggleText(v, reelOn);
      toggle.setAttribute('aria-label', toggleName(v, projects.length, reelOn));
      toggle.dataset.cursor = v === 'list' ? 'FILM WALL ◂' : 'LIST ▸';
      if (v === 'list') world?.pause();
      else world?.resume();
      reel?.park(v === 'list');
      hud.setCount(v === 'list' ? projects.length : channelProjects(projects, active).length);
      if (keep) { try { sessionStorage.setItem(VIEW_KEY, v); } catch { /* no storage */ } }
      // (the wall asked for again after its floor failed: another try, never an empty box)
      if (v === 'floor' && broken) void flip(active);
      // the focus goes to the control that opens THE LIST again, never to nowhere; only when it was there to lose
      if (held) (reelOn ? main.querySelector<HTMLElement>('.rl-allbtn') : toggle)?.focus({ preventScroll: true });
      if (!byHand) return;
      const url = searchForView(location.search, v) || location.pathname;
      if (v === 'list') {
        // the list by hand: an entry of its own, the wall's entry left behind it as the wall
        stamp({ view: 'floor', ...left });
        try { history.pushState({ view: 'list', pushed: true, ...left }, '', url); } catch { stamp({ view: v }, url); }
      } else stamp({ view: v, pushed: false }, url);
      sound.click();
      if (v === 'list') {
        // by hand: at the top, or from a later chapter at that chapter's heading (works/back-state.ts)
        listEl.scrollTop = listStartTop(active, [...listEl.querySelectorAll<HTMLElement>('.fl-group')]
          .map((g) => ({ key: g.dataset.ch as ChannelKey, top: g.offsetTop })));
        listEl.focus({ preventScroll: true }); // (the arrow keys and the space bar scroll the list from here)
      }
    };
    // THE LIST'S PLACE (works/back-state.ts): the row opened (or the first in view once the scroll rests) and its height
    // in the list's view, kept in this entry, so a Back from a film finds the list where it was left
    /** a row's top in the list's content, in the scroller's own px (its offsets up to the list, which is positioned) */
    const rowTopIn = (row: HTMLElement): number => {
      let y = 0, e: HTMLElement | null = row;
      while (e && e !== listEl) { y += e.offsetTop; e = e.offsetParent as HTMLElement | null; }
      return e === listEl ? y : Number.NaN;
    };
    const rows = () => [...listEl.querySelectorAll<HTMLElement>('.fl-row')];
    const groupOf = (row: HTMLElement) => row.closest<HTMLElement>('.fl-group')?.dataset.ch;
    let placeT = 0;
    const keepPlace = (row?: HTMLElement) => {
      clearTimeout(placeT);
      if (view !== 'list') return;
      const top = listEl.scrollTop;
      const r = row ?? rows().find((a) => rowTopIn(a) + a.offsetHeight > top);
      const href = r?.getAttribute('href');
      if (r && href) stamp({ row: href, rowAt: rowTopIn(r) - top, rowCh: groupOf(r) });
    };
    listEl.addEventListener('click', (e) => {
      const row = (e.target as Element).closest?.<HTMLElement>('.fl-row');
      if (row) keepPlace(row);
    });
    listEl.addEventListener('scroll', () => {
      clearTimeout(placeT);
      placeT = window.setTimeout(() => keepPlace(), 250);
    }, { passive: true });
    /** the list stood where this entry left it: true when a place was found and set */
    const placeBack = (): boolean => {
      const e = entryOf(history.state);
      if (!e.row || e.rowAt === undefined) return false;
      const all = rows();
      const row = all[rowLeft(e, all.map((a) => ({ href: a.getAttribute('href'), ch: groupOf(a) })))];
      if (!row) return false;
      listEl.scrollTop = restoredTop(rowTopIn(row), e.rowAt, listEl.scrollHeight - listEl.clientHeight);
      return true;
    };

    // "back to the wall" from a list the toggle opened goes back in history (one Back later must not show the list
    // again); the browser's own Back and Forward come here as popstate, the entry saying which view it shows
    let goingBack = false;
    toggle.addEventListener('click', () => {
      if (view === 'list' && wallByBack(entryOf(history.state))) {
        if (goingBack) return; // (a second press before the first lands would leave WORK)
        goingBack = true;
        window.setTimeout(() => { goingBack = false; }, 1500);
        sound.click();
        history.back();
        return;
      }
      setView(view === 'list' ? 'floor' : 'list', true);
    });
    window.addEventListener('popstate', () => {
      goingBack = false;
      const v = viewOnLoad(location.search, entryOf(history.state), null);
      if (v !== view) setView(v); // (and the visit's memory follows: setView writes it)
      // an entry left before a change of category names the old one (or an archived one): it takes the one on show, so a
      // page loaded afresh from any entry (a reload, a Back from a film) stands on the category the visitor last saw
      // there. The addresses are compared, not the tabs they open: `ch=filmmaker` opens the first tab and still misnames it
      const named = searchForChannel(location.search, active);
      if (named !== location.search) history.replaceState(history.state, '', named || location.pathname);
    });
    (window as unknown as { rvlGsap: typeof gsap }).rvlGsap = gsap; // debug handle for verification

    const mount = async (key: ChannelKey) => {
      const list = channelProjects(projects, key);
      if (view !== 'list') hud.setCount(list.length); // films only — a held place is not a project (THE LIST counts every film)
      const { WorksWorld, readyPosters } = await floorEngine(); // (in already, as a rule: the boot asked for it under the loading screen)
      const made: WorksWorld = await WorksWorld.create(host, channelProjects(floor, key), {
        onCoords: (x, y) => hud.setCoords(x, y),
        onLost: () => void relight(made),
      }, key);
      probe.rvlWorld = world = made;
      buildSemanticList(list, world);
      // the other tabs' posters are made ready while the page rests, so that a tab opens at once (works/poster.ts); not
      // for a visitor who asks to save data: theirs come with the tab
      if (!dataSaverNow()) readyPosters(projects.filter((p) => !list.includes(p)));
    };
    const probe = window as unknown as { rvlWorld: WorksWorld | null }; // debug handle for verification

    /** The floor goes, and the page lets go of it: the probe's handle and the hidden links held a whole dead floor each until
     *  the next one was built. */
    const leaveFloor = () => {
      world?.destroy();
      probe.rvlWorld = world = null;
      document.getElementById('sr-projects')?.replaceChildren();
    };

    // THE GRAPHICS CARD WAS TAKEN AWAY FOR GOOD (works/world.ts watchCard): the chapter is built again on a new engine. A card
    // lost twice in a minute is not one to build on: the visitor gets THE LIST, as where the first floor fails, and the wall is
    // tried again when they ask for it
    let cardLost = -Infinity;
    const relight = async (floorLost: WorksWorld) => {
      while (flipping) await new Promise((r) => setTimeout(r, 100));
      if (world !== floorLost) return; // (a change of tab has built another since)
      const again = performance.now() - cardLost < 60_000;
      cardLost = performance.now();
      flipping = broken = true;
      try {
        leaveFloor();
        (await floorEngine()).dropEngine();
        if (!again) {
          await mount(active);
          broken = false;
          if (view === 'list') world!.pause();
          else world!.arrive();
        }
      } catch (e) {
        console.error(e);
      } finally {
        flipping = false;
      }
      if (broken) setView('list', false, view === 'list');
    };

    // the channel switcher — one tab a category, one floor at a time (owner, 2026-12-23: "I should sort my work through
    // categories"). The tabs stand with no words before them (the owner, of the label that did: "Remove this in work
    // section"); the nav's own name says what they are to a screen reader
    const sw = document.getElementById('ch-switch')!;
    const paint = () => {
      for (const b of sw.querySelectorAll<HTMLButtonElement>('button')) {
        const on = b.dataset.ch === active;
        b.classList.toggle('is-on', on);
        b.setAttribute('aria-pressed', String(on));
        const mark = b.querySelector('.ch-mark') as HTMLElement;
        mark.textContent = on ? '▸ ' : '';
        // the small line counts the films behind the tab, on every tab (works/index-list.ts)
        const ch = CHANNELS.find((c) => c.key === b.dataset.ch)!;
        (b.querySelector('.ch-idx') as HTMLElement).textContent = chapterTabLabel(ch.index, channelProjects(projects, ch.key).length);
      }
    };
    for (const ch of CHANNELS) {
      const b = document.createElement('button');
      b.dataset.ch = ch.key;
      b.dataset.cursor = 'SWITCH CHAPTER ▸'; // the cursor names the tab's job, in full (owner's testers, 2026-09-27; plain words 09-28)
      b.innerHTML = `<span class="ch-idx micro"></span><span class="ch-name"><span class="ch-mark"></span>${ch.name}</span>`;
      b.addEventListener('click', () => void flip(ch.key));
      sw.append(b);
    }

    const staticEl = document.getElementById('ch-static')!;
    // a flip that fails part-way (the floor's module refused again: Vite tells the self-heal itself) still ends: the
    // switch takes presses again and the static lifts, never stuck on for the rest of the visit; either tab, its own
    // too, builds a floor afresh
    // A TAB TAPPED DURING A CHANGE (the review's scan, 2026-12-23: a second tab within about 0.6 s of the first was
    // dropped without a sign): the last one waits and is gone to when the change ends; the tab being opened, tapped
    // again, cancels it. The phone's strip only: on the film wall it would tear a floor down the moment it was built
    const flip = async (key: ChannelKey) => {
      if (flipping) { if (reel) queued = key; return; }
      if (key === active && !broken) return;
      flipping = true;
      try {
        await tuneTo(key);
        broken = false;
      } catch (e) {
        broken = true;
        console.error(e);
      } finally {
        staticEl.classList.remove('on');
        flipping = false;
      }
      const next = queued;
      queued = null;
      if (next && !broken) void flip(next); // (the tab now showing: flip ignores it)
    };
    const tuneTo = async (key: ChannelKey) => {
      if (!reelOn) quality.floorBuilt(); // (from the press on, the page's own work: it says nothing about the machine)
      active = key;
      paint();
      // (the entry keeps what it shows: works/back-state.ts; the address keeps its other parameters: works/channels.ts)
      history.replaceState(history.state, '', searchForChannel(location.search, key) || location.pathname);
      // the channel ident stamps over the static while the floor swaps —
      // the words scramble in while the plate copies (data-text) show the
      // tuned-in name underneath; scrambleEl self-gates on calm mode
      const ch = CHANNELS.find((c) => c.key === key)!;
      const nameEl = document.getElementById('ch-ident-name')!;
      nameEl.dataset.text = ch.name;
      // the ident name never leaves the screen: measure the full name at its
      // CSS size and cap the font so the nowrap type fits 92% of any viewport
      // (the same fit-to-measure move as the dossier titles)
      nameEl.textContent = ch.name;
      nameEl.style.fontSize = '';
      // the ident lives on the plate: fit against plate width, not viewport
      const fitW = (window.innerWidth / posterZoom()) * 0.92;
      if (nameEl.scrollWidth > fitW) {
        const base = parseFloat(getComputedStyle(nameEl).fontSize);
        nameEl.style.fontSize = `${Math.floor(base * (fitW / nameEl.scrollWidth) * 98) / 100}px`;
      }
      void scrambleEl(document.getElementById('ch-ident-idx')!, `${ch.index} ▸ TUNING`, 320);
      void scrambleEl(nameEl, ch.name, 480);
      sound.chime();
      staticEl.classList.add('on');
      if (reel) {
        // the reel: the other chapter's strip under the static, from its first film
        await new Promise((r) => setTimeout(r, reducedMotion() ? 60 : 240));
        reel.tune(key);
      } else {
        // the whole world leaves physically — panes, furniture and lattice
        // tearing off along the floor's grain under the misregistration rig
        // (the first floor, while it is still being built, is waited for: two at once would build on one engine)
        await first?.catch(() => { /* (told below, where it is mounted) */ });
        world?.unhover();
        await world?.exit();
        leaveFloor();
        await mount(key);
        // THE LIST may have opened while the floors swapped (its button stays live, as the static takes no press, and a
        // Back or a Forward can land meanwhile). setView then paused the floor that was leaving, or none while this one
        // was built, so this one stands still under the list as any floor does there, and resume() brings it back when
        // the visitor returns to the wall
        if (view === 'list') world!.pause();
        else world!.arrive();
      }
      // the count says what shows: every film under the list, else the chapter's (mount set the chapter's before the
      // list could open, and the strip's wait leaves time to press ALL)
      hud.setCount(view === 'list' ? projects.length : channelProjects(projects, key).length);
      await new Promise((r) => setTimeout(r, reducedMotion() ? 80 : 380));
    };

    paint();
    // a Back to the strip: the place it was left on (works/back-state.ts); a fresh visit arrives at film 1 as designed
    const navType = (performance.getEntriesByType?.('navigation')[0] as PerformanceNavigationTiming | undefined)?.type;
    const reelBack = returning(navType) ? entryOf(history.state).reel : null;
    // THE FIRST FLOOR FAILED (its module refused, or the floor failing to start): the visitor gets every film as THE
    // LIST, its button named, and the wall is tried again when they ask for it. The failure is still thrown once the
    // page is wired, so the shell logs it and reloads once (shell/page.ts heal)
    let failed: { error: unknown } | null = null;
    // a Back (or Forward) to the list: the place it was left; set again once the faces have laid it out, unless the
    // visitor has moved it meanwhile. A fresh visit or a reload starts at the top.
    const openList = () => {
      setView('list');
      if (!returning(navType) || !placeBack()) return;
      let set = listEl.scrollTop;
      const again = () => { if (listEl.scrollTop === set && placeBack()) set = listEl.scrollTop; };
      requestAnimationFrame(() => requestAnimationFrame(again));
      void document.fonts?.ready.then(again);
    };
    if (reelOn) {
      reel = mountReel(main, projects, { active, onTune: (key) => void flip(key), onAll: () => setView('list', true), start: reelBack, onOpen: (place) => { queued = null; stamp({ reel: place }); } });
      hud.setCount(channelProjects(projects, active).length);
      if (view === 'list') openList();
      else setView(view);
    } else {
      // (THE LIST needs no floor: a page that opens on it shows it first, and the floor is built behind it)
      if (view === 'list') openList();
      try { await (first = mount(active)); } catch (error) { failed = { error }; broken = true; }
      if (failed) setView('list', false, view === 'list');
      else setView(view); // (the view as it is now: the visitor may have changed it while the floor was built)
    }

    window.addEventListener('keydown', (e) => {
      // Escape leaves THE LIST by its own button (which knows whether to go back in history)
      if (view === 'list' && e.key === 'Escape' && !e.defaultPrevented) { toggle.click(); return; }
      if (!world || view === 'list') return; // (in the list the keys scroll the list)
      // an arrow held with Alt, Ctrl or Cmd is the browser's Back or Forward, so it is neither panned nor cancelled
      // (works/floor-keys.ts)
      const k = floorKey(e);
      if (k === 'enter') { if ((e.target as Element | null)?.closest?.('a, button') == null) world.enterHovered(); }
      else if (k) { e.preventDefault(); world.panBy(k.dx, k.dy); }
    });
    if (failed) throw failed.error;
  },
  [
    { label: 'LOAD PROJECT INDEX', run: () => { void mediaList(); return loadProjects(); } }, // (the manifest is waited for below; it never rejects)
    {
      label: 'CACHE FLOOR POSTERS',
      // the posters the visitor sees first (works/reel.ts firstPosters): the chapter the address names, on a phone the
      // strip's arrival. Beside them, where a floor will be built, the floor's own module, so the loading screen closes
      // on a floor ready to stand as before (a phone asks for none). The screen and the address are read here, when the
      // boot runs, never as the module loads. A poster that never answers holds the screen no longer than lets it be
      // gone by 10 s; the page asks for whatever is still out
      run: async () => {
        const phone = window.matchMedia(REEL_QUERY).matches;
        const floorIn = phone ? null : floorEngine().catch(() => undefined); // (a failure is the mount's to meet)
        const ps = await loadProjects();
        let limit: ReturnType<typeof setTimeout> | undefined;
        const all = Promise.allSettled([
          mediaList(),
          // the floor's own designs come before its films' loops are asked for (works/designs.ts): the floor opens whole
          ...(floorIn ? [floorIn.then((m) => m?.readyDesigns())] : []),
          ...firstPosters(ps, channelFromSearch(location.search), phone).map(
            (p) =>
              new Promise((res) => {
                const im = new Image();
                im.onload = im.onerror = () => res(null);
                im.src = projectAssetUrl(p.slug, 'poster.jpg');
              }),
          ),
        ]);
        await Promise.race([all, new Promise((r) => { limit = setTimeout(r, timeLeft()); })]);
        clearTimeout(limit);
      },
    },
    // THE REST OF THE SHOWN CHAPTER'S POSTERS (works/reel.ts restPosters): the floor places no pane before every one has
    // answered. The page's own preload, so it stands last, a poster may fail or run late, the screen lets the page open
    // at its ceiling with some still out, and Back runs none of it (shell/preload.ts)
    preloadTask('PRELOAD PAGE MEDIA', async () =>
      restPosters(await loadProjects(), channelFromSearch(location.search), window.matchMedia(REEL_QUERY).matches)
        .map((p) => ({ kind: 'image' as const, url: projectAssetUrl(p.slug, 'poster.jpg') }))),
  ],
);

/** The list view: every film, under each category it belongs to, as a page of links (works/index-list.ts has its words and its order).
 *  Built once, hidden until asked for; its thumbnails load only when it shows. */
function buildFilmList(host: HTMLElement, projects: Project[]): void {
  const span = (cls: string, text: string) => {
    const s = document.createElement('span');
    s.className = cls;
    s.textContent = text;
    return s;
  };
  host.replaceChildren();
  for (const g of listGroups(projects)) {
    const sec = document.createElement('section');
    sec.className = 'fl-group';
    sec.dataset.ch = g.key;
    const head = document.createElement('h2');
    head.className = 'fl-head micro';
    head.textContent = g.heading;
    const rows = document.createElement('ul');
    rows.className = 'fl-rows';
    for (const r of g.rows) {
      const a = document.createElement('a');
      a.className = 'fl-row';
      a.href = r.href;
      a.dataset.internal = '';
      a.dataset.cursor = 'OPEN ▸';
      a.style.setProperty('--row-accent', r.accent);
      const thumb = document.createElement('span');
      thumb.className = 'fl-thumb';
      const img = document.createElement('img');
      img.alt = '';
      img.loading = 'lazy';
      img.decoding = 'async';
      img.width = r.thumb.w;
      img.height = r.thumb.h;
      img.src = projectAssetUrl(r.slug, 'poster.jpg');
      thumb.append(img);
      const meta = fillCrossed(span('fl-meta micro', ''), r.meta);
      // who directed: a small line in the credit colour at the head of the meta, the facts under it (owner, 2026-11-25:
      // "Directed by REVACHOL, placed above ROLE", "On panes too"); none when nobody is on record (lib/roles.ts). The
      // production house directly under it, in the same gold (owner, 2026-12-17: "Everywhere DIRECTED BY is"); a row
      // with both lines is marked, so its wide row makes room for them (components.css)
      if (r.house) meta.prepend(fillCrossed(span('fl-house', ''), r.house), ' ');
      if (r.directed) meta.prepend(fillCrossed(span('fl-dir', ''), r.directed), ' ');
      if (r.directed && r.house) a.classList.add('fl-row--two');
      a.append(thumb, titleSpan('fl-title', r.title, softBreaks), meta, span('fl-open micro', 'OPEN ▸'));
      const li = document.createElement('li');
      li.append(a);
      rows.append(li);
    }
    sec.append(head, rows);
    host.append(sec);
  }
}

function buildSemanticList(projects: Project[], world: WorksWorld): void {
  const ul = document.getElementById('sr-projects');
  if (!ul) return;
  ul.replaceChildren();
  for (const p of projects) {
    const li = document.createElement('li');
    const a = document.createElement('a');
    a.href = `/project.html?p=${p.slug}`;
    a.textContent = `${p.title} (${p.year})${isPlaceholder(p) ? ' — placeholder' : ''}`;
    a.addEventListener('focus', () => world.focusProject(p.slug));
    // the focus leaving the list (a Tab past its last film, a Shift+Tab above its first, a press elsewhere, another
    // window) puts the pane it woke to sleep again, as the pointer leaving the floor does. A step to the next film is
    // no leave: that film's own focus wakes its pane. The listener is the link's, not the list's, since the list
    // outlives each chapter's floor
    a.addEventListener('blur', (e) => { if (!ul.contains(e.relatedTarget as Node | null)) world.blurProject(p.slug); });
    li.append(a);
    ul.append(li);
  }
}
