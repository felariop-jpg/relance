import { useSettings } from '../../db/settings';
import { useLiveQuery } from 'dexie-react-hooks';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useMediaQuery } from '../../lib/useMediaQuery';
import { Button } from '../../components/Button';
import { ChevronDownIcon, DownloadIcon, KeyboardIcon } from '../../components/icons';
import { db } from '../../db/db';
import { deleteDrafts, isWaitingToSend, restoreDrafts, setDraftStatus } from '../../db/drafts';
import { MarkSentForm } from './MarkSent';
import { canRewriteDraft, exportableItems, filterCounts, inFilter, filterLabelKey, MAIN_FILTERS, MORE_FILTERS, type Filter } from './filters';
import { Menu, menuItemClass } from '../../components/Menu';
import { ContactPanel } from './ContactPanel';
import { enqueueDrafts } from '../../ai/batch';
import { rewriteDraft } from '../../ai/rewrite';
import { ShortcutsDialog } from './ShortcutsDialog';
import { useReviewKeys } from './useReviewKeys';
import { useContactMap, useTemplates } from '../../db/hooks';
import type { Draft, DraftErrorCode } from '../../db/schema';
import type { ExportItem } from '../../export/bundle';
import { showToast } from '../../lib/toast';
import { needsInput } from '../../lib/needsInput';
import { href } from '../../nav';
import { CONTAINER } from '../../components/layout';
import { DraftCard } from './DraftCard';
import { ExportDialog } from './ExportDialog';
import { BatchBanner } from './BatchBanner';



export function ReviewScreen() {
  const { t } = useTranslation();
  const settings = useSettings();
  const drafts = useLiveQuery(() => db.drafts.orderBy('createdAt').reverse().toArray(), []);
  const contacts = useContactMap();
  const templates = useTemplates();
  const templateMap = useMemo(() => new Map((templates ?? []).map((tp) => [tp.id, tp])), [templates]);
  const [filter, setFilter] = useState<Filter>('toReview');
  const [exporting, setExporting] = useState(false);
  const [showKeys, setShowKeys] = useState(false);
  const [activeId, setActiveId] = useState<string | null>(null);
  const cardRefs = useRef(new Map<string, HTMLElement>());

  const visible = useMemo(() => (drafts ?? []).filter((d) => inFilter(d, filter)), [drafts, filter]);
  const counts = useMemo(() => filterCounts(drafts ?? []), [drafts]);
  // sm breakpoint (640 px), as in the CSS.
  const wide = useMediaQuery('(min-width: 640px)');
  const exportItems: ExportItem[] = useMemo(() => exportableItems(drafts ?? [], contacts), [drafts, contacts]);
  // Approved drafts already marked as sent: kept, but never exported again.
  const sentApproved = useMemo(() => (drafts ?? []).filter((d) => d.status === 'approved' && d.sentAt).length, [drafts]);

  async function remove(ids: string[]) {
    const removed = await deleteDrafts(ids);
    showToast({
      tone: 'info',
      message: t('review.removed', { count: removed.length }),
      undo: () => restoreDrafts(removed),
    });
  }

  // Keyboard focus follows the "active" card; default to the first one shown.
  // When the active card leaves the list (approved while viewing "To review"),
  // the card that takes its place becomes active, like an inbox.
  const lastIndex = useRef(0);
  const found = visible.findIndex((d) => d.id === activeId);
  const activeIndex = found >= 0 ? found : Math.min(lastIndex.current, Math.max(0, visible.length - 1));
  const active = visible[activeIndex] as Draft | undefined;
  lastIndex.current = activeIndex;
  useEffect(() => {
    if (active && active.id !== activeId) {
      setActiveId(active.id);
      if (document.activeElement === document.body || document.activeElement?.closest('article') === null) {
        cardRefs.current.get(active.id)?.focus({ preventScroll: true });
      }
    }
  }, [active, activeId]);

  const focusCard = useCallback((id: string | undefined) => {
    const el = id ? cardRefs.current.get(id) : undefined;
    el?.focus({ preventScroll: true });
    el?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, []);

  const toggle = useCallback((d: Draft | undefined, status: 'approved' | 'skipped') => {
    if (!d || d.status === 'pending' || d.status === 'failed' || d.sentAt) return;
    if (status === 'approved' && d.status !== 'approved' && needsInput(d)) {
      showToast({ tone: 'error', message: t('review.needsInputShort') });
      return;
    }
    void setDraftStatus([d.id], d.status === status ? 'generated' : status);
  }, [t]);

  const keyActions = useMemo(
    () => ({
      move: (step: 1 | -1) => {
        const next = visible[Math.min(visible.length - 1, Math.max(0, activeIndex + step))];
        if (next) {
          setActiveId(next.id);
          focusCard(next.id);
        }
      },
      approve: () => toggle(active, 'approved'),
      skip: () => toggle(active, 'skipped'),
      edit: () => {
        const body = active && cardRefs.current.get(active.id)?.querySelector<HTMLTextAreaElement>('[data-draft-body]');
        if (!body) return;
        body.focus();
        body.setSelectionRange(body.value.length, body.value.length);
      },
      rewrite: () => {
        if (active && canRewriteDraft(active, settings.apiKey.trim() !== '')) {
          void rewriteDraft(active.id, '', {
            done: t('review.rewritten'),
            failed: (code) => t('review.rewriteFailed', { reason: t(`review.errors.${code as DraftErrorCode}`, { defaultValue: t('review.errors.unknown') }) }),
          });
        }
      },
      help: () => setShowKeys(true),
      leaveField: () => focusCard(active?.id),
    }),
    [visible, activeIndex, active, focusCard, toggle, t],
  );
  useReviewKeys(keyActions);

  const approvable = visible.filter((d) => (d.status === 'generated' || d.status === 'edited') && !needsInput(d));
  const failed = visible.filter((d) => d.status === 'failed');
  const toSend = visible.filter(isWaitingToSend);

  async function approveAll() {
    await setDraftStatus(approvable.map((d) => d.id), 'approved');
    showToast({
      tone: 'success',
      message: t('review.bulk.approved', { count: approvable.length }),
      undo: () => setDraftStatus(approvable.map((d) => d.id), 'generated'),
    });
  }

  if (!drafts || !contacts) {
    return <p className="py-10 text-center text-stone-600">{t('common.loading')}</p>;
  }

  return (
    <section className={`space-y-4 ${drafts.length > 0 ? 'pb-24' : ''}`}>
      <div className="flex max-w-4xl items-center justify-between gap-3 xl:max-w-none">
        <h1 className="screen-title">{t('review.title')}</h1>
        {drafts.length > 0 && (
          <button
            type="button"
            onClick={() => setShowKeys(true)}
            className="hidden items-center gap-1.5 rounded-md px-2 py-1 text-sm text-stone-600 hover:bg-stone-200/60 hover:text-stone-800 sm:inline-flex"
          >
            <KeyboardIcon />
            {t('review.shortcutsHint')}
            <kbd className="rounded border border-stone-300 bg-white px-1.5 font-mono text-xs">?</kbd>
          </button>
        )}
      </div>
      <BatchBanner />

      {drafts.length === 0 ? (
        <div className="max-w-4xl rounded-xl border border-stone-200 bg-white px-5 py-6">
          <h2 className="text-lg font-semibold">{t('review.empty.title')}</h2>
          <p className="mt-1 text-sm text-stone-600">{t('review.empty.intro')}</p>
          <ol className="mt-4 grid gap-3 sm:grid-cols-3">
            {(['due', 'write', 'review'] as const).map((step, i) => (
              <li key={step} className="flex gap-3 rounded-lg bg-stone-50 p-3">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-stone-200 text-sm font-semibold text-stone-800" aria-hidden="true">
                  {i + 1}
                </span>
                <span>
                  <span className="block font-medium">{t(`review.empty.steps.${step}.title`)}</span>
                  <span className="block text-sm text-stone-600">{t(`review.empty.steps.${step}.body`)}</span>
                </span>
              </li>
            ))}
          </ol>
          <div className="mt-5 flex flex-wrap gap-2">
            <a href={href('due')} className="inline-flex h-10 items-center rounded-md bg-accent-700 px-4 text-sm font-medium text-white hover:bg-accent-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-600">
              {t('review.empty.toDue')}
            </a>
            <a href={href('contacts')} className="inline-flex h-10 items-center rounded-md border border-stone-300 bg-white px-4 text-sm font-medium hover:bg-stone-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-600">
              {t('review.empty.toContacts')}
            </a>
          </div>
        </div>
      ) : (
        <>
        <div className="xl:grid xl:grid-cols-[minmax(0,1fr)_22rem] xl:items-start xl:gap-6">
        <div className="max-w-4xl min-w-0 space-y-4 xl:max-w-none">
          <div role="group" aria-label={t('review.filters.label')} className="flex items-center gap-1 sm:gap-2">
            <div className="flex gap-1 rounded-lg bg-stone-200/60 p-1">
              {MAIN_FILTERS.map((f) => (
                <button
                  key={f}
                  type="button"
                  aria-pressed={filter === f}
                  onClick={() => setFilter(f)}
                  className="min-h-9 rounded-md px-2 text-sm font-medium whitespace-nowrap text-stone-700 sm:px-3 hover:text-stone-900 focus-visible:outline-2 focus-visible:outline-accent-600 aria-pressed:bg-white aria-pressed:text-stone-900 aria-pressed:shadow-sm"
                >
                  {/* Phones: "Not sent", so the row stays on one line. Only one label is
                      ever in the page, so screen readers don't read both. */}
                  {t(filterLabelKey(f, wide))}{' '}
                  <span className="tabular-nums text-stone-600">{counts[f]}</span>
                </button>
              ))}
            </div>
            <Menu
              align="left"
              button={
                <>
                  {MORE_FILTERS.includes(filter as (typeof MORE_FILTERS)[number])
                    ? `${t(`review.filters.${filter}`)} ${counts[filter]}`
                    : t('review.filters.more')}
                  <ChevronDownIcon />
                </>
              }
              buttonClassName={`inline-flex min-h-9 items-center gap-1 rounded-md border px-2 text-sm sm:px-3 font-medium whitespace-nowrap focus-visible:outline-2 focus-visible:outline-accent-600 ${MORE_FILTERS.includes(filter as (typeof MORE_FILTERS)[number]) ? 'border-stone-400 bg-white text-stone-900' : 'border-transparent text-stone-700 hover:bg-stone-200/60'}`}
            >
              {(close) =>
                MORE_FILTERS.map((f) => (
                  <button
                    key={f}
                    type="button"
                    aria-pressed={filter === f}
                    className={`${menuItemClass} justify-between aria-pressed:font-semibold`}
                    onClick={() => {
                      setFilter(f);
                      close();
                    }}
                  >
                    <span>{t(`review.filters.${f}`)}</span>
                    <span className="tabular-nums text-stone-600">{counts[f]}</span>
                  </button>
                ))
              }
            </Menu>
          </div>

          {filter === 'toSend' && <p className="text-sm text-stone-600">{t('review.sent.filterIntro')}</p>}

          {visible.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 text-sm">
              {/* Hidden on phones (still read out) so Approve all and Remove all share one row. */}
              <span className="sr-only text-stone-600 sm:not-sr-only">{t('review.bulk.label')}</span>
              {approvable.length > 0 && (
                <Button size="sm" className="min-h-11 sm:min-h-8" onClick={approveAll}>
                  {t('review.bulk.approve', { count: approvable.length })}
                </Button>
              )}
              {failed.length > 0 && (
                <Button size="sm" className="min-h-11 sm:min-h-8" onClick={() => enqueueDrafts(failed.map((d) => d.id))}>
                  {t('review.bulk.retry', { count: failed.length })}
                </Button>
              )}
              {filter === 'toSend' && toSend.length > 0 && <MarkSentForm bulk draftIds={toSend.map((d) => d.id)} />}
              <Button
                size="sm"
                variant="dangerOutline"
                className="ml-auto min-h-11 sm:min-h-8"
                onClick={() => void remove(visible.filter((d) => d.status !== 'pending').map((d) => d.id))}
              >
                {t('review.bulk.remove', { count: visible.filter((d) => d.status !== 'pending').length })}
              </Button>
            </div>
          )}

          {visible.length === 0 ? (
            <p className="py-10 text-center text-stone-600">{t('review.emptyFilter')}</p>
          ) : (
            <div className="fade-list space-y-4">
              {visible.map((d) => (
                <DraftCard
                  key={d.id}
                  ref={(el) => {
                    if (el) cardRefs.current.set(d.id, el);
                    else cardRefs.current.delete(d.id);
                  }}
                  draft={d}
                  contact={contacts.get(d.contactId)}
                  template={templateMap.get(d.templateId)}
                  active={d.id === active?.id}
                  onActivate={() => setActiveId(d.id)}
                  onRemove={(draft) => void remove([draft.id])}
                />
              ))}
            </div>
          )}
        </div>
        {/* 1280 px and wider: the selected draft's contact, beside it. */}
        {active && (
          <div className="sticky top-4 hidden max-h-[calc(100vh-7rem)] overflow-y-auto xl:block">
            <ContactPanel draft={active} contact={contacts.get(active.contactId)} drafts={drafts} templates={templateMap} />
          </div>
        )}
        </div>

          <div className="fixed inset-x-0 bottom-0 z-10 border-t border-stone-200 bg-white/95 py-3 backdrop-blur">
            <div className={`${CONTAINER} flex items-center justify-end gap-3 sm:justify-between`}>
              <p className="hidden text-sm text-stone-600 sm:block">
                {exportItems.length === 0 ? t(sentApproved > 0 ? 'review.allApprovedSent' : 'review.noneApproved') : null}
              </p>
              <Button data-tour="export" variant="primary" className="min-h-11" disabled={exportItems.length === 0} onClick={() => setExporting(true)}>
                <DownloadIcon />
                {t('review.exportApproved', { count: exportItems.length })}
              </Button>
            </div>
          </div>
        </>
      )}

      {exporting && <ExportDialog items={exportItems} onClose={() => setExporting(false)} />}
      {showKeys && <ShortcutsDialog onClose={() => setShowKeys(false)} />}
    </section>
  );
}
