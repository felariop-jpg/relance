import type { Contact, Draft, ScheduleRule, Settings, Template } from '../db/schema';
import { canUseTemplate, groupFamilies, pickVersion, type TemplateFamily } from '../db/templates';
import { isWaitingToSend } from '../db/drafts';
import { resolveLanguage } from './language';

const DAY = 86_400_000;

/** Whole days from an ISO date (YYYY-MM-DD) to `today`, in the user's calendar. */
export function daysSince(iso: string, today: Date): number {
  const [y, m, d] = iso.split('-').map(Number);
  return Math.floor(
    (Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()) - Date.UTC(y, m - 1, d)) / DAY,
  );
}

/** YYYY-MM-DD of a local date. */
const isoDay = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** Never email, or paused until a later day: left out of Due now and Coming up. */
export function isOnHold(contact: Partial<Pick<Contact, 'doNotContact' | 'pausedUntil'>>, today: Date): boolean {
  if (contact.doNotContact) return true;
  return Boolean(contact.pausedUntil && contact.pausedUntil > isoDay(today));
}

/** A template's rule applies this month, to this type of contact, after the gap. */
export function isDue(
  contact: Pick<Contact, 'contactType' | 'lastContacted'> & Partial<Pick<Contact, 'doNotContact' | 'pausedUntil'>>,
  rule: ScheduleRule,
  appliesTo: Template['appliesTo'],
  today: Date,
): boolean {
  if (rule.month !== today.getMonth() + 1) return false;
  if (isOnHold(contact, today)) return false;
  if (appliesTo.length > 0 && !appliesTo.includes(contact.contactType)) return false;
  if (!contact.lastContacted) return true;
  return daysSince(contact.lastContacted, today) >= rule.minGapDays;
}

/** Why a contact can't get a second draft from a family: one in Review, or one exported and not yet sent. */
export type OpenDraftState = 'inReview' | 'waitingToSend';

/**
 * Drafts that are still in play block a second one for the same template
 * family: not yet exported, or exported but not yet marked as sent. Skipping
 * or marking as sent frees it.
 */
export function openDraftKeys(drafts: Draft[], templates: Template[]): Map<string, OpenDraftState> {
  const familyOf = new Map(templates.map((t) => [t.id, t.family]));
  const keys = new Map<string, OpenDraftState>();
  for (const d of drafts) {
    if (d.status === 'skipped' || d.sentAt) continue;
    const family = familyOf.get(d.templateId);
    if (!family) continue;
    const key = `${d.contactId}:${family}`;
    // A draft still in Review is the more useful thing to point to.
    if (!d.exportedAt) keys.set(key, 'inReview');
    else if (isWaitingToSend(d) && !keys.has(key)) keys.set(key, 'waitingToSend');
  }
  return keys;
}

export interface DueEntry {
  contact: Contact;
  template: Template;
  daysSince: number | null;
  /** Already has an unsent, unskipped draft from this template family. */
  hasOpenDraft: boolean;
  /** Where that draft is: still in Review, or exported and waiting to be sent. */
  openDraft: OpenDraftState | null;
}

export interface DueGroup {
  family: TemplateFamily;
  rule: ScheduleRule;
  appliesTo: Template['appliesTo'];
  entries: DueEntry[];
}

/** The rule and audience of a family (both language versions normally share them). */
export function familyRule(family: TemplateFamily): { rule: ScheduleRule | null; appliesTo: Template['appliesTo'] } {
  const version = family.versions.en ?? family.versions.fr;
  return { rule: version?.scheduleRule ?? null, appliesTo: version?.appliesTo ?? [] };
}

export function dueGroups(
  contacts: Contact[],
  templates: Template[],
  drafts: Draft[],
  settings: Settings,
  today: Date,
): DueGroup[] {
  const open = openDraftKeys(drafts, templates);
  return groupFamilies(templates, settings.uiLanguage).flatMap((family) => {
    const { rule, appliesTo } = familyRule(family);
    if (!rule) return [];
    const entries = contacts
      .filter((c) => isDue(c, rule, appliesTo, today))
      .flatMap((contact) => {
        const template = pickVersion(family, resolveLanguage(contact, settings));
        if (!template || !canUseTemplate(template, contact, settings.withheldFields)) return [];
        return [
          {
            contact,
            template,
            daysSince: contact.lastContacted ? daysSince(contact.lastContacted, today) : null,
            hasOpenDraft: open.has(`${contact.id}:${family.family}`),
            openDraft: open.get(`${contact.id}:${family.family}`) ?? null,
          },
        ];
      })
      .sort((a, b) => (b.daysSince ?? Infinity) - (a.daysSince ?? Infinity));
    return entries.length > 0 ? [{ family, rule, appliesTo, entries }] : [];
  });
}

export interface Upcoming {
  family: TemplateFamily;
  rule: ScheduleRule;
  appliesTo: Template['appliesTo'];
  month: number;
  count: number;
  /** The contacts counted, so "Write these emails" can start with them. */
  contactIds: string[];
}

/** Would this contact get this family's email in the rule's month (type, gap, required details)? */
function qualifies(contact: Contact, family: TemplateFamily, rule: ScheduleRule, appliesTo: Template['appliesTo'], settings: Settings, when: Date): boolean {
  if (!isDue(contact, rule, appliesTo, when)) return false;
  const template = pickVersion(family, resolveLanguage(contact, settings));
  return !!template && canUseTemplate(template, contact, settings.withheldFields);
}

/**
 * Scheduled templates in the next 12 months (excluding this one), soonest first.
 * Counts use the same checks as Due now, as things stand on the 1st of that month.
 */
export function upcoming(contacts: Contact[], templates: Template[], settings: Settings, today: Date): Upcoming[] {
  const current = today.getMonth() + 1;
  return groupFamilies(templates, settings.uiLanguage)
    .flatMap((family) => {
      const { rule, appliesTo } = familyRule(family);
      if (!rule || rule.month === current) return [];
      const year = today.getFullYear() + (rule.month < current ? 1 : 0);
      const firstOfMonth = new Date(year, rule.month - 1, 1);
      const contactIds = contacts.filter((c) => qualifies(c, family, rule, appliesTo, settings, firstOfMonth)).map((c) => c.id);
      return [{ family, rule, appliesTo, month: rule.month, count: contactIds.length, contactIds }];
    })
    .sort((a, b) => ((a.month - current + 12) % 12) - ((b.month - current + 12) % 12));
}

/** The batch to headline when nobody is due: the soonest one that will include someone, else the soonest. */
export function nextBatch(list: Upcoming[]): Upcoming | undefined {
  return list.find((u) => u.count > 0) ?? list[0];
}

/** Whether any template is scheduled for today's month (to explain an empty Due now). */
export function anyScheduledThisMonth(templates: Template[], settings: Settings, today: Date): boolean {
  const current = today.getMonth() + 1;
  return groupFamilies(templates, settings.uiLanguage).some((f) => familyRule(f).rule?.month === current);
}

/**
 * The "Coming up" list beside a "Next: …" headline: the headline's own batch is
 * left out, so the same template and month aren't shown twice.
 */
export function comingUpWithout(next: Upcoming[], headline: Upcoming | undefined): Upcoming[] {
  if (!headline) return next;
  return next.filter((u) => !(u.family.family === headline.family.family && u.month === headline.month));
}
