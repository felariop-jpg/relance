import { db } from './db';
import { isUiLang, type GateField, type Lang, type Template, type UiLang } from './schema';
import { ALL_BUILT_INS, templatesForUse, type UseCase } from './packs';
import { getSettings, updateSettings } from './settings';

/** Adds the built-in templates the first time the app runs (the original set, for clients). */
export async function ensureTemplatesSeeded(): Promise<void> {
  const settings = await getSettings();
  if (settings.templatesSeeded) return;
  await db.transaction('rw', db.templates, db.settings, async () => {
    await db.templates.bulkPut(templatesForUse('business'));
    await updateSettings({ templatesSeeded: true, packsSeeded: ['business'] });
  });
}

/**
 * Sets what Relance is used for, and adds that use's templates the first time.
 * `fresh` is the welcome screen, before anything was written: the original
 * templates the new use doesn't need are removed too (untouched, nothing uses
 * them). Otherwise nothing is removed: the person deletes what they don't need.
 * Returns how many templates were added.
 */
export async function chooseUseCase(useCase: UseCase, options: { fresh?: boolean } = {}): Promise<number> {
  return db.transaction('rw', db.templates, db.settings, db.drafts, async () => {
    const settings = await getSettings();
    const existing = await db.templates.toArray();
    const ids = new Set(existing.map((t) => t.id));
    const wanted = templatesForUse(useCase);
    const firstTime = !(settings.packsSeeded ?? ['business']).includes(useCase);
    // On the welcome screen nothing was deleted by the person yet, so switching back brings a set back whole.
    const missing = firstTime || options.fresh ? wanted.filter((t) => !ids.has(t.id)) : [];
    if (missing.length) await db.templates.bulkAdd(missing);
    if (options.fresh && (await db.drafts.count()) === 0) {
      const keep = new Set(wanted.map((t) => t.family));
      const pristine = new Map(ALL_BUILT_INS.map((t) => [t.id, t]));
      const unused = existing.filter((t) => {
        const original = pristine.get(t.id);
        return t.isBuiltIn && !keep.has(t.family) && original && JSON.stringify(original) === JSON.stringify(t);
      });
      if (unused.length) await db.templates.bulkDelete(unused.map((t) => t.id));
    }
    await updateSettings({
      useCase,
      packsSeeded: firstTime ? [...(settings.packsSeeded ?? ['business']), useCase] : settings.packsSeeded,
    });
    return new Set(missing.map((t) => t.family)).size; // one per template, not per language
  });
}

/** Puts back any built-in template of the current use that the user deleted. Never overwrites edits. */
export async function restoreBuiltInTemplates(): Promise<number> {
  const settings = await getSettings();
  const existing = new Set((await db.templates.toArray()).map((t) => t.id));
  const missing = templatesForUse(settings.useCase ?? 'business').filter((t) => !existing.has(t.id));
  await db.templates.bulkAdd(missing);
  return new Set(missing.map((t) => t.family)).size; // one per template, not per language
}

export interface TemplateFamily {
  family: string;
  /** Name in the requested language, falling back to any version. */
  name: string;
  versions: Partial<Record<UiLang, Template>>;
}

export function groupFamilies(templates: Template[], lang: UiLang): TemplateFamily[] {
  const map = new Map<string, TemplateFamily>();
  for (const t of templates) {
    const entry = map.get(t.family) ?? { family: t.family, name: t.name, versions: {} };
    entry.versions[t.language] = t;
    if (t.language === lang) entry.name = t.name;
    map.set(t.family, entry);
  }
  const order = ALL_BUILT_INS.map((t) => t.family);
  return [...map.values()].sort((a, b) => {
    const ia = order.indexOf(a.family);
    const ib = order.indexOf(b.family);
    if (ia !== ib) return (ia === -1 ? 999 : ia) - (ib === -1 ? 999 : ib);
    return a.name.localeCompare(b.name);
  });
}

/** The version for a contact's language, or the other language if only one exists. */
/** The version in the draft's language; for other languages English, else whichever exists. */
export function pickVersion(family: TemplateFamily, lang: Lang): Template | undefined {
  return (isUiLang(lang) ? family.versions[lang] : undefined) ?? family.versions.en ?? Object.values(family.versions)[0];
}

/**
 * Whether a template can be used for a contact: when it requires fields, at
 * least one must be filled in and not withheld from the AI (a withheld field
 * can't give the AI anything to write about).
 */
export function canUseTemplate(
  template: Pick<Template, 'requiresAnyOf'>,
  contact: Partial<Record<GateField, string>>,
  withheld: readonly string[] = [],
): boolean {
  const required = template.requiresAnyOf ?? [];
  return required.length === 0 || required.some((f) => !withheld.includes(f) && Boolean(contact[f]?.trim()));
}

/** The other families' names and purposes, in `lang` where available, for the prompt. */
export function otherTemplatesFor(templates: Template[], family: string, lang: Lang): { name: string; purpose: string }[] {
  return groupFamilies(templates, isUiLang(lang) ? lang : 'en')
    .filter((f) => f.family !== family)
    .map((f) => pickVersion(f, lang))
    .filter((t): t is Template => Boolean(t))
    .map((t) => ({ name: t.name, purpose: t.purpose }));
}

/**
 * Contacts this family will be written for who have nothing in "Left open":
 * their drafts come back with a [WHAT WAS LEFT OPEN] gap to fill in by hand.
 */
export function missingOpenThread(
  family: TemplateFamily,
  contacts: { openThread?: string }[],
  withheld: readonly string[] = [],
): number {
  const usesIt = Object.values(family.versions).some((v) => v?.requiresAnyOf?.includes('openThread'));
  if (!usesIt) return 0;
  return contacts.filter((c) => withheld.includes('openThread') || !c.openThread?.trim()).length;
}
