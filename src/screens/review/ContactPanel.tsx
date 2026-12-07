import { useTranslation } from 'react-i18next';
import type { Contact, Draft, Template } from '../../db/schema';
import { countryName } from '../../lib/country';
import { formatDate, formatSince } from '../../lib/dates';
import { daysSince } from '../../lib/schedule';
import { TypeBadge } from '../contacts/badges';
import { contactName } from '../contacts/ContactTable';
import { pastDrafts } from './panelData';

/**
 * Wide screens only: the selected draft's contact, beside the card, so the
 * draft can be checked against the notes without leaving Review.
 */
export function ContactPanel({
  draft,
  contact,
  drafts,
  templates,
}: {
  draft: Draft;
  contact: Contact | undefined;
  drafts: Draft[];
  templates: Map<string, Template>;
}) {
  const { t, i18n } = useTranslation();
  const locale = i18n.language;
  if (!contact) {
    return (
      <aside className="rounded-xl border border-stone-200 bg-white p-4 text-sm text-stone-600">{t('review.deletedContact')}</aside>
    );
  }
  const past = pastDrafts(drafts, draft);
  const extra = (['whereMet', 'openThread', 'serviceHistory'] as const).filter((f) => contact[f].trim());

  return (
    <aside aria-labelledby="panel-name" className="rounded-xl border border-stone-200 bg-white text-sm">
      <div className="border-b border-stone-100 px-4 py-3">
        <p className="text-xs font-semibold tracking-wide text-stone-600 uppercase">{t('review.panel.title')}</p>
        <h2 id="panel-name" className="mt-1 text-base font-semibold">
          {contactName(contact)}
        </h2>
        {contact.company && <p className="text-stone-600">{contact.company}</p>}
      </div>
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 border-b border-stone-100 px-4 py-3">
        <dt className="text-stone-600">{t('fields.contactType')}</dt>
        <dd>
          <TypeBadge type={contact.contactType} />
        </dd>
        <dt className="text-stone-600">{t('fields.country')}</dt>
        <dd>{contact.country ? countryName(contact.country, locale) : <span className="text-stone-600">{t('review.panel.none')}</span>}</dd>
        <dt className="text-stone-600">{t('fields.lastContacted')}</dt>
        <dd>
          {contact.lastContacted ? (
            <>
              {formatDate(contact.lastContacted, locale)}{' '}
              <span className="text-stone-600">({formatSince(daysSince(contact.lastContacted, new Date()), locale)})</span>
            </>
          ) : (
            <span className="text-stone-600">{t('due.never')}</span>
          )}
        </dd>
      </dl>
      <div className="space-y-3 border-b border-stone-100 px-4 py-3">
        <div>
          <h3 className="font-medium">{t('fields.notes')}</h3>
          {contact.notes.trim() ? (
            <p className="mt-1 whitespace-pre-wrap text-stone-800">{contact.notes}</p>
          ) : (
            <p className="mt-1 text-amber-900">{t('review.panel.noNotes')}</p>
          )}
        </div>
        {extra.map((field) => (
          <div key={field}>
            <h3 className="font-medium">{t(`fields.${field}`)}</h3>
            <p className="mt-1 whitespace-pre-wrap text-stone-800">{contact[field]}</p>
          </div>
        ))}
      </div>
      <div className="px-4 py-3">
        <h3 className="font-medium">{t('review.panel.past')}</h3>
        {past.length === 0 ? (
          <p className="mt-1 text-stone-600">{t('review.panel.noPast')}</p>
        ) : (
          <ul className="mt-1 space-y-2">
            {past.map((d) => (
              <li key={d.id}>
                <span className="block text-stone-800">{templates.get(d.templateId)?.name ?? t('review.panel.unknownTemplate')}</span>
                <span className="block text-xs text-stone-600">
                  {[
                    formatDate(d.createdAt.slice(0, 10), locale),
                    t(`review.status.${d.status}`),
                    d.sentAt
                      ? t('review.sent.sentOn', { date: formatDate(d.sentAt, locale) })
                      : d.exportedAt
                        ? t('review.exported', { date: formatDate(d.exportedAt.slice(0, 10), locale) })
                        : null,
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </aside>
  );
}
