#!/usr/bin/env bash
# Varnam Saree — production deploy (runs on the server as the `deploy` user).
#
#   bash deploy.sh <git-sha|branch>        deploy that commit (default: origin/main)
#   bash deploy.sh --rollback              switch back to the previous release
#
# Called by GitHub Actions on every push to main:
#   ssh deploy@server 'bash -s' -- <sha> < deploy/deploy.sh
#
# Layout (created once by the SOP):
#   /var/www/varnam/repo.git     bare mirror of the GitHub repo (read-only deploy key)
#   /var/www/varnam/shared/.env  production secrets (never in git)
#   /var/www/varnam/shared/uploads  product photos (UPLOAD_DIR)
#   /var/www/varnam/releases/<timestamp>-<sha>   one folder per deploy
#   /var/www/varnam/current  →  symlink to the live release
set -Eeuo pipefail

APP_DIR=/var/www/varnam
APP_NAME=varnam
PORT=3100
KEEP=5
export NODE_ENV=production

log() { printf '\n\033[1;33m▶ %s\033[0m\n' "$*"; }
die() { printf '\n\033[1;31m✖ %s\033[0m\n' "$*" >&2; exit 1; }

# PM2 / Node from nvm when the shell is non-interactive (GitHub Actions SSH)
export NVM_DIR="$HOME/.nvm"
[ -s "$NVM_DIR/nvm.sh" ] && . "$NVM_DIR/nvm.sh" >/dev/null

health() {
  for _ in $(seq 1 30); do
    code=$(curl -s -o /dev/null -w '%{http_code}' "http://127.0.0.1:${PORT}/" || true)
    [ "$code" = "200" ] && return 0
    sleep 2
  done
  return 1
}

reload_app() {
  if pm2 describe "$APP_NAME" >/dev/null 2>&1; then
    pm2 reload "$APP_DIR/current/deploy/ecosystem.config.cjs" --update-env
  else
    pm2 start "$APP_DIR/current/deploy/ecosystem.config.cjs"
  fi
  pm2 save >/dev/null
}

# ── rollback ────────────────────────────────────────────────────────────────
if [ "${1:-}" = "--rollback" ]; then
  live=$(readlink -f "$APP_DIR/current")
  prev=$(ls -1dt "$APP_DIR"/releases/*/ | sed 's:/$::' | grep -vx "$live" | head -1 || true)
  [ -n "$prev" ] || die "No previous release to roll back to"
  log "Rolling back: $(basename "$live") → $(basename "$prev")"
  ln -sfn "$prev" "$APP_DIR/current"
  reload_app
  health && log "Rollback live ✔" || die "App not healthy after rollback — check: pm2 logs $APP_NAME"
  exit 0
fi

REF="${1:-origin/main}"
[ -f "$APP_DIR/shared/.env" ] || die "Missing $APP_DIR/shared/.env"

# ── 1. fetch the code ───────────────────────────────────────────────────────
log "Fetching $REF"
git -C "$APP_DIR/repo.git" fetch --prune origin '+refs/heads/*:refs/remotes/origin/*'
SHA=$(git -C "$APP_DIR/repo.git" rev-parse --verify "${REF}^{commit}") || die "Unknown commit $REF"
SHORT=${SHA:0:7}
REL="$APP_DIR/releases/$(date +%Y%m%d-%H%M%S)-$SHORT"
mkdir -p "$REL"
git -C "$APP_DIR/repo.git" archive "$SHA" | tar -x -C "$REL"
echo "$SHA" > "$REL/REVISION"
ln -sfn "$APP_DIR/shared/.env" "$REL/.env"

cleanup_failed() { log "Deploy failed — the live site was NOT changed"; rm -rf "$REL"; }
trap cleanup_failed ERR

# ── 2. install & build (the live site keeps running meanwhile) ──────────────
# The server is shared with other projects: build at the lowest CPU and disk priority
# so their sites stay responsive (the build peaks at about 1.7 GB of memory).
LOW="nice -n 19"
command -v ionice >/dev/null && LOW="$LOW ionice -c 3"
cd "$REL"
log "Installing dependencies"
# --include=dev: NODE_ENV=production would otherwise skip the build tools (Tailwind, Prisma CLI)
$LOW npm ci --include=dev --no-audit --no-fund

log "Applying database migrations"
npx prisma migrate deploy

log "Building"
$LOW npm run build

# Optimised images (/_next/image) are cached in .next/cache/images. Keep that cache in
# shared/ so it survives deploys — otherwise every deploy throws it away and the first
# shoppers wait while every product photo is re-encoded. It is emptied only when the
# image settings or the site's own pictures (public/) change, or if it grows past 2 GB.
IMG_CACHE="$APP_DIR/shared/image-cache"
mkdir -p "$IMG_CACHE"
LIVE_SHA=$(cat "$(readlink -f "$APP_DIR/current" 2>/dev/null)/REVISION" 2>/dev/null || true)
if [ -z "$LIVE_SHA" ] || ! git -C "$APP_DIR/repo.git" diff --quiet "$LIVE_SHA" "$SHA" -- public next.config.mjs 2>/dev/null \
   || [ "$(du -sm "$IMG_CACHE" | cut -f1)" -gt 2048 ]; then
  log "Clearing the optimised-image cache"
  find "$IMG_CACHE" -mindepth 1 -maxdepth 1 -exec rm -rf {} +
fi
mkdir -p "$REL/.next/cache"
rm -rf "$REL/.next/cache/images"
ln -sfn "$IMG_CACHE" "$REL/.next/cache/images"

# ── 3. switch & reload ──────────────────────────────────────────────────────
trap - ERR
PREV=$(readlink -f "$APP_DIR/current" 2>/dev/null || true)
log "Switching live release → $(basename "$REL")"
ln -sfn "$REL" "$APP_DIR/current"
reload_app

if ! health; then
  if [ -n "$PREV" ] && [ -d "$PREV" ]; then
    log "Health check failed — restoring $(basename "$PREV")"
    ln -sfn "$PREV" "$APP_DIR/current"
    reload_app
  fi
  die "New release failed its health check (see: pm2 logs $APP_NAME)"
fi

# ── 4. keep the last $KEEP releases ─────────────────────────────────────────
ls -1dt "$APP_DIR"/releases/*/ | tail -n +$((KEEP + 1)) | xargs -r rm -rf
log "Deployed $SHORT ✔"

# Pre-build the optimised images in the background (one at a time, so the site stays fast).
# Log: /var/www/varnam/shared/warm-images.log
nohup nice -n 19 node "$REL/deploy/warm-images.mjs" "${SITE_URL:-https://varnamsaree.com}" \
  > "$APP_DIR/shared/warm-images.log" 2>&1 < /dev/null &
log "Image warm-up started in the background (log: $APP_DIR/shared/warm-images.log)"
