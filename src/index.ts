import { env } from './config/env';
import { SqliteStore } from './db/sqlite';
import { NotionService } from './notion/client';
import { OpenAiProcessor } from './services/openaiProcessor';
import { AutopilotService } from './services/autopilot';
import { createTelegramBot } from './telegram/bot';
import { createWebServer } from './web/server';

async function main() {
  const store = new SqliteStore(env.sqlitePath);
  const notion = new NotionService(env.notionApiKey, env.notionContactsDbId, env.notionLogDbId, env.notionLogParentPageId);
  const logDb = await notion.ensureLogDatabase();
  if (logDb.warning) {
    console.warn(`[WARN] ${logDb.warning}`);
  }

  const processor = new OpenAiProcessor(env.openAiApiKey);
  const autopilot = new AutopilotService(notion, processor, store);

  const app = createWebServer(autopilot);
  app.listen(env.port, () => {
    console.log(`Web UI running on :${env.port}`);
  });

  const bot = createTelegramBot({
    token: env.telegramBotToken,
    allowedUserIds: env.allowedTelegramUserIds,
    autopilot,
    store
  });

  await bot.start({ drop_pending_updates: true });
  console.log('Telegram bot long polling started.');
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
