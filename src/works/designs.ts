/** THE FLOOR'S DESIGNS COME BEFORE ITS FILMS (owner, 2026-12-29, back on WORK from a film's page: "my work section became
 *  like this. It took some long time before our current work section designs spring up"). The meadow, the overseer and his
 *  deep, the cast and the teddy are pictures of their own, and nothing asked for them until the floor stood: in the same
 *  moment fifteen film loops were asked for (some 30 MB), and they shared one line. Measured on the live site, on 25 Mbps
 *  with nothing saved: the meadow 6 s after the floor opened, the cast 33 s; until then the floor was films, bare
 *  furniture and the flat blue plate that had only ever stood in for the meadow.
 *  - EVERY PICTURE THE FLOOR OPENS ON is asked for under the loading screen (pages/works.ts), on Back too, and the floor
 *    opens once they have come. They are loaded into Pixi itself, so a floor stands whole from its first frame. A file
 *    that fails or is late holds no one: the screen's own ceiling lets the page open without it.
 *  - WHERE THE CEILING CAME FIRST the films' own loops wait for them a little longer (works/world.ts, LOOPS_WAIT).
 *  - A FILE CUT SHORT IS ASKED FOR AGAIN: a page left while its files are still coming may have them stopped, and the
 *    floor the browser then brings back on Back had no second try.
 *  - The teddy's other sheets are his later tricks: only their bytes are fetched ahead, so that they do not stand in line
 *    behind the films; each is decoded when a trick first needs it. Under MOTION OFF he only sits, and none is fetched. */
import { Assets, type Texture } from 'pixi.js';
import cast from '../lib/cast.json';
import { reducedMotion } from '../lib/env';
import { dataSaverNow } from '../lib/quality';
import scene from './meadow/scene.json';
import city from './overseer/city.json';
import deep from './overseer/deep.json';
import disc from './overseer/disc.json';
import god from './overseer/god.json';
import bear from './teddy/sheet.json';

// The sheets are fetched and decoded on the page, never on Pixi's image worker. Before using a worker, Pixi starts a
// small one that fetches a data: picture to see whether workers can decode; the site's policy allows connections to
// the site only (connect-src 'self', lib/csp.ts), so that fetch was refused with two console errors on every floor,
// and Pixi then fell back to this same path on the page. Asking for it directly skips the check and keeps the policy.
Assets.setPreferences({ preferWorkers: false });

export const CAST = `/content/figures/${cast.file}?v=${cast.v}`;
export const GOD = `/content/overseer/god.png?v=${god.v}`;
export const LIGHTS = `/content/overseer/${deep.soft.file}?v=${deep.soft.v}`;
export const DOTS = `/content/overseer/${deep.dots.file}?v=${deep.dots.v}`;
export const CLOUDS = `/content/overseer/${deep.clouds.file}?v=${deep.clouds.v}`;
export const CITY = `/content/overseer/${city.file}?v=${city.v}`;
export const MEADOW = (['cast', 'ground', 'light'] as const).map((name) => `/content/meadow/${name}.png?v=${scene.v}`);
export const BEAR = bear.files.map((file) => `/content/teddy/${file}`);

/** What the floor opens on: the land first, then those who live on it. */
export const OPENING: readonly string[] = [...MEADOW, GOD, LIGHTS, DOTS, CLOUDS, CITY, CAST, BEAR[0]];

/** A design's sheet: asked for once however many ask, and again if it was cut short. */
export const design = (address: string): Promise<Texture> =>
  Assets.load<Texture>(address, { strategy: 'retry', retryCount: 4, retryDelay: 1500 });

let solids: Promise<ArrayBuffer> | null = null;
/** The solids of the city that rides round the overseer: asked for as the sheets are, and kept as long as the page. */
export const citySolids = (): Promise<ArrayBuffer> => (solids ??= (async () => {
  for (let i = 0; ; i++) {
    try {
      const r = await fetch(`/content/overseer/${city.solids}?v=${city.v}`), b = r.ok ? await r.arrayBuffer() : null;
      if (b?.byteLength === city.bytes.vertices + city.bytes.indices + city.bytes.poses) return b;
    } catch { /* asked for again */ }
    if (i === 4) { solids = null; throw new Error('the city did not come'); }
    await new Promise((go) => { setTimeout(go, 1500); });
  }
})());

/** What the black hole's disc turns by: not on the list, and only a strong machine whose floor stands asks for it, once
 *  (overseer/disc.ts). It is packed, whatever the server does. */
export async function discNumbers(): Promise<Uint8Array> {
  for (let i = 0; ; i++) {
    try {
      const r = await fetch(`/content/overseer/${disc.file}?v=${disc.v}`, { priority: 'low' });
      if (r.ok) return new Uint8Array(await new Response(r.body!.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
    } catch { /* asked for again */ }
    if (i === 2) throw new Error('the disc did not come');
    await new Promise((go) => { setTimeout(go, 1500); });
  }
}

let asked: Promise<void> | null = null, come = false;

/** Every picture the floor opens on, come or given up (it never rejects). */
export function readyDesigns(): Promise<void> {
  return (asked ??= Promise.allSettled([...OPENING.map(design), citySolids()]).then(() => {
    come = true;
    if (dataSaverNow() || reducedMotion()) return;
    for (const address of BEAR.slice(1)) void fetch(address, { priority: 'low' }).then((r) => r.blob()).catch(() => { /* asked for again when he needs it */ });
  }));
}

/** THE OVERSEER'S SHEETS STAY ON THE CARD while the page lives. Pixi takes away what has not been drawn for a minute, and he
 *  is not drawn where the films fill the window: all of him went back up in the one frame that showed the wall's edge again. */
export function staysUp(...sheets: Texture[]): void {
  for (const t of sheets) t.source.autoGarbageCollect = false;
}

/** They have all been answered: the films may have the line. */
export const designsCome = (): boolean => come;
