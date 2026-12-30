#!/usr/bin/env bash
set -euo pipefail
cd "${CLAUDE_PROJECT_DIR:-$(git rev-parse --show-toplevel)}"
git config core.hooksPath .githooks
if [[ -f package.json && ! -d node_modules ]] && command -v pnpm >/dev/null; then
  pnpm install --frozen-lockfile >/dev/null 2>&1 || echo "session-start: pnpm install failed" >&2
fi
