import { SETTINGS_ID, type Settings, type UiLang } from './schema';
import { browserLanguage } from '../lib/language';

export function defaultSettings(uiLanguage: UiLang = browserLanguage()): Settings {
  return {
    id: SETTINGS_ID,
    apiKey: '',
    signature: '',
    calendlyLink: '',
    senderName: '',
    uiLanguage,
    defaultLanguage: 'en',
    countryLanguageOverrides: {},
    withheldFields: [],
    senderGender: 'unspecified',
    voiceSamples: [],
    costTotalEur: 0,
    costSince: new Date().toISOString(),
    lastBackupAt: null,
    backupReminderSnoozedUntil: null,
    templatesSeeded: false,
    useCase: 'business',
    typeLabels: {},
    packsSeeded: ['business'],
    firstRunDone: false,
    tourState: 'none',
    lastImportAt: null,
    contactColumns: [],
    startFreshOffer: false,
    tourExampleIds: [],
    theme: 'dark',
  };
}
