import { isWaitingToSend } from '../../db/drafts';
import type { Contact, Draft } from '../../db/schema';
import type { ExportItem } from '../../export/bundle';
import { needsInput } from '../../lib/needsInput';

export const FILTERS = ['toReview', 'approved', 'toSend', 'sent', 'skipped', 'all'] as const;
export type Filter = (typeof FILTERS)[number];
/** The everyday path, always shown; the rest sit in a smaller "More" menu. */
export const MAIN_FILTERS = ['toReview', 'approved', 'toSend'] as const satisfies readonly Filter[];
export const MORE_FILTERS = ['sent', 'skipped', 'all'] as const satisfies readonly Filter[];

/**
 * toSend = "Exported, not sent": exported, not yet marked as sent, not skipped.
 * Sent drafts leave Approved for their own "Sent" list, so Approved stays the
 * list of emails still to go out.
 */
export const inFilter = (d: Draft, f: Filter): boolean =>
  f === 'all' ||
  (f === 'approved' && d.status === 'approved' && !d.sentAt) ||
  (f === 'sent' && d.status === 'approved' && Boolean(d.sentAt)) ||
  (f === 'toSend' && isWaitingToSend(d)) ||
  (f === 'skipped' && d.status === 'skipped') ||
  (f === 'toReview' && d.status !== 'approved' && d.status !== 'skipped');

/** How many drafts each filter holds (shown on the tabs and in the More menu). */
export function filterCounts(drafts: Draft[]): Record<Filter, number> {
  const counts = Object.fromEntries(FILTERS.map((f) => [f, 0])) as Record<Filter, number>;
  for (const d of drafts) for (const f of FILTERS) if (inFilter(d, f)) counts[f] += 1;
  return counts;
}

/**
 * Whether Rewrite makes sense for a draft. A sent email is history. Without an
 * API key, only example drafts can be written again (as another example):
 * rewriting template text or an AI or chat draft would silently swap it for an
 * example.
 */
export const canRewriteDraft = (d: Draft, hasKey: boolean): boolean =>
  !d.sentAt && d.status !== 'pending' && (hasKey || d.source === 'demo');

/**
 * What "Export approved drafts" exports: approved, not yet marked as sent, with
 * a contact, and no [PLACEHOLDER] left. A sent draft is never exported again,
 * so nobody gets the same email twice.
 */
export function exportableItems(drafts: Draft[], contacts: Map<string, Contact> | undefined): ExportItem[] {
  return drafts.flatMap((draft) => {
    const contact = contacts?.get(draft.contactId);
    return draft.status === 'approved' && !draft.sentAt && contact && !needsInput(draft) ? [{ draft, contact }] : [];
  });
}

/**
 * The one label a filter button shows. Phones get "Not sent" for the third tab
 * so the row stays on one line; only this label is rendered, so a screen reader
 * never hears both.
 */
export function filterLabelKey(filter: Filter, wide: boolean): 'review.filters.toSendShort' | `review.filters.${Filter}` {
  return filter === 'toSend' && !wide ? 'review.filters.toSendShort' : `review.filters.${filter}`;
}
