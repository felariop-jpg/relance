import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { buildChatJobs, chatPrompt, chunk, readChatReply, saveChatDrafts, type ChatGroup, type ChatJob, type ChatProblem } from '../../ai/chat';
import { Banner } from '../../components/Banner';
import { Button } from '../../components/Button';
import { inputClass } from '../../components/Field';
import { Modal } from '../../components/Modal';
import { useSettings } from '../../db/settings';
import { useTemplates } from '../../db/hooks';
import { todayIso } from '../../lib/dates';
import { showToast } from '../../lib/toast';
import { href } from '../../nav';

/** Chats the person may already use. Plain links: Relance never connects to them. */
const CHATS = [
  ['Claude', 'https://claude.ai/new'],
  ['ChatGPT', 'https://chatgpt.com/'],
] as const;

/**
 * Writing drafts with the AI chat the person already uses, without an API key:
 * copy the request, paste it into the chat, paste the answer back. In parts of
 * ten people, so any chat can answer in one go.
 */
export function ChatDraftsDialog({ groups, onClose }: { groups: ChatGroup[]; onClose: () => void }) {
  const { t } = useTranslation();
  const settings = useSettings();
  const templates = useTemplates();
  const today = todayIso();
  const parts = useMemo(
    () => (templates ? chunk(buildChatJobs(groups, settings, templates, today)) : []),
    // The requests are built once, when the dialog opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [templates === undefined],
  );
  const [index, setIndex] = useState(0);
  // After a reading, the people whose answer couldn't be used get their own, shorter copy.
  const [retry, setRetry] = useState<ChatJob[] | null>(null);
  const [answer, setAnswer] = useState('');
  const [copied, setCopied] = useState(false);
  const [problems, setProblems] = useState<ChatProblem[]>([]);
  const [unreadable, setUnreadable] = useState(false);
  const [made, setMade] = useState(0);
  const [busy, setBusy] = useState(false);

  const jobs = retry ?? parts[index] ?? [];
  const prompt = useMemo(() => (jobs.length ? chatPrompt(jobs) : ''), [jobs]);
  const finished = parts.length > 0 && index >= parts.length && !retry;
  const total = parts.reduce((n, p) => n + p.length, 0);
  const name = (job: ChatJob) => [job.contact.firstName, job.contact.lastName].filter(Boolean).join(' ');

  async function copy() {
    try {
      await navigator.clipboard.writeText(prompt);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // The text stays selectable in the box below.
    }
  }

  async function read() {
    setBusy(true);
    const reading = readChatReply(answer, jobs);
    setUnreadable(reading.unreadable);
    if (!reading.unreadable) {
      const drafts = await saveChatDrafts(jobs, reading.outputs, settings, today);
      setMade((n) => n + drafts.length);
      setProblems(reading.problems);
      setAnswer('');
      const failed = jobs.filter((j) => reading.problems.some((p) => p.id === j.id));
      if (failed.length) {
        // Renumber, so the shorter copy starts at 1 again.
        setRetry(failed.map((j, i) => ({ ...j, id: String(i + 1) })));
      } else {
        setRetry(null);
        setIndex((i) => i + 1);
      }
    }
    setBusy(false);
  }

  function skipProblems() {
    setRetry(null);
    setProblems([]);
    setIndex((i) => i + 1);
  }

  function done() {
    if (made > 0) showToast({ tone: 'success', message: t('create.done', { count: made }) });
    onClose();
    if (made > 0) window.location.hash = href('review');
  }

  const footer = finished ? (
    <Button variant="primary" onClick={done}>
      {made > 0 ? t('chat.openReview') : t('common.close')}
    </Button>
  ) : (
    <>
      <Button onClick={made > 0 ? done : onClose}>{made > 0 ? t('chat.stopHere') : t('common.cancel')}</Button>
      {retry && (
        <Button variant="ghost" onClick={skipProblems}>
          {t('chat.skipThese')}
        </Button>
      )}
      <Button variant="primary" onClick={() => void read()} disabled={busy || !answer.trim()}>
        {t('chat.read')}
      </Button>
    </>
  );

  return (
    <Modal open onClose={made > 0 ? done : onClose} title={t('chat.title')} size="lg" footer={footer}>
      <div className="space-y-5">
        {parts.length === 0 && templates && <Banner tone="warning">{t('chat.nobody')}</Banner>}

        {finished ? (
          <Banner tone="success">{t('chat.finished', { count: made, total })}</Banner>
        ) : (
          jobs.length > 0 && (
            <>
              <p className="text-sm text-stone-700">{t('chat.intro')}</p>

              {retry ? (
                <Banner tone="warning" title={t('chat.someFailed', { count: retry.length })}>
                  <ul className="mt-1 list-disc pl-5">
                    {retry.map((job, i) => (
                      <li key={job.contact.id}>
                        {name(job)}
                        {': '}
                        {t(`chat.problem.${problems[i]?.reason ?? 'missing'}`)}
                      </li>
                    ))}
                  </ul>
                  <p className="mt-2">{t('chat.retryHint')}</p>
                </Banner>
              ) : (
                parts.length > 1 && (
                  <p className="text-sm font-medium">{t('chat.part', { n: index + 1, total: parts.length, count: jobs.length })}</p>
                )
              )}
              {made > 0 && !retry && <p className="text-sm text-stone-600">{t('chat.soFar', { count: made })}</p>}

              <section className="space-y-2">
                <h3 className="font-medium">{t('chat.step1')}</h3>
                <textarea readOnly rows={6} value={prompt} className={`${inputClass} font-mono text-xs`} onFocus={(e) => e.currentTarget.select()} aria-label={t('chat.step1')} />
                <div className="flex flex-wrap items-center gap-2">
                  <Button variant="primary" onClick={() => void copy()}>
                    {copied ? t('chat.copied') : t('chat.copy')}
                  </Button>
                  {CHATS.map(([label, url]) => (
                    <a
                      key={label}
                      href={url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="press inline-flex h-10 items-center rounded-md border border-stone-300 px-4 text-sm font-medium text-stone-800 hover:bg-stone-100"
                    >
                      {t('chat.open', { name: label })}
                    </a>
                  ))}
                </div>
                <p className="text-xs text-stone-600">{t('chat.privacy')}</p>
              </section>

              <section className="space-y-2">
                <h3 className="font-medium">{t('chat.step2')}</h3>
                <textarea
                  rows={6}
                  value={answer}
                  onChange={(e) => {
                    setAnswer(e.target.value);
                    setUnreadable(false);
                  }}
                  placeholder={t('chat.pastePlaceholder')}
                  className={`${inputClass} font-mono text-xs`}
                  aria-label={t('chat.step2')}
                />
                {unreadable && <Banner tone="error">{t('chat.unreadable')}</Banner>}
              </section>
            </>
          )
        )}
      </div>
    </Modal>
  );
}
