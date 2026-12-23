# cardstats

Personal tooling for selling One Piece cards on Cardmarket: a dashboard, a Chromium extension and helper scripts. Built by Claude agents, one issue at a time.

## How work happens

1. Every idea is an issue labelled `idea`.
2. Add the **`ready`** label → the Claude Action implements it and opens a PR of small commits, each one green on its own.
3. If the agent needs a decision, it comments, labels the issue `needs-decision` and waits. Reply on the issue with `@claude …`.
4. Review and **rebase-merge** the PR. It deploys, smoke-tests, and rolls back automatically if smoke fails.

Ad-hoc requests: comment `@claude …` on any issue or PR, or open a session on this repo at [claude.ai/code](https://claude.ai/code).

Agent rules: [CLAUDE.md](CLAUDE.md) · Decisions: [docs/adr](docs/adr) · Vocabulary: [GLOSSARY.md](GLOSSARY.md)

## One-time setup

```bash
scripts/setup-wizard.sh
```

It walks you through the Claude GitHub App, the Action's Claude token, Cloudflare, and claude.ai/code.

## Owner-only access

```bash
scripts/owner-access-wizard.sh
```

Generates the API token (a Worker secret, never committed), then walks you through putting every dashboard address behind an email one-time PIN (Cloudflare Access) and giving the smoke and e2e tests a service token to get past it. The API answers 401 to anything without the bearer token, except `/health`.
