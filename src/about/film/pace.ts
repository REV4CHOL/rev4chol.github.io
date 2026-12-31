/** HOW OFTEN THE FILM IS PAINTED on a screen faster than 60 pictures a second (a MacBook Pro's and an iPad Pro's 120, a PC's 144 to 240). Painting every
 *  one of them is two to four times the work, the heat and the battery, so on a machine that would feel it every second, third or fourth is painted,
 *  evenly: never fewer than about 60 a second, and all of them where the card has them to give away. Pure; no DOM. */

/** Of a run of times between two calls of the browser, the one that says what the screen does: late ones only ever make them longer. */
export function middle(times: readonly number[]): number {
  const s = [...times].sort((a, b) => a - b);
  return s[Math.floor(s.length / 4)] ?? 0;
}
/** Paint every how manyth. `screen`: ms between two pictures of the screen; `fps`: what the grade asks for; `card`: ms a picture takes the card, 0 where nobody can say. */
export function everyNth(screen: number, fps: number, card = 0): number {
  if (!(screen > 2)) return 1;
  // (a slow grade may fall a little under its rate: 25 a second on a screen of 50; a full one never far under 60)
  const most = Math.max(1, Math.floor(1000 / fps / screen + (fps < 60 ? 0.4 : 0.15)));
  if (fps >= 60 && card > 0) for (let n = 1; n < most; n++) if (card <= 0.3 * n * screen) return n;
  return most;
}

/** A SCREEN SLOWED DOWN (a phone's Low Power Mode, a browser's battery saver) calls 30 times a second whatever the machine could do, and its even 33 ms are the very ones of
 *  a machine that is one refresh late at every picture: the film took the one for the other and went to its lowest grade for good. They part where NOTHING IS PAINTED: a
 *  call that comes after an empty one comes at the screen's own next refresh. So before a machine is blamed the screen is asked: a call or two are left empty (`ownRate`). */
/** ms between two pictures: over the first the screen is a slowed one (40 and 30 a second; 50 is not), over the second it is no screen's rate but something that holds the page. */
export const SLOWED = 22, HELD = 45;
/** The screen's own rate out of the times that followed empty calls, ms; null: leave another one empty. The first may still wait for the last picture, so it takes `most` of them
 *  to say that a screen is slow, and one to say that it is not. */
export function ownRate(gaps: readonly number[], most = 2): number | null {
  const least = Math.min(...gaps);
  return least <= SLOWED || gaps.length >= most ? least : null;
}
/** What a picture may take, ms: what the grade asks for, or a slowed screen's own rate. */
export const dueAt = (fps: number, slowed: number): number => (slowed > 1250 / fps ? slowed : 1000 / fps);
