import { useSyncExternalStore } from 'react';
import { createPendingDrafts, generateDraft } from '../ai/generate';
import { db } from '../db/db';
import type { Contact, Draft, Settings, Template } from '../db/schema';
import { getSettings, updateSettings } from '../db/settings';
import { canUseTemplate, groupFamilies, pickVersion, type TemplateFamily } from '../db/templates';
import { dueGroups, familyRule, nextBatch, upcoming } from '../lib/schedule';
import { resolveLanguage } from '../lib/language';
import { SAMPLE_EMAILS } from '../lib/sample';
import type { Route } from '../nav';

export type StepId = 'sample' | 'overview' | 'contacts' | 'due' | 'generate' | 'review' | 'export';

export interface TourStep {
  id: StepId;
  route: Route;
  /** CSS selectors: the first visible match, or with `union` the first visible match of each, together. */
  targets: string[];
  union?: boolean;
  /** What the card must also keep clear of (first visible match of each): what the step talks about. */
  avoid?: string[];
  /** Where to try the card first; see placeCard. */
  prefer?: 'above';
  /** Scrolled into view instead of the target (for a target fixed on screen, like the export bar). */
  scrollTo?: string;
  /**
   * One step that shows two things in turn (the review card: its "Used" line, then
   * what was sent to the AI). Next moves through the parts before the next step.
   */
  parts?: { targets: string[]; avoid?: string[]; body: 'tour.review.body' | 'tour.review.payload' }[];
}

/** The workflow, in the order a user actually works, not the order of the nav. */
export const STEPS: TourStep[] = [
  { id: 'sample', route: 'contacts', targets: [] },
  // The starting page; the card also says the tour can be restarted from the ? menu.
  { id: 'overview', route: 'overview', targets: ['[data-tour="overview"]'] },
  // Desktop: the Notes header and the first note. Phones: the contact list.
  // The card keeps the first row clear too ("each row is one person"), and goes above
  // the table, over the toolbar, so no row's notes are hidden.
  {
    id: 'contacts',
    route: 'contacts',
    targets: ['[data-tour="notes"]', '[data-tour="notes-cell"]', '[data-tour="contacts"]'],
    union: true,
    avoid: ['[data-tour="contact-row"]'],
    prefer: 'above',
  },
  { id: 'due', route: 'due', targets: ['[data-tour="due"]', '[data-tour="upcoming"]'], union: true },
  { id: 'generate', route: 'due', targets: ['[data-tour="generate"]'] },
  {
    id: 'review',
    route: 'review',
    targets: ['[data-tour="draft-used"]'],
    parts: [
      { targets: ['[data-tour="draft-used"]'], avoid: ['[data-tour="draft-card"]', '[data-tour="draft-actions"]'], body: 'tour.review.body' },
      { targets: ['[data-tour="draft-payload"]'], avoid: ['[data-tour="draft-card"]', '[data-tour="draft-actions"]'], body: 'tour.review.payload' },
    ],
  },
  // "Approve …, then click Export": both the card's buttons and the export bar stay visible.
  { id: 'export', route: 'review', targets: ['[data-tour="export"]'], avoid: ['[data-tour="draft-actions"]'], scrollTo: '[data-tour="draft-actions"]' },
];

/**
 * "Step n of total", counting each part of a step as its own step, so the
 * number changes every time the card does.
 */
export function stepPosition(steps: TourStep[], index: number, part: number): { n: number; total: number } {
  const size = (s: TourStep) => s.parts?.length ?? 1;
  const total = steps.reduce((sum, s) => sum + size(s), 0);
  const before = steps.slice(0, index).reduce((sum, s) => sum + size(s), 0);
  return { n: before + Math.min(part, size(steps[index] ?? STEPS[0]) - 1) + 1, total };
}

interface TourSnapshot {
  active: boolean;
  steps: TourStep[];
  index: number;
  /** Which part of a step with `parts` is showing. */
  part: number;
  /** Example drafts written by the tour, offered for removal at the end. */
  exampleIds: string[];
}

let state: TourSnapshot = { active: false, steps: [], index: 0, part: 0, exampleIds: [] };
const listeners = new Set<() => void>();
const set = (next: Partial<TourSnapshot>) => {
  state = { ...state, ...next };
  for (const l of listeners) l();
};

/** The current tour state, outside React. */
export const tourSnapshot = (): TourSnapshot => state;

export function useTour(): TourSnapshot {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => state,
  );
}

/**
 * Starts the tour. It runs on real content: with no contacts it opens by offering
 * the sample contacts; otherwise it uses the user's own.
 */
export async function startTour(): Promise<void> {
  const hasContacts = (await db.contacts.count()) > 0;
  set({ active: true, index: 0, part: 0, exampleIds: [], steps: STEPS.filter((s) => s.id !== 'sample' || !hasContacts) });
  await updateSettings({ tourState: 'started' });
}

export function goTo(index: number, part = 0): void {
  if (index >= 0 && index < state.steps.length) set({ index, part });
}

/** Next part of this step, else the next step. */
export function forward(): void {
  const parts = state.steps[state.index]?.parts;
  if (parts && state.part < parts.length - 1) set({ part: state.part + 1 });
  else goTo(state.index + 1);
}

/** Previous part of this step, else the previous step (at its last part). */
export function backward(): void {
  if (state.part > 0) return set({ part: state.part - 1 });
  const previous = state.steps[state.index - 1];
  if (previous) goTo(state.index - 1, previous.parts ? previous.parts.length - 1 : 0);
}

/**
 * Skipping is remembered, so the tour never starts on its own again. If the tour
 * leaves sample contacts or example drafts behind, Contacts then offers (in a
 * banner, not a pop-up) to clear them.
 */
export async function endTour(how: 'skipped' | 'finished'): Promise<void> {
  const exampleIds = state.exampleIds;
  set({ active: false });
  const [contacts, drafts] = await Promise.all([db.contacts.toArray(), db.drafts.toArray()]);
  const { samples, examples } = tourLeftovers(contacts, drafts, exampleIds);
  const offer = samples.length > 0 || examples.length > 0;
  await updateSettings({ tourState: how, ...(offer ? { startFreshOffer: true, tourExampleIds: exampleIds } : {}) });
}

export function rememberExamples(ids: string[]): void {
  set({ exampleIds: [...state.exampleIds, ...ids] });
}

/** Drafts the review step can show: anything written, whatever its status. */
export function hasShowableDrafts(drafts: Draft[]): boolean {
  return drafts.some((d) => d.status !== 'pending' && d.status !== 'failed');
}

/**
 * The template the tour's examples use: the one due this month, else the next
 * one coming up (the same choice Due now shows), and up to `count` contacts it
 * suits. Contacts it is actually due for come first, then the sample contacts,
 * then those with notes. Null when no scheduled template suits anyone.
 */
export function pickTourExamples(
  contacts: Contact[],
  templates: Template[],
  settings: Settings,
  today: Date,
  count = 3,
): { family: TemplateFamily; contacts: Contact[] } | null {
  const group = dueGroups(contacts, templates, [], settings, today)[0];
  const next = group ? undefined : nextBatch(upcoming(contacts, templates, settings, today));
  const family = group?.family ?? next?.family;
  if (!family) return null;
  const due = new Set(group ? group.entries.map((e) => e.contact.id) : (next?.contactIds ?? []));
  const { appliesTo } = familyRule(family);
  const suits = (c: Contact) => {
    if (appliesTo.length > 0 && !appliesTo.includes(c.contactType)) return false;
    const template = pickVersion(family, resolveLanguage(c, settings));
    return !!template && canUseTemplate(template, c, settings.withheldFields);
  };
  const sample = (c: Contact) => /@example\.(com|net|org)$/i.test(c.email);
  const chosen = contacts
    .filter(suits)
    .sort(
      (a, b) =>
        Number(due.has(b.id)) - Number(due.has(a.id)) ||
        Number(sample(b)) - Number(sample(a)) ||
        Number(!!b.notes.trim()) - Number(!!a.notes.trim()),
    )
    .slice(0, count);
  return chosen.length > 0 ? { family, contacts: chosen } : null;
}

/**
 * Three free example drafts for the review step, marked "Example": the demo
 * writer, even when an API key is set, so the tour never spends anything or
 * sends anything. Uses the template due now (or next), so a tour in December
 * doesn't write spring check-ins. Falls back to any usable template per contact.
 */
export async function writeExampleDrafts(count = 3, today = new Date()): Promise<string[]> {
  const [contacts, templates, settings] = await Promise.all([db.contacts.toArray(), db.templates.toArray(), getSettings()]);
  const ids: string[] = [];
  const picked = pickTourExamples(contacts, templates, settings, today, count);
  if (picked) {
    const drafts = await createPendingDrafts(picked.contacts, picked.family, settings);
    ids.push(...drafts.map((d) => d.id));
  } else {
    const sample = (c: Contact) => /@example\.(com|net|org)$/i.test(c.email);
    const chosen = [...contacts]
      .sort((a, b) => Number(sample(b)) - Number(sample(a)) || Number(!!b.notes.trim()) - Number(!!a.notes.trim()))
      .slice(0, count);
    const families = groupFamilies(templates, settings.uiLanguage);
    for (const contact of chosen) {
      const family = families.find((f) => {
        const template = pickVersion(f, resolveLanguage(contact, settings));
        return template && canUseTemplate(template, contact, settings.withheldFields);
      });
      if (!family) continue;
      const drafts = await createPendingDrafts([contact], family, settings);
      ids.push(...drafts.map((d) => d.id));
    }
  }
  await Promise.all(ids.map((id) => generateDraft(id, { forceDemo: true, demoDelayMs: 250 })));
  return ids;
}

export const isSampleContact = (c: Pick<Contact, 'email'>) => SAMPLE_EMAILS.has(c.email.toLowerCase());

/** What "Start with my own contacts" would clear: the sample contacts, and the tour's other example drafts. */
export function tourLeftovers(contacts: Contact[], drafts: Draft[], exampleIds: string[]) {
  const samples = contacts.filter(isSampleContact);
  const sampleIds = new Set(samples.map((c) => c.id));
  const examples = drafts.filter((d) => exampleIds.includes(d.id) && !sampleIds.has(d.contactId));
  return { samples, examples };
}

/**
 * Clears the sample contacts (with all their drafts) and the tour's example drafts,
 * so Relance is back to an empty start. Made-up data, so it skips Recently deleted
 * (a new user would otherwise meet "Recently deleted (12)"); the returned undo puts
 * back whatever is still missing.
 */
export async function clearTourLeftovers(exampleIds: string[]): Promise<() => Promise<void>> {
  return db.transaction('rw', db.contacts, db.drafts, async () => {
    const [contacts, drafts] = await Promise.all([db.contacts.toArray(), db.drafts.toArray()]);
    const { samples, examples } = tourLeftovers(contacts, drafts, exampleIds);
    const sampleIds = new Set(samples.map((c) => c.id));
    const removedDrafts = [...drafts.filter((d) => sampleIds.has(d.contactId)), ...examples];
    await db.drafts.bulkDelete(removedDrafts.map((d) => d.id));
    await db.contacts.bulkDelete([...sampleIds]);
    return async () => {
      await db.transaction('rw', db.contacts, db.drafts, async () => {
        const haveContacts = new Set((await db.contacts.bulkGet([...sampleIds])).filter(Boolean).map((c) => c!.id));
        await db.contacts.bulkAdd(samples.filter((c) => !haveContacts.has(c.id)));
        const haveDrafts = new Set((await db.drafts.bulkGet(removedDrafts.map((d) => d.id))).filter(Boolean).map((d) => d!.id));
        await db.drafts.bulkAdd(removedDrafts.filter((d) => !haveDrafts.has(d.id)));
      });
    };
  });
}
