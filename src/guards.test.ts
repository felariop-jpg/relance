import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return files(path);
    return /\.(ts|tsx)$/.test(path) && !path.endsWith('.test.ts') && !path.endsWith('.test.tsx') ? [path] : [];
  });
}

const sources = files('src').map((path) => ({ path, text: readFileSync(path, 'utf8') }));
const COMPOSE = join('src', 'export', 'compose.ts');

describe('hard constraint 2: the app cannot send email', () => {
  it('has no mail-sending code or services anywhere', () => {
    const forbidden = /smtp|nodemailer|sendmail|mailto:|sendgrid|mailgun|postmark|sendinblue|api\.brevo\.com|mandrill|ses\.amazonaws|gmail\.googleapis|graph\.microsoft/i;
    // compose.ts may build links that open a draft in the person's own email program (they press Send).
    const hits = sources.filter((s) => s.path !== COMPOSE && forbidden.test(s.text)).map((s) => s.path);
    expect(hits).toEqual([]);
  });

  it('only opens drafts in the person\'s own email program, and sends nothing itself', () => {
    const compose = sources.find((s) => s.path === COMPOSE);
    expect(compose).toBeDefined();
    const text = compose!.text;
    expect(/smtp|nodemailer|sendmail|sendgrid|mailgun|postmark|sendinblue|brevo|mandrill|ses\.amazonaws|googleapis|graph\.microsoft/i.test(text)).toBe(false);
    expect(/\bfetch\(|XMLHttpRequest|sendBeacon|WebSocket|EventSource/.test(text)).toBe(false);
    // Only the compose pages of the person's own mail service; no API hosts.
    const hosts = [...text.matchAll(/https:\/\/([a-z0-9.-]+)/gi)].map((m) => m[1]).sort();
    expect([...new Set(hosts)]).toEqual(['mail.google.com', 'outlook.live.com', 'outlook.office.com']);
  });

  it('has no dependency that can send email', () => {
    const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
    const deps = Object.keys({ ...pkg.dependencies, ...pkg.devDependencies });
    expect(deps.filter((d) => /mail|smtp|brevo|sendinblue|postmark|resend/i.test(d))).toEqual([]);
  });
});

describe('hard constraint 3: the only outbound call is the Anthropic API', () => {
  it('ships a Content-Security-Policy that only allows the app itself and api.anthropic.com', () => {
    const config = readFileSync('vite.config.ts', 'utf8');
    expect(config).toContain(`"connect-src 'self' https://api.anthropic.com"`);
    expect(config).toContain(`"default-src 'self'"`);
  });

  it('never calls fetch; the only network use is the Anthropic SDK', () => {
    const fetchers = sources.filter((s) => /\bfetch\(/.test(s.text)).map((s) => s.path);
    expect(fetchers).toEqual([]);
    const sdkUsers = sources.filter((s) => s.text.includes("@anthropic-ai/sdk")).map((s) => s.path);
    expect(sdkUsers).toEqual(['src/ai/anthropic.ts']);
  });
});

describe('hard constraint 1: static site, no backend', () => {
  it('has no server code or server dependencies', () => {
    const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
    const deps = Object.keys(pkg.dependencies);
    expect(deps.filter((d) => /^(express|fastify|koa|@hapi\/.*|next|nuxt|firebase|@supabase\/.*|mongoose|pg|prisma|@prisma\/.*)$/.test(d))).toEqual([]);
  });
});
