/** A WAIT WITH A LIMIT, for the media list (the review's scan, 2026-12-23). The loading screen stops waiting for the list
 *  by 10 s, but the page then waited for the same request with no limit, so a list that never answered kept WORK and a
 *  film page black. The page goes on at the limit; the request is not given up, so a late list still serves whatever is
 *  built after it. Work already done always wins, even with no time left (its answer is taken before any timer). */
export async function within(work: Promise<unknown>, ms: number): Promise<void> {
  let limit: ReturnType<typeof setTimeout> | undefined;
  try {
    await Promise.race([work, new Promise<void>((r) => { limit = setTimeout(r, ms); })]);
  } finally { clearTimeout(limit); }
}
