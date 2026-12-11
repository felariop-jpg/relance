import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Banner } from '../../components/Banner';
import { ArrowUpRight, LogoMark } from '../../components/icons';
import { LANGUAGE_ENDONYMS, UI_LANGUAGES } from '../../db/schema';
import { updateSettings, useSettings } from '../../db/settings';
import { loadSampleContacts } from '../../lib/sample';
import { USE_CASES } from '../../db/packs';
import { chooseUseCase } from '../../db/templates';
import { href } from '../../nav';
import { rememberExamples, writeExampleDrafts } from '../../tour/tourState';
import { artUrl, SAMPLE } from '../../site/mock';
import { ImportDialog } from '../contacts/ImportDialog';

/**
 * The welcome: one screen, two ways in. "Show me" loads the sample contacts,
 * writes three example drafts (never the AI, never a cost) and opens Review,
 * so the first thing a new visitor sees is a finished personal draft.
 * "Use my own contacts" opens the import, then the guided tour as before.
 */
export function FirstRun() {
  const { t } = useTranslation();
  const settings = useSettings();
  const [importing, setImporting] = useState(false);
  const [writing, setWriting] = useState(false);
  const [sampleError, setSampleError] = useState(false);

  const finish = (route: 'contacts' | 'review', tour: boolean) => {
    void updateSettings({ firstRunDone: true, ...(tour ? { tourState: 'queued' as const } : {}) });
    window.location.hash = href(route);
  };

  async function showMe() {
    setSampleError(false);
    setWriting(true);
    try {
      await loadSampleContacts();
      rememberExamples(await writeExampleDrafts(3));
      // Contacts later offers to clear the made-up people and their drafts.
      await updateSettings({ startFreshOffer: true });
      finish('review', false);
    } catch {
      setSampleError(true);
      setWriting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-40 overflow-y-auto bg-stone-50" role="dialog" aria-modal="true" aria-labelledby="firstrun-title">
      <div className="mx-auto flex min-h-full max-w-screen-2xl flex-col px-6 py-8 sm:px-14 sm:py-10">
        <div className="flex items-center justify-between gap-3">
          <a href={href('home')} className="flex items-center gap-2.5 text-stone-950">
            <LogoMark />
            <span className="font-display text-xl font-medium">{t('app.name')}</span>
          </a>
          <div className="flex gap-0.5 bg-stone-100 p-0.5 text-sm">
            {UI_LANGUAGES.map((lang) => (
              <button
                key={lang}
                type="button"
                lang={lang}
                aria-pressed={settings.uiLanguage === lang}
                onClick={() => void updateSettings({ uiLanguage: lang })}
                className="px-4 py-1.5 text-stone-600 aria-pressed:bg-stone-50 aria-pressed:text-stone-950 aria-pressed:shadow-[0_0_0_1px_var(--color-stone-300)]"
              >
                {LANGUAGE_ENDONYMS[lang]}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-1 items-center gap-16 py-10">
          <div className="seq w-full max-w-xl">
            <span className="inline-flex rounded-full bg-stone-100 px-2.5 py-1 text-xs font-medium text-stone-800">{t('firstRun.badge')}</span>
            <h1 id="firstrun-title" className="mt-6 font-display text-4xl leading-none font-medium tracking-tight text-stone-950 sm:text-6xl">
              {t('firstRun.title')}
            </h1>
            <p className="mt-5 text-lg leading-relaxed text-stone-600">{t('firstRun.lead')}</p>

            <fieldset className="mt-8">
              <legend className="text-sm font-medium text-stone-900">{t('useCases.question')}</legend>
              <div className="mt-3 flex flex-wrap gap-2">
                {USE_CASES.map((u) => (
                  <button
                    key={u}
                    type="button"
                    aria-pressed={settings.useCase === u}
                    disabled={writing}
                    onClick={() => void chooseUseCase(u, { fresh: true })}
                    className="press rounded-full border border-stone-300 bg-white px-3.5 py-1.5 text-sm text-stone-700 hover:border-stone-500 hover:text-stone-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-600 aria-pressed:border-stone-900 aria-pressed:bg-stone-900 aria-pressed:text-white"
                  >
                    {t(`useCases.${u}.name`)}
                  </button>
                ))}
              </div>
              <p className="mt-2 text-sm text-stone-600">{t(`useCases.${settings.useCase ?? 'business'}.hint`)}</p>
            </fieldset>

            {sampleError && (
              <div className="mt-5">
                <Banner tone="error">{t('contacts.sampleError')}</Banner>
              </div>
            )}

            <div className="mt-8 flex flex-col gap-3">
              <button
                type="button"
                onClick={() => void showMe()}
                disabled={writing}
                className="press flex items-center gap-4 bg-accent-700 px-6 py-5 text-left text-white hover:bg-accent-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-600 disabled:cursor-wait"
              >
                <span className="flex-1">
                  <span className="block font-display text-xl font-medium">{writing ? t('firstRun.writing') : t('firstRun.sample')}</span>
                  <span className="mt-1.5 block font-mono text-xs opacity-70">{t('firstRun.sampleHint')}</span>
                </span>
                <ArrowUpRight className="nudge shrink-0" />
              </button>
              <button
                type="button"
                onClick={() => setImporting(true)}
                disabled={writing}
                className="press flex items-center gap-4 border border-stone-300 bg-white px-6 py-5 text-left text-stone-900 hover:border-stone-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-600"
              >
                <span className="flex-1">
                  <span className="block font-display text-xl font-medium">{t('firstRun.own')}</span>
                  <span className="mt-1.5 block font-mono text-xs text-stone-600">{t('firstRun.ownHint')}</span>
                </span>
                <ArrowUpRight className="nudge shrink-0" />
              </button>
            </div>

            <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-2 font-mono text-xs text-stone-600">
              {(['fact1', 'fact2', 'fact3'] as const).map((k) => (
                <span key={k} className="inline-flex items-center gap-2">
                  <span aria-hidden="true" className="h-1.5 w-1.5 bg-stone-900" />
                  {t(`firstRun.${k}`)}
                </span>
              ))}
            </div>
            <button
              type="button"
              onClick={() => finish('contacts', false)}
              className="mt-7 text-sm text-stone-600 underline decoration-stone-400 underline-offset-4 hover:text-stone-900"
            >
              {t('firstRun.empty')}
            </button>
          </div>

          <Preview />
        </div>
      </div>
      {importing && (
        <ImportDialog
          onClose={() => {
            setImporting(false);
            finish('contacts', true);
          }}
        />
      )}
    </div>
  );
}

/** What "Show me" leads to: a finished draft over the hero art. Decorative. */
function Preview() {
  const { t } = useTranslation();
  return (
    <div aria-hidden="true" className="rise relative hidden h-[640px] min-w-0 flex-1 overflow-hidden rounded-xl bg-[#000] shadow-[0_0_0_1px_var(--color-stone-200)] lg:block">
      <div className="settle absolute inset-0 bg-cover bg-[position:70%_30%]" style={{ backgroundImage: `url(${artUrl('cta.jpg')})` }} />
      <div className="absolute inset-0 bg-gradient-to-t from-[#000]/85 to-[#000]/20" />
      <span className="absolute top-6 left-7 inline-flex rounded-full bg-[#1f1f1f] px-2.5 py-1 text-xs font-medium text-[#ededed]">
        {t('firstRun.previewLabel')}
      </span>
      <div className="absolute right-7 bottom-7 left-7 overflow-hidden rounded-xl bg-[#0a0a0a] text-[#ededed] shadow-[0_0_0_1px_rgba(255,255,255,0.145)]">
        <div className="flex items-center justify-between border-b border-[#fff]/10 px-5 py-4">
          <div>
            <p className="font-medium text-[#fff]">{SAMPLE.name}</p>
            <p className="mt-0.5 font-mono text-xs text-[#999]">{t('firstRun.previewCompany')}</p>
          </div>
          <span className="rounded-full bg-[#1f1f1f] px-2.5 py-0.5 font-mono text-[11px] text-[#999]">{SAMPLE.lang}</span>
        </div>
        <div className="px-5 pt-4">
          <p className="font-display text-xl font-medium text-[#fff]">{t('firstRun.previewSubject')}</p>
          <p className="mt-2.5 text-[15px] leading-6">
            {t('firstRun.previewBefore')}
            <span className="ink px-0.5">{t('firstRun.previewNote')}</span>
            {t('firstRun.previewAfter')}
            <span className="caret ml-0.5 inline-block h-4 w-0.5 translate-y-0.5 bg-[#ff6b45]" />
          </p>
        </div>
        <div className="mx-5 mt-4 flex items-center justify-between border-t border-[#fff]/10 py-3 font-mono text-xs text-[#999]">
          <span>
            {t('firstRun.previewUsed')} · “{t('firstRun.previewNote')}”
          </span>
          <span className="inline-flex items-center gap-1.5 text-[#ededed]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#62c073]" />
            ✓
          </span>
        </div>
        <div className="flex gap-2 px-5 pb-5">
          <span className="bg-[#fff] px-3.5 py-2 text-sm text-[#121212]">{t('firstRun.previewApprove')}</span>
          <span className="px-3.5 py-2 text-sm shadow-[0_0_0_1px_rgba(255,255,255,0.145)]">{t('firstRun.previewRewrite')}</span>
        </div>
      </div>
    </div>
  );
}
