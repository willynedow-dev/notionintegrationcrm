import { describe, it, expect } from 'vitest';
import { detectDuplicate } from '../src/services/dedupe';

describe('detectDuplicate', () => {
  it('marks highly similar log as duplicate', () => {
    const result = detectDuplicate(
      {
        person_name: 'Anna',
        event_date: null,
        category: ['Freizeit/Hobbys'],
        details_short: 'Gestern mit Anna bouldern gewesen, nächste Woche wieder.',
        confidence: 0.9,
        needs_review: false
      },
      [
        {
          id: 'log1',
          title: 'Anna Bouldern',
          details: 'Gestern mit Anna bouldern gewesen, nächste Woche wieder.',
          category: ['Freizeit/Hobbys']
        }
      ]
    );

    expect(result.isDuplicate).toBe(true);
    expect(result.duplicateOfId).toBe('log1');
  });
});
