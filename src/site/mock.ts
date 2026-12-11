/**
 * Made-up data shown in the website's illustrations: the same fictional people
 * as the sample contacts. Names and codes only; every sentence is translated.
 */
export const artUrl = (name: string) => `${import.meta.env.BASE_URL}art/${name}`;

export const SAMPLE = {
  name: 'Sofia Almeida',
  company: 'Maré Studio',
  lang: 'EN',
};

/** Who's due for late-summer planning: handle, language, days since last contact (null = never). */
export const DUE_ROWS: { handle: string; lang: string; days: number | null; focus?: boolean }[] = [
  { handle: 'ben.okafor', lang: 'en', days: 212 },
  { handle: 'isabelle.moreau', lang: 'fr', days: 198 },
  { handle: 'sofia.almeida', lang: 'en', days: 171, focus: true },
  { handle: 'lukas.steiner', lang: 'en', days: 139 },
  { handle: 'amélie.rousseau', lang: 'fr', days: 98 },
  { handle: 'emma.lindqvist', lang: 'en', days: 77 },
  { handle: 'daniel.weber', lang: 'en', days: 63 },
  { handle: 'julien.marchal', lang: 'fr', days: null },
];

export const TEMPLATE_IDS = ['spring', 'summer', 'holiday', 'reengage', 'event'] as const;

/** Drafts table: handle, which note phrase (key), language, status. */
export const DRAFT_ROWS = [
  { handle: 's.almeida', note: 'n1', lang: 'en', status: 'new' },
  { handle: 'l.steiner', note: 'n2', lang: 'en', status: 'new' },
  { handle: 'i.moreau', note: 'n3', lang: 'fr', status: 'approved' },
  { handle: 'c.dubois', note: 'n4', lang: 'fr', status: 'approved' },
  { handle: 'e.lindqvist', note: 'n5', lang: 'en', status: 'exported' },
  { handle: 'b.okafor', note: null, lang: 'en', status: 'notPersonal' },
] as const;

export const TOOLS = ['Gmail', 'Outlook', 'Apple Mail', 'Thunderbird', 'Excel', 'Google Sheets', 'Google Contacts', 'LinkedIn', 'Brevo', '.eml', '.vcf', 'CSV'];

export const LINKEDIN_URL = 'https://www.linkedin.com/in/owenfelaris';
export const MAKER = 'Owen Felaris';
