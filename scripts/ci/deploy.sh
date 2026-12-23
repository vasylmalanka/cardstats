#!/usr/bin/env bash
# Deploy the API Worker and the Pages dashboard to production.
# Migrations are additive and are NOT rolled back by rollback.sh.
source "$(dirname "$0")/lib.sh"
require_secrets
mkdir -p "$STATE_DIR"

prepare_api_config
wrangler d1 migrations apply "$DB_NAME" --remote --config "$(api_config)"

# Remember what is live now, so rollback.sh can restore it.
latest_pages_deployment > "$STATE_DIR/previous-pages-deployment"

wrangler deploy --config "$(api_config)"

# Created on first run; ignore "already exists".
wrangler pages project create "$PAGES_PROJECT" --production-branch main >/dev/null 2>&1 || true
(cd "$ROOT/apps/dashboard" && pnpm exec wrangler pages deploy public --project-name "$PAGES_PROJECT" --branch main)
