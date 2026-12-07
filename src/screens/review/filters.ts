import { isWaitingToSend } from '../../db/drafts';
import type { Draft } from '../../db/schema';

export const FILTERS = ['toReview', 'approved', 'toSend', 'skipped', 'all'] as const;
export type Filter = (typeof FILTERS)[number];

/** toSend = "Exported, not sent": exported, not yet marked as sent, not skipped. */
export const inFilter = (d: Draft, f: Filter): boolean =>
  f === 'all' ||
  (f === 'approved' && d.status === 'approved') ||
  (f === 'toSend' && isWaitingToSend(d)) ||
  (f === 'skipped' && d.status === 'skipped') ||
  (f === 'toReview' && d.status !== 'approved' && d.status !== 'skipped');
