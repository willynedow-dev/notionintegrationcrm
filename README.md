# Notion Friends CRM Autopilot (MVP)

Node.js + TypeScript MVP zur automatisierten Pflege eines Notion-Freunde-CRMs via Telegram (Long Polling) und Web-UI.

## Features
- Telegram Bot mit Allowlist (`ALLOWED_TELEGRAM_USER_IDS`), `/whoami`, Analyse-Vorschau und Freigabe-Button.
- Web-UI (Single Page): Text + Bild + Audio Upload, Analyse, Vorschau, Schreib-Freigabe.
- OpenAI-Verarbeitung: Audio-Transkription + strukturierte Extraktion als Strict JSON Schema.
- Notion-Layer:
  - Contacts Query/Create (Tags enthält `Friends`)
  - Automatische Anlage der `Inner Circle Log` Datenbank mit Parent-Fallback auf Workspace
  - Log-Einträge mit Pflichtschema + Duplikat-Flags
- SQLite für Drafts, Telegram-Idempotency, Cache-Grundlage.
- Backup-Export (JSON/CSV) + 8-Wochen-Rotation.

## Setup
1. `.env.example` kopieren:
   ```bash
   cp .env.example .env
   ```
2. Secrets eintragen (`OPENAI_API_KEY`, `NOTION_API_KEY`, `TELEGRAM_BOT_TOKEN`).
3. Notion Integration mit folgenden Seiten/DBs teilen:
   - Contacts DB (`NOTION_CONTACTS_DB_ID`)
   - Optional Parent-Page (`NOTION_LOG_PARENT_PAGE_ID`) für Log-DB-Erstellung
4. Telegram Bot via BotFather anlegen und Token in `.env` setzen.

> Start bricht bewusst mit klarer Fehlermeldung ab, wenn `__PLACEHOLDER__` in Pflicht-Secrets verbleibt.

## Start (Docker)
```bash
docker compose up --build
```

## Start (lokal)
```bash
npm install
npm run dev
```

## Backup
- Einmalig manuell:
  ```bash
  npm run backup
  ```
- Wöchentlichen Cronjob installieren:
  ```bash
  ./scripts/install-backup-cron.sh
  ```

## Tests
```bash
npm test
```

## Hinweise MVP
- Contact-Updates sind nicht-destruktiv; bei unklaren Konflikten wird `needs_review` gesetzt.
- Rohdateien (Audio/Bild) werden nach Analyse gelöscht.
- Duplikaterkennung: Heuristik (Jaccard) gegen letzte 20 Logs + manuelle Freigabe vor Schreiben.
