/** THE LOADER'S PICTURE (a lazy chunk: src/shell/boot.ts imports it when it can, and never waits for it). It draws
 *  A or C on one canvas under the boot's words, the frame for the time it is handed: the boot's shell owns the clock,
 *  the tasks and the beats. The inlined name stays standing until the picture has drawn the name itself. */
import { loadAssets, nameReady, releaseName, sheetReady, setOnAsset, setPicT, step, wantNames, C, type Sched, type St } from './engine';
import { drawA } from './scene-a';
import { drawC } from './scene-c';
import { stageFor, type Stage } from './layout';
import type { SceneKey } from '../boot-plan';

export interface Feed { t: number; S: Sched; arrive?: number }
export interface Picture { draw(f: Feed): void; destroy(): void }

/** `alone`: nothing on this page draws from the loader's figures after it (engine.ts releaseName). */
export function mountStage(root: HTMLElement, scene: SceneKey, nameImg: HTMLElement | null, base: string, alone = false): Picture {
  const canvas = document.createElement('canvas');
  canvas.className = 'boot-stage';
  root.prepend(canvas);
  const g = canvas.getContext('2d')!;
  let arriveAt: number | null = null;
  let L: Stage | null = null, key = '', dirty = true, lastN = -1, lastFail = false, shown = false;
  setOnAsset(() => { dirty = true; });
  loadAssets(base);
  const relayout = () => {
    const vw = window.innerWidth, vh = window.innerHeight, dpr = window.devicePixelRatio || 1, k = `${vw}x${vh}@${dpr}`;
    if (k === key && L) return;
    key = k; L = stageFor(vw, vh, dpr);
    canvas.width = L.dw; canvas.height = L.dh; canvas.style.width = `${L.vw}px`; canvas.style.height = `${L.vh}px`;
    const dens = (L.U * L.G.k) / 3;
    wantNames(scene === 'C' ? ['lime', 'twin', 'plate', ...[0, 1, 2, 3, 4, 5, 6, 7].map((i) => `letter-${i}` as const)] : ['lime', 'twin', 'plate'], dens);
    dirty = true;
  };
  relayout(); // (asks for the name's pictures at once)
  return {
    draw({ t, S }) {
      // the picture joins only once its figures and the name's mask are in: until then (or for good, if the sheet
      // never comes) the inlined name stands alone; the cast enters from that moment
      if (!nameReady() || !sheetReady()) return;
      if (arriveAt == null) arriveAt = t;
      const arrive = arriveAt;
      relayout();
      const failed = S.failAt != null && t >= S.failAt;
      const tp = failed ? (S.failAt as number) : t; // the picture stops where the load failed
      const n = step(tp);
      if (!dirty && n === lastN && failed === lastFail) return;
      dirty = false; lastN = n; lastFail = failed;
      const st: St = { S, L: L!, t: tp, n, first: S.first, arrive };
      setPicT(tp);
      g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.fillStyle = C.void; g.fillRect(0, 0, L!.dw, L!.dh); g.imageSmoothingEnabled = false;
      (scene === 'C' ? drawC : drawA)(g, st);
      if (failed) { g.globalAlpha = 0.62; g.fillStyle = C.void; g.fillRect(0, 0, L!.dw, L!.dh); g.globalAlpha = 1; }
      // the picture draws the name itself once the inlined one can be read: the standing picture steps aside
      if (!shown && nameReady()) { shown = true; canvas.classList.add('is-on'); if (nameImg) nameImg.style.visibility = 'hidden'; }
    },
    destroy() { setOnAsset(() => {}); canvas.remove(); canvas.width = 0; canvas.height = 0; releaseName(alone); },
  };
}
