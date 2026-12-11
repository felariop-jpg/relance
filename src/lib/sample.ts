import { importContacts, type ImportResult } from '../db/contacts';
import { applyMapping, parseCsvText, suggestMapping } from './csv';
import { todayIso } from './dates';
import { getSettings } from '../db/settings';
import type { UiLang as Lang } from '../db/schema';

const HEADERS = [
  'First name', 'Last name', 'Email', 'Phone', 'Company', 'Country', 'Language', 'Type',
  'Service history', 'Notes', 'Where we met', 'Left open', 'Last contacted',
] as const;

/** The same text in English and French: the sample follows the interface language. */
type Bi = Record<Lang, string>;

interface SampleRow {
  firstName: string;
  lastName: string;
  email: string;
  company: string;
  country: string;
  language?: 'en' | 'fr';
  type: 'client' | 'prospect' | 'lead';
  /** `year` is the current year, so no text goes stale. */
  serviceHistory?: (year: number) => Bi;
  notes?: Bi;
  whereMet?: (year: number) => Bi;
  openThread?: Bi;
  /** Days before today; absent = never contacted. */
  lastContactedDaysAgo?: number;
}

/**
 * The bundled fictional contacts. Every date and year is worked out from today
 * when they are loaded or downloaded, so the sample never looks out of date.
 * Notes and the other free-text details come in the interface language.
 */
const ROWS: SampleRow[] = [
  { firstName: 'Amélie', lastName: 'Rousseau', email: 'amelie.rousseau@example.com', company: 'Atelier Verrier & Fils', country: 'FR', type: 'client',
    serviceHistory: (y) => ({
      en: `Two-day team workshop in ${y - 1}; follow-up coaching for the managers.`,
      fr: `Atelier d'équipe de deux jours en ${y - 1} ; coaching de suivi pour les managers.`,
    }),
    notes: {
      en: 'Her daughter started university in Lyon this autumn. She mentioned wanting to revisit the workshop format for new hires.',
      fr: "Sa fille a commencé l'université à Lyon cet automne. Elle a dit vouloir revoir le format de l'atelier pour les nouvelles recrues.",
    },
    lastContactedDaysAgo: 150 },
  { firstName: 'Tom', lastName: 'Hendricks', email: 'tom.hendricks@example.org', company: 'Northgate Freight Services', country: 'GB', type: 'client',
    serviceHistory: () => ({ en: 'Advisory project on onboarding process (three months).', fr: "Mission de conseil sur le processus d'intégration (trois mois)." }),
    notes: {
      en: 'Moving to a new office in the spring. Asked for a short summary of what worked, to share with his new director.',
      fr: 'Déménage dans de nouveaux bureaux au printemps. A demandé un court résumé de ce qui a fonctionné, à partager avec son nouveau directeur.',
    } },
  { firstName: 'Sofia', lastName: 'Almeida', email: 'sofia.almeida@example.net', company: 'Maré Studio', country: 'PT', language: 'en', type: 'prospect',
    notes: {
      en: 'Met briefly at a regional HR meetup. Interested but said timing was not right before the summer.',
      fr: "Rencontrée brièvement lors d'un rendez-vous RH régional. Intéressée, mais a dit que ce n'était pas le bon moment avant l'été.",
    },
    whereMet: (y) => ({ en: `Regional HR meetup, spring ${y - 1}`, fr: `Rendez-vous RH régional, printemps ${y - 1}` }),
    lastContactedDaysAgo: 290 },
  { firstName: 'Julien', lastName: 'Marchal', email: 'julien.marchal@example.com', company: 'Boulangeries Marchal', country: 'BE', language: 'fr', type: 'client',
    serviceHistory: () => ({ en: 'Coaching sessions for the operations team.', fr: "Séances de coaching pour l'équipe des opérations." }),
    notes: {
      en: 'Took over the family business from his father last year. Very proud of the new site.',
      fr: "A repris l'entreprise familiale de son père l'an dernier. Très fier du nouveau site.",
    } },
  { firstName: 'Nadia', lastName: 'Benali', email: 'nadia.benali@example.org', company: 'Clairval Conseil', country: 'FR', type: 'lead',
    notes: {
      en: 'Downloaded the guide from the website and replied asking about pricing for small teams.',
      fr: 'A téléchargé le guide sur le site et a répondu pour demander les tarifs pour les petites équipes.',
    },
    openThread: { en: 'Her question about pricing for small teams', fr: 'Sa question sur les tarifs pour les petites équipes' } },
  { firstName: 'Lukas', lastName: 'Steiner', email: 'lukas.steiner@example.com', company: 'Alpenlicht Engineering', country: 'CH', language: 'en', type: 'prospect',
    notes: {
      en: 'Speaker at the spring conference in Geneva. We talked about remote teams and his project in Oslo.',
      fr: 'Intervenant à la conférence de printemps à Genève. Nous avons parlé des équipes à distance et de son projet à Oslo.',
    },
    whereMet: () => ({ en: 'Spring conference, Geneva', fr: 'Conférence de printemps, Genève' }),
    lastContactedDaysAgo: 410 },
  { firstName: 'Claire', lastName: 'Dubois', email: 'claire.dubois@example.net', company: 'Maison Lune Édition', country: 'LU', language: 'fr', type: 'client',
    serviceHistory: (y) => ({ en: `Annual review workshop (${y - 2} and ${y - 1}).`, fr: `Atelier de bilan annuel (${y - 2} et ${y - 1}).` }),
    notes: {
      en: 'Prefers email over calls. Her team grew from 8 to 14 people this year.',
      fr: "Préfère l'e-mail aux appels. Son équipe est passée de 8 à 14 personnes cette année.",
    },
    lastContactedDaysAgo: 21 },
  { firstName: 'Ben', lastName: 'Okafor', email: 'ben.okafor@example.org', company: 'Greenleaf Community Trust', country: 'GB', type: 'client',
    serviceHistory: () => ({ en: 'Pro bono session for the volunteer coordinators.', fr: 'Séance bénévole pour les coordinateurs de volontaires.' }),
    lastContactedDaysAgo: 230 },
  { firstName: 'Marie-Hélène', lastName: 'Faure', email: 'mh.faure@example.com', company: 'Cabinet Faure & Associés', country: 'MC', type: 'prospect',
    notes: {
      en: 'Introduced by a mutual contact. Interested in a session for her partners in the autumn.',
      fr: "Présentée par une connaissance commune. Intéressée par une séance pour ses associés à l'automne.",
    },
    openThread: { en: 'A session for her partners in the autumn', fr: "Une séance pour ses associés à l'automne" } },
  { firstName: 'Emma', lastName: 'Lindqvist', email: 'emma.lindqvist@example.net', company: 'Nordvik Design Co.', country: 'SE', type: 'lead',
    notes: {
      en: 'Met at a conference stand in Brussels. Asked to be kept in mind for next year.',
      fr: "Rencontrée sur un stand de salon à Bruxelles. A demandé qu'on pense à elle l'année prochaine.",
    },
    whereMet: () => ({ en: 'Conference stand, Brussels', fr: 'Stand de salon, Bruxelles' }),
    lastContactedDaysAgo: 75 },
  { firstName: 'Daniel', lastName: 'Weber', email: 'daniel.weber@example.com', company: 'Weber Haustechnik', country: 'DE', type: 'client',
    serviceHistory: (y) => ({
      en: `Process review, then quarterly check-ins through ${y - 1}.`,
      fr: `Revue des processus, puis points trimestriels jusqu'en ${y - 1}.`,
    }),
    notes: {
      en: 'Just back from parental leave. Mentioned the team handled things well while he was away.',
      fr: "Tout juste rentré de congé parental. A dit que l'équipe s'était bien débrouillée en son absence.",
    },
    lastContactedDaysAgo: 9 },
  { firstName: 'Isabelle', lastName: 'Moreau', email: 'isabelle.moreau@example.org', company: 'Les Jardins de Sologne', country: 'FR', type: 'client',
    serviceHistory: () => ({ en: 'Workshop on team communication.', fr: "Atelier sur la communication d'équipe." }),
    notes: {
      en: 'Runs a garden centre with seasonal staff. The busy season ends in October.',
      fr: 'Dirige une jardinerie avec du personnel saisonnier. La haute saison se termine en octobre.',
    },
    lastContactedDaysAgo: 330 },
];

/** The bundled contacts' addresses: how the tour recognises sample contacts to clear away. */
export const SAMPLE_EMAILS: ReadonlySet<string> = new Set(ROWS.map((r) => r.email));

function daysAgo(today: Date, days: number): string {
  const date = new Date(today.getFullYear(), today.getMonth(), today.getDate() - days);
  return todayIso(date);
}

function csvCell(value: string): string {
  return /[",\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
}

/** The sample contacts as a CSV file, dated relative to `today`, with text in `lang`. Headings stay in English (they map automatically). */
export function sampleContactsCsv(today = new Date(), lang: Lang = 'en'): string {
  const year = today.getFullYear();
  const lines = ROWS.map((r) =>
    [
      r.firstName, r.lastName, r.email, '', r.company, r.country, r.language ?? '', r.type,
      r.serviceHistory?.(year)[lang] ?? '', r.notes?.[lang] ?? '', r.whereMet?.(year)[lang] ?? '', r.openThread?.[lang] ?? '',
      r.lastContactedDaysAgo === undefined ? '' : daysAgo(today, r.lastContactedDaysAgo),
    ].map(csvCell).join(','),
  );
  return [HEADERS.join(','), ...lines].join('\n') + '\n';
}

/**
 * Imports the bundled fictional contacts, with their notes in the interface
 * language (unless `lang` says otherwise). Safe to run twice (email de-duplication).
 */
export async function loadSampleContacts(today = new Date(), lang?: Lang): Promise<ImportResult> {
  const language = lang ?? (await getSettings()).uiLanguage;
  const parsed = parseCsvText(sampleContactsCsv(today, language), true);
  const { contacts } = applyMapping(parsed, suggestMapping(parsed.headers), {
    defaultType: 'client',
  });
  return importContacts(contacts);
}
