#!/usr/bin/env bash
# Restore the previous production deployment of the Worker and the dashboard.
source "$(dirname "$0")/lib.sh"
require_secrets

wrangler rollback --name "$API_WORKER" --message "Automatic rollback: smoke tests failed" --yes

prev="$(cat "$STATE_DIR/previous-pages-deployment" 2>/dev/null || true)"
if [[ -n "$prev" ]]; then
  cf -X POST "$CF_API/pages/projects/$PAGES_PROJECT/deployments/$prev/rollback" >/dev/null
  echo "Dashboard rolled back to $prev"
else
  echo "No previous dashboard deployment recorded (first deploy): nothing to roll back."
fi
