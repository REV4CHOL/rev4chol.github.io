/** WHO GETS ABOUT AS A FILM (owner, 2026-12-30): a mouse, and since 2026-12-31 a tablet ("start adapting About page + transformation to Contact onto
 *  Tablet") and a phone ("start adapting About page onto Phone"), with WebGL 2 on real graphics. A browser that would draw the film on its processor, or cannot
 *  draw it, keeps the page as it stands. Asked once, as the page opens: a turn of the screen changes nothing.
 *  `?film=on` and `?film=off` pin the answer for checks. */
import { cityGate, probeGpu, type GpuProbe } from '../city-gate';
import { finePointer } from '../../lib/env';
import { phoneFor, tabletFor, tired, windowNow } from './tablet';
export { toTheRim } from './tablet';

/** `gpu` is asked only where its answer counts: it makes two throwaway contexts. */
export function filmFor(search: string, fine: boolean, gpu: () => GpuProbe, touch = false): boolean {
  const pin = new URLSearchParams(search).get('film');
  if (pin === 'on' || pin === 'off') return pin === 'on';
  return (fine || touch) && cityGate(gpu()) === 'live';
}

export const filmWanted = (): boolean => {
  const fine = finePointer(), [w, h] = windowNow();
  return filmFor(location.search, fine, probeGpu, !fine && (tabletFor(screen.width, screen.height, w) || phoneFor(screen.width, screen.height, w, h)) && !tired());
};
