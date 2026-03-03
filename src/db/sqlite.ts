import fs from 'node:fs';
import path from 'node:path';
import Database from 'better-sqlite3';
import { DraftPayload } from '../types/domain';

export class SqliteStore {
  private db: Database.Database;

  constructor(filePath: string) {
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    this.db = new Database(filePath);
    this.init();
  }

  private init() {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS drafts (
        draft_id TEXT PRIMARY KEY,
        payload TEXT NOT NULL,
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      );
      CREATE TABLE IF NOT EXISTS processed_telegram_messages (
        message_id TEXT PRIMARY KEY,
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      );
      CREATE TABLE IF NOT EXISTS processing_cache (
        cache_key TEXT PRIMARY KEY,
        payload TEXT NOT NULL,
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      );
    `);
  }

  saveDraft(draftId: string, payload: DraftPayload) {
    this.db
      .prepare('INSERT OR REPLACE INTO drafts (draft_id, payload) VALUES (?, ?)')
      .run(draftId, JSON.stringify(payload));
  }

  getDraft(draftId: string): DraftPayload | null {
    const row = this.db.prepare('SELECT payload FROM drafts WHERE draft_id = ?').get(draftId) as { payload: string } | undefined;
    return row ? (JSON.parse(row.payload) as DraftPayload) : null;
  }

  deleteDraft(draftId: string) {
    this.db.prepare('DELETE FROM drafts WHERE draft_id = ?').run(draftId);
  }

  markTelegramProcessed(messageId: string): boolean {
    const result = this.db
      .prepare('INSERT OR IGNORE INTO processed_telegram_messages (message_id) VALUES (?)')
      .run(messageId);
    return result.changes > 0;
  }
}
