import { describe, it, expect } from 'vitest';
import { mapContactFromNotion, mapLogFromNotion } from '../src/utils/notionMappers';

describe('notion mappers', () => {
  it('maps contact page to domain', () => {
    const contact = mapContactFromNotion({
      id: 'c1',
      properties: {
        Name: { title: [{ plain_text: 'Mara' }] },
        Tags: { multi_select: [{ name: 'Friends' }] }
      }
    });
    expect(contact).toEqual({ id: 'c1', name: 'Mara', tags: ['Friends'] });
  });

  it('maps log page to domain', () => {
    const log = mapLogFromNotion({
      id: 'l1',
      properties: {
        Title: { title: [{ plain_text: 'Mara · Freizeit' }] },
        Details: { rich_text: [{ plain_text: 'Kaffee getrunken' }] },
        Category: { multi_select: [{ name: 'Freizeit/Hobbys' }] },
        Person: { relation: [{ id: 'c1' }] },
        'Captured at': { date: { start: '2026-01-01' } }
      }
    });

    expect(log.id).toBe('l1');
    expect(log.personId).toBe('c1');
    expect(log.category).toContain('Freizeit/Hobbys');
  });
});
