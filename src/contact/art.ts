// CONTACT's pictures. The page loads this module lazily once its own content is up (`src/pages/contact.ts`); the
// contract is `./art-contract.ts`. Decoration: whatever fails in here, the page is whole without it.
import '../styles/contact-art.css';
import { CONTACT_ART_HOSTS as HOSTS, type ContactArt, type ContactChannel } from './art-contract';
import { mountCourier, type Courier } from './courier';
import { mountRadar, type Radar } from './radar';

/** Runs one picture's part; an error in it is written down and goes no further. */
function safely<T>(what: string, part: () => T): T | null {
  try { return part(); } catch (e) { console.warn(`contact art: ${what}`, e); return null; }
}

export function mountContactArt(channels: ContactChannel[]): ContactArt | null {
  const screen = document.getElementById(HOSTS.radarScreen), lane = document.getElementById(HOSTS.courier);
  const radar: Radar | null = screen && safely('radar', () => mountRadar(screen, document.getElementById(HOSTS.radarLabels), channels));
  const courier: Courier | null = lane && safely('courier', () => mountCourier(lane));
  if (!radar && !courier) return null;
  return {
    hot(key) { safely('hot', () => radar?.hot(key)); },
    ping() { safely('ping', () => radar?.ping()); },
    dash() { safely('dash', () => courier?.dash()); },
    resync() { safely('resync', () => { radar?.resync(); courier?.resync(); }); },
    destroy() { safely('destroy', () => { radar?.destroy(); courier?.destroy(); }); },
  };
}
