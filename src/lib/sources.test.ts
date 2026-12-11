import { describe, expect, it } from 'vitest';
import { applyMapping, detectSource, isRecognisedFormat, parseCsvText, suggestMapping } from './csv';
import { looksLikeVcard, parseVcards, vcardsToCsv } from './vcard';

/** Shaped like LinkedIn's Connections.csv, notes lines on top included. Fictional people. */
const LINKEDIN = `Notes:
"When exporting your connection data, you may notice that some of the email addresses are missing. You will only see email addresses for connections who have allowed their connections to see or download their email address using this setting https://www.linkedin.com/psettings/privacy/email. You can learn more here https://www.linkedin.com/help/linkedin/answer/261"

First Name,Last Name,URL,Email Address,Company,Position,Connected On
Anna,Berg,https://www.linkedin.com/in/example-anna,anna.berg@example.com,Nordlys Studio,Head of People,11 Dec 2026
Tomás,Rivera,https://www.linkedin.com/in/example-tomas,,Northgate Supplies,Buyer,03 Mar 2025
`;

const GOOGLE =
  'First Name,Middle Name,Last Name,Phonetic First Name,Nickname,File As,Organization Name,Organization Title,Birthday,Notes,Labels,E-mail 1 - Label,E-mail 1 - Value,Phone 1 - Label,Phone 1 - Value,Address 1 - Country\n' +
  'Claire,,Dubois,,,,Maison Lune,Owner,,Met at the spring fair,* myContacts,* Work,claire@example.org,Mobile,+33 6 00 00 00 00,France\n';

const OUTLOOK =
  'First Name,Middle Name,Last Name,Title,Suffix,E-mail Address,E-mail 2 Address,E-mail 3 Address,Business Phone,Mobile Phone,Company,Job Title,Notes,Business Country/Region\n' +
  'Lukas,,Steiner,,,lukas@example.net,,,,+41 79 000 00 00,Alpenlicht,Engineer,Speaker in Geneva,Switzerland\n';

describe('known exports', () => {
  it('reads a LinkedIn connections file: skips its note lines and maps the useful columns', () => {
    const parsed = parseCsvText(LINKEDIN, true);
    expect(parsed.headers[0]).toBe('First Name');
    expect(detectSource(parsed.headers)).toBe('linkedin');
    expect(isRecognisedFormat(parsed.headers)).toBe(true);
    const result = applyMapping(parsed, suggestMapping(parsed.headers), { defaultType: 'client' });
    expect(result.contacts).toHaveLength(2);
    expect(result.contacts[0]).toMatchObject({ firstName: 'Anna', lastName: 'Berg', email: 'anna.berg@example.com', company: 'Nordlys Studio', notes: 'Head of People' });
    expect(result.contacts[1]).toMatchObject({ firstName: 'Tomás', email: '' });
    // The profile address and connection date are left out.
    expect(JSON.stringify(result.contacts)).not.toContain('linkedin.com');
  });

  it('reads Google Contacts and Outlook exports and ignores their other columns', () => {
    for (const [text, source, expected] of [
      [GOOGLE, 'google', { firstName: 'Claire', lastName: 'Dubois', email: 'claire@example.org', company: 'Maison Lune', notes: 'Met at the spring fair', country: 'FR' }],
      [OUTLOOK, 'outlook', { firstName: 'Lukas', lastName: 'Steiner', email: 'lukas@example.net', phone: '+41 79 000 00 00', company: 'Alpenlicht', country: 'CH' }],
    ] as const) {
      const parsed = parseCsvText(text, true);
      expect(detectSource(parsed.headers)).toBe(source);
      expect(isRecognisedFormat(parsed.headers)).toBe(true);
      const [contact] = applyMapping(parsed, suggestMapping(parsed.headers), { defaultType: 'client' }).contacts;
      expect(contact).toMatchObject(expected);
    }
  });

  it('leaves an ordinary file alone, single-column files included', () => {
    expect(parseCsvText('Name\nAnna Berg\nTom Rivera\n', true).rows).toHaveLength(2);
    expect(detectSource(['Name', 'Email', 'Notes'])).toBeNull();
  });
});

const CARDS = `BEGIN:VCARD
VERSION:3.0
N:Berg;Anna;;;
FN:Anna Berg
ORG:Nordlys Studio;People
EMAIL;TYPE=INTERNET;TYPE=HOME:anna.home@example.com
EMAIL;TYPE=INTERNET;TYPE=WORK;TYPE=pref:anna.berg@example.com
TEL;TYPE=CELL:+47 400 00 000
ADR;TYPE=WORK:;;Storgata 1;Oslo;;0155;Norway
NOTE:Met at the design meetup\\, wants the workshop dates.\\nPrefers mornings.
END:VCARD
BEGIN:VCARD
VERSION:2.1
FN;CHARSET=UTF-8;ENCODING=QUOTED-PRINTABLE:Am=C3=A9lie Rousseau
EMAIL:amelie@example.org
NOTE;CHARSET=UTF-8;ENCODING=QUOTED-PRINTABLE:Long note that wraps over =
two lines
END:VCARD
`;

describe('contact cards (.vcf)', () => {
  it('recognises a card file', () => {
    expect(looksLikeVcard('contacts.vcf', '')).toBe(true);
    expect(looksLikeVcard('export.txt', 'BEGIN:VCARD\n')).toBe(true);
    expect(looksLikeVcard('list.csv', 'Name,Email')).toBe(false);
  });

  it('reads names, preferred email, mobile, organisation, country and notes', () => {
    const [anna, amelie] = parseVcards(CARDS);
    expect(anna).toEqual({
      firstName: 'Anna',
      lastName: 'Berg',
      email: 'anna.berg@example.com',
      phone: '+47 400 00 000',
      company: 'Nordlys Studio',
      country: 'Norway',
      notes: 'Met at the design meetup, wants the workshop dates.\nPrefers mornings.',
    });
    expect(amelie).toMatchObject({ firstName: 'Amélie', lastName: 'Rousseau', email: 'amelie@example.org', notes: 'Long note that wraps over two lines' });
  });

  it('becomes a file the import recognises without the column screen', () => {
    const parsed = parseCsvText(vcardsToCsv(CARDS), true);
    expect(isRecognisedFormat(parsed.headers)).toBe(true);
    const contacts = applyMapping(parsed, suggestMapping(parsed.headers), { defaultType: 'client' }).contacts;
    expect(contacts.map((c) => c.firstName)).toEqual(['Anna', 'Amélie']);
    expect(contacts[0].country).toBe('NO');
  });
});
