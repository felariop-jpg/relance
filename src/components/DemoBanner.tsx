import { CONTAINER } from './layout';
import { useTranslation } from 'react-i18next';
import { useSettings } from '../db/settings';
import { href } from '../nav';

/** Always visible while there is no API key, so nobody mistakes examples for AI output. */
export function DemoBanner() {
  const { t } = useTranslation();
  const settings = useSettings();
  if (settings.apiKey.trim()) return null;
  return (
    <div role="status" className="border-b border-stone-200 bg-stone-100 text-stone-800">
      <p className={`${CONTAINER} py-2 text-sm`}>
        <span aria-hidden="true" className="mr-2 inline-block h-1.5 w-1.5 -translate-y-0.5 rounded-full bg-signal" />
        {t('demo.banner')}{' '}
        <a href={href('settings', { section: 'ai' })} className="font-medium text-stone-950 underline decoration-stone-400 underline-offset-4 hover:decoration-stone-950">
          {t('demo.goSettings')}
        </a>
      </p>
    </div>
  );
}
