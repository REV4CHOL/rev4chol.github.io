/** A WAIT WITH AN END (finding correctness-2, 2026-12-23): what `p` brings if it comes within `ms`, else null. `p` goes
 *  on by itself: whoever wants the late result asks `p` for it. */
export function inTime<T>(p: Promise<T>, ms: number): Promise<T | null> {
  return new Promise((res, rej) => {
    const t = setTimeout(() => res(null), ms);
    p.then((v) => { clearTimeout(t); res(v); }, (e) => { clearTimeout(t); rej(e); });
  });
}
