import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '../../components/Button';
import { CalendarIcon, PencilIcon, PlusIcon, TrashIcon } from '../../components/icons';
import { docUrl } from '../../config';
import { db } from '../../db/db';
import { useTemplates } from '../../db/hooks';
import { UI_LANGUAGES, type UiLang } from '../../db/schema';
import { useSettings } from '../../db/settings';
import { groupFamilies, restoreBuiltInTemplates, type TemplateFamily } from '../../db/templates';
import { familyRule } from '../../lib/schedule';
import { showToast } from '../../lib/toast';
import { href } from '../../nav';
import { ruleText } from '../due/ruleText';
import { editorStateFrom, TemplateEditor, type EditorState } from './TemplateEditor';

const CODE_NAMES = ['whereMet', 'openThread', 'serviceHistory'] as const;

/**
 * Purposes are briefs for the AI and name contact fields by their code names
 * (openThread). On the card, a bracket holding only a code name goes, and any
 * other code name becomes the label people see in the contact form.
 */
export function readablePurpose(text: string, label: (field: (typeof CODE_NAMES)[number]) => string): string {
  const names = CODE_NAMES.join('|');
  return text
    .replace(new RegExp(`\\s*\\((?:${names})\\)`, 'g'), '')
    .replace(new RegExp(`\\b(${names})\\b`, 'g'), (_, name: (typeof CODE_NAMES)[number]) => label(name));
}

/** Soonest first: this month's templates, then the next months', then those without a schedule. */
export function inScheduleOrder(families: TemplateFamily[], thisMonth: number): TemplateFamily[] {
  const wait = (f: TemplateFamily) => {
    const { rule } = familyRule(f);
    return rule ? (rule.month - thisMonth + 12) % 12 : 12;
  };
  return families.map((f, i) => ({ f, i, w: wait(f) })).sort((a, b) => a.w - b.w || a.i - b.i).map((x) => x.f);
}

const link = 'font-medium text-stone-800 underline decoration-stone-400 underline-offset-4 hover:decoration-stone-800';

/** The Templates tab: one card per kind of email, with its schedule and what it is for. */
export function TemplatesScreen() {
  const { t, i18n } = useTranslation();
  const settings = useSettings();
  const templates = useTemplates();
  const lang = i18n.language as UiLang;
  const families = inScheduleOrder(groupFamilies(templates ?? [], lang), new Date().getMonth() + 1);
  const [editing, setEditing] = useState<{ state: EditorState; baseline: EditorState } | null>(null);
  const open = (state: EditorState) => setEditing({ state, baseline: state });
  const fieldLabel = (field: (typeof CODE_NAMES)[number]) => t(`fields.${field}`);

  async function remove(family: TemplateFamily) {
    const rows = Object.values(family.versions).filter((x) => x !== undefined);
    await db.templates.bulkDelete(rows.map((r) => r.id));
    showToast({
      tone: 'info',
      message: t('templates.deleted', { name: family.name }),
      undo: () => db.templates.bulkPut(rows).then(() => undefined),
    });
  }

  async function restore() {
    const n = await restoreBuiltInTemplates();
    showToast({ tone: 'success', message: n > 0 ? t('templates.restored', { count: n }) : t('templates.restoredNone') });
  }

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-2xl space-y-1">
          <h1 className="screen-title">{t('templates.title')}</h1>
          <p className="text-sm text-stone-600">
            {t('templates.body')}{' '}
            <a href={docUrl('templates', lang)} target="_blank" rel="noreferrer" className={link}>
              {t('templates.guide')}
            </a>
          </p>
          <p className="text-sm text-stone-600">
            {t('templates.forUse', { use: t(`useCases.${settings.useCase}.name`) })}{' '}
            <a href={href('settings', { section: 'use' })} className={link}>
              {t('templates.changeUse')}
            </a>
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="ghost" onClick={restore}>
            {t('templates.restore')}
          </Button>
          <Button variant="primary" className="order-first sm:order-none" onClick={() => open(editorStateFrom(null))}>
            <PlusIcon />
            {t('templates.new')}
          </Button>
        </div>
      </div>

      {templates && families.length === 0 && (
        <p className="rounded-xl border border-dashed border-stone-300 p-6 text-sm text-stone-600">{t('templates.empty')}</p>
      )}

      <ul className="fade-list grid gap-3 md:grid-cols-2 2xl:grid-cols-3">
        {families.map((f) => {
          const { rule, appliesTo } = familyRule(f);
          const version = f.versions[lang] ?? Object.values(f.versions).find((v) => v !== undefined);
          return (
            <li key={f.family} className="flex flex-col rounded-xl border border-stone-200 bg-white p-4">
              <div className="flex items-start gap-3">
                <h2 className="min-w-0 flex-1 font-display text-lg font-medium text-stone-950">{f.name}</h2>
                <div className="flex shrink-0 gap-1 pt-1">
                  {UI_LANGUAGES.filter((l) => f.versions[l]).map((l) => (
                    <span key={l} className="rounded bg-stone-100 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-stone-600 uppercase">
                      {l}
                    </span>
                  ))}
                </div>
              </div>
              {version?.purpose && (
                <p className="mt-1 line-clamp-2 text-sm text-stone-600" title={readablePurpose(version.purpose, fieldLabel)}>
                  {readablePurpose(version.purpose, fieldLabel)}
                </p>
              )}
              <p className="mt-3 flex items-start gap-2 text-sm text-stone-800">
                <CalendarIcon className="mt-0.5 h-4 w-4 shrink-0 text-stone-500" />
                <span>{rule ? ruleText(rule, appliesTo, i18n.language, t, settings) : t('templates.noSchedule')}</span>
              </p>
              <div className="mt-auto flex gap-1 pt-4">
                <Button size="sm" onClick={() => open(editorStateFrom(f))}>
                  <PencilIcon />
                  {t('templates.edit')}
                </Button>
                <Button size="sm" variant="ghost" onClick={() => void remove(f)} aria-label={t('contacts.cellLabel', { field: t('templates.delete'), name: f.name })}>
                  <TrashIcon />
                </Button>
              </div>
            </li>
          );
        })}
      </ul>

      {editing && (
        <TemplateEditor
          key={editing.state.family}
          initial={editing.state}
          baseline={editing.baseline}
          onClose={() => setEditing(null)}
          onDiscard={(unsaved) => {
            const { baseline } = editing;
            setEditing(null);
            showToast({ tone: 'info', message: t('templates.discarded'), undo: () => setEditing({ state: unsaved, baseline }) });
          }}
        />
      )}
    </section>
  );
}
