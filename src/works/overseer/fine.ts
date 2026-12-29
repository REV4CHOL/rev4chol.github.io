/** On how many px a px of the page the overseer's blur is worked out (deep.ts): the screen's own, up to a picture this wide; a
 *  wider one at half as many. A half, never another part, so that his dots fall on it alike from one to the next. */
const WIDE = 2560;
export const fineOf = (w: number, dpr: number): number => dpr / 2 ** Math.max(0, Math.ceil(Math.log2((w * dpr) / WIDE)));
