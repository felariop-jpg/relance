import type { Draft } from '../../db/schema';

/** The contact's other drafts, newest first (the side panel's "Earlier drafts"). */
export function pastDrafts(drafts: Draft[], current: Draft): Draft[] {
  return drafts
    .filter((d) => d.contactId === current.contactId && d.id !== current.id && d.status !== 'pending')
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}
