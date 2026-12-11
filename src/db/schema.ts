/** Languages drafts can be written in. */
export const LANGUAGES = ['en', 'fr', 'de', 'es', 'it', 'pt', 'nl'] as const;
export type Lang = (typeof LANGUAGES)[number];

/** Languages of the app's own screens, its guides and its templates. */
export const UI_LANGUAGES = ['en', 'fr'] as const;
export type UiLang = (typeof UI_LANGUAGES)[number];

export const isUiLang = (lang: string): lang is UiLang => (UI_LANGUAGES as readonly string[]).includes(lang);

/** Each language's name in itself, for language pickers (never translated). */
export const LANGUAGE_ENDONYMS: Record<Lang, string> = {
  en: 'English',
  fr: 'Français',
  de: 'Deutsch',
  es: 'Español',
  it: 'Italiano',
  pt: 'Português',
  nl: 'Nederlands',
};

/** Languages where words about the sender agree with their gender (« ravie », « encantada »). */
export const GENDERED_LANGUAGES: readonly Lang[] = ['fr', 'es', 'it', 'pt'];

export const CONTACT_TYPES = ['client', 'prospect', 'lead'] as const;
export type ContactType = (typeof CONTACT_TYPES)[number];

export interface Contact {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  company: string;
  /** ISO 3166-1 alpha-2, uppercase, or '' when unknown. */
  country: string;
  /** Explicit choice. null = automatic, see resolveLanguage(). */
  language: Lang | null;
  contactType: ContactType;
  /** What work was done together. Free text. */
  serviceHistory: string;
  /** The personalization hook: the most important field. */
  notes: string;
  /** Where you met, e.g. "Brussels HR forum, March 2026". Required by the post-event template. */
  whereMet: string;
  /** The question, request or proposal never got back to. What a re-engagement email is about. */
  openThread: string;
  /** YYYY-MM-DD, or null if never. */
  lastContacted: string | null;
  /**
   * The contact's ID in the user's own contact list, or ''. Re-importing a file
   * updates the contact with the same ID. Never sent to the AI.
   */
  externalId: string;
  /** YYYY-MM-DD: not suggested in Due now before this day. null = not paused. Never sent to the AI. */
  pausedUntil: string | null;
  /** Never suggested, and left out when writing to several people. Never sent to the AI. */
  doNotContact: boolean;
  createdAt: string;
  updatedAt: string;
}

export type ContactInput = Omit<Contact, 'id' | 'createdAt' | 'updatedAt'>;

/**
 * pending/failed are generation lifecycle states; the four review states
 * (generated, edited, approved, skipped) come from the spec.
 */
export const DRAFT_STATUSES = [
  'pending',
  'failed',
  'generated',
  'edited',
  'approved',
  'skipped',
] as const;
export type DraftStatus = (typeof DRAFT_STATUSES)[number];

/** ai = written by the model; demo = canned example (no API key); template = template text only; chat = written in the person's own AI chat and pasted back. */
export type DraftSource = 'ai' | 'demo' | 'template' | 'chat';

export const DRAFT_ERROR_CODES = [
  'network',
  'auth',
  'rate_limit',
  'overloaded',
  'malformed',
  'billing',
  'interrupted',
  'unknown',
] as const;
export type DraftErrorCode = (typeof DRAFT_ERROR_CODES)[number];

export interface TokenUsage {
  inputTokens: number;
  outputTokens: number;
}

export interface Draft {
  id: string;
  contactId: string;
  templateId: string;
  subject: string;
  body: string;
  language: Lang;
  /** The model's own report of which detail it used. */
  personalizationUsed: string;
  status: DraftStatus;
  source: DraftSource;
  /** False when notes were empty or withheld: the card shows a warning. */
  notesAvailable: boolean;
  /** Exact JSON request body sent to the API (or that would have been, in demo mode). */
  payloadJson: string | null;
  usage: TokenUsage | null;
  costEur: number;
  error: { code: DraftErrorCode; detail: string } | null;
  /** Last extra instruction given when regenerating ("shorter", "plus formel"). */
  instruction: string;
  exportedAt: string | null;
  /** Day (YYYY-MM-DD) the user says they sent it from their own email program. */
  sentAt: string | null;
  createdAt: string;
  updatedAt: string;
}

/** Due in `month` (1–12) if at least `minGapDays` have passed since last contact. */
export interface ScheduleRule {
  month: number;
  minGapDays: number;
}

export interface Template {
  id: string;
  /** Shared by the EN and FR versions of the same template. */
  family: string;
  name: string;
  /** Templates are written in the app's languages; drafts in other languages use the English version. */
  language: UiLang;
  subject: string;
  body: string;
  /** The one job of this email, which no other template does. Sent to the model. */
  purpose: string;
  /** Natural-language guidance passed to the model. */
  instructions: string;
  scheduleRule: ScheduleRule | null;
  /** Contact types this template is meant for. Empty = everyone. */
  appliesTo: ContactType[];
  /**
   * The template can only be used for contacts with at least one of these
   * fields filled in (and sent to the AI). Empty = anyone. Post-event needs
   * whereMet; re-engagement needs something to re-engage about.
   */
  requiresAnyOf: GateField[];
  isBuiltIn: boolean;
}

/**
 * The ONLY contact fields that may ever be sent to the Anthropic API.
 * This is an allowlist: a field added to Contact is withheld unless it is
 * deliberately added here. See src/ai/redact.ts and PRIVACY.md.
 */
export const API_FIELDS = [
  'firstName',
  'company',
  'country',
  'language',
  'contactType',
  'serviceHistory',
  'notes',
  // Added deliberately: the post-event email is about the meeting itself.
  'whereMet',
  // Added deliberately: the re-engagement email is about what was left open.
  'openThread',
] as const satisfies readonly (keyof Contact)[];
export type ApiField = (typeof API_FIELDS)[number];

/** Contact fields a template can require (see Template.requiresAnyOf). */
export const GATE_FIELDS = ['whereMet', 'serviceHistory', 'openThread'] as const;
export type GateField = (typeof GATE_FIELDS)[number];

export const SETTINGS_ID = 'singleton';

export interface Settings {
  id: typeof SETTINGS_ID;
  apiKey: string;
  signature: string;
  calendlyLink: string;
  senderName: string;
  uiLanguage: UiLang;
  /** Last step of language resolution. */
  defaultLanguage: Lang;
  /** ISO-2 country code → language. Empty by default. */
  countryLanguageOverrides: Record<string, Lang>;
  /** API fields the user chose never to send. Global, not per contact. */
  withheldFields: ApiField[];
  /**
   * Grammatical gender for French agreement about the sender ("ravi" / "ravie").
   * Used only for French drafts; "unspecified" means wording that needs no agreement.
   */
  senderGender: SenderGender;
  /** Up to 3 emails the user wrote, used as a style reference. */
  voiceSamples: string[];
  /** Running total of what generation has cost, in EUR. */
  costTotalEur: number;
  /** When the running total was last reset (ISO). */
  costSince: string;
  lastBackupAt: string | null;
  backupReminderSnoozedUntil: string | null;
  templatesSeeded: boolean;
  firstRunDone: boolean;
  /**
   * The guided tour: 'queued' after the welcome is completed (it then starts once),
   * 'started' while shown, 'skipped' or 'finished' afterwards. Never auto-starts again;
   * "Show me around" in the nav always can.
   */
  tourState: TourState;
  /** When contacts were last imported from a file (ISO), for the Overview. */
  lastImportAt: string | null;
  /** Optional Contacts table columns the user chose to show. */
  contactColumns: OptionalColumn[];
  /**
   * After the tour: show the "Start with your own contacts?" banner on Contacts
   * (while there are sample contacts or tour examples) until it is dismissed.
   */
  startFreshOffer: boolean;
  /** Example drafts the tour wrote for the user's own contacts, offered for removal with the samples. */
  tourExampleIds: string[];
  /** The app's colours: dark (the default) or light. Set by the header's switch. The website is always dark. */
  theme: Theme;
  /** What Relance is used for: names the three contact groups and brings matching templates. */
  useCase: UseCase;
  /** The person's own names for the three groups, overriding the use's names. Empty = the use's name. */
  typeLabels: Partial<Record<ContactType, string>>;
  /** Uses whose templates have been added, so they are added once (a deleted one stays deleted). */
  packsSeeded: UseCase[];
}

import type { UseCase } from './packs';
export type { UseCase };

export const THEMES = ['dark', 'light'] as const;
export type Theme = (typeof THEMES)[number];

/** Contacts table columns that can be shown or hidden (Columns menu). */
export const OPTIONAL_COLUMNS = ['email', 'phone', 'externalId', 'whereMet'] as const;
export type OptionalColumn = (typeof OPTIONAL_COLUMNS)[number];

export const TOUR_STATES = ['none', 'queued', 'started', 'skipped', 'finished'] as const;
export type TourState = (typeof TOUR_STATES)[number];

/** Contacts (with their drafts) removed together, kept 30 days so any tab can restore them. */
export interface TrashEntry {
  id: string;
  deletedAt: string;
  contacts: Contact[];
  drafts: Draft[];
}

export const SENDER_GENDERS = ['unspecified', 'feminine', 'masculine'] as const;
export type SenderGender = (typeof SENDER_GENDERS)[number];

export const VOICE_SAMPLE_LIMIT = 3;
export const VOICE_SAMPLE_MAX_CHARS = 2000;
