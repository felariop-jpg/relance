import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import type { ContactType } from '../db/schema';
import { useSettings } from '../db/settings';
import { groupName } from './groupNames';

export { groupForAi, groupName } from './groupNames';

/** The current names of the contact groups, for screens. */
export function useGroupName(): (type: ContactType, plural?: boolean) => string {
  const { t } = useTranslation();
  const settings = useSettings();
  return useCallback((type, plural = false) => groupName(t, settings, type, plural), [t, settings]);
}
