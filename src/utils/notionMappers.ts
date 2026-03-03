import { Contact, LogEntry } from '../types/domain';

export function mapContactFromNotion(page: any): Contact {
  return {
    id: page.id,
    name: page.properties?.Name?.title?.[0]?.plain_text ?? 'Unbekannt',
    tags: (page.properties?.Tags?.multi_select ?? []).map((x: any) => x.name)
  };
}

export function mapLogFromNotion(page: any): LogEntry {
  return {
    id: page.id,
    title: page.properties?.Title?.title?.[0]?.plain_text ?? 'Untitled',
    details: page.properties?.Details?.rich_text?.[0]?.plain_text ?? '',
    category: (page.properties?.Category?.multi_select ?? []).map((x: any) => x.name),
    capturedAt: page.properties?.['Captured at']?.date?.start,
    personId: page.properties?.Person?.relation?.[0]?.id
  };
}
