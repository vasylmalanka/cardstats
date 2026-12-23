#!/usr/bin/env bash
# Deploy a preview of this PR and print E2E_API_URL / E2E_DASHBOARD_URL (append to $GITHUB_ENV).
# Usage: scripts/ci/preview.sh <alias>   e.g. pr-12
# The API is a Worker *version* (no production traffic); the dashboard is a Pages branch deploy,
# which reaches the production API through its service binding.
source "$(dirname "$0")/lib.sh"
require_secrets
alias="${1:?usage: preview.sh <alias>}"

prepare_api_config
out="$(wrangler versions upload --config "$(api_config)" --preview-alias "$alias" 2>&1)" || { echo "$out" >&2; exit 1; }
echo "$out" >&2
api_url="$(grep -oE 'https://[^ ]+\.workers\.dev' <<<"$out" | grep -F "$alias" | head -1 || true)"
[[ -n "$api_url" ]] || { echo "::error::could not find the Worker preview URL in wrangler output" >&2; exit 1; }

wrangler pages project create "$PAGES_PROJECT" --production-branch main >/dev/null 2>&1 || true
(cd "$ROOT/apps/dashboard" && pnpm exec wrangler pages deploy public --project-name "$PAGES_PROJECT" --branch "$alias" >&2)

echo "E2E_API_URL=$api_url"
echo "E2E_DASHBOARD_URL=https://${alias}.${PAGES_PROJECT}.pages.dev"
