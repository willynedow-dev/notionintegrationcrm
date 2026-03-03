import fs from 'node:fs/promises';
import { nanoid } from 'nanoid';
import { NotionService } from '../notion/client';
import { SqliteStore } from '../db/sqlite';
import { DraftPayload, ExtractionResult, InputSource } from '../types/domain';
import { OpenAiProcessor } from './openaiProcessor';
import { detectDuplicate } from './dedupe';

export class AutopilotService {
  constructor(
    private readonly notion: NotionService,
    private readonly processor: OpenAiProcessor,
    private readonly store: SqliteStore
  ) {}

  async analyze(input: {
    source: InputSource;
    text?: string;
    imagePath?: string;
    audioPath?: string;
  }): Promise<{ draftId: string; preview: string; payload: DraftPayload }> {
    let text = input.text;

    if (input.audioPath) {
      text = await this.processor.transcribeAudio(input.audioPath);
    }

    const extraction: ExtractionResult = await this.processor.extractFromTextAndImage({
      text,
      imagePath: input.imagePath
    });

    const contactIdByName: Record<string, string> = {};
    const duplicateByItemIndex: Record<number, { isDuplicate: boolean; duplicateOfId?: string }> = {};

    for (const [idx, item] of extraction.log_items.entries()) {
      let contact = await this.notion.findContactBestEffort(item.person_name);
      if (!contact) {
        contact = await this.notion.createContact(item.person_name);
      }
      contactIdByName[item.person_name] = contact.id;

      const recent = await this.notion.getRecentLogsForContact(contact.id, 20);
      const dupe = detectDuplicate(item, recent);
      duplicateByItemIndex[idx] = { isDuplicate: dupe.isDuplicate, duplicateOfId: dupe.duplicateOfId };
    }

    const payload: DraftPayload = {
      source: input.source,
      extraction,
      contactIdByName,
      duplicateByItemIndex,
      rawSummary: text ?? ''
    };

    const draftId = nanoid(10);
    this.store.saveDraft(draftId, payload);

    await cleanupFile(input.imagePath);
    await cleanupFile(input.audioPath);

    return {
      draftId,
      payload,
      preview: renderPreview(payload)
    };
  }

  async commitDraft(draftId: string): Promise<{ created: number }> {
    const draft = this.store.getDraft(draftId);
    if (!draft) {
      throw new Error(`Draft ${draftId} not found`);
    }

    let created = 0;
    for (const [idx, item] of draft.extraction.log_items.entries()) {
      const duplicate = draft.duplicateByItemIndex[idx] ?? { isDuplicate: false };
      await this.notion.createLogEntry({
        contactId: draft.contactIdByName[item.person_name],
        title: `${item.person_name} · ${item.category[0] ?? 'Aktuelles/Status'}`,
        item,
        source: draft.source,
        duplicate
      });
      created += 1;
    }

    this.store.deleteDraft(draftId);
    return { created };
  }
}

async function cleanupFile(path?: string) {
  if (!path) return;
  try {
    await fs.unlink(path);
  } catch {
    // ignore
  }
}

export function renderPreview(payload: DraftPayload): string {
  return payload.extraction.log_items
    .map((item, idx) => {
      const dupe = payload.duplicateByItemIndex[idx]?.isDuplicate ? 'Duplikat erkannt.' : 'Kein Duplikat.';
      return `Name: ${item.person_name}\nKategorie: ${item.category.join(', ')}\nDetails: ${item.details_short}\n${dupe}`;
    })
    .join('\n\n');
}
