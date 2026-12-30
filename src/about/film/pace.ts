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
