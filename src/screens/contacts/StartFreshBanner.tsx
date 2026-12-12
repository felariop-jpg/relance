import { useLiveQuery } from 'dexie-react-hooks';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Banner } from '../../components/Banner';
import { Button } from '../../components/Button';
import { db } from '../../db/db';
import { updateSettings, useSettings } from '../../db/settings';
import { showToast } from '../../lib/toast';
import { clearTourLeftovers, tourLeftovers } from '../../tour/tourState';

/**
 * After the tour, while sample contacts or tour examples remain: "Start with your
 * own contacts?" as a banner on Contacts (it used to pop up over the screen the
 * moment the tour ended). Dismissing it, or keeping the samples, hides it for good.
 */
export function StartFreshBanner() {
  const { t } = useTranslation();
  const settings = useSettings();
  const contacts = useLiveQuery(() => db.contacts.toArray(), []);
  const drafts = useLiveQuery(() => db.drafts.toArray(), []);
  const [busy, setBusy] = useState(false);
  if (!settings.startFreshOffer || !contacts || !drafts) return null;
  const { samples, examples } = tourLeftovers(contacts, drafts, settings.tourExampleIds);
  if (samples.length === 0 && examples.length === 0) return null;
  const hasSamples = samples.length > 0;
  // Hiding the banner keeps track of the examples, so the header's Clear button can still remove them.
  const dismiss = () => void updateSettings({ startFreshOffer: false });

  async function startFresh() {
    setBusy(true);
    try {
      const undo = await clearTourLeftovers(settings.tourExampleIds);
      await updateSettings({ startFreshOffer: false, tourExampleIds: [] });
      showToast({ tone: 'success', message: t('tour.end.cleared'), undo });
    } finally {
      setBusy(false);
    }
  }

  return (
    <Banner
      tone="info"
      title={t(hasSamples ? 'tour.end.title' : 'tour.end.titleExamples')}
      onDismiss={dismiss}
      actions={
        <>
          <Button size="sm" disabled={busy} onClick={() => void startFresh()}>
            {t(hasSamples ? 'tour.end.startFresh' : 'tour.end.removeExamples')}
          </Button>
          <Button size="sm" variant="ghost" disabled={busy} onClick={dismiss}>
            {t('tour.end.keep')}
          </Button>
        </>
      }
    >
      <p>{t(hasSamples ? 'tour.end.body' : 'tour.end.bodyExamples')}</p>
    </Banner>
  );
}
