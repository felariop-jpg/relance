import { describe, expect, it } from 'vitest';
import { placeCard } from './placement';

const viewport = { width: 1440, height: 900 };
const size = { width: 352, height: 220 };
const rect = (left: number, top: number, width: number, height: number) => ({
  left,
  top,
  width,
  right: left + width,
  bottom: top + height,
});
const overlaps = (p: { top?: number; left?: number }, r: ReturnType<typeof rect>) =>
  p.left! < r.right && p.left! + size.width > r.left && p.top! < r.bottom && p.top! + size.height > r.top;

describe('placeCard', () => {
  it('puts the card beside a table column, not on it', () => {
    const notes = rect(900, 200, 500, 70); // header + first note, at the right
    const place = placeCard(notes, size, viewport);
    expect(place.left! + size.width).toBeLessThanOrEqual(notes.left);
    expect(overlaps(place, notes)).toBe(false);
  });

  it('puts the card below a wide target', () => {
    const wide = rect(16, 120, 1400, 160);
    const place = placeCard(wide, size, viewport);
    expect(place.top).toBeGreaterThanOrEqual(wide.bottom);
  });

  it('never overlaps the target, wherever it is', () => {
    for (const r of [rect(16, 700, 1400, 150), rect(1100, 820, 300, 60), rect(16, 16, 200, 860), rect(600, 300, 300, 300)]) {
      expect(overlaps(placeCard(r, size, viewport), r)).toBe(false);
    }
  });

  it('goes in the corner when there is no target', () => {
    expect(placeCard(null, size, viewport)).toEqual({ right: 16, bottom: 16 });
  });

  it('puts the card right above a button at the bottom right (the export bar), clear of the draft’s buttons', () => {
    const exportButton = rect(1203, 846, 221, 40);
    const draftActions = rect(16, 760, 896, 60);
    const place = placeCard(exportButton, size, viewport, [draftActions]);
    expect(overlaps(place, exportButton)).toBe(false);
    expect(overlaps(place, draftActions)).toBe(false);
    expect(place.top! + size.height).toBeLessThanOrEqual(exportButton.top);
  });

  it('keeps the areas a step talks about clear, not only the ring', () => {
    const notes = rect(980, 240, 410, 100);
    const firstRow = rect(16, 284, 1408, 56);
    const place = placeCard(notes, size, viewport, [firstRow]);
    expect(overlaps(place, notes)).toBe(false);
    expect(overlaps(place, firstRow)).toBe(false);
  });

  it('on a laptop, keeps a draft card’s buttons clear while explaining a line inside it', () => {
    const laptop = { width: 1280, height: 720 };
    const used = rect(32, 120, 864, 40);
    const actions = rect(16, 600, 896, 60);
    const place = placeCard(used, size, laptop, [actions]);
    expect(overlaps(place, used)).toBe(false);
    expect(overlaps(place, actions)).toBe(false);
  });

  it('when nothing is clear of everything, still never covers the target', () => {
    const small = { width: 700, height: 500 };
    const target = rect(100, 200, 200, 40);
    const everything = rect(0, 0, 700, 500);
    const place = placeCard(target, size, small, [everything]);
    expect(overlaps(place, target)).toBe(false);
  });

  it('goes above the table on the Contacts step, so no row of notes is covered', () => {
    const notes = rect(980, 250, 410, 100);
    const firstRow = rect(16, 294, 1408, 56);
    const place = placeCard(notes, { width: 352, height: 180 }, viewport, [firstRow], 'above');
    expect(place.top! + 180).toBeLessThanOrEqual(notes.top);
  });

  it('falls back to the usual spots when there is no room above', () => {
    const notes = rect(980, 60, 410, 100);
    const place = placeCard(notes, size, viewport, [], 'above');
    expect(overlaps(place, notes)).toBe(false);
  });
});
