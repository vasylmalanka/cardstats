---
name: pr-brief
description: Brief for the owner, details for agents. Use when writing or editing a PR description in this repo, instead of the `pr` skill.
---

The owner reads the visible part on a phone and decides whether to merge. Agents read the collapsed part later. Reasons: `docs/adr/0010-brief-for-the-owner.md`.

## 1. Fill the skeleton

Start from `.github/pull_request_template.md`. Write the visible part in plain words, using the vocabulary of `GLOSSARY.md`.

- **What changes**: one or two sentences on what the owner will see or can now do.
- **Architecture**: one small Mermaid diagram, about 3 to 7 boxes, of the parts involved and what passes between them. Name the parts as the owner knows them (dashboard, API, database, extension, GitHub), and mark what is new. When the PR leaves the connections as they were, write one sentence saying so instead.
- **Decisions**: up to three the owner might want to reverse: product behaviour, cost, their data, or a rule that binds future work. One bullet each: the choice, then the reason. When there are none, say so.
- **Merge risk**: how bad a mistake would be and whether reverting undoes it. Then every step the owner must take, and everything that failed, was skipped or is untested.
- **Details for agents** (collapsed): before and after evidence, every other non-trivial decision with its reason, and the file, function and setting names a later agent needs.

A failure, risk or skipped check is always visible. When space is short, cut something else.

## 2. Check it

After opening the PR or editing its description, run this with the PR's number, and fix the description until it passes:

```bash
pnpm exec tsx scripts/ci/check-pr-brief.ts <number>
```

Then reread the visible part as the owner: each sentence should help them decide whether to merge. Move the others into the details.
