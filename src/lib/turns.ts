/** LONG WORK IN TURNS, so that no frame waits for all of it: as many jobs a frame as fit in a few milliseconds, one at least.
 *  A hidden page draws no frames, so a turn never waits for one longer than HIDDEN_MS. */

/** What a frame gives to the jobs, ms. */
export const TURN_MS = 10;
const HIDDEN_MS = 120;

/** The next frame (or a moment later, on a page that draws none). */
export function breath(): Promise<void> {
  return new Promise((done) => {
    let over = false;
    const go = (): void => { if (over) return; over = true; clearTimeout(late); done(); };
    const late = setTimeout(go, HIDDEN_MS);
    if (typeof requestAnimationFrame === 'function') requestAnimationFrame(go);
  });
}

const waiting: (() => void)[] = [];
let running = false;

async function work(): Promise<void> {
  running = true;
  while (waiting.length) {
    await breath();
    const from = performance.now();
    do waiting.shift()!(); while (waiting.length && performance.now() - from < TURN_MS);
  }
  running = false;
}

/** The job's answer, when its turn has come. Jobs keep their order; one that throws throws for its own caller only. */
export function inTurn<T>(job: () => T): Promise<T> {
  return new Promise<T>((res, rej) => {
    waiting.push(() => { try { res(job()); } catch (e) { rej(e as Error); } });
    if (!running) void work();
  });
}
