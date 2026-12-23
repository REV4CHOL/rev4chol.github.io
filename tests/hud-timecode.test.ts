import { describe, expect, it } from 'vitest';
import { readoutGate, timecode } from '../src/shell/hud';

// THE FOOT'S TIMECODE WHERE NOBODY SEES IT (the review's scan, 2026-12-23): a phone never shows the readout, yet its text
// was rewritten every 42 ms for the whole visit. A tick now writes only while the readout is displayed and the page is
// not hidden. Whether it is displayed is read about once a second, never on every tick (a computed style 24 times a
// second costs more than the write it saves).

describe('the timecode', () => {
  it('is hours, minutes, seconds and 24ths since the page mounted', () => {
    expect(timecode(0)).toBe('00:00:00:00');
    expect(timecode(3_723_500)).toBe('01:02:03:12');
    expect(timecode(59_999)).toBe('00:00:59:23');
  });
});

describe('whether a tick writes it', () => {
  const stage = () => {
    const page = { shown: false, hidden: false, reads: 0 };
    const gate = readoutGate(() => { page.reads++; return page.shown; }, () => page.hidden);
    return { page, gate };
  };

  it('reads the display at the first tick, then about once a second', () => {
    const { page, gate } = stage();
    for (let now = 5; now < 3005; now += 42) expect(gate(now)).toBe(false);
    expect(page.reads).toBe(3);
  });

  it('starts again within a second of the readout showing (a turned phone), and stops the same way (WORK\'s strip)', () => {
    const { page, gate } = stage();
    expect(gate(0)).toBe(false);
    page.shown = true;
    expect(gate(500)).toBe(false);
    expect(gate(1000)).toBe(true);
    page.shown = false;
    expect(gate(1500)).toBe(true);
    expect(gate(2000)).toBe(false);
  });

  it('writes nothing while the page is hidden, and asks nothing', () => {
    const { page, gate } = stage();
    page.shown = true;
    page.hidden = true;
    expect(gate(0)).toBe(false);
    expect(page.reads).toBe(0);
    page.hidden = false;
    expect(gate(42)).toBe(true);
  });
});
