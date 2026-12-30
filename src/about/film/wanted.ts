/** WHO GETS ABOUT AS A FILM (owner, 2026-12-30): a mouse, and WebGL 2 on real graphics. A touch screen keeps the page as it
 *  stands until the owner's green light; so does a browser that would draw the film on its processor, or cannot draw it.
 *  `?film=on` and `?film=off` pin the answer for checks. */
import { cityGate, probeGpu, type GpuProbe } from '../city-gate';
import { finePointer } from '../../lib/env';

/** `gpu` is asked only where its answer counts: it makes two throwaway contexts. */
export function filmFor(search: string, fine: boolean, gpu: () => GpuProbe): boolean {
  const pin = new URLSearchParams(search).get('film');
  if (pin === 'on' || pin === 'off') return pin === 'on';
  return fine && cityGate(gpu()) === 'live';
}

export const filmWanted = (): boolean => filmFor(location.search, finePointer(), probeGpu);
