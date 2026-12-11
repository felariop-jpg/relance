import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { href } from '../nav';
import { artUrl, DRAFT_ROWS, DUE_ROWS, TEMPLATE_IDS, TOOLS } from './mock';
import { Bullets, ButtonLink, CARD, Chip, FreeLine, GREEN, ORANGE, ROW, SectionTitle, SiteHeader, Window, WRAP } from './parts';

const STATUS_DOT = { new: ORANGE, approved: GREEN, exported: '#999', notPersonal: '#fff' } as const;

export function Home() {
  const { t } = useTranslation();
  return (
    <>
      {/* Hero: one screen, the ASCII letter settling behind the headline. */}
      <div className="relative h-svh max-h-[1000px] min-h-[640px] overflow-hidden">
        <div
          aria-hidden="true"
          className="settle absolute inset-0 bg-cover bg-[position:62%_12%]"
          style={{ backgroundImage: `url(${artUrl('hero.jpg')})` }}
        />
        <div className="absolute inset-0 bg-[linear-gradient(to_top,rgba(0,0,0,0.76)_0%,rgba(0,0,0,0)_93.785%)]" />
        <SiteHeader overlay />
        <div className="seq absolute inset-x-6 bottom-[120px] z-[2] sm:inset-x-14">
          <h1 className="max-w-[752px] font-display text-[32px] leading-none font-medium tracking-[-1px] text-[#fff] sm:text-[clamp(32px,5vw,60px)]">
            {t('site.home.line1')}
            <br />
            {t('site.home.line2')}
          </h1>
          <p className="mt-3.5 font-display text-base text-[#e7e7e7]">{t('site.home.sub')}</p>
          <div className="mt-9 flex flex-wrap items-center gap-5">
            <ButtonLink to={href('overview')} big>
              {t('site.home.cta')}
            </ButtonLink>
            <FreeLine />
          </div>
        </div>
      </div>

      <DueSection />
      <StepsSection />
      <BentoSection />
      <SheetSection />
      <Metrics
        cells={[
          ['0', t('site.home.metrics.m1u'), t('site.home.metrics.m1')],
          ['0', t('site.home.metrics.m2u'), t('site.home.metrics.m2')],
          ['2', t('site.home.metrics.m3u'), t('site.home.metrics.m3')],
          ['<1', t('site.home.metrics.m4u'), t('site.home.metrics.m4')],
        ]}
      />

      {/* Closing: the same art, settling as it scrolls in. */}
      <div className="relative h-[640px] overflow-hidden">
        <div
          aria-hidden="true"
          className="settle-on-scroll absolute inset-0 bg-cover bg-center"
          style={{ backgroundImage: `url(${artUrl('cta.jpg')})` }}
        />
        <div className="absolute inset-0 bg-[linear-gradient(to_top,rgba(0,0,0,0.76)_0%,rgba(0,0,0,0)_93.785%)]" />
        <div className="reveal absolute inset-x-6 bottom-[110px] sm:inset-x-14">
          <h2 className="max-w-[700px] font-display text-[32px] leading-none font-medium tracking-[-1px] text-[#fff] sm:text-[60px]">
            {t('site.home.final.title')}
          </h2>
          <p className="mt-3.5 font-display text-base text-[#e7e7e7]">{t('site.home.final.sub')}</p>
          <div className="mt-9 flex flex-wrap items-center gap-5">
            <ButtonLink to={href('overview')} big>
              {t('site.home.cta')}
            </ButtonLink>
            <FreeLine />
          </div>
        </div>
      </div>
    </>
  );
}

function DueSection() {
  const { t } = useTranslation();
  const max = 420;
  return (
    <section className="py-30">
      <div className={`${WRAP} reveal flex flex-col items-center`}>
        <Chip dot={GREEN}>{t('site.home.due.chip')}</Chip>
        <div className="mt-6 max-w-[1000px]">
          <SectionTitle center>{t('site.home.due.title')}</SectionTitle>
        </div>
        <p className="mt-5 max-w-[640px] text-center text-lg leading-[27px] text-[#999]">{t('site.home.due.sub')}</p>
        <div className="mt-16 w-full">
          <Window
            title={t('site.home.due.window')}
            right={
              <>
                <Chip mono>{t('site.home.due.month')}</Chip>
                <Chip mono>{t('site.home.due.count')}</Chip>
              </>
            }
          >
            <div className="flex">
              <ul className="hidden w-60 shrink-0 border-r border-[#fff]/10 font-mono text-[13px] md:block">
                {TEMPLATE_IDS.map((id) => (
                  <li
                    key={id}
                    className={`flex items-center gap-2.5 border-b border-[#fff]/[0.07] px-4 py-3.5 ${id === 'summer' ? 'bg-[#1a1a1a] text-[#fff]' : 'text-[#ededed]'}`}
                  >
                    <span
                      aria-hidden="true"
                      className="h-1.5 w-1.5 rounded-full"
                      style={{ background: id === 'summer' ? ORANGE : id === 'event' ? '#666' : GREEN }}
                    />
                    <span className="flex-1 truncate">{t(`site.home.due.t.${id}`)}</span>
                    <span className="text-[11px] text-[#999]">{t(`site.home.due.m.${id}`)}</span>
                  </li>
                ))}
              </ul>
              <div className="min-w-0 flex-1 overflow-x-auto px-6 pt-5 pb-6">
                <table className="w-full min-w-[540px] border-collapse font-mono text-[13px]">
                  <thead>
                    <tr className="font-display text-xs text-[#999]">
                      <th className="w-52 pb-3.5 text-left font-normal uppercase">{t('site.home.due.contact')}</th>
                      <th className="pb-3.5 text-left font-normal uppercase">{t('site.home.due.since')}</th>
                      <th className="w-16 pb-3.5 text-center font-normal uppercase">{t('site.home.due.lang')}</th>
                      <th className="w-20 pb-3.5 text-right font-normal uppercase">{t('site.home.due.days')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {DUE_ROWS.map((row) => (
                      <tr key={row.handle} className={`h-9 border-t border-[#fff]/[0.08] ${row.focus ? 'bg-[#ff6b45]/[0.07]' : ''}`}>
                        <td className="text-[#fff]">{row.handle}</td>
                        <td className="pr-6">
                          <div className="relative h-1.5">
                            {row.days === null ? (
                              <span className="absolute inset-y-0 left-0 border-l border-dashed border-[#555]" />
                            ) : (
                              <span
                                className="grow-r absolute inset-y-0 right-[8%] rounded-sm"
                                style={{ width: `${Math.round((row.days / max) * 92)}%`, background: row.focus ? ORANGE : 'rgba(255,255,255,0.18)' }}
                              />
                            )}
                          </div>
                        </td>
                        <td className="text-center text-[#999]">{row.lang}</td>
                        <td className={`text-right ${row.days === null ? 'text-[#999]' : row.focus ? 'text-[#fff]' : 'text-[#ededed]'}`}>
                          {row.days === null ? t('site.home.due.never') : t('site.home.due.daysValue', { n: row.days })}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </Window>
        </div>
      </div>
    </section>
  );
}

type Step = 'due' | 'draft' | 'review';

function StepsSection() {
  const { t } = useTranslation();
  const [step, setStep] = useState<Step>('draft');
  const steps: Step[] = ['due', 'draft', 'review'];
  return (
    <section className="py-30">
      <div className={`${WRAP} reveal flex flex-col items-center`}>
        <SectionTitle center>{t('site.home.steps.title')}</SectionTitle>
        <p className="mt-5 max-w-[620px] text-center text-lg leading-[27px] text-[#999]">{t('site.home.steps.sub')}</p>
        <div role="group" aria-label={t('site.home.steps.tabs')} className="mt-10 flex gap-0.5 rounded bg-[#1f1f1f] p-[3px] font-display text-[15px]">
          {steps.map((s) => (
            <button
              key={s}
              type="button"
              aria-pressed={step === s}
              onClick={() => setStep(s)}
              className="rounded-[3px] px-6 py-2 text-[#999] transition-colors hover:text-[#fff] aria-pressed:bg-[#000] aria-pressed:text-[#fff] aria-pressed:shadow-[0_0_0_1px_rgba(255,255,255,0.145)]"
            >
              {t(`site.home.steps.${s}.tab`)}
            </button>
          ))}
        </div>
        <div className={`${CARD} mt-12 flex w-full flex-wrap overflow-hidden`}>
          <div key={step} className="seq flex min-w-0 flex-[1_1_340px] flex-col justify-center border-[#fff]/10 p-12 md:border-r">
            <h3 className="text-xl leading-[30px] font-medium text-[#fff]">{t(`site.home.steps.${step}.title`)}</h3>
            <p className="mt-2.5 text-sm leading-[21px] text-[#999]">{t(`site.home.steps.${step}.text`)}</p>
            <Bullets items={[t(`site.home.steps.${step}.b1`), t(`site.home.steps.${step}.b2`), t(`site.home.steps.${step}.b3`)]} />
          </div>
          <div className="min-w-0 flex-[2_1_520px] overflow-x-auto p-6">
            {step === 'draft' && <DraftTable />}
            {step === 'due' && <DueRule />}
            {step === 'review' && <ExportOptions />}
          </div>
        </div>
      </div>
    </section>
  );
}

function DraftTable() {
  const { t } = useTranslation();
  return (
    <table className="w-full min-w-[520px] border-collapse font-mono text-[13px]">
      <thead>
        <tr className="border-b border-[#fff]/10 text-xs text-[#999]">
          <th className="w-36 py-2.5 pb-4 text-left font-normal uppercase">{t('site.home.steps.col.contact')}</th>
          <th className="py-2.5 pb-4 text-left font-normal uppercase">{t('site.home.steps.col.notes')}</th>
          <th className="w-14 py-2.5 pb-4 text-left font-normal uppercase">{t('site.home.steps.col.lang')}</th>
          <th className="w-32 py-2.5 pb-4 text-right font-normal uppercase">{t('site.home.steps.col.status')}</th>
        </tr>
      </thead>
      <tbody>
        {DRAFT_ROWS.map((row) => (
          <tr key={row.handle} className="h-[54px] border-b border-[#fff]/[0.08] transition-colors hover:bg-[#fff]/[0.035]">
            <td className="text-[#999]">{row.handle}</td>
            <td className={row.note ? 'text-[#fff]' : 'text-[#666]'}>{row.note ? t(`site.home.steps.${row.note}`) : t('site.home.steps.noNotes')}</td>
            <td className="text-[#999]">{row.lang}</td>
            <td className="text-right">
              <Chip mono dot={STATUS_DOT[row.status]}>
                {t(`site.home.steps.s.${row.status}`)}
              </Chip>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function DueRule() {
  const { t } = useTranslation();
  return (
    <div className="font-mono text-[13px]">
      <p className="border-b border-[#fff]/10 py-2.5 pb-4 text-xs text-[#999]">{t('site.home.steps.rule')}</p>
      {DUE_ROWS.slice(0, 6).map((row) => (
        <div key={row.handle} className={`${ROW} h-[54px] gap-4`}>
          <span className="w-40 text-[#fff]">{row.handle}</span>
          <span className="flex-1 text-[#999]">{row.lang}</span>
          <span className="text-[#ededed]">{row.days === null ? t('site.home.due.never') : t('site.home.due.daysValue', { n: row.days })}</span>
        </div>
      ))}
    </div>
  );
}

function ExportOptions() {
  const { t } = useTranslation();
  const option = (title: string, hint: string, on: boolean) => (
    <div className={`flex items-start gap-3.5 p-4 ${on ? 'bg-[#161616] shadow-[0_0_0_1px_rgba(255,255,255,0.2)]' : 'shadow-[0_0_0_1px_rgba(255,255,255,0.08)]'}`}>
      <span aria-hidden="true" className={`mt-1 flex h-3.5 w-3.5 shrink-0 items-center justify-center ${on ? 'shadow-[inset_0_0_0_1px_#fff]' : 'shadow-[inset_0_0_0_1px_#555]'}`}>
        {on && <span className="h-1.5 w-1.5 bg-[#fff]" />}
      </span>
      <div>
        <p className="text-[15px] text-[#fff]">{title}</p>
        <p className="mt-1 font-mono text-xs text-[#999]">{hint}</p>
      </div>
    </div>
  );
  return (
    <div className="flex flex-col gap-2.5 p-2">
      {option(t('site.home.steps.export1'), t('site.home.steps.export1Hint'), true)}
      {option(t('site.home.steps.export2'), t('site.how.s4.brevoHint'), false)}
      <div className="mt-3 flex justify-end">
        <span className="bg-[#fff] px-4 py-2.5 font-display text-[15px] text-[#121212]">{t('site.home.steps.export3')}</span>
      </div>
    </div>
  );
}

function BentoSection() {
  const { t } = useTranslation();
  const inner = 'rounded-lg bg-[#161616] shadow-[0_0_0_1px_rgba(255,255,255,0.08)] font-mono text-xs';
  const quotes: [string, boolean][] = [
    [t('site.home.steps.n1'), true],
    [t('site.home.steps.n2'), true],
    [t('site.home.steps.n3'), true],
    [t('site.home.bento.c1.q4'), false],
  ];
  const bars: [string, string, number, string][] = [
    [t('site.home.bento.c2.en'), '7', 100, ORANGE],
    [t('site.home.bento.c2.fr'), '5', 71, '#999'],
    [t('site.home.bento.c2.auto'), '8', 100, '#999'],
    [t('site.home.bento.c2.mixed'), '0', 0, '#999'],
  ];
  const card = (title: string, text: string, visual: ReactNode) => (
    <div className={`${CARD} min-w-0 flex-[1_1_320px] p-6 pb-10`}>
      {visual}
      <h3 className="mt-7 text-lg font-medium text-[#fff]">{title}</h3>
      <p className="mt-2.5 text-[15px] leading-[21px] text-[#999]">{text}</p>
    </div>
  );
  return (
    <section className="py-30">
      <div className={`${WRAP} reveal`}>
        <div className="mx-auto max-w-[820px]">
          <SectionTitle center>{t('site.home.bento.title')}</SectionTitle>
        </div>
        <div className="mt-16 flex flex-wrap gap-[22px]">
          {card(
            t('site.home.bento.c1.title'),
            t('site.home.bento.c1.text'),
            <div className={`${inner} px-4 py-3`}>
              {quotes.map(([q, found], i) => (
                <div key={q} className={`flex h-[30px] items-center justify-between ${i < 3 ? 'border-b border-[#fff]/[0.06]' : ''}`}>
                  <span className="text-[#999]">“{q}”</span>
                  <span className="inline-flex items-center gap-1.5 text-[11px]">
                    <span aria-hidden="true" className="h-[5px] w-[5px] rounded-full" style={{ background: found ? GREEN : '#fff' }} />
                    {found ? t('site.home.bento.found') : t('site.home.bento.notInNotes')}
                  </span>
                </div>
              ))}
            </div>,
          )}
          {card(
            t('site.home.bento.c2.title'),
            t('site.home.bento.c2.text'),
            <div className={`${inner} flex flex-col gap-3 px-4 py-3.5`}>
              {bars.map(([label, n, w, color]) => (
                <div key={label}>
                  <div className="flex justify-between text-[#999]">
                    <span>{label}</span>
                    <span>{n}</span>
                  </div>
                  <div className="mt-1.5 h-1 bg-[#2a2a2a]">
                    <div className="grow h-full" style={{ width: `${w}%`, background: color }} />
                  </div>
                </div>
              ))}
            </div>,
          )}
          {card(
            t('site.home.bento.c3.title'),
            t('site.home.bento.c3.text'),
            <div className={`${inner} px-4 py-3.5 leading-[21px]`}>
              <div className="mb-2.5 flex items-center gap-2.5 text-[#999]">
                {'v1'} <span aria-hidden="true">→</span> <span className="rounded-full bg-[#000] px-2 text-[#fff]">{'v2'}</span>
              </div>
              <div className="text-[#999]">{t('site.home.bento.c3.hello')}</div>
              <div className="border-l-2 border-[#555] pl-2 text-[#888]">{t('site.home.bento.c3.old')}</div>
              <div className="border-l-2 border-[#62c073] bg-[#62c073]/[0.08] pl-2 text-[#62c073]">{t('site.home.bento.c3.new1')}</div>
              <div className="border-l-2 border-[#62c073] bg-[#62c073]/[0.08] pl-2 text-[#62c073]">{t('site.home.bento.c3.new2')}</div>
              <div className="border-l-2 border-[#ff6b45] bg-[#ff6b45]/[0.08] pl-2 text-[#ff6b45]">{t('site.home.bento.c3.instruction')}</div>
            </div>,
          )}
        </div>
      </div>
    </section>
  );
}

function SheetSection() {
  const { t } = useTranslation();
  const [tab, setTab] = useState<'csv' | 'ai'>('csv');
  const struck = 'text-[#555] line-through';
  return (
    <section className="py-30">
      <div className={`${WRAP} reveal flex flex-col items-center`}>
        <div className="max-w-[1000px]">
          <SectionTitle center>{t('site.home.sheet.title')}</SectionTitle>
        </div>
        <div className={`${CARD} mt-14 w-full max-w-[800px] overflow-hidden`}>
          <div className="flex border-b border-[#fff]/10 px-4 py-2">
            <div role="group" className="flex gap-0.5 rounded bg-[#1f1f1f] p-0.5 font-display text-[13px]">
              {(['csv', 'ai'] as const).map((k) => (
                <button
                  key={k}
                  type="button"
                  aria-pressed={tab === k}
                  onClick={() => setTab(k)}
                  className="rounded-[3px] px-3.5 py-1.5 text-[#999] aria-pressed:bg-[#000] aria-pressed:text-[#fff]"
                >
                  {k === 'csv' ? t('site.home.sheet.tab1') : t('site.home.sheet.tab2')}
                </button>
              ))}
            </div>
          </div>
          <div className="overflow-x-auto py-7 font-mono text-[13.5px] leading-5 whitespace-pre">
            {tab === 'csv' ? (
              <>
                <div className="px-8 text-[#999]">{t('site.home.sheet.header')}</div>
                <div className="px-8">&nbsp;</div>
                <div className="px-8 text-[#fff]">
                  {'Sofia,'}
                  <span className={struck}>{'Almeida'}</span>
                  {','}
                  <span className={struck}>{'sofia@…'}</span>
                  {',Maré Studio,PT,'}
                  {t('site.home.sheet.note1')}
                </div>
                <div className="px-8 text-[#fff]">
                  {'Lukas,'}
                  <span className={struck}>{'Steiner'}</span>
                  {','}
                  <span className={struck}>{'lukas@…'}</span>
                  {',Alpenlicht,CH,'}
                  {t('site.home.sheet.note2')}
                </div>
              </>
            ) : (
              <>
                <div className="px-8">
                  <span className="text-[#999]">{'firstName   '}</span>
                  {'“Sofia”'}
                </div>
                <div className="px-8">
                  <span className="text-[#999]">{'company     '}</span>
                  {'“Maré Studio”'}
                </div>
                <div className="px-8">
                  <span className="text-[#999]">{'country     '}</span>
                  {'“PT”'}
                </div>
                <div className="px-8">
                  <span className="text-[#999]">{'notes       '}</span>
                  {t('site.privacy.payload.notes')}
                </div>
              </>
            )}
            <div className="px-8">&nbsp;</div>
            <div className="border-l-2 border-[#ff6b45] bg-[#ff6b45]/[0.06] px-[30px] text-[#ededed]">{t('site.home.sheet.comment')}</div>
          </div>
        </div>
        <div className="mt-8 flex max-w-[820px] flex-wrap justify-center gap-2 font-display text-[13px] text-[#999]">
          {TOOLS.map((tool) => (
            <span key={tool} className="rounded-full bg-[#1f1f1f] px-3 py-1.5">
              {tool}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}

export function Metrics({ cells }: { cells: [string, string, string][] }) {
  return (
    <section className="py-30">
      <div className={`${WRAP} reveal`}>
        <div className={`${CARD} flex flex-wrap overflow-hidden`}>
          {cells.map(([n, unit, label], i) => (
            <div key={label} className={`flex-[1_1_240px] p-12 ${i < cells.length - 1 ? 'shadow-[1px_0_0_rgba(255,255,255,0.1)]' : ''}`}>
              <p className="text-[56px] leading-none tracking-[-3.36px] text-[#ededed]">
                {n}
                <span className="ml-1.5 font-mono text-lg tracking-normal text-[#999]">{unit}</span>
              </p>
              <p className="mt-3.5 text-sm leading-[21px] text-[#999]">{label}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

