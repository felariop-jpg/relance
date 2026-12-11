import { describe, expect, it } from 'vitest';
import { buildCalendar } from './ics';

describe('buildCalendar', () => {
  const ics = buildCalendar(
    [
      {
        uid: 'spring-2027-04@relance',
        date: '2027-04-01',
        summary: 'Relance: Spring check-in, 7 people',
        description: 'Open Relance; write these emails.\nThey take a few minutes.',
        url: 'https://example.org/relance/#/due',
      },
    ],
    new Date('2026-12-11T10:00:00Z'),
  );

  it('is a valid all-day calendar entry with CRLF line endings', () => {
    expect(ics.startsWith('BEGIN:VCALENDAR\r\nVERSION:2.0\r\n')).toBe(true);
    expect(ics).toContain('DTSTART;VALUE=DATE:20270401\r\n');
    expect(ics).toContain('DTEND;VALUE=DATE:20270402\r\n');
    expect(ics).toContain('DTSTAMP:20261211T100000Z');
    expect(ics.trimEnd().endsWith('END:VCALENDAR')).toBe(true);
    expect(ics.split('\r\n').every((line) => new TextEncoder().encode(line).length <= 75)).toBe(true);
  });

  it('escapes commas, semicolons and line breaks in text', () => {
    const unfolded = ics.replace(/\r\n /g, '');
    expect(unfolded).toContain('SUMMARY:Relance: Spring check-in\\, 7 people');
    expect(unfolded).toContain('DESCRIPTION:Open Relance\\; write these emails.\\nThey take a few minutes.');
  });
});
