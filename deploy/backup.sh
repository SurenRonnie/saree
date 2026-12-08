#!/usr/bin/env bash
# Nightly backup of the Varnam database and product photos (run by cron as the `deploy` user).
#   0 2 * * *  bash /var/www/varnam/current/deploy/backup.sh >> /var/www/varnam/backups/backup.log 2>&1
set -Eeuo pipefail

APP_DIR=/var/www/varnam
DEST="$APP_DIR/backups"
KEEP_DAYS=14
STAMP=$(date +%Y%m%d-%H%M)
mkdir -p "$DEST"

# DATABASE_URL from the production .env (read the line only; do not source the whole file)
DB_URL=$(grep -E '^DATABASE_URL=' "$APP_DIR/shared/.env" | head -1 | cut -d= -f2- | tr -d '"' | sed 's/?.*$//')
[ -n "$DB_URL" ] || { echo "DATABASE_URL not found"; exit 1; }

pg_dump --format=custom --no-owner --dbname="$DB_URL" --file="$DEST/db-$STAMP.dump"
tar -czf "$DEST/uploads-$STAMP.tar.gz" -C "$APP_DIR/shared" uploads

find "$DEST" -name 'db-*.dump' -mtime +$KEEP_DAYS -delete
find "$DEST" -name 'uploads-*.tar.gz' -mtime +$KEEP_DAYS -delete
echo "$(date -Is) backup ok: db-$STAMP.dump uploads-$STAMP.tar.gz"
