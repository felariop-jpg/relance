// @vitest-environment jsdom
import 'fake-indexeddb/auto';
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { beforeEach, describe, expect, it } from 'vitest';
import '../i18n';
import { db } from '../db/db';
import { addContact, emptyContact } from '../db/contacts';
import { ensureSettings, getSettings, updateSettings } from '../db/settings';
import { loadSampleContacts } from '../lib/sample';
import { ClearSamplesChip, useSampleLeftovers } from './ClearSamples';

function Chip() {
  return createElement(ClearSamplesChip, { leftovers: useSampleLeftovers() });
}

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const settle = () => act(async () => { for (let i = 0; i < 10; i++) await new Promise((r) => setTimeout(r, 10)); });

beforeEach(async () => {
  await Promise.all(db.tables.map((t) => t.clear()));
  await ensureSettings();
  await addContact({ ...emptyContact(), firstName: 'Ann', email: 'ann@own.test' });
});

async function mount() {
  const host = document.createElement('div');
  document.body.appendChild(host);
  const root = createRoot(host);
  act(() => root.render(createElement(Chip)));
  await settle();
  return { host, unmount: () => { act(() => root.unmount()); host.remove(); } };
}

describe('Clear sample contacts', () => {
  it('is hidden when there are no samples', async () => {
    const { host, unmount } = await mount();
    expect(host.textContent).toBe('');
    unmount();
  });

  it('stays available after the Contacts banner was dismissed, and clears only the samples', async () => {
    await loadSampleContacts();
    await updateSettings({ startFreshOffer: false });
    const { host, unmount } = await mount();
    const button = host.querySelector('button')!;
    expect(button.textContent).toContain('Clear sample contacts');
    await act(async () => button.click());
    await settle();
    const left = await db.contacts.toArray();
    expect(left.map((c) => c.firstName)).toEqual(['Ann']);
    expect(host.textContent).toBe('');
    expect(window.location.hash).toBe('#/contacts');
    expect((await getSettings()).startFreshOffer).toBe(false);
    unmount();
  });
});
