import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { CARD, WRAP } from './parts';

/** The 15-second film, in the interface language (French or English). */
function useFilm() {
  const { i18n } = useTranslation();
  const lang = i18n.language?.startsWith('fr') ? 'fr' : 'en';
  return { src: `./film/relance-film-${lang}.mp4`, poster: `./film/poster-${lang}.jpg` };
}

function PlayIcon({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" className={className} fill="currentColor">
      <path d="M4.5 2.8v10.4a.6.6 0 00.9.5l8.2-5.2a.6.6 0 000-1L5.4 2.3a.6.6 0 00-.9.5z" />
    </svg>
  );
}

/**
 * "Watch the film" in the hero: opens the film full screen, with sound and the
 * browser's own controls. Escape, ✕ or a click outside the picture close it.
 */
export function FilmButton() {
  const { t } = useTranslation();
  const film = useFilm();
  const dialog = useRef<HTMLDialogElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (open && !d.open) {
      d.showModal();
      void video.current?.play().catch(() => undefined);
    }
    if (!open && d.open) d.close();
  }, [open]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="press inline-flex items-center gap-2.5 bg-[#0a0a0a]/60 px-4 py-3 font-display text-xl whitespace-nowrap text-[#ededed] shadow-[0_0_0_1px_rgba(255,255,255,0.3)] backdrop-blur-sm hover:shadow-[0_0_0_1px_rgba(255,255,255,0.55)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ff6b45]"
      >
        <PlayIcon className="h-[0.7em] w-[0.7em] text-[#ff6b45]" />
        {t('site.film.watch')}
      </button>
      <dialog
        ref={dialog}
        aria-label={t('site.film.label')}
        onClose={() => {
          video.current?.pause();
          setOpen(false);
        }}
        onClick={(e) => {
          if (e.target === e.currentTarget) setOpen(false);
        }}
        className="film-dialog m-0 h-full max-h-none w-full max-w-none bg-[#000]/92 p-0 text-[#ededed] backdrop:bg-[#000]/80"
      >
        {open && (
          <div className="flex h-full w-full items-center justify-center p-4 sm:p-10" onClick={(e) => e.target === e.currentTarget && setOpen(false)}>
            <video
              ref={video}
              src={film.src}
              poster={film.poster}
              controls
              playsInline
              aria-label={t('site.film.label')}
              className="max-h-full w-full max-w-[1400px] rounded-xl bg-[#000] shadow-[0_0_0_1px_rgba(255,255,255,0.145)]"
            >
              {t('site.film.noVideo')}
            </video>
          </div>
        )}
        <button
          type="button"
          onClick={() => setOpen(false)}
          aria-label={t('site.film.close')}
          className="absolute top-4 right-4 flex h-11 w-11 items-center justify-center rounded-full bg-[#1f1f1f] text-xl text-[#ededed] hover:bg-[#2a2a2a] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ff6b45]"
        >
          <svg viewBox="0 0 16 16" aria-hidden="true" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8">
            <path d="M3.5 3.5l9 9M12.5 3.5l-9 9" />
          </svg>
        </button>
      </dialog>
    </>
  );
}

/** The film on a page, inline: nothing loads until the visitor presses play. */
export function FilmSection() {
  const { t } = useTranslation();
  const film = useFilm();
  return (
    <section className="pb-24">
      <div className={`${WRAP} reveal`}>
        <div className={`${CARD} overflow-hidden`}>
          <video
            src={film.src}
            poster={film.poster}
            controls
            playsInline
            preload="none"
            aria-label={t('site.film.label')}
            className="block aspect-video w-full bg-[#000]"
          >
            {t('site.film.noVideo')}
          </video>
        </div>
        <p className="mt-4 font-mono text-[13px] text-[#999]">{t('site.film.caption')}</p>
      </div>
    </section>
  );
}
