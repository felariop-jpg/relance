import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { DRAFT_ROWS, DUE_ROWS, SAMPLE } from './mock';
import { Bullets, CARD, Chip, GREEN, ORANGE, SectionTitle, WRAP } from './parts';

/**
 * "Three steps", played as a short film: who's due, a draft writing itself
 * from a note, then approving and exporting. Each panel is drawn from a single
 * clock (seconds since the step began), so pausing, jumping to a step and
 * reduced motion (the finished frame, no autoplay) all come for free.
 */

type Step = 'due' | 'draft' | 'review';
const STEPS: Step[] = ['due', 'draft', 'review'];
const LENGTH: Record<Step, number> = { due: 6.5, draft: 8.5, review: 7.5 };
const DONE = 1e6; // "the end of the step": every panel's finished frame

const clamp = (x: number) => Math.max(0, Math.min(1, x));
const ease = (x: number) => 1 - Math.pow(1 - clamp(x), 3);
/** 0 → 1 between two moments, eased. */
const span = (t: number, from: number, length = 0.45) => ease((t - from) / length);
/** Fades and lifts an element in as p goes from 0 to 1. */
const appear = (p: number, lift = 8): CSSProperties => ({ opacity: p, transform: p < 1 ? `translateY(${(1 - p) * lift}px)` : undefined });

function useReducedMotion() {
  const [reduced] = useState(() => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  return reduced;
}

export function StepsFilm() {
  const { t } = useTranslation();
  const reduced = useReducedMotion();
  const [step, setStep] = useState<Step>('due');
  const [clock, setClock] = useState(reduced ? DONE : 0);
  const [playing, setPlaying] = useState(!reduced);
  const [inView, setInView] = useState(false);
  const section = useRef<HTMLElement>(null);
  const state = useRef({ step, clock });
  state.current = { step, clock };

  useEffect(() => {
    const el = section.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { threshold: 0.35 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!playing || !inView) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      const { step: s, clock: c } = state.current;
      const next = c + dt;
      if (next >= LENGTH[s] + 1.2) {
        setStep(STEPS[(STEPS.indexOf(s) + 1) % STEPS.length]);
        setClock(0);
      } else {
        setClock(next);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, inView]);

  const choose = (s: Step) => {
    setStep(s);
    setClock(reduced ? DONE : 0);
  };

  return (
    <section ref={section} className="py-30">
      <div className={`${WRAP} reveal flex flex-col items-center`}>
        <SectionTitle center>{t('site.home.steps.title')}</SectionTitle>
        <p className="mt-5 max-w-[620px] text-center text-lg leading-[27px] text-[#999]">{t('site.home.steps.sub')}</p>
        <div className="mt-10 flex items-center gap-2">
          <div role="group" aria-label={t('site.home.steps.tabs')} className="flex gap-0.5 rounded bg-[#1f1f1f] p-[3px] font-display text-[15px]">
            {STEPS.map((s) => (
              <button
                key={s}
                type="button"
                aria-pressed={step === s}
                onClick={() => choose(s)}
                className="relative overflow-hidden rounded-[3px] px-6 py-2 text-[#999] transition-colors hover:text-[#fff] aria-pressed:bg-[#000] aria-pressed:text-[#fff] aria-pressed:shadow-[0_0_0_1px_rgba(255,255,255,0.145)]"
              >
                {t(`site.home.steps.${s}.tab`)}
                {step === s && !reduced && (
                  <span
                    aria-hidden="true"
                    className="absolute bottom-0 left-0 h-0.5 bg-[#ff6b45]"
                    style={{ width: `${Math.min(100, (clock / LENGTH[s]) * 100)}%` }}
                  />
                )}
              </button>
            ))}
          </div>
          {!reduced && (
            <button
              type="button"
              onClick={() => setPlaying((p) => !p)}
              aria-label={playing ? t('site.home.steps.pause') : t('site.home.steps.play')}
              title={playing ? t('site.home.steps.pause') : t('site.home.steps.play')}
              className="press flex h-[42px] w-[42px] items-center justify-center rounded bg-[#1f1f1f] text-[#ededed] hover:text-[#fff] focus-visible:outline-2 focus-visible:outline-[#ff6b45]"
            >
              {playing ? (
                <svg aria-hidden="true" viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="currentColor">
                  <rect x="3" y="2" width="3.5" height="12" />
                  <rect x="9.5" y="2" width="3.5" height="12" />
                </svg>
              ) : (
                <svg aria-hidden="true" viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="currentColor">
                  <path d="M4 2l10 6-10 6z" />
                </svg>
              )}
            </button>
          )}
        </div>
        <div className={`${CARD} mt-12 flex w-full flex-wrap overflow-hidden`}>
          <div key={step} className="seq flex min-w-0 flex-[1_1_340px] flex-col justify-center border-[#fff]/10 p-12 md:border-r">
            <h3 className="text-xl leading-[30px] font-medium text-[#fff]">{t(`site.home.steps.${step}.title`)}</h3>
            <p className="mt-2.5 text-sm leading-[21px] text-[#999]">{t(`site.home.steps.${step}.text`)}</p>
            <Bullets items={[t(`site.home.steps.${step}.b1`), t(`site.home.steps.${step}.b2`), t(`site.home.steps.${step}.b3`)]} />
          </div>
          <div className="min-h-[420px] min-w-0 flex-[2_1_520px] overflow-x-auto p-6">
            {step === 'due' && <DuePanel t={clock} />}
            {step === 'draft' && <DraftPanel t={clock} />}
            {step === 'review' && <ReviewPanel t={clock} />}
          </div>
        </div>
      </div>
    </section>
  );
}

/** Who's due: the rule types out, people arrive, their days count up, the due ones are marked. */
function DuePanel({ t }: { t: number }) {
  const { t: tr } = useTranslation();
  const rule = tr('site.home.steps.rule');
  const typed = rule.slice(0, Math.floor(t * 46));
  return (
    <div className="font-mono text-[13px]">
      <p className="border-b border-[#fff]/10 py-2.5 pb-4 text-xs text-[#999]">
        {typed}
        {typed.length < rule.length && <span className="caret ml-px inline-block h-3 w-1.5 translate-y-0.5 bg-[#999]" />}
      </p>
      {DUE_ROWS.slice(0, 6).map((row, i) => {
        const start = 0.9 + i * 0.22;
        const count = span(t, start + 0.15, 1.1);
        const days = row.days === null ? null : Math.round(row.days * count);
        const due = row.days !== null && row.days >= 60 && count >= 1;
        return (
          <div key={row.handle} style={appear(span(t, start))} className="flex h-[54px] items-center gap-4 border-b border-[#fff]/[0.08]">
            <span className="w-40 text-[#fff]">{row.handle}</span>
            <span className="flex-1 text-[#999]">{row.lang}</span>
            <span className="w-20 text-right text-[#ededed] tabular-nums">
              {days === null ? tr('site.home.due.never') : tr('site.home.due.daysValue', { n: days })}
            </span>
            <span className="w-16 text-right" style={{ opacity: due ? 1 : 0, transform: due ? 'none' : 'scale(0.8)', transition: 'opacity .3s, transform .3s' }}>
              <Chip mono dot={ORANGE}>
                {tr('contacts.due')}
              </Chip>
            </span>
          </div>
        );
      })}
    </div>
  );
}

/** A draft writes itself, opening with the note; the other drafts finish one by one. */
function DraftPanel({ t }: { t: number }) {
  const { t: tr } = useTranslation();
  const before = tr('firstRun.previewBefore');
  const note = tr('firstRun.previewNote');
  const after = tr('firstRun.previewAfter');
  const total = before.length + note.length + after.length;
  const n = Math.max(0, Math.floor((t - 0.7) * 40));
  const shown = (text: string, offset: number) => text.slice(0, Math.max(0, n - offset));
  const typingDone = n >= total;
  const doneAt = 0.7 + total / 40;
  const others = DRAFT_ROWS.slice(1, 5);
  return (
    <div className="flex flex-col gap-5">
      <div style={appear(span(t, 0))} className="rounded-lg bg-[#121212] p-5 shadow-[0_0_0_1px_rgba(255,255,255,0.1)]">
        <div className="flex items-center justify-between gap-3">
          <p className="font-display text-[15px] text-[#fff]">
            {SAMPLE.name}
            <span className="ml-2 font-mono text-xs text-[#999]">{tr('firstRun.previewCompany')}</span>
          </p>
          <Chip mono dot={typingDone ? ORANGE : '#999'}>
            {typingDone ? tr('site.home.steps.s.new') : <Dots />}
          </Chip>
        </div>
        <p className="mt-3 font-display text-[17px] text-[#fff]" style={appear(span(t, 0.35))}>
          {tr('firstRun.previewSubject')}
        </p>
        <p className="mt-2 min-h-[63px] text-[15px] leading-[21px] text-[#ccc]">
          {shown(before, 0)}
          {n > before.length && (
            <span className={`text-[#fff] transition-[background-color,box-shadow] duration-500 ${n >= before.length + note.length ? 'bg-[#ff6b45]/[0.16] shadow-[inset_0_-1px_0_#ff6b45]' : ''}`}>
              {shown(note, before.length)}
            </span>
          )}
          {shown(after, before.length + note.length)}
          {!typingDone && t > 0.5 && <span className="caret ml-px inline-block h-4 w-[7px] translate-y-0.5 bg-[#fff3e8]" />}
        </p>
        <p className="mt-3 flex items-center gap-2 font-mono text-xs text-[#999]" style={appear(span(t, doneAt + 0.2))}>
          <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full" style={{ background: GREEN }} />
          {tr('firstRun.previewUsed')}
          {' · “'}
          {note}
          {'”'}
        </p>
      </div>
      <div className="font-mono text-[13px]">
        {others.map((row, i) => {
          const ready = t > 1.4 + i * 1.3;
          const status = row.note ? 'new' : 'notPersonal';
          return (
            <div key={row.handle} style={appear(span(t, 0.3 + i * 0.12))} className="flex h-11 items-center gap-4 border-b border-[#fff]/[0.08]">
              <span className="w-28 text-[#999]">{row.handle}</span>
              <span className={`flex-1 truncate ${row.note ? 'text-[#fff]' : 'text-[#666]'}`}>{row.note ? tr(`site.home.steps.${row.note}`) : tr('site.home.steps.noNotes')}</span>
              <span className="w-10 text-[#999]">{row.lang}</span>
              <Chip mono dot={ready ? (status === 'new' ? ORANGE : '#fff') : '#555'}>
                {ready ? tr(`site.home.steps.s.${status}`) : <Dots />}
              </Chip>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/** Three drafts approved one by one, exported, and dropped into a zip. */
function ReviewPanel({ t }: { t: number }) {
  const { t: tr } = useTranslation();
  const rows = [DRAFT_ROWS[0], DRAFT_ROWS[1], DRAFT_ROWS[2]];
  const exportAt = 3.4;
  const filesAt = 4.1;
  const files = rows.map((r) => `${r.handle.replace('.', '-')}.eml`);
  return (
    <div className="flex flex-col gap-2.5 font-mono text-[13px]">
      {rows.map((row, i) => {
        const pressAt = 0.7 + i * 0.75;
        const approved = t >= pressAt + 0.15;
        const pressing = t >= pressAt && t < pressAt + 0.15;
        return (
          <div key={row.handle} style={appear(span(t, i * 0.12))} className="flex h-12 items-center gap-4 rounded-lg bg-[#121212] px-4 shadow-[0_0_0_1px_rgba(255,255,255,0.08)]">
            <span className="w-28 text-[#999]">{row.handle}</span>
            <span className="flex-1 truncate text-[#fff]">{row.note ? tr(`site.home.steps.${row.note}`) : ''}</span>
            <span
              className={`inline-flex h-8 items-center gap-1.5 px-3 font-display text-[13px] transition-colors duration-300 ${approved ? 'bg-[#62c073]/[0.14] text-[#62c073]' : 'text-[#ededed] shadow-[0_0_0_1px_rgba(255,255,255,0.2)]'}`}
              style={{ transform: pressing ? 'scale(0.94)' : 'none', transition: 'transform .12s, background-color .3s, color .3s' }}
            >
              {approved && (
                <svg aria-hidden="true" viewBox="0 0 16 16" className="pop h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M3 8.5l3 3 7-7" />
                </svg>
              )}
              {approved ? tr('review.approved') : tr('review.approve')}
            </span>
          </div>
        );
      })}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-4">
        <span style={appear(span(t, exportAt - 0.6))} className="text-xs text-[#999]">
          {tr('site.home.steps.export1')}
        </span>
        <span
          style={{ ...appear(span(t, exportAt - 0.6)), ...(t >= exportAt && t < exportAt + 0.15 ? { transform: 'scale(0.95)' } : {}) }}
          className="bg-[#fff] px-4 py-2.5 font-display text-[15px] text-[#121212] transition-transform duration-100"
        >
          {tr('site.home.steps.export3')}
        </span>
      </div>
      <div className="mt-4 flex min-h-[44px] flex-wrap items-center gap-2">
        {files.map((file, i) => {
          const p = span(t, filesAt + i * 0.18, 0.5);
          const into = span(t, filesAt + 1.3, 0.5);
          return (
            <span
              key={file}
              className="rounded-full bg-[#1f1f1f] px-3 py-1.5 text-[11px] text-[#ededed]"
              style={{ opacity: p * (1 - into), transform: `translate(${into * (60 + (2 - i) * 70)}px, ${(1 - p) * -14}px) scale(${1 - into * 0.4})` }}
            >
              {file}
            </span>
          );
        })}
        <span
          className="ml-auto inline-flex items-center gap-1.5 rounded-full bg-[#1f1f1f] px-3 py-1.5 text-[11px] text-[#fff] shadow-[0_0_0_1px_rgba(98,192,115,0.5)]"
          style={appear(span(t, filesAt + 1.2), 4)}
        >
          <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full" style={{ background: GREEN }} />
          {'relance-drafts.zip'}
        </span>
      </div>
      <p style={appear(span(t, filesAt + 1.9))} className="text-xs text-[#999]">
        {tr('site.home.steps.export1Hint')}
      </p>
    </div>
  );
}

function Dots(): ReactNode {
  return (
    <span aria-hidden="true" className="dots inline-flex gap-0.5">
      <span>{'·'}</span>
      <span>{'·'}</span>
      <span>{'·'}</span>
    </span>
  );
}
