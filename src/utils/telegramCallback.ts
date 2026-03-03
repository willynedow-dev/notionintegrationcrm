export function buildDraftCallback(draftId: string): string {
  const value = `draft:${draftId}`;
  if (Buffer.byteLength(value, 'utf-8') > 64) {
    throw new Error('callback_data exceeds Telegram 64 byte limit');
  }
  return value;
}

export function parseDraftCallback(data: string): string {
  if (!data.startsWith('draft:')) {
    throw new Error('Invalid callback data');
  }
  return data.slice('draft:'.length);
}
