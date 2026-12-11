import { useEffect, useId, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Field, inputClass } from '../../components/Field';
import { USE_CASES, type UseCase } from '../../db/packs';
import { CONTACT_TYPES, type ContactType } from '../../db/schema';
import { modifySettings, useSettings } from '../../db/settings';
import { chooseUseCase } from '../../db/templates';
import { groupName } from '../../lib/groupNames';
import { showToast } from '../../lib/toast';
import { Section } from './Section';

const SAVE_DELAY_MS = 400;

/** What Relance is used for, and the names of the three contact groups. */
export function UseSection() {
  const { t } = useTranslation();
  const id = useId();
  const settings = useSettings();

  async function choose(useCase: UseCase) {
    if (useCase === settings.useCase) return;
    const added = await chooseUseCase(useCase);
    showToast({
      tone: 'success',
      message: added > 0 ? t('settings.use.added', { count: added, use: t(`useCases.${useCase}.name`) }) : t('settings.use.changed'),
    });
  }

  return (
    <Section id="use" title={t('settings.use.title')} description={<p>{t('settings.use.body')}</p>}>
      <fieldset>
        <legend className="sr-only">{t('useCases.question')}</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {USE_CASES.map((u) => (
            <label
              key={u}
              className="flex cursor-pointer items-start gap-3 rounded-lg border border-stone-300 p-3 has-[:checked]:border-stone-700 has-[:checked]:bg-stone-50 has-[:checked]:ring-1 has-[:checked]:ring-stone-700"
            >
              <input
                type="radio"
                name={`${id}-use`}
                className="mt-1 accent-accent-700"
                checked={(settings.useCase ?? 'business') === u}
                onChange={() => void choose(u)}
              />
              <span>
                <span className="block font-medium">{t(`useCases.${u}.name`)}</span>
                <span className="block text-sm text-stone-600">{t(`useCases.${u}.hint`)}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      <p className="mt-2 text-sm text-stone-600">{t('settings.use.keepHint')}</p>

      <h3 className="mt-6 font-medium">{t('settings.use.groupsTitle')}</h3>
      <p className="mt-1 text-sm text-stone-600">{t('settings.use.groupsHint')}</p>
      <div className="mt-3 grid gap-4 sm:grid-cols-3">
        {CONTACT_TYPES.map((type) => (
          <GroupNameField key={type} type={type} />
        ))}
      </div>
    </Section>
  );
}

function GroupNameField({ type }: { type: ContactType }) {
  const { t } = useTranslation();
  const id = useId();
  const settings = useSettings();
  const stored = settings.typeLabels?.[type] ?? '';
  const [value, setValue] = useState(stored);
  const dirty = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const latest = useRef(value);

  useEffect(() => {
    if (!dirty.current) {
      latest.current = stored;
      setValue(stored);
    }
  }, [stored]);

  const save = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    if (!dirty.current) return;
    const name = latest.current.trim();
    // A map: changed on the latest row, so another tab's edit to another group survives.
    void modifySettings((s) => {
      const labels = { ...(s.typeLabels ?? {}) };
      if (name) labels[type] = name;
      else delete labels[type];
      s.typeLabels = labels;
    }).then(() => {
      dirty.current = false;
    });
  };

  // The name the group has when this field is empty.
  const fallback = groupName(t, { useCase: settings.useCase ?? 'business', typeLabels: {} }, type);

  return (
    <Field id={id} label={t('settings.use.groupLabel', { name: fallback })}>
      <input
        id={id}
        className={inputClass}
        value={value}
        placeholder={fallback}
        maxLength={40}
        onChange={(e) => {
          dirty.current = true;
          latest.current = e.target.value;
          setValue(e.target.value);
          if (timer.current) clearTimeout(timer.current);
          timer.current = setTimeout(save, SAVE_DELAY_MS);
        }}
        onBlur={save}
      />
    </Field>
  );
}
