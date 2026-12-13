import { useGroupName } from '../../lib/groups';
import { useLiveQuery } from 'dexie-react-hooks';
import { useId, useMemo, useRef, useState, type FormEvent } from 'react';
import { db } from '../../db/db';
import { useTranslation } from 'react-i18next';
import { HelpTip } from '../../components/HelpTip';
import { Banner } from '../../components/Banner';
import { Button } from '../../components/Button';
import { Field, inputClass } from '../../components/Field';
import { Checkbox } from '../../components/Checkbox';
import { TrashIcon } from '../../components/icons';
import { Modal } from '../../components/Modal';
import {
  addContact,
  changedFields,
  contactToInput,
  emptyContact,
  normalizeContact,
  updateContact,
  validateContact,
  type ContactErrors,
} from '../../db/contacts';
import {
  CONTACT_TYPES,
  LANGUAGES,
  type Contact,
  type ContactInput,
  type ContactType,
  type Lang,
  type Settings,
} from '../../db/schema';
import { countryOptions } from '../../lib/country';
import { recentMonthYear, todayIso } from '../../lib/dates';
import { languageForCountry } from '../../lib/language';

/** Add (contact = null) or edit a contact. Mount it only while it should be open. */
export function ContactForm({
  contact,
  settings,
  initialDraft,
  onClose,
  onDiscard,
  onDeleteRequest,
}: {
  contact: Contact | null;
  settings: Settings;
  /** Restores unsaved edits after an Undo. */
  initialDraft?: ContactInput;
  onClose: () => void;
  /** Called instead of onClose when closing would lose edits; the caller offers Undo. */
  onDiscard: (unsaved: ContactInput) => void;
  onDeleteRequest: (contact: Contact) => void;
}) {
  const { t, i18n } = useTranslation();
  const groupLabel = useGroupName();
  const id = useId();
  const initial = useMemo(() => (contact ? contactToInput(contact) : emptyContact()), [contact]);
  const [draft, setDraft] = useState<ContactInput>(initialDraft ?? initial);
  const [errors, setErrors] = useState<ContactErrors>({});
  const [saving, setSaving] = useState(false);
  const [saveFailed, setSaveFailed] = useState<false | 'error' | 'gone'>(false);
  // "Save and add another": set just before submitting, read once by submit().
  const addAnother = useRef(false);
  const formRef = useRef<HTMLFormElement>(null);
  const [lastAdded, setLastAdded] = useState<string | null>(null);

  const countries = useMemo(() => countryOptions(i18n.language), [i18n.language]);
  // Another contact with the same address (any capitals): imports skip those, so
  // the form says so too. A warning, not a block: two people can share one inbox.
  const typedEmail = draft.email.trim().toLowerCase();
  const sameEmail = useLiveQuery(
    async () =>
      typedEmail.includes('@')
        ? (await db.contacts.where('email').equalsIgnoreCase(typedEmail).toArray()).find((c) => c.id !== contact?.id) ?? null
        : null,
    [typedEmail, contact?.id],
  );
  const dirty =
    JSON.stringify(normalizeContact(draft)) !== JSON.stringify(normalizeContact(initial));

  const set = <K extends keyof ContactInput>(key: K, value: ContactInput[K]) =>
    setDraft((d) => ({ ...d, [key]: value }));

  const requestClose = () => (dirty ? onDiscard(draft) : onClose());

  async function submit(e: FormEvent) {
    e.preventDefault();
    const another = addAnother.current;
    addAnother.current = false;
    const found = validateContact(draft);
    setErrors(found);
    const firstInvalid = (['firstName', 'email', 'lastContacted'] as const).find((k) => found[k]);
    if (firstInvalid) {
      document.getElementById(`${id}-${firstInvalid}`)?.focus();
      return;
    }
    setSaving(true);
    setSaveFailed(false);
    try {
      if (contact) {
        // Only what was changed in this form: edits made meanwhile in another
        // tab (or by an export) to other fields are kept.
        const saved = await updateContact(contact.id, changedFields(initial, draft));
        if (!saved) {
          setSaveFailed('gone');
          setSaving(false);
          return;
        }
      } else await addContact(draft);
      if (another && !contact) {
        // Keep the form open and empty for the next person.
        setLastAdded([draft.firstName.trim(), draft.lastName.trim()].filter(Boolean).join(' '));
        setDraft(emptyContact());
        setErrors({});
        setSaving(false);
        document.getElementById(`${id}-firstName`)?.focus();
        return;
      }
      onClose();
    } catch {
      setSaveFailed('error');
      setSaving(false);
    }
  }

  const fid = (name: string) => `${id}-${name}`;
  const described = (name: string, hasHint: boolean) =>
    errors[name as keyof ContactErrors] ? `${fid(name)}-error` : hasHint ? `${fid(name)}-hint` : undefined;

  const text = (name: 'firstName' | 'lastName' | 'email' | 'phone' | 'company' | 'whereMet', type = 'text', className?: string) => (
    <Field
      id={fid(name)}
      className={className}
      label={
        <>
          {t(`fields.${name}`)}
          {name === 'firstName' && (
            <span className="ml-1 font-normal text-stone-600">({t('common.required')})</span>
          )}
        </>
      }
      error={
        errors[name as keyof ContactErrors] &&
        t(name === 'firstName' ? 'form.firstNameRequired' : 'form.emailInvalid')
      }
    >
      <input
        id={fid(name)}
        type={type}
        className={inputClass}
        value={draft[name]}
        onChange={(e) => set(name, e.target.value)}
        aria-invalid={Boolean(errors[name as keyof ContactErrors])}
        aria-describedby={described(name, false)}
        autoComplete="off"
        data-autofocus={name === 'firstName' && !contact ? true : undefined}
      />
    </Field>
  );

  const footer = (
    <>
      {contact && (
        <Button
          variant="ghost"
          className="mr-auto text-red-700 hover:bg-red-50"
          onClick={() => onDeleteRequest(contact)}
        >
          <TrashIcon />
          {t('form.deleteContact')}
        </Button>
      )}
      <Button onClick={requestClose}>{t('common.cancel')}</Button>
      {!contact && (
        // type="button" so that Enter in a field still means plain Save.
        <Button
          disabled={saving}
          onClick={() => {
            addAnother.current = true;
            formRef.current?.requestSubmit();
          }}
        >
          {t('form.saveAndAddAnother')}
        </Button>
      )}
      <Button variant="primary" type="submit" form={fid('form')} disabled={saving}>
        {t('common.save')}
      </Button>
    </>
  );

  const autoLanguage = t(`languages.${languageForCountry(draft.country, settings)}`);

  return (
    <Modal
      open
      onClose={requestClose}
      title={contact ? t('form.editTitle') : t('form.addTitle')}
      footer={footer}
    >
      <form id={fid('form')} ref={formRef} onSubmit={submit} noValidate className="space-y-4">
        {lastAdded && !saveFailed && (
          <p role="status" className="rounded-md bg-stone-100 px-3 py-2 text-sm text-stone-800">
            {t('form.addedNext', { name: lastAdded })}
          </p>
        )}
        {saveFailed && (
          <Banner tone="error">{saveFailed === 'gone' ? t('form.deletedElsewhere') : t('form.saveFailed')}</Banner>
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          {text('firstName')}
          {text('lastName')}
          <div>
            {text('email', 'email')}
            {sameEmail && !errors.email && (
              <p role="status" className="mt-1 text-sm text-amber-800">
                {t('form.sameEmail', { name: [sameEmail.firstName, sameEmail.lastName].filter(Boolean).join(' ') })}
              </p>
            )}
          </div>
          {text('phone', 'tel')}
          {text('company', 'text', 'sm:col-span-2')}

          {/* Notes matter most (every draft is built from them), so they come right after Company. */}
          <Field id={fid('notes')} label={t('fields.notes')} hint={t('form.notesHint')} className="sm:col-span-2">
            <textarea
              id={fid('notes')}
              rows={5}
              className={inputClass}
              value={draft.notes}
              onChange={(e) => set('notes', e.target.value)}
              aria-describedby={described('notes', true)}
            />
          </Field>

          <Field id={fid('country')} label={t('fields.country')}>
            <select
              id={fid('country')}
              className={inputClass}
              value={draft.country}
              onChange={(e) => set('country', e.target.value)}
            >
              <option value="">{t('form.countryNone')}</option>
              {draft.country && !countries.some((c) => c.code === draft.country) && (
                <option value={draft.country}>{draft.country}</option>
              )}
              {countries.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.name}
                </option>
              ))}
            </select>
          </Field>

          <Field id={fid('language')} label={t('fields.language')} hint={t('form.languageHint')}>
            <select
              id={fid('language')}
              className={inputClass}
              value={draft.language ?? ''}
              onChange={(e) => set('language', (e.target.value || null) as Lang | null)}
              aria-describedby={described('language', true)}
            >
              <option value="">{t('form.languageAuto', { language: autoLanguage })}</option>
              {LANGUAGES.map((lang) => (
                <option key={lang} value={lang}>
                  {t(`languages.${lang}`)}
                </option>
              ))}
            </select>
          </Field>

          <Field id={fid('contactType')} label={t('fields.contactType')}>
            <select
              id={fid('contactType')}
              className={inputClass}
              value={draft.contactType}
              onChange={(e) => set('contactType', e.target.value as ContactType)}
            >
              {CONTACT_TYPES.map((type) => (
                <option key={type} value={type}>
                  {groupLabel(type)}
                </option>
              ))}
            </select>
          </Field>

          <Field
            id={fid('lastContacted')}
            label={t('fields.lastContacted')}
            hint={t('form.lastContactedHint')}
            error={errors.lastContacted && t('form.dateInvalid')}
          >
            <input
              id={fid('lastContacted')}
              type="date"
              className={inputClass}
              max={todayIso()}
              value={draft.lastContacted ?? ''}
              onChange={(e) => set('lastContacted', e.target.value || null)}
              aria-invalid={Boolean(errors.lastContacted)}
              aria-describedby={described('lastContacted', true)}
            />
          </Field>

          <Field id={fid('externalId')} label={t('fields.externalId')} hint={t('form.externalIdHint')}>
            <input
              id={fid('externalId')}
              className={inputClass}
              value={draft.externalId}
              onChange={(e) => set('externalId', e.target.value)}
              aria-describedby={described('externalId', true)}
              autoComplete="off"
            />
          </Field>
        </div>

        <Field id={fid('whereMet')} label={t('fields.whereMet')} hint={t('form.whereMetHint', { when: recentMonthYear(i18n.language) })}>
          <input
            id={fid('whereMet')}
            className={inputClass}
            value={draft.whereMet}
            onChange={(e) => set('whereMet', e.target.value)}
            aria-describedby={described('whereMet', true)}
            autoComplete="off"
          />
        </Field>

        <Field
          id={fid('openThread')}
          label={t('fields.openThread')}
          hint={t('form.openThreadHint')}
          help={<HelpTip topic={t('fields.openThread')}>{t('help.leftOpen')}</HelpTip>}
        >
          <input
            id={fid('openThread')}
            className={inputClass}
            value={draft.openThread}
            placeholder={t('form.openThreadPlaceholder')}
            onChange={(e) => set('openThread', e.target.value)}
            aria-describedby={described('openThread', true)}
            autoComplete="off"
          />
        </Field>

        <Field
          id={fid('serviceHistory')}
          label={t('fields.serviceHistory')}
          hint={t('form.serviceHistoryHint')}
        >
          <textarea
            id={fid('serviceHistory')}
            rows={3}
            className={inputClass}
            value={draft.serviceHistory}
            onChange={(e) => set('serviceHistory', e.target.value)}
            aria-describedby={described('serviceHistory', true)}
          />
        </Field>

        <fieldset className="rounded-lg border border-stone-200 p-4">
          <legend className="px-1 text-sm font-medium">{t('form.hold.title')}</legend>
          <p className="mb-3 text-sm text-stone-600">{t('form.hold.hint')}</p>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field id={fid('pausedUntil')} label={t('fields.pausedUntil')} hint={t('form.hold.pausedHint')}>
              <input
                id={fid('pausedUntil')}
                type="date"
                className={inputClass}
                min={todayIso()}
                value={draft.pausedUntil ?? ''}
                disabled={draft.doNotContact}
                onChange={(e) => set('pausedUntil', e.target.value || null)}
                aria-describedby={described('pausedUntil', true)}
              />
            </Field>
            <label className="flex items-start gap-2.5 pt-7 text-sm">
              <Checkbox
                className="mt-0.5"
                checked={draft.doNotContact}
                onChange={(e) => set('doNotContact', e.target.checked)}
              />
              <span>
                <span className="font-medium">{t('fields.doNotContact')}</span>
                <span className="block text-stone-600">{t('form.hold.stopHint')}</span>
              </span>
            </label>
          </div>
        </fieldset>
      </form>
    </Modal>
  );
}
