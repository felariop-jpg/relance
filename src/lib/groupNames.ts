import type { TFunction } from 'i18next';
import { GROUP_NAMES_FOR_AI } from '../db/packs';
import type { ContactType, Settings } from '../db/schema';

type GroupSettings = Pick<Settings, 'useCase' | 'typeLabels'>;

/**
 * The name a contact group shows everywhere: the person's own name for it if
 * they gave one, else the name their use gives it ("Volunteer"), else the
 * original ("Client"). `plural` is for sentences ("sent to volunteers").
 */
export function groupName(t: TFunction, settings: GroupSettings, type: ContactType, plural = false): string {
  const own = settings.typeLabels?.[type]?.trim();
  if (own) return plural ? (t('groups.ownPlural', { name: own }) as string) : own;
  const use = settings.useCase ?? 'business';
  if (use === 'business') return t(plural ? `contactTypesPlural.${type}` : `contactTypes.${type}`) as string;
  return t(`useCases.${use}.${plural ? 'plural' : 'single'}.${type}`) as string;
}

/** For the AI: the relationship in plain English, or the person's own name for the group. */
export function groupForAi(settings: GroupSettings, type: ContactType): string {
  const own = settings.typeLabels?.[type]?.trim();
  if (own) return own;
  return GROUP_NAMES_FOR_AI[settings.useCase ?? 'business'][type];
}
