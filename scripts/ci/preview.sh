#!/usr/bin/env bash
# Deploy a preview of this PR and print E2E_API_URL / E2E_DASHBOARD_URL (append to $GITHUB_ENV).
# Usage: scripts/ci/preview.sh <alias>   e.g. pr-12
# Previews have their own API Worker and D1 database, shared by all PRs, so preview.yml runs one at a time.
source "$(dirname "$0")/lib.sh"
require_secrets
alias="${1:?usage: preview.sh <alias>}"
use_preview

prepare_api_config
wrangler d1 migrations apply "$DB_NAME" --remote --config "$(api_config)" >&2
wrangler deploy --config "$(api_config)" >&2

wrangler pages project create "$PAGES_PROJECT" --production-branch main >/dev/null 2>&1 || true
(cd "$ROOT/apps/dashboard" && pnpm exec wrangler pages deploy public --project-name "$PAGES_PROJECT" --branch "$alias" >&2)

api="$(api_url)"
host="$(dashboard_host)"
echo "E2E_API_URL=$api"
echo "E2E_DASHBOARD_URL=https://$alias.$host"
