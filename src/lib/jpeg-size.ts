/** A JPEG's own size, read from its frame header: [width, height], or null for anything that is not a JPEG, or one cut
 *  off before its frame header. No program is run and nothing is decoded: the markers are walked from the start, each
 *  segment skipped by its own length, to the first frame header (SOF0 to SOF15, without DHT, JPG and DAC, which share
 *  that range). The build lists each still's size with it (vite.config.ts scanStillSizes), and the threads' test reads
 *  its pictures the same way. */
export function jpegSize(b: Uint8Array): [number, number] | null {
  if (b.length < 4 || b[0] !== 0xff || b[1] !== 0xd8) return null;
  const u16 = (at: number) => (b[at] << 8) | b[at + 1];
  for (let i = 2; i + 9 < b.length; ) {
    if (b[i] !== 0xff) return null;
    const m = b[i + 1];
    if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) return [u16(i + 7), u16(i + 5)];
    i += 2 + u16(i + 2);
  }
  return null;
}
