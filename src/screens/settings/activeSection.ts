/**
 * Which section the side menu highlights while scrolling: the last one whose
 * top has passed `line` (a little below the top of the window). At the very
 * bottom of the page the last section wins, even if it is too short to reach
 * the line.
 */
export function activeSection(
  sections: { id: string; top: number }[],
  line: number,
  atBottom: boolean,
): string | null {
  if (sections.length === 0) return null;
  if (atBottom) return sections[sections.length - 1].id;
  let current = sections[0].id;
  for (const s of sections) if (s.top <= line) current = s.id;
  return current;
}
