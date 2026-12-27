#!/usr/bin/env bash
# Import the One Piece Product Catalogue into the production D1 database (daily GitHub Actions job).
source "$(dirname "$0")/lib.sh"
require_secrets
prepare_api_config
cd "$ROOT" && pnpm exec tsx scripts/import-catalogue.ts "$DB_NAME" "$(api_config)"
