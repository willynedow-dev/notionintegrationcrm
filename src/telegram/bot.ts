import fs from 'node:fs/promises';
import path from 'node:path';
import { Bot, InlineKeyboard } from 'grammy';
import { AutopilotService } from '../services/autopilot';
import { SqliteStore } from '../db/sqlite';
import { buildDraftCallback, parseDraftCallback } from '../utils/telegramCallback';

export function createTelegramBot(input: {
  token: string;
  allowedUserIds: string[];
  autopilot: AutopilotService;
  store: SqliteStore;
}) {
  const bot = new Bot(input.token);

  bot.command('whoami', async (ctx) => {
    await ctx.reply(`Deine Telegram user_id ist: ${ctx.from?.id ?? 'unknown'}`);
  });

  bot.on('message', async (ctx, next) => {
    const userId = String(ctx.from?.id ?? '');
    if (!input.allowedUserIds.includes(userId)) {
      await ctx.reply('Nicht autorisiert. Bitte ALLOWED_TELEGRAM_USER_IDS prüfen.');
      return;
    }

    const messageId = `${ctx.chat.id}:${ctx.msg.message_id}`;
    const firstProcess = input.store.markTelegramProcessed(messageId);
    if (!firstProcess) {
      return;
    }

    await next();
  });

  bot.on(['message:text', 'message:photo', 'message:voice'], async (ctx) => {
    const tempDir = path.resolve('data/tmp');
    await fs.mkdir(tempDir, { recursive: true });

    let text = ctx.msg.text;
    let imagePath: string | undefined;
    let audioPath: string | undefined;

    if (ctx.msg.photo?.length) {
      const file = await ctx.api.getFile(ctx.msg.photo[ctx.msg.photo.length - 1].file_id);
      imagePath = path.join(tempDir, `${ctx.msg.message_id}.jpg`);
      await downloadTelegramFile(input.token, file.file_path!, imagePath);
    }

    if (ctx.msg.voice) {
      const file = await ctx.api.getFile(ctx.msg.voice.file_id);
      audioPath = path.join(tempDir, `${ctx.msg.message_id}.ogg`);
      await downloadTelegramFile(input.token, file.file_path!, audioPath);
    }

    const result = await input.autopilot.analyze({
      source: 'Telegram',
      text,
      imagePath,
      audioPath
    });

    const firstName = result.payload.extraction.log_items[0]?.person_name ?? 'Kontakt';
    const keyboard = new InlineKeyboard().text(`${firstName} gefunden – so in Notion ergänzen`, buildDraftCallback(result.draftId));

    await ctx.reply(`Vorschau:\n\n${result.preview}`, { reply_markup: keyboard });
  });

  bot.callbackQuery(/^draft:(.+)$/, async (ctx) => {
    const draftId = parseDraftCallback(ctx.callbackQuery.data);
    await input.autopilot.commitDraft(draftId);
    await ctx.answerCallbackQuery({ text: 'In Notion gespeichert.' });
    await ctx.reply('✅ Eintrag in Notion ergänzt.');
  });

  return bot;
}

async function downloadTelegramFile(token: string, filePath: string, destination: string) {
  const url = `https://api.telegram.org/file/bot${token}/${filePath}`;
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Failed to fetch Telegram file: ${res.status}`);
  }
  const buffer = Buffer.from(await res.arrayBuffer());
  await fs.writeFile(destination, buffer);
}
