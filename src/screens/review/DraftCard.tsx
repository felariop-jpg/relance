import { canRewriteDraft } from './filters';
import { forwardRef, useEffect, useId, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { demoUsedIn } from '../../ai/demo';
import { AutoTextarea } from '../../components/AutoTextarea';
import { Banner } from '../../components/Banner';
import { Button } from '../../components/Button';
import { inputClass } from '../../components/Field';
import { CheckIcon, InfoIcon, MailIcon, TrashIcon, WarningIcon } from '../../components/icons';
import { editDraftText, isWaitingToSend, markExported, setDraftStatus } from '../../db/drafts';
import { Menu, menuItemClass } from '../../components/Menu';
import { COMPOSE_TARGETS, openCompose, type ComposeTarget } from '../../export/compose';
import { showToast } from '../../lib/toast';
import { todayIso } from '../../lib/dates';
import { MarkSentForm } from './MarkSent';
import { useSettings } from '../../db/settings';
import type { Contact, Draft, DraftErrorCode, Template } from '../../db/schema';
import { formatDate } from '../../lib/dates';
import { unknownPlaceholders } from '../../lib/placeholders';
import { inputPlaceholders } from '../../lib/needsInput';
import { formatEur } from '../../lib/money';
import { enqueueDrafts } from '../../ai/batch';
import { PayloadPanel } from './PayloadPanel';
import { rewriteDraft } from '../../ai/rewrite';
import { RefreshIcon } from '../../components/icons';

const SAVE_DELAY_MS = 400;

type SaveState = 'idle' | 'saving' | 'saved' | 'error';

export const DraftCard = forwardRef<
  HTMLElement,
  {
    draft: Draft;
    contact: Contact | undefined;
    template: Template | undefined;
    active: boolean;
    onActivate: () => void;
    onRemove: (draft: Draft) => void;
  }
>(function DraftCard({ draft, contact, template, active, onActivate, onRemove }, ref) {
  const { t, i18n } = useTranslation();
  const settings = useSettings();
  const id = useId();
  const [subject, setSubject] = useState(draft.subject);
  const [body, setBody] = useState(draft.body);
  const [saveState, setSaveState] = useState<SaveState>('idle');
  const [asking, setAsking] = useState(false);
  const [instruction, setInstruction] = useState('');
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pending = useRef<Partial<Pick<Draft, 'subject' | 'body'>>>({});

  // Take outside changes (e.g. a regenerated draft) unless the user is mid-edit.
  useEffect(() => {
    if (timer.current) return;
    setSubject(draft.subject);
    setBody(draft.body);
  }, [draft.subject, draft.body]);

  const flush = async () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    const patch = pending.current;
    pending.current = {};
    if (Object.keys(patch).length === 0) return;
    try {
      await editDraftText(draft.id, patch);
      setSaveState('saved');
    } catch {
      setSaveState('error');
    }
  };

  useEffect(() => () => void flush(), []); // eslint-disable-line react-hooks/exhaustive-deps

  const change = (field: 'subject' | 'body', value: string) => {
    if (field === 'subject') setSubject(value);
    else setBody(value);
    pending.current[field] = value;
    setSaveState('saving');
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => void flush(), SAVE_DELAY_MS);
  };

  const name = contact ? [contact.firstName, contact.lastName].filter(Boolean).join(' ') : t('review.deletedContact');
  const unknown = unknownPlaceholders(subject + body);
  const missing = inputPlaceholders(`${subject}\n${body}`);
  const approved = draft.status === 'approved';
  const busy = draft.status === 'pending' || draft.status === 'failed';
  const blocked = missing.length > 0;
  const skipped = draft.status === 'skipped';

  const canOpen = approved && !blocked && !draft.sentAt && Boolean(contact);
  const sent = Boolean(draft.sentAt);
  const rewriteFailed = (code: string) =>
    t('review.rewriteFailed', { reason: t(`review.errors.${code as DraftErrorCode}`, { defaultValue: t('review.errors.unknown') }) });
  const canRewrite = canRewriteDraft(draft, settings.apiKey.trim() !== '');
  const openIn = async (target: ComposeTarget) => {
    await flush();
    openCompose(target, { to: contact?.email ?? '', subject, body });
    if (!draft.exportedAt) await markExported([draft], { markContacted: false, today: todayIso() });
    showToast({ tone: 'success', message: t('review.open.done') });
  };

  const rewrite = (text: string) => {
    setAsking(false);
    setInstruction('');
    void rewriteDraft(draft.id, text, { done: t('review.rewritten'), failed: rewriteFailed });
  };

  return (
    <article
      ref={ref}
      tabIndex={-1}
      data-draft-id={draft.id}
      data-tour="draft-card"
      aria-labelledby={`${id}-name`}
      onFocusCapture={onActivate}
      onMouseDown={onActivate}
      className={`scroll-mt-24 scroll-mb-24 rounded-xl border bg-white shadow-sm outline-none ${active ? 'shadow-[inset_5px_0_0_0_var(--color-stone-800)] ring-2 ring-stone-800' : ''} ${approved ? 'border-emerald-300' : skipped ? 'border-stone-200 opacity-70' : 'border-stone-200'}`}
    >
      <header className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2 border-b border-stone-100 px-4 py-3">
        <div className="min-w-0">
          <h2 id={`${id}-name`} className="font-semibold">
            {name}
          </h2>
          <p className="truncate text-sm text-stone-600">
            {contact?.email || <span className="text-amber-700">{t('review.noEmail')}</span>}
            {contact?.company ? ` · ${contact.company}` : ''}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <span className="rounded bg-stone-100 px-2 py-1 font-medium text-stone-700">{template?.name}</span>
          <span className="rounded bg-stone-100 px-2 py-1 font-medium text-stone-700">
            {t(`languages.${draft.language}`)}
          </span>
          <span className="rounded bg-stone-100 px-2 py-1 text-stone-600">{t(`review.source.${draft.source}`)}</span>
          {blocked && !busy && (
            <span className="rounded bg-amber-200 px-2 py-1 font-semibold text-amber-950">{t('review.needsInput')}</span>
          )}
          <span
            className={`rounded px-2 py-1 font-medium ${approved ? 'bg-emerald-100 text-emerald-900' : skipped ? 'bg-stone-200 text-stone-700' : 'bg-sky-100 text-sky-900'}`}
          >
            {t(`review.status.${draft.status}`)}
          </span>
        </div>
      </header>

      {draft.status === 'pending' ? (
        <div className="space-y-2 px-4 py-6" aria-busy="true">
          <p className="flex items-center gap-2 text-sm text-stone-600">
            <span className="h-3 w-3 animate-pulse rounded-full bg-accent-600" />
            {t('review.writing')}
          </p>
          <div className="shimmer h-3 w-2/3 rounded bg-stone-200" />
          <div className="shimmer h-3 w-full rounded bg-stone-200" />
          <div className="shimmer h-3 w-5/6 rounded bg-stone-200" />
        </div>
      ) : draft.status === 'failed' ? (
        <div className="px-4 py-4">
          <Banner
            tone="error"
            actions={
              <Button size="sm" className="min-h-11 sm:min-h-8" onClick={() => enqueueDrafts([draft.id])}>
                <RefreshIcon />
                {t('review.retry')}
              </Button>
            }
          >
            <p>{t(`review.errors.${draft.error?.code ?? 'unknown'}`)}</p>
            {draft.error?.code === 'unknown' && draft.error.detail && (
              <p className="font-mono text-xs opacity-70">{draft.error.detail}</p>
            )}
          </Banner>
        </div>
      ) : (
      <div className="fade-in space-y-3 px-4 py-3">
        <Personalization draft={draft} />

        <div>
          <label htmlFor={`${id}-subject`} className="mb-1 block text-xs font-medium text-stone-600">
            {t('review.subject')}
          </label>
          <input
            id={`${id}-subject`}
            className={`${inputClass} font-medium`}
            value={subject}
            onChange={(e) => change('subject', e.target.value)}
            onBlur={() => void flush()}
          />
        </div>
        <div>
          <label htmlFor={`${id}-body`} className="mb-1 block text-xs font-medium text-stone-600">
            {t('review.body')}
          </label>
          <AutoTextarea
            id={`${id}-body`}
            data-draft-body
            className={`${inputClass} min-h-40 resize-none leading-relaxed`}
            value={body}
            onChange={(e) => change('body', e.target.value)}
            onBlur={() => void flush()}
          />
        </div>

        {blocked && (
          <Banner tone="warning" title={t('review.needsInputTitle')}>
            <p>{t('review.needsInputBody', { list: missing.join(', ') })}</p>
          </Banner>
        )}
        {unknown.length > 0 && (
          <Banner tone="warning">
            {t('review.unknownPlaceholders', { list: unknown.map((u) => `{{${u}}}`).join(', ') })}
          </Banner>
        )}
      </div>
      )}

      {draft.payloadJson && draft.source !== 'template' && draft.status !== 'pending' && (
        <div data-tour="draft-payload" className="px-4 pb-3">
          <PayloadPanel
            payloadJson={draft.payloadJson}
            demo={draft.source === 'demo'}
            {...(draft.source === 'chat' ? { title: t('review.payload.chatTitle'), note: t('review.payload.chatNote') } : {})}
          />
        </div>
      )}

      {draft.sentAt && draft.status === 'approved' && (
        <p className="flex items-center gap-2 border-t border-stone-100 bg-stone-50 px-4 py-2 text-sm text-stone-700">
          <CheckIcon className="shrink-0" />
          {t('review.sent.notExportedAgain', { date: formatDate(draft.sentAt, i18n.language) })}
        </p>
      )}

      {isWaitingToSend(draft) && (
        <div className="border-t border-stone-100 bg-stone-50 px-4 py-3">
          <p className="mb-2 text-sm text-stone-700">{t('review.sent.cardHint')}</p>
          <MarkSentForm draftIds={[draft.id]} />
        </div>
      )}

      <footer data-tour="draft-actions" className="flex flex-wrap items-center gap-2 border-t border-stone-100 px-4 py-3">
        {!sent && (
        <Button
          variant={approved ? 'done' : 'secondary'}
          aria-pressed={approved}
          disabled={busy || (blocked && !approved)}
          title={blocked ? t('review.needsInputShort') : undefined}
          className="min-h-11 sm:min-h-0"
          onClick={() => void setDraftStatus([draft.id], approved ? 'generated' : 'approved')}
        >
          <CheckIcon key={approved ? 'on' : 'off'} className={approved ? 'pop' : undefined} />
          {approved ? t('review.approved') : t('review.approve')}
        </Button>
        )}
        {canOpen && (
          <Menu
            align="left"
            direction="up"
            buttonClassName="press inline-flex min-h-11 items-center gap-1.5 rounded-md border border-stone-300 bg-white px-3 text-sm font-medium text-stone-800 hover:bg-stone-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-600 sm:min-h-8"
            button={
              <>
                <MailIcon />
                {t('review.open.button')}
              </>
            }
          >
            {(close) => (
              <>
                <p className="px-3 pt-2 pb-1 text-xs text-stone-600">{t('review.open.hint')}</p>
                {COMPOSE_TARGETS.map((target) => (
                  <button
                    key={target}
                    type="button"
                    className={menuItemClass}
                    onClick={() => {
                      close();
                      void openIn(target);
                    }}
                  >
                    {t(`review.open.${target}`)}
                  </button>
                ))}
              </>
            )}
          </Menu>
        )}
        {!sent && (
        <Button
          aria-pressed={skipped}
          disabled={busy}
          className="min-h-11 sm:min-h-0"
          onClick={() => void setDraftStatus([draft.id], skipped ? 'generated' : 'skipped')}
        >
          {skipped ? t('review.skipped') : t('review.skip')}
        </Button>
        )}
        {canRewrite && (
          <>
            <Button
              className="min-h-11 sm:min-h-0"
              disabled={draft.status === 'pending'}
              onClick={() => rewrite('')}
              title={t('review.rewrite')}
            >
              <RefreshIcon />
              {t('review.rewrite')}
            </Button>
            <Button
              variant="ghost"
              className="min-h-11 sm:min-h-0"
              disabled={draft.status === 'pending'}
              aria-expanded={asking}
              onClick={() => setAsking((v) => !v)}
            >
              {t('review.rewriteWith')}
            </Button>
          </>
        )}
        <Button variant="ghost" className="min-h-11 sm:min-h-0" onClick={() => onRemove(draft)}>
          <TrashIcon />
          {t('review.remove')}
        </Button>
        <span className="ml-auto text-xs text-stone-600" aria-live="polite">
          {draft.costEur > 0 && t('review.cost', { cost: formatEur(draft.costEur, i18n.language, t) })}
          {draft.costEur > 0 && draft.exportedAt && ' · '}
          {draft.exportedAt && t('review.exported', { date: formatDate(draft.exportedAt.slice(0, 10), i18n.language) })}
          {draft.sentAt && ` · ${t('review.sent.sentOn', { date: formatDate(draft.sentAt, i18n.language) })}`}
          {draft.exportedAt && saveState !== 'idle' && ' · '}
          {saveState === 'saving' && t('review.saving')}
          {saveState === 'saved' && t('review.saved')}
          {saveState === 'error' && <span className="text-red-700">{t('review.saveFailed')}</span>}
        </span>
      </footer>
      {asking && (
        <form
          className="flex flex-col gap-2 border-t border-stone-100 px-4 py-3 sm:flex-row sm:items-end"
          onSubmit={(e) => {
            e.preventDefault();
            rewrite(instruction);
          }}
        >
          <div className="flex-1">
            <label htmlFor={`${id}-instruction`} className="mb-1 block text-xs font-medium text-stone-600">
              {t('review.instruction')}
            </label>
            <input
              id={`${id}-instruction`}
              autoFocus
              className={inputClass}
              placeholder={t('review.instructionPlaceholder')}
              value={instruction}
              onChange={(e) => setInstruction(e.target.value)}
            />
          </div>
          <Button type="submit" variant="primary" className="min-h-11 sm:min-h-10">
            <RefreshIcon />
            {t('review.rewriteNow')}
          </Button>
        </form>
      )}
      {draft.instruction && !asking && draft.status !== 'pending' && (
        <p className="border-t border-stone-100 px-4 py-2 text-xs text-stone-600">
          {t('review.lastInstruction', { text: draft.instruction })}
        </p>
      )}
    </article>
  );
});

function Personalization({ draft }: { draft: Draft }) {
  const { t, i18n } = useTranslation();
  if (draft.source === 'template') {
    return (
      <p data-tour="draft-used" className="flex items-center gap-2 text-sm text-stone-600">
        <InfoIcon className="shrink-0" />
        {t('review.notPersonal')}
      </p>
    );
  }
  if (!draft.personalizationUsed) return null;
  // Example drafts follow the interface language even after it is switched.
  const used =
    draft.source === 'demo' ? demoUsedIn(draft.personalizationUsed, i18n.language === 'fr' ? 'fr' : 'en') : draft.personalizationUsed;
  return draft.notesAvailable ? (
    <p data-tour="draft-used" className="flex items-start gap-2 rounded-md border border-sky-200 bg-sky-50 px-3 py-2 text-sm text-sky-950">
      <InfoIcon className="mt-0.5 shrink-0" />
      <span>
        {/* No label when the model says it used nothing from the notes ("No source: …"). */}
        {!/^(No source|Aucune source)\s*:/i.test(used) && (
          <span className="font-semibold">{t('review.fromNotes')} </span>
        )}
        {used}
      </span>
    </p>
  ) : (
    <p data-tour="draft-used" className="flex items-start gap-2 rounded-md bg-amber-100 px-3 py-2 text-sm font-medium text-amber-950">
      <WarningIcon className="mt-0.5 shrink-0" />
      {used}
    </p>
  );
}
