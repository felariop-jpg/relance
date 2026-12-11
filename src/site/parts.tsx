import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import { ArrowUpRight, LogoMark } from '../components/icons';
import { href, type SiteRoute } from '../nav';
import { LINKEDIN_URL, MAKER } from './mock';

/** Shorthand for one page's keys, e.g. k('s1.title') for site.how.s1.title. */
export const pageKeys = (t: TFunction, prefix: string) => (key: string) => t(`${prefix}.${key}` as never) as unknown as string;

/** The website's layout pieces. The site is always dark, so colours are written out. */

export const WRAP = 'mx-auto w-full max-w-[1200px] px-6';
export const CARD = 'rounded-xl bg-[#0a0a0a] shadow-[0_0_0_1px_rgba(255,255,255,0.145)] transition-shadow duration-300 hover:shadow-[0_0_0_1px_rgba(255,255,255,0.3)]';
/** Small cards lift a little under the mouse. */
export const LIFT = 'transition-[box-shadow,translate] duration-300 hover:-translate-y-1';
export const MONO = 'font-mono';
export const ROW = 'flex items-center border-b border-[#fff]/[0.08] transition-colors hover:bg-[#fff]/[0.035]';

export function Chip({ children, dot, mono }: { children: ReactNode; dot?: string; mono?: boolean }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full bg-[#1f1f1f] px-2.5 py-1 text-xs font-medium whitespace-nowrap text-[#ededed] ${mono ? 'font-mono text-[11px]' : ''}`}>
      {dot && <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full" style={{ background: dot }} />}
      {children}
    </span>
  );
}

export const GREEN = '#62c073';
export const ORANGE = '#ff6b45';

/** A square link that looks like a button: white (primary) or outlined. */
export function ButtonLink({ to, children, big, outline, external }: { to: string; children: ReactNode; big?: boolean; outline?: boolean; external?: boolean }) {
  const size = big ? 'px-4 py-3 text-xl gap-3' : 'px-3 py-2 text-base gap-2.5';
  const look = outline
    ? 'bg-[#0a0a0a] text-[#ededed] shadow-[0_0_0_1px_rgba(255,255,255,0.145)] hover:shadow-[0_0_0_1px_rgba(255,255,255,0.35)]'
    : 'bg-[#fff] text-[#121212] hover:bg-[#e9e9e9]';
  return (
    <a
      href={to}
      {...(external ? { target: '_blank', rel: 'noreferrer' } : {})}
      className={`press inline-flex items-center font-display whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ff6b45] ${size} ${look}`}
    >
      {children}
      <ArrowUpRight className="nudge text-[0.75em]" />
    </a>
  );
}

export function FreeLine() {
  const { t } = useTranslation();
  return <span className="font-mono text-[13px] text-[#e7e7e7]">{t('site.free')}</span>;
}

export function SectionTitle({ children, center, size = 'lg' }: { children: ReactNode; center?: boolean; size?: 'lg' | 'md' }) {
  const cls = size === 'lg' ? 'text-4xl sm:text-[56px] tracking-[-0.06em]' : 'text-3xl sm:text-[40px] tracking-[-0.05em]';
  return <h2 className={`font-[450] leading-[1.02] text-[#ededed] ${cls} ${center ? 'text-center' : ''}`}>{children}</h2>;
}

export function Bullets({ items }: { items: string[] }) {
  return (
    <ul className="mt-6 flex flex-col gap-3 text-[15px] text-[#bbb]">
      {items.map((item) => (
        <li key={item} className="flex items-center gap-2.5">
          <span aria-hidden="true" className="h-1 w-1 shrink-0 rounded-full bg-[#ff6b45]" />
          {item}
        </li>
      ))}
    </ul>
  );
}

/** A card dressed as an app window: three dots, a mono title, chips on the right. */
export function Window({ title, right, children }: { title: string; right?: ReactNode; children: ReactNode }) {
  return (
    <div className={`${CARD} overflow-hidden`}>
      <div className="flex h-10 items-center justify-between gap-3 border-b border-[#fff]/10 px-4">
        <span aria-hidden="true" className="flex gap-1.5">
          <span className="h-2 w-2 rounded-full bg-[#333]" />
          <span className="h-2 w-2 rounded-full bg-[#333]" />
          <span className="h-2 w-2 rounded-full bg-[#333]" />
        </span>
        <span className="truncate font-mono text-[13px] text-[#999]">{title}</span>
        <span className="flex gap-1.5">{right}</span>
      </div>
      {children}
    </div>
  );
}

/** The top of every page but the landing: label, big two-line title, one paragraph. */
export function PageHero({ chip, line1, line2, sub }: { chip: string; line1: string; line2?: string; sub: string }) {
  return (
    <section className="pt-28 pb-22">
      <div className={`${WRAP} seq`}>
        <span className="inline-flex rounded-full bg-[#1f1f1f] px-2.5 py-1 text-xs font-medium text-[#ededed]">{chip}</span>
        <h1 className="mt-6 max-w-[860px] font-display text-4xl leading-none font-medium tracking-[-1px] text-[#fff] sm:text-6xl">
          {line1}
          {line2 && (
            <>
              <br />
              {line2}
            </>
          )}
        </h1>
        <p className="mt-5 max-w-[640px] text-lg leading-[27px] text-[#999]">{sub}</p>
      </div>
    </section>
  );
}

export function FinalCta({ title, sub }: { title: string; sub: string }) {
  const { t } = useTranslation();
  return (
    <section className="reveal border-t border-[#fff]/[0.08] py-30">
      <div className={`${WRAP} flex flex-col items-center text-center`}>
        <SectionTitle center>{title}</SectionTitle>
        <p className="mt-5 max-w-[560px] text-lg leading-[27px] text-[#999]">{sub}</p>
        <div className="mt-9 flex flex-col items-center gap-4">
          <ButtonLink to={href('overview')} big>
            {t('site.nav.open')}
          </ButtonLink>
          <FreeLine />
        </div>
      </div>
    </section>
  );
}

const NAV: SiteRoute[] = ['how', 'privacy', 'guide', 'about'];

export function SiteHeader({ active, overlay }: { active?: SiteRoute; overlay?: boolean }) {
  const { t } = useTranslation();
  return (
    <header className={`${overlay ? 'absolute inset-x-0 top-0 z-10' : 'border-b border-[#fff]/[0.08]'} flex items-center justify-between gap-6 px-6 py-[30px] sm:px-14`}>
      <a href={href('home')} aria-label={t('site.nav.home')} className="flex items-center gap-2.5 text-[#fff]">
        <LogoMark />
        <span className="font-display text-xl font-medium">{t('app.name')}</span>
      </a>
      <nav aria-label={t('site.nav.label')} className="hidden gap-12 font-display text-base md:flex">
        {NAV.map((r) => (
          <a
            key={r}
            href={href(r)}
            aria-current={active === r ? 'page' : undefined}
            className={`transition-colors hover:text-[#fff] ${overlay || active === r ? 'text-[#fff]' : 'text-[#999]'}`}
          >
            {t(`site.nav.${r}`)}
          </a>
        ))}
      </nav>
      <div className="flex items-center gap-3">
        <ButtonLink to={href('overview')}>{t('site.nav.open')}</ButtonLink>
        <details className="relative md:hidden">
          <summary
            aria-label={t('site.nav.menu')}
            className="flex h-10 w-10 cursor-pointer list-none items-center justify-center text-[#fff] shadow-[0_0_0_1px_rgba(255,255,255,0.145)] [&::-webkit-details-marker]:hidden"
          >
            <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
              <path d="M2 5h12M2 11h12" stroke="currentColor" strokeWidth="1.5" />
            </svg>
          </summary>
          <nav aria-label={t('site.nav.menu')} className={`${CARD} absolute top-13 right-0 z-20 flex w-60 flex-col py-2 font-display`}>
            {NAV.map((r) => (
              <a key={r} href={href(r)} className="px-5 py-3 text-[#fff] hover:bg-[#fff]/5">
                {t(`site.nav.${r}`)}
              </a>
            ))}
          </nav>
        </details>
      </div>
    </header>
  );
}

export function SiteFooter() {
  const { t } = useTranslation();
  const link = 'text-[#ccc] transition-colors hover:text-[#fff]';
  return (
    <footer className="border-t border-[#fff]/10 py-20">
      <div className="mx-auto max-w-[1328px] px-6 sm:px-14">
        <div className="flex flex-wrap gap-12">
          <div className="flex-[1_1_360px]">
            <div className="flex items-center gap-2.5 text-[#fff]">
              <LogoMark />
              <span className="font-display text-xl font-medium">{t('app.name')}</span>
            </div>
            <p className="mt-4 text-sm text-[#777]">{t('site.footer.tagline')}</p>
          </div>
          <nav aria-label={t('site.footer.label')} className="flex flex-[2_1_600px] flex-wrap gap-8 text-[15px]">
            <div className="flex flex-[1_1_140px] flex-col gap-3.5">
              <a href={href('how')} className={link}>{t('site.nav.how')}</a>
              <a href={href('privacy')} className={link}>{t('site.nav.privacy')}</a>
              <a href={href('overview')} className={link}>{t('site.nav.open')}</a>
            </div>
            <div className="flex flex-[1_1_140px] flex-col gap-3.5">
              <a href={href('guide')} className={link}>{t('site.footer.start')}</a>
              <a href={href('guide', { section: 'key' })} className={link}>{t('site.footer.key')}</a>
              <a href={href('guide', { section: 'templates' })} className={link}>{t('site.footer.templates')}</a>
            </div>
            <div className="flex flex-[1_1_140px] flex-col gap-3.5">
              <a href={href('about')} className={link}>{t('site.nav.about')}</a>
              <a href={LINKEDIN_URL} target="_blank" rel="noreferrer" className={link}>{t('site.footer.linkedin')} ↗</a>
              <a href={href('home')} className={link}>{t('site.footer.home')}</a>
            </div>
          </nav>
        </div>
        <div className="mt-16 flex flex-wrap justify-between gap-4 border-t border-[#fff]/10 pt-8 text-sm text-[#999]">
          <span>
            {t('site.footer.madeBy')} <a href={href('about')} className="text-[#ccc] underline underline-offset-4">{MAKER}</a> · {t('site.footer.place')}
          </span>
          <span className="inline-flex items-center gap-2 font-mono text-xs">
            <span aria-hidden="true" className="h-1.5 w-1.5 bg-[#fff]" />
            {t('site.footer.neverSends')}
          </span>
        </div>
      </div>
    </footer>
  );
}
