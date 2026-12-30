#!/usr/bin/env bash
source "$(dirname "$0")/lib.sh"
require_secrets
api="$(api_url)"
host="$(dashboard_host)"
echo "API_URL=$api"
echo "DASHBOARD_URL=https://$host"
