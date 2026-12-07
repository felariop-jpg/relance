// @vitest-environment jsdom
import 'fake-indexeddb/auto';
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { beforeEach, describe, expect, it } from 'vitest';
import '../../i18n';
import { db } from '../../db/db';
import { addContact, emptyContact } from '../../db/contacts';
import { ensureSettings, getSettings, updateSettings } from '../../db/settings';
import { ensureTemplatesSeeded } from '../../db/templates';
import { loadSampleContacts } from '../../lib/sample';
import { StartFreshBanner } from './StartFreshBanner';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const settle = () => act(async () => { for (let i = 0; i < 10; i++) await new Promise((r) => setTimeout(r, 10)); });

beforeEach(async () => {
  await Promise.all(db.tables.map((t) => t.clear()));
  await ensureSettings();
  await ensureTemplatesSeeded();
});

async function mount() {
  const host = document.createElement('div');
  document.body.appendChild(host);
  const root = createRoot(host);
  act(() => root.render(createElement(StartFreshBanner)));
  await settle();
  return {
    host,
    button: (text: string) => [...host.querySelectorAll('button')].find((b) => b.textContent === text) as HTMLButtonElement,
    unmount: () => {
      act(() => root.unmount());
      host.remove();
    },
  };
}

describe('StartFreshBanner', () => {
  it('shows only after the tour, while sample contacts remain', async () => {
    await loadSampleContacts(new Date(2026, 8, 28));
    const view = await mount();
    expect(view.host.textContent).toBe('');
    await act(() => updateSettings({ startFreshOffer: true }));
    await settle();
    expect(view.host.textContent).toContain('Start with your own contacts?');
    view.unmount();
  });

  it('removes the samples, keeps the user’s own contacts, and hides itself', async () => {
    await loadSampleContacts(new Date(2026, 8, 28));
    await addContact({ ...emptyContact(), firstName: 'Real', email: 'real@company.test' });
    await updateSettings({ startFreshOffer: true });
    const view = await mount();
    act(() => view.button('Start with my own contacts').click());
    await settle();
    expect((await db.contacts.toArray()).map((c) => c.firstName)).toEqual(['Real']);
    expect((await getSettings()).startFreshOffer).toBe(false);
    expect(view.host.textContent).toBe('');
    view.unmount();
  });

  it('can be dismissed, and then stays away', async () => {
    await loadSampleContacts(new Date(2026, 8, 28));
    await updateSettings({ startFreshOffer: true });
    const view = await mount();
    act(() => view.button('Keep them for now').click());
    await settle();
    expect((await getSettings()).startFreshOffer).toBe(false);
    expect(await db.contacts.count()).toBe(12);
    expect(view.host.textContent).toBe('');
    view.unmount();
  });
});
