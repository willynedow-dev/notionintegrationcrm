export type InputSource = 'Telegram' | 'Web';

export interface PersonCandidate {
  name: string;
  confidence: number;
  reason: string;
}

export interface ExtractedLogItem {
  person_name: string;
  event_date: string | null;
  category: string[];
  details_short: string;
  confidence: number;
  needs_review: boolean;
}

export interface ExtractionResult {
  person_candidates: PersonCandidate[];
  log_items: ExtractedLogItem[];
  questions_for_user: string[];
}

export interface Contact {
  id: string;
  name: string;
  tags: string[];
}

export interface LogEntry {
  id: string;
  title: string;
  personId?: string;
  details: string;
  category: string[];
  capturedAt?: string;
}

export interface DraftPayload {
  source: InputSource;
  extraction: ExtractionResult;
  contactIdByName: Record<string, string>;
  duplicateByItemIndex: Record<number, { isDuplicate: boolean; duplicateOfId?: string }>;
  rawSummary: string;
}
