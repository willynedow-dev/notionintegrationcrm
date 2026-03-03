import { ExtractedLogItem, LogEntry } from '../types/domain';

function tokenize(text: string): Set<string> {
  return new Set(
    text
      .toLowerCase()
      .replace(/[^a-z0-9äöüß ]/gi, ' ')
      .split(/\s+/)
      .filter((x) => x.length > 2)
  );
}

function jaccard(a: Set<string>, b: Set<string>): number {
  const intersection = new Set([...a].filter((x) => b.has(x))).size;
  const union = new Set([...a, ...b]).size;
  return union === 0 ? 0 : intersection / union;
}

export function detectDuplicate(item: ExtractedLogItem, recentLogs: LogEntry[]): { isDuplicate: boolean; duplicateOfId?: string; score: number } {
  const itemTokens = tokenize(`${item.details_short} ${item.category.join(' ')}`);
  let best = { id: '', score: 0 };

  for (const log of recentLogs) {
    const score = jaccard(itemTokens, tokenize(`${log.details} ${log.category.join(' ')}`));
    if (score > best.score) {
      best = { id: log.id, score };
    }
  }

  const isDuplicate = best.score >= 0.35;
  return { isDuplicate, duplicateOfId: isDuplicate ? best.id : undefined, score: best.score };
}
