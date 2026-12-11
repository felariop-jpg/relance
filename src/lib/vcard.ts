import Papa from 'papaparse';

/**
 * Contact cards (.vcf), as exported by iPhone/Mac Contacts, Android and most
 * address books. Each card becomes one row with Relance's own column names, so
 * the rest of the import (and its checks) works exactly as for a spreadsheet.
 */

export function looksLikeVcard(fileName: string, text: string): boolean {
  return /\.vcf$/i.test(fileName) || /^\s*BEGIN:VCARD/i.test(text);
}

interface Property {
  name: string;
  params: string[];
  value: string;
}

/** Lines that start with a space or tab continue the line before (RFC 6350). */
function unfold(text: string): string[] {
  return text.replace(/\r\n|\r/g, '\n').replace(/\n[ \t]/g, '').split('\n');
}

/** vCard 2.1 from older phones: soft line breaks end in "=". */
function joinQuotedPrintable(lines: string[]): string[] {
  const out: string[] = [];
  for (const line of lines) {
    const last = out[out.length - 1];
    if (last !== undefined && /QUOTED-PRINTABLE/i.test(last.split(':')[0]) && last.endsWith('=')) {
      out[out.length - 1] = last.slice(0, -1) + line;
    } else {
      out.push(line);
    }
  }
  return out;
}

function decodeQuotedPrintable(value: string): string {
  const bytes: number[] = [];
  for (let i = 0; i < value.length; i++) {
    if (value[i] === '=' && /^[0-9A-F]{2}$/i.test(value.slice(i + 1, i + 3))) {
      bytes.push(parseInt(value.slice(i + 1, i + 3), 16));
      i += 2;
    } else {
      bytes.push(...new TextEncoder().encode(value[i]));
    }
  }
  return new TextDecoder('utf-8').decode(new Uint8Array(bytes));
}

/** Splits on unescaped `sep`, then unescapes \n, \, \; and \\. */
function components(value: string, sep: string): string[] {
  const parts: string[] = [];
  let current = '';
  for (let i = 0; i < value.length; i++) {
    const ch = value[i];
    if (ch === '\\' && i + 1 < value.length) {
      const next = value[i + 1];
      current += next === 'n' || next === 'N' ? '\n' : next;
      i++;
    } else if (ch === sep) {
      parts.push(current);
      current = '';
    } else {
      current += ch;
    }
  }
  parts.push(current);
  return parts.map((p) => p.trim());
}

function parseLine(line: string): Property | null {
  const colon = line.indexOf(':');
  if (colon < 0) return null;
  const [rawName, ...params] = line.slice(0, colon).split(';');
  // Grouped properties ("item1.EMAIL") keep only the name.
  const name = rawName.split('.').pop()!.toUpperCase();
  let value = line.slice(colon + 1);
  if (params.some((p) => /QUOTED-PRINTABLE/i.test(p))) value = decodeQuotedPrintable(value);
  return { name, params: params.map((p) => p.toUpperCase()), value };
}

export interface CardRow {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  company: string;
  country: string;
  notes: string;
}

export function parseVcards(text: string): CardRow[] {
  const cards: Property[][] = [];
  let current: Property[] | null = null;
  for (const line of joinQuotedPrintable(unfold(text))) {
    if (/^BEGIN:VCARD/i.test(line)) current = [];
    else if (/^END:VCARD/i.test(line)) {
      if (current) cards.push(current);
      current = null;
    } else if (current) {
      const prop = parseLine(line);
      if (prop) current.push(prop);
    }
  }
  return cards.map((props) => {
    const get = (name: string) => props.filter((p) => p.name === name);
    const n = get('N')[0] ? components(get('N')[0].value, ';') : [];
    let firstName = n[1] ?? '';
    let lastName = n[0] ?? '';
    if (!firstName && !lastName) {
      const full = components(get('FN')[0]?.value ?? '', ',').join(' ').trim();
      const space = full.indexOf(' ');
      firstName = space < 0 ? full : full.slice(0, space);
      lastName = space < 0 ? '' : full.slice(space + 1);
    }
    const prefer = (list: Property[], word: string) => list.find((p) => p.params.some((x) => x.includes(word))) ?? list[0];
    const email = prefer(get('EMAIL'), 'PREF')?.value.trim() ?? '';
    const phone = prefer(get('TEL'), 'CELL')?.value.trim() ?? '';
    const company = get('ORG')[0] ? components(get('ORG')[0].value, ';')[0] : '';
    const adr = get('ADR')[0] ? components(get('ADR')[0].value, ';') : [];
    const notes = get('NOTE')
      .map((p) => components(p.value, '\u0000').join(''))
      .join('\n')
      .trim();
    return { firstName, lastName, email, phone, company, country: adr[6] ?? '', notes };
  });
}

/** The cards as a CSV with Relance's own (English) column names, which the import recognises. */
export function vcardsToCsv(text: string): string {
  const rows = parseVcards(text);
  return Papa.unparse({
    fields: ['First name', 'Last name', 'Email', 'Phone', 'Company', 'Country', 'Notes'],
    data: rows.map((r) => [r.firstName, r.lastName, r.email, r.phone, r.company, r.country, r.notes]),
  });
}
