import { describe, expect, it } from 'vitest';
import { newDraft } from '../../db/drafts';
import type { Draft } from '../../db/schema';
import { canRewriteDraft, FILTERS, filterCounts, filterLabelKey, MAIN_FILTERS, MORE_FILTERS } from './filters';
import { pastDrafts } from './panelData';

const draft = (patch: Partial<Draft>) => newDraft({ contactId: 'c', templateId: 't', language: 'en', ...patch });

describe('Review filters', () => {
  it('show the everyday path up front and the rest under More, with nothing lost', () => {
    expect(MAIN_FILTERS).toEqual(['toReview', 'approved', 'toSend']);
    expect(MORE_FILTERS).toEqual(['sent', 'skipped', 'all']);
    expect([...MAIN_FILTERS, ...MORE_FILTERS].sort()).toEqual([...FILTERS].sort());
  });

  it('count every filter, including the ones under More', () => {
    const drafts = [
      draft({}),
      draft({ status: 'approved' }),
      draft({ status: 'approved', exportedAt: '2026-12-01T09:00:00Z' }),
      draft({ status: 'skipped' }),
      draft({ status: 'approved', exportedAt: '2026-12-01T09:00:00Z', sentAt: '2026-12-02' }),
    ];
    // The sent one has left Approved for its own list.
    expect(filterCounts(drafts)).toEqual({ toReview: 1, approved: 2, toSend: 1, sent: 1, skipped: 1, all: 5 });
  });

  it('only offers Rewrite where it can do something useful', () => {
    expect(canRewriteDraft(draft({ status: 'generated', source: 'ai' }), true)).toBe(true);
    expect(canRewriteDraft(draft({ status: 'generated', source: 'demo' }), false)).toBe(true);
    // Without a key, rewriting would swap the text for an example.
    expect(canRewriteDraft(draft({ status: 'generated', source: 'template' }), false)).toBe(false);
    expect(canRewriteDraft(draft({ status: 'generated', source: 'chat' }), false)).toBe(false);
    expect(canRewriteDraft(draft({ status: 'generated', source: 'ai' }), false)).toBe(false);
    // A sent email is history.
    expect(canRewriteDraft(draft({ status: 'approved', source: 'ai', sentAt: '2026-12-02' }), true)).toBe(false);
  });
});

describe('side panel: earlier drafts', () => {
  it('lists the contact’s other drafts, newest first, without the current one or other contacts', () => {
    const current = draft({ id: 'now', createdAt: '2026-12-01' });
    const older = draft({ id: 'old', createdAt: '2026-04-02', sentAt: '2026-04-03' });
    const newer = draft({ id: 'new', createdAt: '2026-08-02' });
    const other = draft({ id: 'x', contactId: 'someone-else', createdAt: '2026-09-01' });
    const writing = draft({ id: 'p', status: 'pending', createdAt: '2026-12-02' });
    expect(pastDrafts([older, current, other, newer, writing], current).map((d) => d.id)).toEqual(['new', 'old']);
  });
});

describe('filterLabelKey', () => {
  it('gives the third tab one short label on phones and the full one on wider screens', () => {
    expect(filterLabelKey('toSend', false)).toBe('review.filters.toSendShort');
    expect(filterLabelKey('toSend', true)).toBe('review.filters.toSend');
    expect(filterLabelKey('approved', false)).toBe('review.filters.approved');
  });
});
