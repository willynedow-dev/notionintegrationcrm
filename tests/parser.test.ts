import { describe, it, expect } from 'vitest';
import { buildDraftCallback, parseDraftCallback } from '../src/utils/telegramCallback';

describe('telegram callback parser', () => {
  it('builds and parses draft callback', () => {
    const cb = buildDraftCallback('abc123');
    expect(cb).toBe('draft:abc123');
    expect(parseDraftCallback(cb)).toBe('abc123');
  });

  it('throws when oversized', () => {
    expect(() => buildDraftCallback('x'.repeat(80))).toThrow(/64 byte/);
  });
});
