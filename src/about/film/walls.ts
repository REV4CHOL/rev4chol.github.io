/** The faces of the building without a hole in their picture, a bit a face; made by scripts/film-walls.mjs, never by hand. */
export const FACES = 2880, WHOLE = '/P/////3AwAA8P///////wEAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAPA///7//7/////9/+//f///P/////3//P/4////e//////////////////////////////////////////////////////////////333/++x+/3///8/+//wEA/H///w8A+H88/////4P//7////f///7/n+e///7//////9//7/9////+/+f/f////P/P///+//n/n/////n/3////////////////////////9/+////QxD///8/+////3//v///+V9VVVVV/f/////f///+n/////////9//////f/P//8AAAAAAAAAOAAA';
/** their numbers; none where the building has another count of faces than the list was made for */
export function wholeWalls(faces: number): number[] {
  if (faces !== FACES) return [];
  const bits = atob(WHOLE);
  return Array.from({ length: faces }, (_, q) => q).filter((q) => (bits.charCodeAt(q >> 3) >> (q & 7)) & 1);
}
