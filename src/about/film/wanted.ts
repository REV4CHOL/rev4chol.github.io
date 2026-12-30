/** WHO GETS ABOUT AS A FILM (owner, 2026-12-30): a mouse, and since 2026-12-31 a tablet ("start adapting About page + transformation to Contact onto
 *  Tablet"), with WebGL 2 on real graphics. A phone and a small tablet keep the page as it stands until the owner's green light; so does a browser that
 *  would draw the film on its processor, or cannot draw it. Asked once, as the page opens: a turn of the screen changes nothing.
 *  `?film=on` and `?film=off` pin the answer for checks. */
import { cityGate, probeGpu, type GpuProbe } from '../city-gate';
import { finePointer } from '../../lib/env';
import { tabletFor, tired } from './tablet';

/** `gpu` is asked only where its answer counts: it makes two throwaway contexts. */
export function filmFor(search: string, fine: boolean, gpu: () => GpuProbe, tablet = false): boolean {
  const pin = new URLSearchParams(search).get('film');
  if (pin === 'on' || pin === 'off') return pin === 'on';
  return (fine || tablet) && cityGate(gpu()) === 'live';
}

export const filmWanted = (): boolean => {
  const fine = finePointer();
  return filmFor(location.search, fine, probeGpu, !fine && tabletFor(screen.width, screen.height, window.innerWidth) && !tired());
};
