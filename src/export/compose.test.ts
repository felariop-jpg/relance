import { describe, expect, it } from 'vitest';
import { composeUrl } from './compose';

const draft = { to: 'anna.berg@example.com', subject: 'Un petit bonjour & merci', body: 'Bonjour Anna,\n\nÀ bientôt ?\n\nOwen' };

describe('composeUrl', () => {
  it('fills the email program with address, subject and body, line breaks as CRLF', () => {
    const url = composeUrl('app', draft);
    expect(url.startsWith('mailto:anna.berg@example.com?')).toBe(true);
    const params = new URLSearchParams(url.split('?')[1]);
    expect(params.get('subject')).toBe(draft.subject);
    expect(params.get('body')).toBe('Bonjour Anna,\r\n\r\nÀ bientôt ?\r\n\r\nOwen');
  });

  it('opens the compose page of Gmail and Outlook, with every value encoded', () => {
    for (const [target, host, subjectKey] of [
      ['gmail', 'mail.google.com', 'su'],
      ['outlook', 'outlook.live.com', 'subject'],
      ['outlookWork', 'outlook.office.com', 'subject'],
    ] as const) {
      const url = new URL(composeUrl(target, draft));
      expect(url.host).toBe(host);
      expect(url.searchParams.get('to')).toBe(draft.to);
      expect(url.searchParams.get(subjectKey)).toBe(draft.subject);
      expect(url.searchParams.get('body')).toContain('À bientôt ?');
    }
  });

  it('works without an address (the person types it there)', () => {
    expect(composeUrl('app', { ...draft, to: '' }).startsWith('mailto:?subject=')).toBe(true);
  });
});
