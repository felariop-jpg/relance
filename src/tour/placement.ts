const GAP = 14;
const MARGIN = 8;

export interface Box {
  top: number;
  left: number;
  right: number;
  bottom: number;
  width: number;
}

/**
 * Where the tour card goes so it never covers the highlighted target, nor any
 * of the `avoid` areas (what the step talks about: the first contact row, the
 * draft card, its action buttons). A target up to 60 % of the screen wide gets
 * the card beside it (left, then right), so a table column stays readable;
 * wider ones get it below, then above. Each avoid area is then tried the same
 * way, then the corners. If nothing is clear of everything, the spot covering
 * the least of the target (then of the rest) wins: the target itself is the
 * last thing to be covered.
 */
export function placeCard(
  rect: Box | null,
  size: { width: number; height: number },
  viewport: { width: number; height: number },
  avoid: Box[] = [],
  /** 'above': try above the target first (the Contacts step: over the toolbar, so every note stays readable). */
  prefer?: 'above',
): { top?: number; left?: number; right?: number; bottom?: number } {
  const { width: w, height: h } = size;
  if (!rect) return { right: 16, bottom: 16 };
  const clampTop = (v: number) => Math.min(Math.max(MARGIN, v), viewport.height - h - MARGIN);
  const clampLeft = (v: number) => Math.min(Math.max(MARGIN, v), viewport.width - w - MARGIN);

  const around = (r: Box) => {
    const beside = [
      { top: clampTop(r.top), left: r.left - GAP - w },
      { top: clampTop(r.top), left: r.right + GAP },
    ];
    // Below/above: aligned with the target's left edge, else its right edge
    // (a button at the right of the screen gets the card right above it).
    const stacked = [
      { top: r.bottom + GAP, left: clampLeft(r.left) },
      { top: r.top - GAP - h, left: clampLeft(r.left) },
      { top: r.top - GAP - h, left: clampLeft(r.right - w) },
      { top: r.bottom + GAP, left: clampLeft(r.right - w) },
    ];
    return r.width <= viewport.width * 0.6 ? [...beside, ...stacked] : [...stacked, ...beside];
  };
  const corners = [
    { top: viewport.height - h - 16, left: viewport.width - w - 16 },
    { top: viewport.height - h - 16, left: 16 },
    { top: 16, left: viewport.width - w - 16 },
    { top: 16, left: 16 },
  ];
  const above = [
    { top: rect.top - GAP - h, left: clampLeft(rect.right - w) },
    { top: rect.top - GAP - h, left: clampLeft(rect.left) },
  ];
  const candidates = [...(prefer === 'above' ? above : []), ...around(rect), ...avoid.flatMap(around), ...corners];

  const inside = (p: { top: number; left: number }) =>
    p.left >= MARGIN && p.top >= MARGIN && p.left + w <= viewport.width - MARGIN && p.top + h <= viewport.height - MARGIN;
  const overlap = (p: { top: number; left: number }, r: Box) => {
    const x = Math.min(p.left + w, r.right) - Math.max(p.left, r.left);
    const y = Math.min(p.top + h, r.bottom) - Math.max(p.top, r.top);
    return x > 0 && y > 0 ? x * y : 0;
  };
  const onScreen = candidates.filter(inside);
  const clear = onScreen.find((p) => overlap(p, rect) === 0 && avoid.every((r) => overlap(p, r) === 0));
  if (clear) return clear;
  const cost = (p: { top: number; left: number }) => [overlap(p, rect), avoid.reduce((sum, r) => sum + overlap(p, r), 0)];
  const best = [...(onScreen.length > 0 ? onScreen : corners)].sort((a, b) => {
    const [ta, ra] = cost(a);
    const [tb, rb] = cost(b);
    return ta - tb || ra - rb;
  });
  return best[0];
}
