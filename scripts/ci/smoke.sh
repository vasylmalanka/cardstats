#!/usr/bin/env bash
# Smoke-test production. SMOKE_FORCE_FAIL=1 fails on purpose (to verify rollback).
source "$(dirname "$0")/lib.sh"
while IFS= read -r line; do export "$line"; done < <("$(dirname "$0")/urls.sh")
cd "$ROOT" && pnpm test:smoke
