import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '../db/db';
import { addContact, emptyContact } from '../db/contacts';
import { newDraft } from '../db/drafts';
import { ensureSettings, updateSettings } from '../db/settings';
import { ensureTemplatesSeeded } from '../db/templates';
import { rewriteDraft } from './rewrite';

beforeEach(async () => {
  await Promise.all(db.tables.map((t) => t.clear()));
  await ensureSettings();
  await ensureTemplatesSeeded();
  await updateSettings({ apiKey: 'sk-ant-test' });
});

describe('rewriteDraft', () => {
  it('keeps a written draft, edits included, when the rewrite fails', async () => {
    const contactId = await addContact({ ...emptyContact(), firstName: 'Ann', email: 'ann@example.com' });
    const template = (await db.templates.toArray()).find((t) => t.language === 'en')!;
    const draft = newDraft({ contactId, templateId: template.id, language: 'en' });
    await db.drafts.add({ ...draft, status: 'generated', source: 'ai', subject: 'Hi', body: 'My own careful edit.' });
    const failures: string[] = [];
    await rewriteDraft(draft.id, '', { done: 'done', failed: (code) => (failures.push(code), code) }, {
      send: async () => {
        throw Object.assign(new Error('invalid x-api-key'), { status: 401 });
      },
      sleep: async () => undefined,
    });
    const after = await db.drafts.get(draft.id);
    expect(after?.body).toBe('My own careful edit.');
    expect(after?.status).toBe('generated');
    expect(failures).toEqual(['auth']);
  });
});
