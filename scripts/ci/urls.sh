#!/usr/bin/env bash
# Print API_URL and DASHBOARD_URL for production as KEY=value lines (append to $GITHUB_ENV).
source "$(dirname "$0")/lib.sh"
require_secrets
api="$(api_url)"
host="$(dashboard_host)"
echo "API_URL=$api"
echo "DASHBOARD_URL=https://$host"
