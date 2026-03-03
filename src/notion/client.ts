import { Contact, ExtractedLogItem, InputSource, LogEntry } from '../types/domain';
import { mapContactFromNotion, mapLogFromNotion } from '../utils/notionMappers';

const NOTION_API = 'https://api.notion.com/v1';
const VERSION = '2022-06-28';

export class NotionService {
  private logDbId?: string;

  constructor(
    private readonly apiKey: string,
    private readonly contactsDbId: string,
    logDbId?: string,
    private readonly logParentPageId?: string
  ) {
    this.logDbId = logDbId;
  }

  private async notion(path: string, method = 'GET', body?: unknown) {
    const res = await fetch(`${NOTION_API}${path}`, {
      method,
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        'Notion-Version': VERSION,
        'Content-Type': 'application/json'
      },
      body: body ? JSON.stringify(body) : undefined
    });

    if (!res.ok) {
      const text = await res.text();
      throw new Error(`Notion API ${method} ${path} failed (${res.status}): ${text}`);
    }

    return res.json();
  }

  async ensureLogDatabase(): Promise<{ id: string; warning?: string }> {
    if (this.logDbId && this.logDbId !== '__PLACEHOLDER__') {
      return { id: this.logDbId };
    }

    const payloadBase = {
      title: [{ type: 'text', text: { content: 'Inner Circle Log' } }],
      properties: {
        Title: { title: {} },
        Person: { relation: { database_id: this.contactsDbId, type: 'single_property', single_property: {} } },
        'Captured at': { date: {} },
        'Event date': { date: {} },
        Category: { multi_select: { options: baseCategories.map((name) => ({ name })) } },
        Details: { rich_text: {} },
        Source: { select: { options: [{ name: 'Telegram' }, { name: 'Web' }] } },
        Confidence: { number: { format: 'number' } },
        'Needs review': { checkbox: {} },
        'Is duplicate': { checkbox: {} }
      }
    };

    if (this.logParentPageId && this.logParentPageId !== '__PLACEHOLDER__') {
      try {
        const response = await this.notion('/databases', 'POST', {
          parent: { type: 'page_id', page_id: this.logParentPageId },
          ...payloadBase
        });
        this.logDbId = response.id;
        await this.ensureDuplicateRelationProperty(response.id);
        return { id: response.id };
      } catch (error) {
        const response = await this.notion('/databases', 'POST', {
          parent: { type: 'workspace', workspace: true },
          ...payloadBase
        });
        this.logDbId = response.id;
        await this.ensureDuplicateRelationProperty(response.id);
        return { id: response.id, warning: `Fallback to workspace parent used for log database creation: ${(error as Error).message}` };
      }
    }

    const response = await this.notion('/databases', 'POST', {
      parent: { type: 'workspace', workspace: true },
      ...payloadBase
    });
    this.logDbId = response.id;
    await this.ensureDuplicateRelationProperty(response.id);
    return { id: response.id, warning: 'NOTION_LOG_PARENT_PAGE_ID missing; used workspace parent fallback.' };
  }


  private async ensureDuplicateRelationProperty(databaseId: string) {
    try {
      await this.notion(`/databases/${databaseId}`, 'PATCH', {
        properties: {
          'Duplicate of': {
            relation: { database_id: databaseId, type: 'single_property', single_property: {} }
          }
        }
      });
    } catch {
      // best effort
    }
  }

  async findContactsByName(query: string): Promise<Contact[]> {
    const result = await this.notion(`/databases/${this.contactsDbId}/query`, 'POST', {
      filter: {
        property: 'Name',
        title: { contains: query }
      },
      page_size: 20
    });

    return result.results.map(mapContactFromNotion);
  }

  async findContactBestEffort(name: string): Promise<Contact | null> {
    const candidates = await this.findContactsByName(name.split(' ')[0]);
    const exact = candidates.find((c) => c.name.toLowerCase() === name.toLowerCase() && c.tags.includes('Friends'));
    if (exact) return exact;
    return candidates.find((c) => c.tags.includes('Friends')) ?? candidates[0] ?? null;
  }

  async createContact(name: string): Promise<Contact> {
    const response = await this.notion('/pages', 'POST', {
      parent: { database_id: this.contactsDbId },
      properties: {
        Name: { title: [{ text: { content: name } }] },
        Tags: { multi_select: [{ name: 'Friends' }] }
      }
    });

    return mapContactFromNotion(response);
  }

  async getRecentLogsForContact(contactId: string, limit = 20): Promise<LogEntry[]> {
    await this.ensureLogDatabase();
    const result = await this.notion(`/databases/${this.logDbId}/query`, 'POST', {
      filter: {
        property: 'Person',
        relation: { contains: contactId }
      },
      sorts: [{ property: 'Captured at', direction: 'descending' }],
      page_size: limit
    });

    return result.results.map(mapLogFromNotion);
  }

  async createLogEntry(input: {
    contactId: string;
    title: string;
    item: ExtractedLogItem;
    source: InputSource;
    duplicate: { isDuplicate: boolean; duplicateOfId?: string };
  }): Promise<string> {
    await this.ensureLogDatabase();

    const response = await this.notion('/pages', 'POST', {
      parent: { database_id: this.logDbId },
      properties: {
        Title: { title: [{ text: { content: input.title } }] },
        Person: { relation: [{ id: input.contactId }] },
        'Captured at': { date: { start: new Date().toISOString() } },
        'Event date': input.item.event_date ? { date: { start: input.item.event_date } } : { date: null },
        Category: { multi_select: input.item.category.map((name) => ({ name })) },
        Details: { rich_text: [{ text: { content: input.item.details_short } }] },
        Source: { select: { name: input.source } },
        Confidence: { number: input.item.confidence },
        'Needs review': { checkbox: input.item.needs_review },
        'Is duplicate': { checkbox: input.duplicate.isDuplicate }
      }
    });

    if (input.duplicate.isDuplicate && input.duplicate.duplicateOfId) {
      await this.notion(`/pages/${response.id}`, 'PATCH', {
        properties: {
          'Duplicate of': { relation: [{ id: input.duplicate.duplicateOfId }] }
        }
      });
    }

    return response.id;
  }
}

const baseCategories = [
  'Basis/Kontakt',
  'Beruf/Karriere',
  'Familie/Beziehung',
  'Freizeit/Hobbys',
  'Termine/Events',
  'Gesundheit',
  'Wünsche/Geschenke',
  'Aktuelles/Status'
];

