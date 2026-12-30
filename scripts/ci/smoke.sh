#!/usr/bin/env bash
source "$(dirname "$0")/lib.sh"
urls="$("$(dirname "$0")/urls.sh")"
while IFS= read -r line; do export "${line?}"; done <<<"$urls"
cd "$ROOT" && pnpm test:smoke
