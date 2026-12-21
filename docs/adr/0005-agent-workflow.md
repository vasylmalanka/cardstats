# Agents work unattended between two human gates: `ready` and merge

Work is driven from GitHub so the owner can steer from a phone with the laptop off. Every idea is an issue labelled `idea`. The owner adding `ready` starts the Claude GitHub Action. The agent then works without permission prompts (bypass mode, on a throwaway runner) and produces one PR of **atomic green commits**: every commit passes `pnpm check`, enforced by a pre-commit hook and by CI checking each commit. Only the owner merges, using **rebase-merge only**, so atomic commits survive on `main`. Agents ask only for real decisions, via a `needs-decision` comment in the grilling format. Laptop sessions use an allowlist instead of bypass.

## Consequences

- Squash-merge is disabled on purpose; don't re-enable it.
- The Action uses the owner's Claude subscription (`CLAUDE_CODE_OAUTH_TOKEN`), not a metered API key.
- PRs opened with `GITHUB_TOKEN` don't trigger `pull_request` workflows, so CI also runs on `push` to non-main branches.
