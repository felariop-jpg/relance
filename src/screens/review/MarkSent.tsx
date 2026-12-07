import { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '../../components/Button';
import { CheckIcon } from '../../components/icons';
import { inputBase } from '../../components/Field';
import { markSent, undoMarkSent } from '../../db/drafts';
import { formatDate, isPlausibleDate, todayIso } from '../../lib/dates';
import { showToast } from '../../lib/toast';

/** A sent date is a real day from 1900 on, and not in the future. */
export function isValidSentDate(date: string, today = todayIso()): boolean {
  return Boolean(date) && isPlausibleDate(date) && date <= today;
}

/**
 * "Sent on [date] [Mark as sent]". The date starts at today and can be changed
 * (people often send a day or two after exporting). Undo is in the toast.
 */
export function MarkSentForm({ draftIds, bulk = false }: { draftIds: string[]; bulk?: boolean }) {
  const { t, i18n } = useTranslation();
  const id = useId();
  const today = todayIso();
  const [date, setDate] = useState(today);
  const [busy, setBusy] = useState(false);
  const valid = isValidSentDate(date, today);
  const count = draftIds.length;

  async function submit() {
    if (!valid || count === 0) return;
    setBusy(true);
    try {
      const change = await markSent(draftIds, date);
      showToast({
        tone: 'success',
        message: t('review.sent.done', {
          count: change.draftIds.length,
          date: formatDate(date, i18n.language),
        }),
        undo: () => undoMarkSent(change),
      });
    } catch {
      showToast({ tone: 'error', message: t('review.sent.failed') });
    } finally {
      setBusy(false);
    }
  }

  return (
    <form
      className={`flex flex-wrap gap-2 ${bulk ? 'items-center' : 'items-end'}`}
      onSubmit={(e) => {
        e.preventDefault();
        void submit();
      }}
    >
      <div className={bulk ? 'flex items-center gap-2' : undefined}>
        <label htmlFor={`${id}-date`} className={bulk ? 'text-stone-600' : 'mb-1 block text-xs font-medium text-stone-600'}>
          {t('review.sent.dateLabel')}
        </label>
        <input
          id={`${id}-date`}
          type="date"
          className={`${inputBase} block ${bulk ? 'h-11 py-1 sm:h-8' : ''}`}
          value={date}
          max={today}
          onChange={(e) => setDate(e.target.value)}
          aria-invalid={!valid}
          aria-describedby={valid ? undefined : `${id}-error`}
        />
      </div>
      <Button
        type="submit"
        size={bulk ? 'sm' : 'md'}
        variant={bulk ? 'secondary' : 'primary'}
        className={bulk ? 'min-h-11 sm:min-h-8' : 'min-h-11 sm:min-h-10'}
        disabled={!valid || busy || count === 0}
      >
        <CheckIcon />
        {bulk ? t('review.sent.markAll', { count }) : t('review.sent.mark')}
      </Button>
      {!valid && (
        <p id={`${id}-error`} className="w-full text-sm text-red-700">
          {t('review.sent.badDate')}
        </p>
      )}
    </form>
  );
}
