#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
CRON_CMD="0 3 * * 0 cd ${ROOT_DIR} && /usr/bin/docker compose run --rm app npm run backup >> ${ROOT_DIR}/backups/cron.log 2>&1"
( crontab -l 2>/dev/null | grep -v 'npm run backup' ; echo "$CRON_CMD" ) | crontab -
echo "Backup cron installed: $CRON_CMD"
