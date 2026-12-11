import { beforeEach, describe, expect, it } from 'vitest';
import { emptyContact } from '../db/contacts';
import { db } from '../db/db';
import { templatesForUse } from '../db/packs';
import type { Contact } from '../db/schema';
import { ensureSettings } from '../db/settings';
import { defaultSettings } from '../db/settings-defaults';
import { groupFamilies } from '../db/templates';
import { buildChatJobs, chatPrompt, chunk, readChatReply, saveChatDrafts } from './chat';

const SENTINELS = ['Zyxwvut', 'secret.person@example.com', '+00 0000 0000'];
const person = (over: Partial<Contact>): Contact =>
  ({
    ...emptyContact(),
    id: over.firstName ?? 'x',
    lastName: SENTINELS[0],
    email: SENTINELS[1],
    phone: SENTINELS[2],
    notes: 'Opened a second studio in Porto.',
    createdAt: '',
    updatedAt: '',
    ...over,
  }) as Contact;

const settings = { ...defaultSettings('en'), senderName: 'Owen', signature: 'Owen' };
const templates = templatesForUse('business');
const spring = groupFamilies(templates, 'en').find((f) => f.family === 'spring-checkin')!;

beforeEach(async () => {
  await Promise.all(db.tables.map((t) => t.clear()));
  await ensureSettings();
});

describe('drafting with your own AI chat', () => {
  const ana = person({ firstName: 'Ana', country: 'PT', language: 'pt' });
  const ben = person({ firstName: 'Ben' });
  const stop = person({ firstName: 'Stop', doNotContact: true });
  const jobs = buildChatJobs([{ family: spring, contacts: [ana, ben, stop] }], settings, templates, '2027-04-08');

  it('builds one request per person, leaving out anyone marked "don’t email"', () => {
    expect(jobs.map((j) => j.contact.firstName)).toEqual(['Ana', 'Ben']);
    expect(jobs.map((j) => j.id)).toEqual(['1', '2']);
    expect(jobs[0].language).toBe('pt');
  });

  it('copies only what would be sent to the API: never a surname, email address or phone number', () => {
    const text = chatPrompt(jobs);
    for (const s of SENTINELS) expect(text).not.toContain(s);
    expect(text).toContain('Opened a second studio in Porto.');
    expect(text).toContain('JSON array');
    expect(text).not.toContain('call the save_draft tool');
  });

  it('splits long lists into parts any chat can answer', () => {
    expect(chunk([...Array(23).keys()]).map((p) => p.length)).toEqual([10, 10, 3]);
  });

  const good = (id: string, language: string, extra = {}) => ({
    id,
    subject: 'Hello',
    body: 'Hello,\n\nHow is the new studio going?\n\n{{signature}}',
    language,
    personalizationUsed: 'Used "Opened a second studio in Porto."',
    ...extra,
  });

  it('reads an answer wrapped in a code fence and a sentence, and checks each draft like an API reply', () => {
    const answer = `Here you go:\n\`\`\`json\n${JSON.stringify([good('1', 'pt'), good('2', 'fr')])}\n\`\`\`\nAnything else?`;
    const reading = readChatReply(answer, jobs);
    expect(reading.unreadable).toBe(false);
    expect([...reading.outputs.keys()]).toEqual(['1']);
    expect(reading.problems).toEqual([{ id: '2', reason: 'wrongLanguage' }]);
  });

  it('names what went wrong: missing, incomplete, dual gender form, or nothing readable', () => {
    expect(readChatReply(JSON.stringify([good('1', 'pt', { subject: '' })]), jobs).problems).toEqual([
      { id: '1', reason: 'unreadable' },
      { id: '2', reason: 'missing' },
    ]);
    expect(readChatReply(JSON.stringify([good('2', 'en', { body: 'Estaré encantado/a. {{signature}}' })]), jobs).problems).toContainEqual({ id: '2', reason: 'dualForm' });
    expect(readChatReply('Sorry, I can’t help with that.', jobs).unreadable).toBe(true);
  });

  it('saves good answers as normal drafts, with the sender’s details filled in on this device', async () => {
    const reading = readChatReply(JSON.stringify([good('1', 'pt'), good('2', 'en')]), jobs);
    const drafts = await saveChatDrafts(jobs, reading.outputs, settings, '2027-04-08');
    expect(drafts).toHaveLength(2);
    expect(drafts[0]).toMatchObject({ source: 'chat', status: 'generated', language: 'pt' });
    expect(drafts[0].body).toContain('Owen');
    expect(drafts[0].body).not.toContain('{{signature}}');
    expect(JSON.parse(drafts[0].payloadJson!).messages[0].content).not.toContain(SENTINELS[1]);
    expect(await db.drafts.count()).toBe(2);
  });
});
