// ABOUT's pictures. The page loads this module lazily once its own content is up (`src/pages/about.ts`); the
// contract is `./art-contract.ts`.
import { ABOUT_ART_HOSTS, type AboutArt } from './art-contract';
import { mountCourier } from './courier';
import { mountOrrery } from './orrery';
import { mountScope } from './scope';

export function mountAboutArt(): AboutArt | null {
  const up: Partial<AboutArt>[] = [];
  /** one picture that fails never stops the others, and never the page */
  const mount = (id: string, make: (host: HTMLElement) => Partial<AboutArt>): void => {
    try {
      const host = document.getElementById(id);
      if (host) up.push(make(host));
    } catch (e) {
      console.warn('about art: not mounted', id, e);
    }
  };
  mount(ABOUT_ART_HOSTS.orrery, mountOrrery);
  mount(ABOUT_ART_HOSTS.scopeScreen, mountScope);
  mount(ABOUT_ART_HOSTS.courier, mountCourier);
  if (!up.length) return null;
  const each = (what: 'resync' | 'destroy'): void => {
    for (const art of up) try { art[what]?.(); } catch (e) { console.warn('about art:', what, e); }
  };
  return { resync: () => each('resync'), destroy: () => { each('destroy'); up.length = 0; } };
}
