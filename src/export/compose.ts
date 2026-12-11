/**
 * Opens a finished draft in the person's own email program, filled in and
 * waiting for them to press Send. Relance sends nothing: these are plain links,
 * the same as clicking an email address on a web page. This is the only file
 * allowed to build such links (see src/guards.test.ts).
 */

export const COMPOSE_TARGETS = ['app', 'gmail', 'outlook', 'outlookWork'] as const;
export type ComposeTarget = (typeof COMPOSE_TARGETS)[number];

export interface ComposeInput {
  to: string;
  subject: string;
  body: string;
}

const enc = (text: string) => encodeURIComponent(text);
/** Email programs expect CRLF line breaks in a pre-filled body. */
const crlf = (text: string) => text.replace(/\r?\n/g, '\r\n');

export function composeUrl(target: ComposeTarget, { to, subject, body }: ComposeInput): string {
  const s = enc(subject);
  const b = enc(crlf(body));
  switch (target) {
    case 'app':
      return `mailto:${enc(to).replace(/%40/g, '@')}?subject=${s}&body=${b}`;
    case 'gmail':
      return `https://mail.google.com/mail/?view=cm&fs=1&to=${enc(to)}&su=${s}&body=${b}`;
    case 'outlook':
      return `https://outlook.live.com/mail/0/deeplink/compose?to=${enc(to)}&subject=${s}&body=${b}`;
    case 'outlookWork':
      return `https://outlook.office.com/mail/deeplink/compose?to=${enc(to)}&subject=${s}&body=${b}`;
  }
}

/**
 * Follows the link the way a click on it would. The email program (or the web
 * page of the person's own email account) opens; nothing is sent from here.
 */
export function openCompose(target: ComposeTarget, input: ComposeInput): void {
  const a = document.createElement('a');
  a.href = composeUrl(target, input);
  if (target !== 'app') {
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
  }
  document.body.append(a);
  a.click();
  a.remove();
}
