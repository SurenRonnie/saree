#!/usr/bin/env bash
# EkomX scheduled sync — called by the deploy user's crontab every 15 minutes:
#   */15 * * * * /var/www/varnam/current/deploy/ekomx-cron.sh >> /var/www/varnam/shared/ekomx-cron.log 2>&1
# Reads CRON_SECRET from the shared .env so the secret never sits in the crontab.
set -euo pipefail
ENV_FILE="${ENV_FILE:-/var/www/varnam/shared/.env}"
PORT="${PORT:-3100}"
SECRET="$(grep -E '^CRON_SECRET=' "$ENV_FILE" | head -1 | cut -d= -f2- | tr -d '"'"'"'\r')"
[ -n "$SECRET" ] || { echo "$(date -Is) CRON_SECRET missing in $ENV_FILE"; exit 1; }
out="$(curl -sS -m 170 -X POST -H "Authorization: Bearer ${SECRET}" -w ' HTTP %{http_code}' "http://127.0.0.1:${PORT}/api/cron/ekomx")" || true
echo "$(date -Is) ${out}"
