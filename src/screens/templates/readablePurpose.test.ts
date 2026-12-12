import { describe, expect, it } from 'vitest';
import { BUILT_IN_TEMPLATES } from '../../db/seed';
import { PACK_TEMPLATES } from '../../db/packs';
import { readablePurpose } from './TemplatesScreen';

const label = (field: string) => ({ whereMet: 'Where you met', openThread: 'Left open', serviceHistory: 'Work done together' })[field] ?? field;

describe('readablePurpose', () => {
  it('drops a bracket that only holds a code name', () => {
    expect(readablePurpose('Meet at an event (whereMet): refer to it.', label)).toBe('Meet at an event: refer to it.');
    expect(readablePurpose('Lors d’un événement (whereMet) : évoquer.', label)).toBe('Lors d’un événement : évoquer.');
  });
  it('turns other code names into the form’s labels', () => {
    expect(readablePurpose('left unresolved (openThread, or the work history)', label)).toBe('left unresolved (Left open, or the work history)');
    expect(readablePurpose('tel qu’écrit dans « serviceHistory »', label)).toBe('tel qu’écrit dans « Work done together »');
  });
  it('leaves no code names in any built-in purpose', () => {
    for (const t of [...BUILT_IN_TEMPLATES, ...PACK_TEMPLATES]) {
      expect(readablePurpose(t.purpose, label)).not.toMatch(/\b[a-z]+[A-Z][A-Za-z]*\b/);
    }
  });
});

describe('inScheduleOrder', () => {
  it('puts the soonest schedule first and unscheduled templates last', async () => {
    const { groupFamilies } = await import('../../db/templates');
    const { inScheduleOrder } = await import('./TemplatesScreen');
    const families = groupFamilies(BUILT_IN_TEMPLATES, 'en');
    const names = inScheduleOrder(families, 12).map((f) => f.family);
    expect(names).toEqual(['reengage', 'spring-checkin', 'planning', 'holiday', 'post-event']);
  });
});
