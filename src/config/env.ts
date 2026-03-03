import dotenv from 'dotenv';

dotenv.config();

const PLACEHOLDER = '__PLACEHOLDER__';

function mustGet(key: string, options?: { allowPlaceholder?: boolean; defaultValue?: string }): string {
  const value = process.env[key] ?? options?.defaultValue;
  if (!value) {
    throw new Error(`Missing env var ${key}. Check .env setup instructions.`);
  }

  if (!options?.allowPlaceholder && value === PLACEHOLDER) {
    throw new Error(
      `Env var ${key} still uses placeholder value. Please set real secret in .env (see README setup).`
    );
  }

  return value;
}

export const env = {
  port: Number(process.env.PORT ?? '3000'),
  openAiApiKey: mustGet('OPENAI_API_KEY'),
  notionApiKey: mustGet('NOTION_API_KEY'),
  telegramBotToken: mustGet('TELEGRAM_BOT_TOKEN'),
  allowedTelegramUserIds: (process.env.ALLOWED_TELEGRAM_USER_IDS ?? '428837977')
    .split(',')
    .map((id) => id.trim())
    .filter(Boolean),
  notionContactsDbId: mustGet('NOTION_CONTACTS_DB_ID', { allowPlaceholder: true, defaultValue: '2de397ef9d458057b332c9acb54eadd4' }),
  notionLogDbId: process.env.NOTION_LOG_DB_ID,
  notionLogParentPageId: process.env.NOTION_LOG_PARENT_PAGE_ID,
  sqlitePath: process.env.SQLITE_PATH ?? './data/app.sqlite',
  duplicateContextWindow: Number(process.env.DUPLICATE_CONTEXT_WINDOW ?? '20')
};
