import { beforeEach, describe, expect, it } from 'vitest';
import type { TFunction } from 'i18next';
import en from '../i18n/locales/en.json';
import { buildPromptData } from '../ai/prompt';
import { dualForm } from '../ai/engine';
import { groupForAi, groupName } from '../lib/groupNames';
import { emptyContact } from './contacts';
import { db } from './db';
import { newDraft } from './drafts';
import { ALL_BUILT_INS, PACK_FAMILIES, PACK_TEMPLATES, USE_CASES, templatesForUse } from './packs';
import { CONTACT_TYPES, type Contact } from './schema';
import { ensureSettings, getSettings, updateSettings } from './settings';
import { defaultSettings } from './settings-defaults';
import { chooseUseCase, ensureTemplatesSeeded, restoreBuiltInTemplates } from './templates';

beforeEach(async () => {
  await Promise.all(db.tables.map((t) => t.clear()));
  await ensureSettings();
});

const families = async () => [...new Set((await db.templates.toArray()).map((t) => t.family))].sort();

describe('template packs', () => {
  it('has an English and a French version of every family, with unique ids', () => {
    expect(new Set(ALL_BUILT_INS.map((t) => t.id)).size).toBe(ALL_BUILT_INS.length);
    for (const use of USE_CASES) {
      for (const family of PACK_FAMILIES[use]) {
        const versions = ALL_BUILT_INS.filter((t) => t.family === family).map((t) => t.language).sort();
        expect(versions, family).toEqual(['en', 'fr']);
      }
    }
  });

  it('writes French that needs no gender agreement and uses only known placeholders', () => {
    for (const t of PACK_TEMPLATES) {
      const text = `${t.subject}\n${t.body}`;
      expect(dualForm(text), t.id).toBeNull();
      const tokens = [...text.matchAll(/\{\{(\w+)\}\}/g)].map((m) => m[1]);
      expect(tokens.every((x) => ['firstName', 'signature', 'calendlyLink'].includes(x)), t.id).toBe(true);
      expect(t.body.trim().endsWith('{{signature}}'), t.id).toBe(true);
    }
  });

  it('on the welcome screen, swaps the original templates for the chosen use', async () => {
    await ensureTemplatesSeeded();
    expect(await chooseUseCase('nonprofit', { fresh: true })).toBe(3); // counted per template, not per language; post-event was there
    expect(await families()).toEqual([...PACK_FAMILIES.nonprofit].sort());
    expect((await getSettings()).useCase).toBe('nonprofit');
    // Changing their mind on the same screen brings the original set back.
    await chooseUseCase('business', { fresh: true });
    expect(await families()).toEqual([...PACK_FAMILIES.business].sort());
  });

  it('later, in Settings, only adds: nothing the person has is removed, and an edit survives', async () => {
    await ensureTemplatesSeeded();
    await db.templates.update('builtin-spring-checkin-en', { subject: 'Edited' });
    const contact = { ...emptyContact(), id: 'c1', firstName: 'Ana', createdAt: '', updatedAt: '' } as Contact;
    await db.contacts.add(contact);
    await db.drafts.add(newDraft({ contactId: 'c1', templateId: 'builtin-spring-checkin-en', language: 'en' }));
    await chooseUseCase('networking', { fresh: true }); // drafts exist: treated as a later change
    const now = await families();
    for (const f of [...PACK_FAMILIES.business, ...PACK_FAMILIES.networking]) expect(now).toContain(f);
    expect((await db.templates.get('builtin-spring-checkin-en'))?.subject).toBe('Edited');
  });

  it('adds a use’s templates once: one the person deleted stays deleted', async () => {
    await ensureTemplatesSeeded();
    await chooseUseCase('jobSearch');
    await db.templates.bulkDelete(['builtin-job-thanks-en', 'builtin-job-thanks-fr']);
    await chooseUseCase('business');
    expect(await chooseUseCase('jobSearch')).toBe(0);
    expect(await db.templates.get('builtin-job-thanks-en')).toBeUndefined();
    // "Restore built-in templates" puts back the current use's.
    expect(await restoreBuiltInTemplates()).toBe(1); // the job-thanks template, both languages
  });

  it('keeps everything as it was for people who never choose', async () => {
    await ensureTemplatesSeeded();
    expect(await families()).toEqual([...PACK_FAMILIES.business].sort());
    expect((await getSettings()).useCase).toBe('business');
  });
});

describe('group names', () => {
  const t = ((key: string, options?: Record<string, string>) => {
    const value = key.split('.').reduce<unknown>((o, k) => (o as Record<string, unknown>)?.[k], en) as string;
    return value.replace(/\{\{(\w+)\}\}/g, (_, k: string) => options?.[k] ?? '');
  }) as unknown as TFunction;

  it('follows the use, then the person’s own name', () => {
    const settings = { useCase: 'nonprofit' as const, typeLabels: {} };
    expect(CONTACT_TYPES.map((type) => groupName(t, settings, type))).toEqual(['Supporter', 'Volunteer', 'Partner']);
    expect(groupName(t, settings, 'prospect', true)).toBe('volunteers');
    expect(groupName(t, { ...settings, typeLabels: { prospect: 'Helper' } }, 'prospect')).toBe('Helper');
    expect(groupName(t, { useCase: 'business', typeLabels: {} }, 'client')).toBe('Client');
  });

  it('tells the AI the relationship, and nothing changes for the original use', async () => {
    const contact = { ...emptyContact(), id: 'c1', firstName: 'Ana', contactType: 'prospect', createdAt: '', updatedAt: '' } as Contact;
    const template = templatesForUse('nonprofit')[0];
    const base = defaultSettings('en');
    const asIs = buildPromptData({ contact, template, settings: base, today: '2027-04-08' });
    expect(asIs.contact.contactType).toBe('prospect');
    const np = buildPromptData({ contact, template, settings: { ...base, useCase: 'nonprofit' }, today: '2027-04-08' });
    expect(np.contact.contactType).toBe('volunteer');
    expect(groupForAi({ useCase: 'nonprofit', typeLabels: { prospect: 'Helper' } }, 'prospect')).toBe('Helper');
    // Withheld stays withheld.
    const withheld = buildPromptData({ contact, template, settings: { ...base, useCase: 'nonprofit', withheldFields: ['contactType'] }, today: '2027-04-08' });
    expect('contactType' in withheld.contact).toBe(false);
  });

  it('is kept by settings updates', async () => {
    await updateSettings({ useCase: 'freelance', typeLabels: { lead: 'Partner studio' } });
    expect((await getSettings()).typeLabels.lead).toBe('Partner studio');
  });
});
