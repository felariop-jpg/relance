import { useEffect, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { href, routeParams, useHash } from '../nav';
import { Metrics } from './Home';
import { artUrl, LINKEDIN_URL } from './mock';
import { Bullets, ButtonLink, CARD, Chip, FinalCta, GREEN, LIFT, ORANGE, PageHero, pageKeys, ROW, SectionTitle, Window, WRAP } from './parts';
import { FilmSection } from './Promo';

const MUTED = 'text-[17px] leading-[26px] text-[#999]';

/** One step on How it works: text on one side, a picture of the app on the other. */
function Step({ n, title, text, bullets, flip, children }: { n: string; title: string; text: string; bullets: string[]; flip?: boolean; children: ReactNode }) {
  const copy = (
    <div className="min-w-0 max-w-[460px] flex-[1_1_360px]">
      <p className="font-mono text-[13px] text-[#ff6b45]">{n}</p>
      <div className="mt-4">
        <SectionTitle size="md">{title}</SectionTitle>
      </div>
      <p className={`mt-4 ${MUTED}`}>{text}</p>
      <Bullets items={bullets} />
    </div>
  );
  const visual = <div className="min-w-0 flex-[1.4_1_520px]">{children}</div>;
  return (
    <section className="border-t border-[#fff]/[0.08] py-24">
      <div className={`${WRAP} reveal flex flex-wrap items-center gap-16`}>
        {flip ? visual : copy}
        {flip ? copy : visual}
      </div>
    </section>
  );
}

const HEAD = 'border-b border-[#fff]/10 pb-3 font-display text-xs font-normal text-[#999] uppercase';

export function HowItWorks() {
  const { t } = useTranslation();
  const k = pageKeys(t, 'site.how');
  const maps: [string, string, boolean][] = [
    ['Prénom', k('s1.f.first'), true],
    ['Nom', k('s1.f.last'), true],
    ['Société', k('s1.f.company'), true],
    ['Pays', k('s1.f.country'), true],
    ['Notes', k('s1.f.notes'), true],
    ['Dernier contact', k('s1.f.last_contact'), true],
    ['Statut', k('s1.f.type'), false],
  ];
  const schedules: [string, string, string, string, string, boolean][] = [
    [t('site.home.due.t.spring'), t('site.home.due.m.spring'), k('s2.w.clients'), '90', '7', false],
    [t('site.home.due.t.summer'), t('site.home.due.m.summer'), k('s2.w.clientsProspects'), '60', '10', false],
    [t('site.home.due.t.holiday'), t('site.home.due.m.holiday'), k('s2.w.everyone'), '0', '12', false],
    [t('site.home.due.t.reengage'), t('site.home.due.m.reengage'), k('s2.w.prospects'), '180', '3', true],
    [t('site.home.due.t.event'), t('site.home.due.m.event'), k('s2.w.leadsProspects'), '', '', false],
  ];
  return (
    <>
      <PageHeroFrom page="how" />
      <FilmSection />
      <Step n="01" title={k('s1.title')} text={k('s1.text')} bullets={[k('s1.b1'), k('s1.b2'), k('s1.b3')]}>
        <Window
          title={k('s1.window')}
          right={
            <>
              <Chip mono>{k('s1.cols')}</Chip>
              <Chip mono>{k('s1.rows')}</Chip>
            </>
          }
        >
          <table className="mx-6 my-5 w-[calc(100%-3rem)] border-collapse font-mono text-[13px]">
            <thead>
              <tr>
                <th className={`${HEAD} text-left`}>{k('s1.yours')}</th>
                <th className={HEAD} />
                <th className={`${HEAD} text-left`}>{k('s1.field')}</th>
                <th className={`${HEAD} text-right`}>{k('s1.status')}</th>
              </tr>
            </thead>
            <tbody className="stagger">
              {maps.map(([col, field, found]) => (
                <tr key={col} className="h-11 border-b border-[#fff]/[0.08]">
                  <td className="text-[#fff]">{col}</td>
                  <td aria-hidden="true" className="w-10 text-[#555]">
                    {'→'}
                  </td>
                  <td>{field}</td>
                  <td className="text-right">
                    <Chip mono dot={found ? GREEN : ORANGE}>
                      {found ? t('site.home.bento.found') : k('s1.choose')}
                    </Chip>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Window>
      </Step>
      <Step n="02" flip title={k('s2.title')} text={k('s2.text')} bullets={[k('s2.b1'), k('s2.b2'), k('s2.b3')]}>
        <Window title={k('s2.window')} right={<Chip mono dot={ORANGE}>{k('s2.next')}</Chip>}>
          <div className="overflow-x-auto px-6 py-5">
            <table className="w-full min-w-[460px] border-collapse font-mono text-[13px]">
              <thead>
                <tr>
                  <th className={`${HEAD} text-left`}>{k('s2.template')}</th>
                  <th className={`${HEAD} text-left`}>{k('s2.month')}</th>
                  <th className={`${HEAD} text-left`}>{k('s2.who')}</th>
                  <th className={`${HEAD} text-left`}>{k('s2.gap')}</th>
                  <th className={`${HEAD} text-right`}>{k('s2.due')}</th>
                </tr>
              </thead>
              <tbody className="stagger">
                {schedules.map(([name, month, who, gap, due, hl]) => (
                  <tr key={name} className={`h-11 border-b border-[#fff]/[0.08] ${hl ? 'bg-[#ff6b45]/[0.07]' : ''}`}>
                    <td className="text-[#fff]">{name}</td>
                    <td className="text-[#999]">{month}</td>
                    <td className="text-[#999]">{who}</td>
                    <td className="text-[#999]">{gap ? t('site.home.due.daysValue', { n: gap }) : '—'}</td>
                    <td className="text-right text-[#fff]">{due || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Window>
      </Step>
      <Step n="03" title={k('s3.title')} text={k('s3.text')} bullets={[k('s3.b1'), k('s3.b2'), k('s3.b3')]}>
        <div className={`${CARD} overflow-hidden`}>
          <div className="flex items-center justify-between border-b border-[#fff]/10 px-6 py-[18px]">
            <div>
              <p className="font-medium text-[#fff]">{'Isabelle Moreau'}</p>
              <p className="mt-0.5 font-mono text-xs text-[#999]">{k('s3.company')}</p>
            </div>
            <span className="flex gap-1.5">
              <Chip mono>{'FR'}</Chip>
              <Chip mono dot={ORANGE}>
                {t('site.home.steps.s.new')}
              </Chip>
            </span>
          </div>
          <div className="px-6 pt-5">
            <p className="font-display text-[22px] font-medium text-[#fff]">{k('s3.subject')}</p>
            <p className="mt-2.5 text-[15px] leading-6 text-[#ededed]" lang="fr">
              {k('s3.hello')}
              <br />
              <br />
              {k('s3.before')}
              <span className="ink px-0.5">{k('s3.note')}</span>
              {k('s3.after')}
            </p>
          </div>
          <div className="mx-6 mt-4 flex items-center justify-between gap-3 border-t border-[#fff]/[0.08] pt-3 pb-[18px] font-mono text-xs text-[#999]">
            <span>{k('s3.used')}</span>
            <Chip mono dot={GREEN}>
              {t('site.home.bento.found')}
            </Chip>
          </div>
        </div>
      </Step>
      <Step n="04" flip title={k('s4.title')} text={k('s4.text')} bullets={[k('s4.b1'), k('s4.b2'), k('s4.b3')]}>
        <Window title={k('s4.window')} right={<Chip mono>{k('s4.never')}</Chip>}>
          <div className="flex flex-col gap-2.5 p-6">
            <div className="flex items-start gap-3.5 bg-[#161616] p-4 shadow-[0_0_0_1px_rgba(255,255,255,0.2)]">
              <span aria-hidden="true" className="mt-1 flex h-3.5 w-3.5 items-center justify-center shadow-[inset_0_0_0_1px_#fff]">
                <span className="h-1.5 w-1.5 bg-[#fff]" />
              </span>
              <div>
                <p className="text-[15px] text-[#fff]">{t('site.home.steps.export1')}</p>
                <p className="mt-1 font-mono text-xs text-[#999]">{t('site.home.steps.export1Hint')}</p>
              </div>
            </div>
            <div className="flex items-start gap-3.5 p-4 shadow-[0_0_0_1px_rgba(255,255,255,0.08)]">
              <span aria-hidden="true" className="mt-1 h-3.5 w-3.5 shadow-[inset_0_0_0_1px_#555]" />
              <div>
                <p className="text-[15px] text-[#fff]">{t('site.home.steps.export2')}</p>
                <p className="mt-1 font-mono text-xs text-[#999]">{k('s4.brevoHint')}</p>
              </div>
            </div>
            <div className="mt-2 flex items-center gap-2.5 font-mono text-xs text-[#999]">
              <span aria-hidden="true" className="h-3.5 w-3.5 shadow-[inset_0_0_0_1px_#555]" />
              {k('s4.mark')}
            </div>
            <div className="mt-3 flex justify-end">
              <span className="bg-[#fff] px-4 py-2.5 font-display text-[15px] text-[#121212]">{t('site.home.steps.export3')}</span>
            </div>
          </div>
        </Window>
      </Step>
      <section className="border-t border-[#fff]/[0.08] py-28">
        <div className={`${WRAP} reveal flex flex-col items-center`}>
          <Chip>{k('cost.chip')}</Chip>
          <div className="mt-6">
            <SectionTitle center>{k('cost.title')}</SectionTitle>
          </div>
          <p className="mt-5 max-w-[620px] text-center text-lg leading-[27px] text-[#999]">{k('cost.sub')}</p>
        </div>
      </section>
      <Metrics
        cells={[
          ['€0', k('cost.c1u'), k('cost.c1')],
          ['<1', k('cost.c2u'), k('cost.c2')],
          ['0', k('cost.c3u'), k('cost.c3')],
        ]}
      />
      <FinalCta title={k('final')} sub={t('site.cta.sub')} />
    </>
  );
}

function PageHeroFrom({ page }: { page: 'how' | 'privacy' | 'about' }) {
  const { t } = useTranslation();
  return <PageHero chip={t(`site.${page}.chip`)} line1={t(`site.${page}.title1`)} line2={t(`site.${page}.title2`)} sub={t(`site.${page}.sub`)} />;
}

export function Privacy() {
  const { t } = useTranslation();
  const k = pageKeys(t, 'site.privacy');
  const fields: [string, boolean][] = [
    ['firstName', true],
    ['lastName', false],
    ['email', false],
    ['phone', false],
    ['company', true],
    ['countryLang', true],
    ['type', true],
    ['history', true],
    ['whereMet', true],
    ['open', true],
    ['notes', true],
  ];
  const payload: [string, string][] = [
    ['firstName', '“Sofia”'],
    ['company', '“Maré Studio”'],
    ['country', '“PT”'],
    ['contactType', '“prospect”'],
    ['notes', k('payload.notes')],
  ];
  return (
    <>
      <PageHeroFrom page="privacy" />
      <section className="pb-28">
        <div className={`${WRAP} stagger flex flex-wrap gap-[22px]`}>
          {(['p1', 'p2', 'p3'] as const).map((p, i) => (
            <div key={p} className={`${CARD} ${LIFT} min-w-0 flex-[1_1_300px] p-8`}>
              <p className="font-mono text-[13px] text-[#ff6b45]">{`0${i + 1}`}</p>
              <h3 className="mt-7 text-xl leading-[26px] font-medium text-[#fff]">{k(`${p}.title`)}</h3>
              <p className="mt-2.5 text-[15px] leading-[22px] text-[#999]">{k(`${p}.text`)}</p>
            </div>
          ))}
        </div>
      </section>
      <section className="border-t border-[#fff]/[0.08] py-28">
        <div className={`${WRAP} reveal flex flex-wrap items-start gap-16`}>
          <div className="min-w-0 max-w-[420px] flex-[1_1_340px]">
            <SectionTitle size="md">{k('fields.title')}</SectionTitle>
            <p className={`mt-4 ${MUTED}`}>{k('fields.text')}</p>
            <Bullets items={[k('fields.b1'), k('fields.b2'), k('fields.b3')]} />
          </div>
          <div className={`${CARD} min-w-0 flex-[1.4_1_520px] overflow-x-auto px-6 pt-5 pb-2`}>
            <table className="w-full min-w-[460px] border-collapse font-mono text-[13px]">
              <thead>
                <tr>
                  <th className={`${HEAD} text-left`}>{k('col.field')}</th>
                  <th className={`${HEAD} w-52 text-left`}>{k('col.where')}</th>
                  <th className={`${HEAD} w-32 text-right`}>{k('col.off')}</th>
                </tr>
              </thead>
              <tbody className="stagger">
                {fields.map(([f, sent]) => (
                  <tr key={f} className="h-12 border-b border-[#fff]/[0.08] last:border-0">
                    <td className={sent ? 'text-[#fff]' : 'text-[#ededed]'}>{k(`f.${f}`)}</td>
                    <td>
                      <Chip mono dot={sent ? ORANGE : GREEN}>
                        {sent ? k('sent') : k('stays')}
                      </Chip>
                    </td>
                    <td className="text-right text-[#999]">{sent ? k('yes') : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>
      <section className="border-t border-[#fff]/[0.08] py-28">
        <div className={`${WRAP} reveal flex flex-wrap items-center gap-16`}>
          <div className="min-w-0 flex-[1.2_1_480px]">
            <Window title={k('payload.window')} right={<Chip mono>{k('payload.count')}</Chip>}>
              <div className="py-6 font-mono text-[13.5px] leading-[22px] whitespace-pre-wrap">
                {payload.map(([key, value]) => (
                  <div key={key} className="flex gap-4 px-7">
                    <span className="w-28 shrink-0 text-[#999]">{key}</span>
                    <span className="text-[#ededed]">{value}</span>
                  </div>
                ))}
                <div className="mt-3 border-l-2 border-[#ff6b45] bg-[#ff6b45]/[0.06] px-[26px] text-[#ededed]">{k('payload.comment')}</div>
              </div>
            </Window>
          </div>
          <div className="min-w-0 flex-[1_1_360px]">
            <SectionTitle size="md">{k('stored.title')}</SectionTitle>
            <p className={`mt-4 ${MUTED}`}>{k('stored.p1')}</p>
            <p className={`mt-3.5 ${MUTED}`}>{k('stored.p2')}</p>
          </div>
        </div>
      </section>
      <FinalCta title={k('final')} sub={k('finalSub')} />
    </>
  );
}

const GUIDE_SECTIONS = ['start', 'contacts', 'key', 'details', 'templates', 'write', 'export', 'backup', 'faq'] as const;
type GuideSection = (typeof GUIDE_SECTIONS)[number];

export function Guide() {
  const { t, i18n } = useTranslation();
  const k = pageKeys(t, 'site.guide');
  const hash = useHash();
  const current = (routeParams(hash).get('section') ?? 'start') as GuideSection;

  // #/guide?section=key scrolls to that part (plain #key anchors would change the route).
  useEffect(() => {
    const id = routeParams(hash).get('section');
    if (id) document.getElementById(`guide-${id}`)?.scrollIntoView({ block: 'start' });
  }, [hash]);

  const P = ({ children }: { children: ReactNode }) => <p className="mt-3.5 max-w-[680px] text-base leading-[25px] text-[#999]">{children}</p>;
  const keyGuide = `./docs/api-key${i18n.language === 'fr' ? '.fr' : ''}.html`;
  const templates = [1, 2, 3, 4, 5].map((n) => [
    k(`templates.r${n}`),
    k(`templates.m${n}`),
    k(`templates.w${n}`),
    n === 1 || n === 2 || n === 4 ? k(`templates.g${n}`) : '—',
  ]);
  const body: Record<GuideSection, ReactNode> = {
    start: (
      <>
        <P>{k('start.p')}</P>
        <div className="mt-5">
          <ButtonLink to={href('overview')}>{t('site.nav.open')}</ButtonLink>
        </div>
      </>
    ),
    contacts: (
      <>
        <P>{k('contacts.p')}</P>
        <div className={`${CARD} stagger mt-5 px-5 py-1.5 font-mono text-[13px]`}>
          {['t1', 't2', 't3', 't4'].map((tip, i) => (
            <div key={tip} className={`flex gap-3.5 py-2.5 ${i < 3 ? 'border-b border-[#fff]/[0.08]' : ''}`}>
              <span aria-hidden="true" className="text-[#62c073]">
                {'✓'}
              </span>
              <span className="text-[#ededed]">{k(`contacts.${tip}`)}</span>
            </div>
          ))}
        </div>
      </>
    ),
    key: (
      <>
        <P>{k('key.p1')}</P>
        <P>{k('key.p2')}</P>
        <a href={keyGuide} className="mt-4 inline-block text-[#ededed] underline decoration-[#555] underline-offset-4 hover:decoration-[#fff]">
          {k('key.link')}
        </a>
      </>
    ),
    details: <P>{k('details.p')}</P>,
    templates: (
      <>
        <P>{k('templates.p')}</P>
        <div className={`${CARD} mt-5 overflow-x-auto px-5 pt-4 pb-1`}>
          <table className="w-full min-w-[480px] border-collapse font-mono text-[13px]">
            <thead>
              <tr>
                <th className={`${HEAD} text-left`}>{k('templates.col.template')}</th>
                <th className={`${HEAD} text-left`}>{k('templates.col.month')}</th>
                <th className={`${HEAD} text-left`}>{k('templates.col.who')}</th>
                <th className={`${HEAD} text-right`}>{k('templates.col.gap')}</th>
              </tr>
            </thead>
            <tbody className="stagger">
              {templates.map(([name, month, who, gap]) => (
                <tr key={name} className="h-11 border-b border-[#fff]/[0.08] last:border-0">
                  <td className="text-[#fff]">{name}</td>
                  <td className="text-[#999]">{month}</td>
                  <td className="text-[#999]">{who}</td>
                  <td className="text-right text-[#999]">{gap}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </>
    ),
    write: <P>{k('write.p')}</P>,
    export: <P>{k('export.p')}</P>,
    backup: <P>{k('backup.p')}</P>,
    faq: (
      <div className={`${CARD} stagger mt-5 px-6 py-1`}>
        {[1, 2, 3, 4, 5].map((n) => (
          <div key={n} className={`py-[18px] ${n < 5 ? 'border-b border-[#fff]/[0.08]' : ''}`}>
            <p className="font-medium text-[#fff]">{k(`faq.q${n}`)}</p>
            <p className="mt-1.5 text-[15px] leading-[23px] text-[#999]">{k(`faq.a${n}`)}</p>
          </div>
        ))}
      </div>
    ),
  };
  return (
    <>
      <PageHero chip={k('chip')} line1={k('title')} sub={k('sub')} />
      <div className={`${WRAP} flex flex-wrap items-start gap-16 pb-24`}>
        <nav aria-label={k('sections')} className="flex max-w-[260px] flex-[1_1_220px] flex-col border-t border-[#fff]/[0.08] font-mono text-[13px]">
          {GUIDE_SECTIONS.map((id, n) => (
            <a
              key={id}
              href={href('guide', { section: id })}
              aria-current={current === id ? 'true' : undefined}
              className={`flex gap-3 border-b border-[#fff]/[0.08] py-2.5 transition-colors hover:text-[#fff] ${current === id ? 'text-[#fff]' : 'text-[#999]'}`}
            >
              <span className={current === id ? 'text-[#ff6b45]' : 'text-[#555]'}>{String(n + 1).padStart(2, '0')}</span>
              {k(`${id}.title`)}
            </a>
          ))}
        </nav>
        <div className="min-w-0 flex-[999_1_560px]">
          {GUIDE_SECTIONS.map((id, n) => (
            <section key={id} id={`guide-${id}`} className="reveal scroll-mt-6 border-t border-[#fff]/[0.08] py-12">
              <p className="font-mono text-[13px] text-[#ff6b45]">{String(n + 1).padStart(2, '0')}</p>
              <h2 className="mt-3 text-[32px] leading-[1.1] font-[450] tracking-[-1.6px] text-[#ededed]">{k(`${id}.title`)}</h2>
              {body[id]}
            </section>
          ))}
        </div>
      </div>
      <FinalCta title={k('final')} sub={t('site.cta.sub')} />
    </>
  );
}

export function About() {
  const { t } = useTranslation();
  const k = pageKeys(t, 'site.about');
  const P = ({ children }: { children: ReactNode }) => <p className="mt-[18px] text-[17px] leading-[27px] text-[#999]">{children}</p>;
  return (
    <>
      <PageHeroFrom page="about" />
      <section className="border-t border-[#fff]/[0.08] py-24">
        <div className={`${WRAP} flex flex-wrap items-center gap-[72px]`}>
          <div className="reveal min-w-[280px] flex-[0_1_420px]">
            <img
              src={artUrl('owen.jpg')}
              alt={k('photoAlt')}
              width={840}
              height={1050}
              loading="lazy"
              className="aspect-[4/5] w-full rounded-xl object-cover shadow-[0_0_0_1px_rgba(255,255,255,0.145)]"
            />
          </div>
          <div className="reveal min-w-0 flex-[1_1_460px]">
            <p className="font-mono text-[13px] text-[#ff6b45] uppercase">{k('maker')}</p>
            <h2 className="mt-4 font-display text-4xl leading-none font-medium tracking-[-1px] text-[#fff] sm:text-[52px]">{k('hi')}</h2>
            <P>{k('p1')}</P>
            <P>{k('p2')}</P>
            <P>{k('p3')}</P>
            <div className="mt-8 flex flex-wrap gap-3">
              <ButtonLink to={LINKEDIN_URL} external>
                {k('linkedin')}
              </ButtonLink>
              <ButtonLink to={href('overview')} outline>
                {t('site.nav.open')}
              </ButtonLink>
            </div>
          </div>
        </div>
      </section>
      <Metrics
        cells={[
          ['2026', k('m1u'), k('m1')],
          ['2', k('m2u'), k('m2')],
          ['5', k('m3u'), k('m3')],
          ['0', k('m4u'), k('m4')],
        ]}
      />
      <section className="border-t border-[#fff]/[0.08] py-28">
        <div className={`${WRAP} reveal flex flex-wrap items-start gap-16`}>
          <div className="min-w-0 max-w-[400px] flex-[1_1_320px]">
            <SectionTitle size="md">{k('timeline.title')}</SectionTitle>
            <p className={`mt-4 ${MUTED}`}>{k('timeline.sub')}</p>
          </div>
          <ol className={`${CARD} stagger min-w-0 flex-[1.5_1_520px] px-7 py-2 font-mono text-[13px]`}>
            {[1, 2, 3, 4, 5].map((n) => (
              <li key={n} className={`${ROW} min-h-14 gap-6 ${n === 5 ? 'border-0' : ''}`}>
                <span className={`w-28 shrink-0 ${n === 5 ? 'text-[#ff6b45]' : 'text-[#999]'}`}>{k(`timeline.d${n}`)}</span>
                <span className="font-sans text-[15px] text-[#ededed]">{k(`timeline.e${n}`)}</span>
              </li>
            ))}
          </ol>
        </div>
      </section>
      <FinalCta title={k('final')} sub={k('finalSub')} />
    </>
  );
}

