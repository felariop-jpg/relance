import { beforeEach, describe, expect, it } from 'vitest';
import { db } from './db';
import { addContact, emptyContact } from './contacts';
import { isWaitingToSend, markExported, markSent, newDraft, undoMarkSent } from './drafts';
import { ensureSettings } from './settings';
import type { Draft } from './schema';
import { FILTERS, inFilter } from '../screens/review/filters';
import { isValidSentDate } from '../screens/review/MarkSent';

const person = (firstName: string, lastContacted: string | null = null) => ({ ...emptyContact(), firstName, lastContacted });

async function exportedDraft(contactId: string): Promise<Draft> {
  const draft = newDraft({ contactId, templateId: 'builtin-planning-en', language: 'en', status: 'approved' });
  await db.drafts.add(draft);
  await markExported([draft], { markContacted: false, today: '2026-12-01' });
  return (await db.drafts.get(draft.id))!;
}

beforeEach(async () => {
  await Promise.all(db.tables.map((t) => t.clear()));
  await ensureSettings();
});

describe('Mark as sent', () => {
  it('sets sentAt and the contact’s last-contacted date to the chosen day, in one go', async () => {
    const id = await addContact(person('Ann', '2026-03-01'));
    const draft = await exportedDraft(id);
    expect(draft.sentAt).toBeNull();
    expect((await db.contacts.get(id))?.lastContacted).toBe('2026-03-01'); // export alone changes nothing

    const change = await markSent([draft.id], '2026-12-02');
    expect((await db.drafts.get(draft.id))?.sentAt).toBe('2026-12-02');
    expect((await db.contacts.get(id))?.lastContacted).toBe('2026-12-02');
    expect(change).toEqual({ date: '2026-12-02', draftIds: [draft.id], contacts: [{ id, before: '2026-03-01' }] });
  });

  it('writes only sentAt on the draft and lastContacted on the contact', async () => {
    const id = await addContact(person('Ann'));
    const draft = await exportedDraft(id);
    // Another tab edits the text and the notes after this tab loaded them.
    await db.drafts.update(draft.id, { body: 'Edited elsewhere' });
    await db.contacts.update(id, { notes: 'Notes from another tab' });
    await markSent([draft.id], '2026-12-02');
    expect((await db.drafts.get(draft.id))?.body).toBe('Edited elsewhere');
    expect((await db.contacts.get(id))?.notes).toBe('Notes from another tab');
  });

  it('keeps a later last-contacted date', async () => {
    const id = await addContact(person('Ann', '2026-12-05'));
    const draft = await exportedDraft(id);
    const change = await markSent([draft.id], '2026-12-02');
    expect((await db.drafts.get(draft.id))?.sentAt).toBe('2026-12-02');
    expect((await db.contacts.get(id))?.lastContacted).toBe('2026-12-05');
    expect(change.contacts).toEqual([]);
  });

  it('marks several at once, and ignores drafts that were not exported or are already sent', async () => {
    const a = await addContact(person('Ann'));
    const b = await addContact(person('Bob'));
    const [da, db2] = [await exportedDraft(a), await exportedDraft(b)];
    const notExported = newDraft({ contactId: a, templateId: 't', language: 'en' });
    await db.drafts.add(notExported);
    await markSent([db2.id], '2026-11-30');

    const change = await markSent([da.id, db2.id, notExported.id], '2026-12-02');
    expect(change.draftIds).toEqual([da.id]);
    expect((await db.drafts.get(db2.id))?.sentAt).toBe('2026-11-30');
    expect((await db.drafts.get(notExported.id))?.sentAt).toBeNull();
  });

  it('undo puts back the draft and the previous date', async () => {
    const a = await addContact(person('Ann', '2026-03-01'));
    const b = await addContact(person('Bob'));
    const drafts = [await exportedDraft(a), await exportedDraft(b)];
    const change = await markSent(drafts.map((d) => d.id), '2026-12-02');
    await undoMarkSent(change);
    expect((await db.drafts.bulkGet(drafts.map((d) => d.id))).map((d) => d?.sentAt)).toEqual([null, null]);
    expect((await db.contacts.get(a))?.lastContacted).toBe('2026-03-01');
    expect((await db.contacts.get(b))?.lastContacted).toBeNull();
    expect((await db.drafts.bulkGet(drafts.map((d) => d.id))).every((d) => isWaitingToSend(d!))).toBe(true);
  });

  it('undo leaves a date someone changed since alone', async () => {
    const id = await addContact(person('Ann', '2026-03-01'));
    const draft = await exportedDraft(id);
    const change = await markSent([draft.id], '2026-12-02');
    await db.contacts.update(id, { lastContacted: '2026-12-06' });
    await undoMarkSent(change);
    expect((await db.contacts.get(id))?.lastContacted).toBe('2026-12-06');
    expect((await db.drafts.get(draft.id))?.sentAt).toBeNull();
  });

  it('accepts only real dates up to today', () => {
    expect(isValidSentDate('2026-12-07', '2026-12-07')).toBe(true);
    expect(isValidSentDate('2026-12-08', '2026-12-07')).toBe(false);
    expect(isValidSentDate('', '2026-12-07')).toBe(false);
    expect(isValidSentDate('0002-12-07', '2026-12-07')).toBe(false);
  });
});

describe('the "Exported, not sent" filter', () => {
  const draft = (patch: Partial<Draft>) => newDraft({ contactId: 'c', templateId: 't', language: 'en', ...patch });

  it('holds drafts that were exported and not yet marked as sent or skipped', () => {
    expect(FILTERS).toContain('toSend');
    expect(inFilter(draft({ status: 'approved', exportedAt: '2026-12-01T09:00:00Z' }), 'toSend')).toBe(true);
    expect(inFilter(draft({ status: 'approved' }), 'toSend')).toBe(false);
    expect(inFilter(draft({ status: 'approved', exportedAt: '2026-12-01T09:00:00Z', sentAt: '2026-12-02' }), 'toSend')).toBe(false);
    expect(inFilter(draft({ status: 'skipped', exportedAt: '2026-12-01T09:00:00Z' }), 'toSend')).toBe(false);
  });

  it('a draft leaves the filter when marked as sent and comes back on undo', async () => {
    const id = await addContact(person('Ann'));
    const d = await exportedDraft(id);
    const shown = async () => (await db.drafts.toArray()).filter((x) => inFilter(x, 'toSend')).map((x) => x.id);
    expect(await shown()).toEqual([d.id]);
    const change = await markSent([d.id], '2026-12-02');
    expect(await shown()).toEqual([]);
    await undoMarkSent(change);
    expect(await shown()).toEqual([d.id]);
  });
});

describe('the v8 upgrade', () => {
  it('gives existing drafts, and drafts in Recently deleted, sentAt = null', async () => {
    const { default: Dexie } = await import('dexie');
    const { RelanceDB } = await import('./db');
    const name = 'relance-upgrade-v8';
    const old = new Dexie(name);
    old.version(1).stores({ contacts: 'id', drafts: 'id, contactId, templateId, status, createdAt', templates: 'id, family, language, isBuiltIn', settings: 'id' });
    old.version(2).stores({ trash: 'id, deletedAt' });
    for (const v of [3, 4, 5, 6]) old.version(v).stores({});
    old.version(7).stores({ contacts: 'id, externalId' });
    await old.table('drafts').bulkAdd([
      { id: 'd1', contactId: 'c', templateId: 't', status: 'approved', exportedAt: '2026-11-01T09:00:00Z', createdAt: '' },
      { id: 'd2', contactId: 'c', templateId: 't', status: 'generated', exportedAt: null, createdAt: '' },
    ]);
    await old.table('trash').add({ id: 'tr', deletedAt: '', contacts: [], drafts: [{ id: 'd3', contactId: 'x' }] });
    old.close();

    const db8 = new RelanceDB(name);
    const drafts = await db8.drafts.toArray();
    expect(drafts.map((d) => [d.id, d.sentAt])).toEqual([['d1', null], ['d2', null]]);
    expect(drafts[0].exportedAt).toBe('2026-11-01T09:00:00Z');
    expect((await db8.trash.get('tr'))?.drafts[0].sentAt).toBeNull();
    // An exported draft from before the upgrade now waits to be marked as sent.
    expect(isWaitingToSend(drafts[0])).toBe(true);
    db8.close();
    await db8.delete();
  });
});

describe('Export approved drafts', () => {
  it('leaves out approved drafts already marked as sent, and counts only the rest', async () => {
    const { exportableItems } = await import('../screens/review/filters');
    const id = await addContact(person('Ann'));
    const contacts = new Map([[id, (await db.contacts.get(id))!]]);
    const fresh = newDraft({ contactId: id, templateId: 't', language: 'en', status: 'approved', body: 'Hello' });
    const exported = await exportedDraft(id);
    await db.drafts.add(fresh);
    // Exported but not sent yet: can still be exported again (e.g. the file was lost).
    expect(exportableItems(await db.drafts.toArray(), contacts).map((i) => i.draft.id).sort()).toEqual(
      [exported.id, fresh.id].sort(),
    );
    const change = await markSent([exported.id], '2026-12-02');
    expect(exportableItems(await db.drafts.toArray(), contacts).map((i) => i.draft.id)).toEqual([fresh.id]);
    // Undoing "Mark as sent" makes it exportable again.
    await undoMarkSent(change);
    expect(exportableItems(await db.drafts.toArray(), contacts)).toHaveLength(2);
  });

  it('still leaves out drafts with a [PLACEHOLDER], unapproved drafts, and drafts without a contact', async () => {
    const { exportableItems } = await import('../screens/review/filters');
    const id = await addContact(person('Ann'));
    const contacts = new Map([[id, (await db.contacts.get(id))!]]);
    const drafts = [
      newDraft({ contactId: id, templateId: 't', language: 'en', status: 'approved', body: 'Read [BOOK TITLE].' }),
      newDraft({ contactId: id, templateId: 't', language: 'en', status: 'edited', body: 'Hi' }),
      newDraft({ contactId: 'gone', templateId: 't', language: 'en', status: 'approved', body: 'Hi' }),
    ];
    expect(exportableItems(drafts, contacts)).toEqual([]);
  });
});
