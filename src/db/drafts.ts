import { db } from './db';
import type { Contact, Draft, DraftStatus, Settings } from './schema';
import { canUseTemplate, pickVersion, type TemplateFamily } from './templates';
import { resolveLanguage } from '../lib/language';
import { fillPlaceholders, placeholderValues } from '../lib/placeholders';
import { needsInput } from '../lib/needsInput';

export function newDraft(
  fields: Pick<Draft, 'contactId' | 'templateId' | 'language'> & Partial<Draft>,
): Draft {
  const now = new Date().toISOString();
  return {
    id: crypto.randomUUID(),
    subject: '',
    body: '',
    personalizationUsed: '',
    status: 'generated',
    source: 'template',
    notesAvailable: true,
    payloadJson: null,
    usage: null,
    costEur: 0,
    error: null,
    instruction: '',
    exportedAt: null,
    sentAt: null,
    createdAt: now,
    updatedAt: now,
    ...fields,
  };
}

/** Drafts that use the template text as-is, placeholders filled locally. No AI. */
export async function createTemplateDrafts(
  contacts: Contact[],
  family: TemplateFamily,
  settings: Settings,
): Promise<Draft[]> {
  const drafts = contacts.flatMap((contact) => {
    const language = resolveLanguage(contact, settings);
    const template = pickVersion(family, language);
    if (!template || !canUseTemplate(template, contact)) return [];
    const values = placeholderValues(contact, settings);
    return [
      newDraft({
        contactId: contact.id,
        templateId: template.id,
        language: template.language,
        subject: fillPlaceholders(template.subject, values),
        body: fillPlaceholders(template.body, values),
        source: 'template',
        notesAvailable: Boolean(contact.notes.trim()),
      }),
    ];
  });
  await db.drafts.bulkAdd(drafts);
  return drafts;
}

export async function updateDraft(id: string, patch: Partial<Draft>): Promise<void> {
  await db.drafts.update(id, { ...patch, updatedAt: new Date().toISOString() });
}

/** Saves typed changes; a freshly generated draft becomes "edited". */
export async function editDraftText(
  id: string,
  patch: Partial<Pick<Draft, 'subject' | 'body'>>,
): Promise<void> {
  await db.transaction('rw', db.drafts, async () => {
    const draft = await db.drafts.get(id);
    if (!draft) return;
    const next = { subject: patch.subject ?? draft.subject, body: patch.body ?? draft.body };
    // An approved draft that gains a [PLACEHOLDER] is no longer ready to send.
    const status: DraftStatus =
      draft.status === 'generated' || (draft.status === 'approved' && needsInput(next)) ? 'edited' : draft.status;
    await db.drafts.update(id, { ...patch, status, updatedAt: new Date().toISOString() });
  });
}

export async function setDraftStatus(ids: string[], status: DraftStatus): Promise<void> {
  const now = new Date().toISOString();
  await db.drafts.where('id').anyOf(ids).modify({ status, updatedAt: now });
}

export async function deleteDrafts(ids: string[]): Promise<Draft[]> {
  return db.transaction('rw', db.drafts, async () => {
    const drafts = (await db.drafts.bulkGet(ids)).filter((d): d is Draft => Boolean(d));
    await db.drafts.bulkDelete(ids);
    return drafts;
  });
}

export async function restoreDrafts(drafts: Draft[]): Promise<void> {
  await db.drafts.bulkPut(drafts);
}

/** A reload interrupts generation; those cards become retryable errors. */
export async function markInterruptedDrafts(): Promise<void> {
  await db.drafts
    .where('status')
    .equals('pending')
    .modify({ status: 'failed', error: { code: 'interrupted', detail: '' } });
}

/** Records the export and, if asked, marks the contacts as contacted today. */
export async function markExported(
  drafts: Draft[],
  options: { markContacted: boolean; today: string },
): Promise<void> {
  const now = new Date().toISOString();
  await db.transaction('rw', db.drafts, db.contacts, async () => {
    await db.drafts
      .where('id')
      .anyOf(drafts.map((d) => d.id))
      .modify({ exportedAt: now, updatedAt: now });
    if (options.markContacted) {
      await db.contacts
        .where('id')
        .anyOf(drafts.map((d) => d.contactId))
        .modify({ lastContacted: options.today, updatedAt: now });
    }
  });
}

/** Exported, not yet marked as sent, and not skipped since: waiting to be sent. */
export function isWaitingToSend(d: Pick<Draft, 'exportedAt' | 'sentAt' | 'status'>): boolean {
  return Boolean(d.exportedAt) && !d.sentAt && d.status !== 'skipped';
}

/** What "Mark as sent" changed, so its toast can undo exactly that. */
export interface MarkSentChange {
  date: string;
  draftIds: string[];
  /** Contacts whose last-contacted date moved, with the date they had before. */
  contacts: { id: string; before: string | null }[];
}

/**
 * The user sent these drafts from their own email program on `date`
 * (YYYY-MM-DD). Sets each draft's sentAt and moves the contacts' last-contacted
 * date to `date`, unless they already have a later one. One transaction,
 * field-scoped writes only.
 */
export async function markSent(draftIds: string[], date: string): Promise<MarkSentChange> {
  const now = new Date().toISOString();
  return db.transaction('rw', db.drafts, db.contacts, async () => {
    const drafts = (await db.drafts.bulkGet(draftIds)).filter((d): d is Draft => Boolean(d) && isWaitingToSend(d!));
    const ids = drafts.map((d) => d.id);
    await db.drafts.where('id').anyOf(ids).modify({ sentAt: date, updatedAt: now });
    const contacts: MarkSentChange['contacts'] = [];
    const contactIds = [...new Set(drafts.map((d) => d.contactId))];
    for (const contact of await db.contacts.bulkGet(contactIds)) {
      if (!contact || (contact.lastContacted && contact.lastContacted >= date)) continue;
      contacts.push({ id: contact.id, before: contact.lastContacted });
      await db.contacts.update(contact.id, { lastContacted: date, updatedAt: now });
    }
    return { date, draftIds: ids, contacts };
  });
}

/**
 * Puts back what markSent changed. A field someone changed since (for example
 * in another tab) is left as it is now.
 */
export async function undoMarkSent(change: MarkSentChange): Promise<void> {
  const now = new Date().toISOString();
  await db.transaction('rw', db.drafts, db.contacts, async () => {
    await db.drafts
      .where('id')
      .anyOf(change.draftIds)
      .modify((d) => {
        if (d.sentAt !== change.date) return;
        d.sentAt = null;
        d.updatedAt = now;
      });
    for (const { id, before } of change.contacts) {
      await db.contacts
        .where('id')
        .equals(id)
        .modify((c) => {
          if (c.lastContacted !== change.date) return;
          c.lastContacted = before;
          c.updatedAt = now;
        });
    }
  });
}
