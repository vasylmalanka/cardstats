#!/usr/bin/env bash
source "$(dirname "$0")/lib.sh"
require_secrets
mkdir -p "$STATE_DIR"

prepare_api_config
wrangler d1 migrations apply "$DB_NAME" --remote --config "$(api_config)"

latest_pages_deployment > "$STATE_DIR/previous-pages-deployment"

wrangler deploy --config "$(api_config)"

wrangler pages project create "$PAGES_PROJECT" --production-branch main >/dev/null 2>&1 || true
(cd "$ROOT/apps/dashboard" && pnpm exec wrangler pages deploy public --project-name "$PAGES_PROJECT" --branch main)
