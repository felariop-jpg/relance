import { useLiveQuery } from 'dexie-react-hooks';
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '../components/Button';
import { db } from '../db/db';
import { loadSampleContacts } from '../lib/sample';
import { href } from '../nav';
import {
  backward,
  endTour,
  forward,
  goTo,
  hasShowableDrafts,
  rememberExamples,
  stepPosition,
  useTour,
  writeExampleDrafts,
} from './tourState';
import { placeCard } from './placement';

const visible = (el: Element) => el.getClientRects().length > 0;

function targetRect(selectors: string[], union: boolean): DOMRect | null {
  const rects: DOMRect[] = [];
  for (const selector of selectors) {
    const el = [...document.querySelectorAll(selector)].find(visible);
    if (!el) continue;
    rects.push(el.getBoundingClientRect());
    if (!union) break;
  }
  if (rects.length === 0) return null;
  const left = Math.min(...rects.map((r) => r.left));
  const top = Math.min(...rects.map((r) => r.top));
  return new DOMRect(left, top, Math.max(...rects.map((r) => r.right)) - left, Math.max(...rects.map((r) => r.bottom)) - top);
}

function avoidRects(selectors: string[] | undefined): DOMRect[] {
  return (selectors ?? []).flatMap((s) => {
    const el = [...document.querySelectorAll(s)].find(visible);
    const r = el?.getBoundingClientRect();
    // Only what is on screen matters.
    return r && r.bottom > 0 && r.top < window.innerHeight ? [r] : [];
  });
}

/**
 * The highlight ring: 6 px around the target, kept inside the window (with room
 * for the ring itself), so a button at the screen's edge is outlined evenly
 * instead of being clipped on one side. No animation: it never lags behind.
 */
function ringBox(rect: DOMRect): CSSProperties {
  const pad = 6;
  const edge = 8; // ring-4 + ring-offset-2, plus a little air
  const left = Math.max(edge, rect.left - pad);
  const top = Math.max(edge, rect.top - pad);
  const right = Math.min(window.innerWidth - edge, rect.right + pad);
  const bottom = Math.min(window.innerHeight - edge, rect.bottom + pad);
  return { left, top, width: Math.max(0, right - left), height: Math.max(0, bottom - top) };
}

function dialogOrPopoverOpen(): boolean {
  if (document.querySelector('dialog[open]')) return true;
  try {
    return !!document.querySelector(':popover-open');
  } catch {
    return false;
  }
}

/**
 * The guided tour: a highlight ring and an explanation card. Nothing is blocked:
 * the page stays usable underneath, and Escape or Skip ends it at any step.
 */
export function Tour() {
  const { t } = useTranslation();
  const tour = useTour();
  const drafts = useLiveQuery(() => db.drafts.toArray(), []);
  const step = tour.active ? tour.steps[tour.index] : undefined;
  const part = step?.parts?.[tour.part];
  const targets = part?.targets ?? step?.targets;
  const avoidSelectors = part?.avoid ?? step?.avoid;
  const last = tour.index === tour.steps.length - 1 && (!step?.parts || tour.part === step.parts.length - 1);
  const [rect, setRect] = useState<DOMRect | null>(null);
  const [avoid, setAvoid] = useState<DOMRect[]>([]);
  // Phones: a sheet at the bottom, or at the top when the target is in the lower half (the export bar).
  const [sheetTop, setSheetTop] = useState(false);
  const [place, setPlace] = useState<CSSProperties | null>(null);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const card = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const returnFocus = useRef<Element | null>(null);

  const needsExamples = step?.id === 'generate' && drafts !== undefined && !hasShowableDrafts(drafts);
  const union = !!step?.union;

  // Focus goes back where it was when the tour ends.
  useEffect(() => {
    if (tour.active) {
      returnFocus.current = document.activeElement;
    } else if (returnFocus.current instanceof HTMLElement && document.contains(returnFocus.current)) {
      returnFocus.current.focus();
    }
  }, [tour.active]);

  // Each step opens its screen once; after that the user may go anywhere.
  useEffect(() => {
    if (!step || !targets) return;
    setFailed(false);
    if (window.location.hash !== href(step.route)) window.location.hash = href(step.route);
    let tries = 0;
    const find = setInterval(() => {
      const el = targets.map((s) => [...document.querySelectorAll(s)].find(visible)).find(Boolean);
      if (el || ++tries > 30) {
        clearInterval(find);
        const scrollEl = step.scrollTo ? [...document.querySelectorAll(step.scrollTo)].find(visible) : el;
        (scrollEl ?? el)?.scrollIntoView?.({ block: 'center', behavior: 'instant' as ScrollBehavior });
        setRect(targetRect(targets, union));
        setAvoid(avoidRects(avoidSelectors));
        requestAnimationFrame(() => heading.current?.focus());
      }
    }, 100);
    return () => clearInterval(find);
  }, [step, targets, union, avoidSelectors]);

  // Follow the target as the page scrolls, resizes or its content changes.
  const measure = useCallback(() => {
    if (!targets) return;
    setRect(targetRect(targets, union));
    setAvoid(avoidRects(avoidSelectors));
  }, [targets, union, avoidSelectors]);
  useEffect(() => {
    if (!step) return;
    let frame = 0;
    const later = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(measure);
    };
    window.addEventListener('scroll', later, true);
    window.addEventListener('resize', later);
    const timer = setInterval(measure, 500);
    return () => {
      window.removeEventListener('scroll', later, true);
      window.removeEventListener('resize', later);
      clearInterval(timer);
      cancelAnimationFrame(frame);
    };
  }, [step, measure]);

  // Never on top of what it explains: beside, below or above the target; a bottom sheet on phones.
  useLayoutEffect(() => {
    const el = card.current;
    if (!el || !step) return;
    if (window.innerWidth < 640) {
      setSheetTop(!!rect && rect.top + rect.height / 2 > window.innerHeight / 2);
      return setPlace(null);
    }
    const viewport = { width: window.innerWidth, height: window.innerHeight };
    const size = { width: el.offsetWidth, height: el.offsetHeight };
    setPlace(placeCard(rect, size, viewport, avoid, step.prefer));
  }, [rect, avoid, step, busy, failed, needsExamples, t]);

  // Ending, by Skip or Finish. Clearing the samples is offered afterwards by a banner on Contacts.
  const end = useCallback((how: 'skipped' | 'finished') => void endTour(how), []);
  const skip = useCallback(() => end(last ? 'finished' : 'skipped'), [end, last]);



  const primary = useCallback(async () => {
    if (!step || busy) return;
    if (step.id === 'sample') {
      setBusy(true);
      try {
        await loadSampleContacts();
        goTo(tour.index + 1);
      } catch {
        setFailed(true);
      } finally {
        setBusy(false);
      }
    } else if (needsExamples) {
      setBusy(true);
      try {
        rememberExamples(await writeExampleDrafts());
        goTo(tour.index + 1);
      } catch {
        setFailed(true);
      } finally {
        setBusy(false);
      }
    } else if (last) {
      end('finished');
    } else {
      forward();
    }
  }, [step, busy, needsExamples, last, tour.index, end]);


  // Escape skips; arrow keys and Enter move on while the tour card (or nothing) has focus.
  useEffect(() => {
    if (!step) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (dialogOrPopoverOpen()) return;
        e.preventDefault();
        skip();
        return;
      }
      const active = document.activeElement;
      const onCard = active === heading.current || active === card.current;
      const inCard = !!card.current?.contains(active);
      if (!inCard && active !== document.body) return;
      if (e.key === 'ArrowRight' || (e.key === 'Enter' && (onCard || active === document.body))) {
        e.preventDefault();
        void primary();
      } else if (e.key === 'ArrowLeft' && (tour.index > 0 || tour.part > 0) && !busy) {
        e.preventDefault();
        backward();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [step, skip, primary, tour.index, tour.part, busy]);

  if (!step) return null;

  const title = t(`tour.${step.id}.title`);
  const body = part
    ? t(part.body)
    : step.id === 'generate'
      ? t(needsExamples ? 'tour.generate.bodyExamples' : 'tour.generate.body')
      : t(`tour.${step.id}.body`);
  const action =
    step.id === 'sample'
      ? t(busy ? 'tour.sample.loading' : 'tour.sample.load')
      : needsExamples
        ? t(busy ? 'tour.generate.writing' : 'tour.generate.write')
        : t(last ? 'tour.finish' : 'tour.next');

  return (
    <>
      {rect && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed z-30 rounded-lg ring-4 ring-accent-600 ring-offset-2 ring-offset-white"
          style={ringBox(rect)}
        />
      )}
      <div
        ref={card}
        role="dialog"
        aria-modal="false"
        aria-labelledby="tour-title"
        aria-describedby="tour-body"
        className={`fixed z-30 rounded-xl border border-stone-200 bg-white p-4 shadow-xl ${place ? 'w-[22rem] max-w-[calc(100vw-1rem)]' : sheetTop ? 'inset-x-2 top-2' : 'inset-x-2 bottom-2'}`}
        style={place ?? undefined}
      >
        <p className="text-xs font-medium text-stone-600">
          {t('tour.stepOf', stepPosition(tour.steps, tour.index, tour.part))}
        </p>
        <h2 id="tour-title" ref={heading} tabIndex={-1} className="mt-1 font-semibold focus:outline-none">
          {title}
        </h2>
        <p id="tour-body" className="mt-1 text-sm text-stone-700">
          {body}
        </p>
        {failed && (
          <p role="alert" className="mt-2 text-sm text-red-800">
            {t(step.id === 'sample' ? 'contacts.sampleError' : 'tour.generate.failed')}
          </p>
        )}
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {(tour.index > 0 || tour.part > 0) && (
            <Button size="sm" variant="ghost" disabled={busy} onClick={backward}>
              {t('tour.back')}
            </Button>
          )}
          <span className="flex-1" />
          {!last && (
            <Button size="sm" variant="ghost" onClick={skip}>
              {t('tour.skip')}
            </Button>
          )}
          <Button size="sm" variant="primary" disabled={busy} onClick={() => void primary()}>
            {action}
          </Button>
        </div>
      </div>
    </>
  );
}
