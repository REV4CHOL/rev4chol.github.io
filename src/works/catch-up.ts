/** CATCH UP: one video takes a playing one's place without a jump. A pane that has outgrown its small copy (works/tile.ts) keeps
 *  it on show while the whole loop loads beside it; the two hold the same frames, so once the newcomer plays the very moment
 *  the other does, it takes over and nobody sees the change. */

/** this close, in seconds, is the same moment (a frame and a bit at 24) */
export const NEAR = 0.06;
const TRIES = 4;

/** How far `to` is behind `from` on a loop of `length` seconds, the short way round (negative: ahead). */
export function behind(from: number, to: number, length: number): number {
  const d = from - to;
  if (!(length > 0) || !Number.isFinite(length)) return d;
  const m = ((d % length) + length) % length;
  return m > length / 2 ? m - length : m;
}

type Video = Pick<HTMLVideoElement, 'currentTime' | 'duration' | 'play' | 'addEventListener' | 'removeEventListener'>
  & Partial<Pick<HTMLVideoElement, 'requestVideoFrameCallback'>>;

/** Load `to` (its address is set by the caller afterwards) up to where `from` is, and call `done` with a frame of it on the
 *  screen's doorstep; `fail` if it cannot be played. What it returns calls the whole thing off. */
export function catchUp(from: Video, to: Video, done: () => void, fail: () => void): () => void {
  let over = false, tries = TRIES, lead = 0.1;
  const seek = () => {
    const t = from.currentTime + lead, n = to.duration;
    to.currentTime = n > 0 && Number.isFinite(n) ? t % n : t;
  };
  const onMeta = () => { seek(); void to.play().catch(() => { /* (a frame is shown by the seek alone) */ }); };
  const look = () => {
    if (over) return;
    const late = behind(from.currentTime, to.currentTime, to.duration);
    if (Math.abs(late) <= NEAR || --tries <= 0) { off(); done(); return; }
    lead = Math.min(2, Math.max(0, lead + late)); // (as long as the last seek took, so much further ahead the next one aims)
    seek();
  };
  const onSeeked = () => { if (to.requestVideoFrameCallback) to.requestVideoFrameCallback(look); else look(); };
  const onError = () => { if (!over) { off(); fail(); } };
  const off = () => {
    over = true;
    to.removeEventListener('loadedmetadata', onMeta);
    to.removeEventListener('seeked', onSeeked);
    to.removeEventListener('error', onError);
  };
  to.addEventListener('loadedmetadata', onMeta);
  to.addEventListener('seeked', onSeeked);
  to.addEventListener('error', onError);
  return off;
}
