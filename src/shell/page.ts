import '../styles/tokens.css';
import '../styles/base.css';
import '../styles/components.css';
import { loadSite, SiteContent } from '../lib/content';
import { BootTask, runBoot } from './boot';
import { Hud } from './hud';
import { music } from '../lib/music';
import { guardAddress } from './address';
import { armPageZoom } from '../lib/page-zoom';
import { mountShell, PageKey, ShellOptions } from './shell';

export interface PageCtx { site: SiteContent; hud: Hud }

// The running text's face (Source Serif 4, owner 2026-11-25) stands on this page's first screen or close under it,
// so its boot waits for its Latin file as it waits for the others: the text is never drawn in a stand-in face first
// and never reflows when the face arrives. Other pages never fetch it. (A film page was one of them until its
// synopsis left, owner 2026-11-25: nothing on it is set in this face now. CONTACT left the same way with its one line,
// owner 2026-12-23: "Remove this from Contact".)
const TEXT_FACE_PAGES: PageKey[] = ['about'];

// STALE-DEPLOY SELF-HEAL. Every deploy renames the hashed chunks; a device
// holding cached HTML (Pages caches everything ~10 min) then 404s its
// modules and the page dies half-mounted — the visitor sees black + chrome
// and leaves. Reaching this line proves the module graph loaded, so flag it
// for the inline watchdog in each page's <head>; if boot still fails (a
// flaky first fetch, a stale dynamic chunk), reload ONCE for fresh HTML —
// the sessionStorage guard stops any loop, and a boot that met no break clears it.
(window as unknown as { rvlBooted?: boolean }).rvlBooted = true;

// THE HEAL BELONGS TO THE BOOT (the review of 2026-12-09). Vite announces every failed dynamic import, before the
// caller's own catch runs, and the flag used to be cleared as soon as main resolved: a lazy chunk failing after the
// boot (THE LIST's city and machines, ?stats=1, STORY's LOAD THE LIVE CITY ANYWAY) reloaded the page under the
// visitor, at every load while the failure lasted. Now, after the boot, the import's own catch carries on, and one
// late reload per tab, on a key a good boot never clears, still cures a tab left open across a publish; never into
// the browser's offline page. A load that met a break during its boot never clears the flag either, even if main
// then resolves: a chunk fired during the boot (the readout's, as the shell mounts) costs one reload, not a loop.
let up = false, broke = false;
function heal(): void {
  if (!up) broke = true;
  else if (navigator.onLine === false) return;
  const key = up ? 'rvl-heal-late' : 'rvl-heal';
  try {
    if (sessionStorage.getItem(key)) return; // one attempt per break (after the boot: per tab)
    sessionStorage.setItem(key, '1');
  } catch {
    return; // no storage = no loop guard = no auto-reload
  }
  location.reload();
}

// vite emits this when a dynamically imported chunk 404s (the homepage's
// hero module is one) — same disease, same cure
window.addEventListener('vite:preloadError', heal);

export function startPage(
  active: PageKey,
  main: (ctx: PageCtx) => void | Promise<void>,
  extraTasks: BootTask[] = [],
  opts: ShellOptions = {},
): void {
  guardAddress();
  armPageZoom(); // (first: the loading screen can be pinched, and what stands under it must know)
  const tasks: BootTask[] = [
    { label: 'LOAD SITE MANIFEST', run: () => loadSite() },
    {
      label: 'MOUNT TYPEFACES',
      optional: true, // (a typeface that never answers must not hold the screen past 10 s: shell/boot.ts)
      run: () =>
        Promise.allSettled([
          document.fonts.load('700 1rem "Clash Display"'),
          document.fonts.load('400 1rem "Bodoni Moda"'),
          document.fonts.load('400 1rem "Geist Mono"'),
          document.fonts.load('400 1rem "Martian Mono"'),
          ...(TEXT_FACE_PAGES.includes(active) ? [document.fonts.load('400 1rem "Source Serif 4"')] : []),
        ]),
    },
    ...extraTasks,
  ];
  // MUSIC (owner: one track on every page, continuous, never restarting; a loading screen never cuts it): it starts
  // here, before the boot screen, where the last page left it; its place is saved as the page goes
  music.init();
  window.addEventListener('pagehide', () => music.save());
  // Back or Forward may show this page again from the browser's back cache, where no head runs and the track stands
  // where it was paused: the music is told first (the HUD's own listener, added as the shell mounts, reads it after)
  window.addEventListener('pageshow', (e) => { if (e.persisted) music.restored(); });
  runBoot(tasks, undefined, active === 'work')
    .then(async () => {
      const site = await loadSite();
      const { hud } = mountShell(site, active, opts);
      await main({ site, hud });
      up = true;
      if (!broke) { try { sessionStorage.removeItem('rvl-heal'); } catch { /* ok */ } }
    })
    .catch((e: unknown) => {
      console.error('[revachol] boot failed', e);
      heal(); // a failed loader stays memoized-rejected — only fresh HTML heals
    });
}
