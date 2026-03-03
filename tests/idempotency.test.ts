import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { SqliteStore } from '../src/db/sqlite';

describe('sqlite idempotency', () => {
  it('only allows telegram message once', () => {
    const dbPath = path.resolve('data/test-idempotency.sqlite');
    if (fs.existsSync(dbPath)) fs.unlinkSync(dbPath);
    const store = new SqliteStore(dbPath);

    expect(store.markTelegramProcessed('1:1')).toBe(true);
    expect(store.markTelegramProcessed('1:1')).toBe(false);
  });
});
