import { describe, expect, it } from 'vitest';
import { applyMapping, parseCsvText, suggestMapping } from './csv';
import { db } from '../db/db';
import { ensureSettings, updateSettings } from '../db/settings';
import { loadSampleContacts, sampleContactsCsv } from './sample';

function contactsOn(today: Date, lang: 'en' | 'fr' = 'en') {
  const parsed = parseCsvText(sampleContactsCsv(today, lang), true);
  return applyMapping(parsed, suggestMapping(parsed.headers), { defaultType: 'client' }).contacts;
}

describe('sample contacts', () => {
  for (const today of [new Date(2026, 8, 28), new Date(2031, 0, 3), new Date(2040, 6, 15)]) {
    it(`are dated relative to ${today.toDateString()}`, () => {
      const contacts = contactsOn(today);
      expect(contacts).toHaveLength(12);
      const dates = contacts.map((c) => c.lastContacted).filter((d): d is string => !!d);
      expect(contacts.length - dates.length).toBeGreaterThanOrEqual(3);
      const ages = dates.map((d) => Math.round((+today - +new Date(`${d}T00:00`)) / 86_400_000));
      expect(Math.min(...ages)).toBeLessThan(30);
      expect(Math.max(...ages)).toBeGreaterThan(365);
      expect(ages.every((a) => a > 0 && a < 500)).toBe(true);
      // Any year mentioned in the text is recent, never a fixed past year.
      const years = contacts
        .flatMap((c) => [c.serviceHistory, c.notes, c.whereMet].join(' ').match(/\b(19|20)\d\d\b/g) ?? [])
        .map(Number);
      expect(years.length).toBeGreaterThan(0);
      expect(years.every((y) => y >= today.getFullYear() - 2 && y < today.getFullYear())).toBe(true);
    });
  }

  it('come in French when the interface is French: same people, every detail translated', () => {
    const today = new Date(2026, 11, 7);
    const en = contactsOn(today, 'en');
    const fr = contactsOn(today, 'fr');
    expect(fr.map((c) => c.email)).toEqual(en.map((c) => c.email));
    expect(fr.map((c) => c.lastContacted)).toEqual(en.map((c) => c.lastContacted));
    for (const [i, c] of fr.entries()) {
      for (const field of ['notes', 'serviceHistory', 'whereMet', 'openThread'] as const) {
        // Filled in both languages or in neither, and never left in English.
        expect(Boolean(c[field])).toBe(Boolean(en[i][field]));
        if (c[field]) expect(c[field]).not.toBe(en[i][field]);
      }
    }
    expect(fr.find((c) => c.firstName === 'Claire')?.notes).toContain('Son équipe est passée de 8 à 14 personnes');
  });

  it('load in the interface language stored in settings', async () => {
    await Promise.all(db.tables.map((table) => table.clear()));
    await ensureSettings();
    await updateSettings({ uiLanguage: 'fr' });
    await loadSampleContacts(new Date(2026, 11, 7));
    const claire = await db.contacts.where('email').equals('claire.dubois@example.net').first();
    expect(claire?.notes).toContain('Son équipe est passée de 8 à 14 personnes');
  });
});
