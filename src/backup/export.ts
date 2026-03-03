import fs from 'node:fs/promises';
import path from 'node:path';
import { env } from '../config/env';

const notionHeaders = {
  Authorization: `Bearer ${env.notionApiKey}`,
  'Notion-Version': '2022-06-28',
  'Content-Type': 'application/json'
};

async function queryDatabase(dbId: string) {
  const res = await fetch(`https://api.notion.com/v1/databases/${dbId}/query`, {
    method: 'POST',
    headers: notionHeaders,
    body: JSON.stringify({ page_size: 100 })
  });
  if (!res.ok) {
    throw new Error(`Notion export failed for ${dbId}: ${await res.text()}`);
  }
  return res.json();
}

async function run() {
  const stamp = new Date().toISOString().slice(0, 10);
  const backupDir = path.resolve(`backups/${stamp}`);
  await fs.mkdir(backupDir, { recursive: true });

  const contacts = await queryDatabase(env.notionContactsDbId);
  const logDb = env.notionLogDbId && env.notionLogDbId !== '__PLACEHOLDER__' ? env.notionLogDbId : '';

  await fs.writeFile(path.join(backupDir, 'contacts.json'), JSON.stringify(contacts, null, 2));

  if (logDb) {
    const logs = await queryDatabase(logDb);
    await fs.writeFile(path.join(backupDir, 'inner-circle-log.json'), JSON.stringify(logs, null, 2));
    await fs.writeFile(path.join(backupDir, 'inner-circle-log.csv'), toCsv(logs.results));
  }

  await rotateBackups(path.resolve('backups'), 8);
  console.log(`Backup complete: ${backupDir}`);
}

function toCsv(results: any[]): string {
  const header = 'id,title,details\n';
  const rows = results.map((r) => {
    const title = (r.properties?.Title?.title?.[0]?.plain_text ?? '').replaceAll(',', ' ');
    const details = (r.properties?.Details?.rich_text?.[0]?.plain_text ?? '').replaceAll(',', ' ');
    return `${r.id},${title},${details}`;
  });
  return header + rows.join('\n');
}

async function rotateBackups(root: string, keep: number) {
  const dirs = (await fs.readdir(root, { withFileTypes: true }))
    .filter((d) => d.isDirectory())
    .map((d) => d.name)
    .sort()
    .reverse();

  for (const dir of dirs.slice(keep)) {
    await fs.rm(path.join(root, dir), { recursive: true, force: true });
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
