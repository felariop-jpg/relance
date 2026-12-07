import { describe, expect, it } from 'vitest';
import { activeSection } from './activeSection';

describe('activeSection (Settings side menu)', () => {
  const at = (...tops: number[]) => tops.map((top, i) => ({ id: `s${i}`, top }));
  it('marks the last section whose top has passed the line', () => {
    expect(activeSection(at(100, 600, 1200), 270, false)).toBe('s0');
    expect(activeSection(at(-400, 200, 900), 270, false)).toBe('s1');
    expect(activeSection(at(-1200, -500, 260), 270, false)).toBe('s2');
  });
  it('marks the first section before any reaches the line, and the last at the bottom of the page', () => {
    expect(activeSection(at(400, 900), 270, false)).toBe('s0');
    expect(activeSection(at(-900, -200, 500), 270, true)).toBe('s2');
    expect(activeSection([], 270, false)).toBeNull();
  });
});
