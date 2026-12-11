import { db } from '../db/db';
import { newDraft } from '../db/drafts';
import type { Contact, Draft, Lang, Settings, Template } from '../db/schema';
import { canUseTemplate, otherTemplatesFor, pickVersion, type TemplateFamily } from '../db/templates';
import { resolveLanguage } from '../lib/language';
import { fillPlaceholders, placeholderValues } from '../lib/placeholders';
import { dualForm } from './engine';
import { buildPromptData, buildRequest, SYSTEM_PROMPT, type PromptData } from './prompt';
import { notesAvailable } from './redact';
import { draftOutputSchema, TOOL_NAME, type DraftOutput } from './schema';

/**
 * Drafting without an API key: Relance builds the same request it would send
 * to the API (the same allowlisted, redacted contact data), the person pastes
 * it into the AI chat they already use (Claude, ChatGPT…), and pastes the
 * answer back. Relance never connects to that chat: the person carries the
 * text across, and sees every word of it before they do.
 */

/** Items per copy: long enough to save time, short enough for any chat to answer in one go. */
export const CHAT_BATCH_SIZE = 10;

export interface ChatJob {
  /** Short id the chat repeats back, so answers find their contact. */
  id: string;
  contact: Contact;
  template: Template;
  language: Lang;
  data: PromptData;
}

export interface ChatGroup {
  family: TemplateFamily;
  contacts: Contact[];
}

type ChatSettings = Settings;

export function buildChatJobs(groups: ChatGroup[], settings: ChatSettings, templates: Template[], today: string): ChatJob[] {
  const jobs: ChatJob[] = [];
  for (const { family, contacts } of groups) {
    for (const contact of contacts) {
      if (contact.doNotContact) continue;
      const language = resolveLanguage(contact, settings);
      const template = pickVersion(family, language);
      if (!template || !canUseTemplate(template, contact, settings.withheldFields)) continue;
      const otherTemplates = otherTemplatesFor(templates, template.family, language);
      const data = buildPromptData({ contact, template, settings, today, otherTemplates });
      jobs.push({ id: String(jobs.length + 1), contact, template, language, data });
    }
  }
  return jobs;
}

export function chunk<T>(items: T[], size = CHAT_BATCH_SIZE): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
}

/** The text the person copies: the shared rules, then one item per contact, then the answer format. */
export function chatPrompt(jobs: ChatJob[]): string {
  const rules = SYSTEM_PROMPT.replace(`Output: call the ${TOOL_NAME} tool once.`, 'Output: as described at the end of this message.');
  const items = jobs.map((job) => ({ id: job.id, ...job.data }));
  return [
    rules,
    '',
    `Below are ${jobs.length} separate requests. Write one email for each, following every rule above, each one on its own as if it were the only one.`,
    '',
    JSON.stringify(items, null, 2),
    '',
    'Answer with ONLY a JSON array, with no other text before or after it, one object per request, in the same order:',
    '[{"id": "<the request\'s id>", "subject": "…", "body": "…", "language": "<the request\'s language>", "personalizationUsed": "…"}]',
    'The body is plain text with \\n for line breaks. Keep the {{signature}} token as its own last line.',
  ].join('\n');
}

export interface ChatProblem {
  id: string;
  reason: 'missing' | 'unreadable' | 'wrongLanguage' | 'dualForm';
}

export interface ChatReading {
  outputs: Map<string, DraftOutput>;
  problems: ChatProblem[];
  /** Nothing in the pasted text could be read as an answer at all. */
  unreadable: boolean;
}

/** Finds the JSON array in what the chat answered (it may add a code fence or a sentence). */
function extractArray(text: string): unknown[] | null {
  const cleaned = text.replace(/```(?:json)?/gi, '');
  const start = cleaned.indexOf('[');
  const end = cleaned.lastIndexOf(']');
  if (start < 0 || end <= start) return null;
  try {
    const value = JSON.parse(cleaned.slice(start, end + 1));
    return Array.isArray(value) ? value : null;
  } catch {
    return null;
  }
}

/** Checks each answer exactly as an API reply is checked: shape, language, no dual gender forms. */
export function readChatReply(text: string, jobs: ChatJob[]): ChatReading {
  const items = extractArray(text);
  if (!items) return { outputs: new Map(), problems: jobs.map((j) => ({ id: j.id, reason: 'missing' })), unreadable: true };
  const byId = new Map<string, unknown>();
  items.forEach((item, i) => {
    const id = item && typeof item === 'object' && 'id' in item ? String((item as { id: unknown }).id) : String(i + 1);
    if (!byId.has(id)) byId.set(id, item);
  });
  const outputs = new Map<string, DraftOutput>();
  const problems: ChatProblem[] = [];
  for (const job of jobs) {
    const raw = byId.get(job.id);
    if (raw === undefined) {
      problems.push({ id: job.id, reason: 'missing' });
      continue;
    }
    const parsed = draftOutputSchema.safeParse(raw);
    if (!parsed.success) {
      problems.push({ id: job.id, reason: 'unreadable' });
      continue;
    }
    if (parsed.data.language !== job.language) {
      problems.push({ id: job.id, reason: 'wrongLanguage' });
      continue;
    }
    if (dualForm(`${parsed.data.subject}\n${parsed.data.body}`)) {
      problems.push({ id: job.id, reason: 'dualForm' });
      continue;
    }
    outputs.set(job.id, parsed.data);
  }
  return { outputs, problems, unreadable: false };
}

/** Saves the drafts that were read, each as a normal draft in Review. */
export async function saveChatDrafts(jobs: ChatJob[], outputs: Map<string, DraftOutput>, settings: ChatSettings, today: string): Promise<Draft[]> {
  const drafts: Draft[] = [];
  for (const job of jobs) {
    const output = outputs.get(job.id);
    if (!output) continue;
    const values = placeholderValues(job.contact, settings);
    const request = buildRequest({ contact: job.contact, template: job.template, settings, today });
    drafts.push(
      newDraft({
        contactId: job.contact.id,
        templateId: job.template.id,
        language: output.language,
        subject: fillPlaceholders(output.subject, values),
        body: fillPlaceholders(output.body, values),
        personalizationUsed: output.personalizationUsed,
        status: 'generated',
        source: 'chat',
        notesAvailable: notesAvailable(job.contact, settings),
        payloadJson: JSON.stringify(request),
      }),
    );
  }
  await db.drafts.bulkAdd(drafts);
  return drafts;
}
