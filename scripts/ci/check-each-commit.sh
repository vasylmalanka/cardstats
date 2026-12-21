#!/usr/bin/env bash
# Verify that every commit in <base>..HEAD is green on its own.
# Usage: scripts/ci/check-each-commit.sh <base-ref> [command...]
# Default command: `pnpm install --frozen-lockfile && pnpm check`, skipped for
# commits without a package.json (before the walking skeleton exists).
set -euo pipefail

base="${1:?usage: check-each-commit.sh <base-ref> [command...]}"
shift
root="$(git rev-parse --show-toplevel)"
worktree="$(mktemp -d)"
trap 'git -C "$root" worktree remove --force "$worktree" >/dev/null 2>&1 || true' EXIT

# Resolve outside a process substitution so a bad base ref fails the script.
fork_point="$(git -C "$root" merge-base "$base" HEAD)"
shas="$(git -C "$root" rev-list --reverse "$fork_point..HEAD")"
commits=()
while IFS= read -r sha; do [[ -n "$sha" ]] && commits+=("$sha"); done <<< "$shas"

if (( ${#commits[@]} == 0 )); then
  echo "No commits to check."
  exit 0
fi

git -C "$root" worktree add --detach --quiet "$worktree" "${commits[0]}"
failed=()
for sha in "${commits[@]}"; do
  subject="$(git -C "$root" log -1 --format=%s "$sha")"
  echo "::group::${sha:0:7} $subject"
  git -C "$worktree" checkout --quiet --detach "$sha"
  if (( $# )); then
    (cd "$worktree" && "$@") && ok=1 || ok=0
  elif [[ -f "$worktree/package.json" ]]; then
    (cd "$worktree" && pnpm install --frozen-lockfile && pnpm check) && ok=1 || ok=0
  else
    echo "no package.json: nothing to check"; ok=1
  fi
  echo "::endgroup::"
  if (( ok )); then echo "✓ ${sha:0:7} $subject"; else echo "✗ ${sha:0:7} $subject"; failed+=("${sha:0:7} $subject"); fi
done

if (( ${#failed[@]} )); then
  echo
  echo "Red commits (each commit must pass on its own):"
  printf '  %s\n' "${failed[@]}"
  exit 1
fi
echo "All ${#commits[@]} commit(s) green."
