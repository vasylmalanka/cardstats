#!/usr/bin/env bash
source "$(dirname "$0")/lib.sh"
require_secrets
prepare_api_config
cd "$ROOT" && pnpm exec tsx scripts/import-prices.ts "$DB_NAME" "$(api_config)"
