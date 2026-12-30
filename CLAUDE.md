# cardstats

Personal tooling for selling **One Piece** cards on Cardmarket: a dashboard, a browser extension, and helper scripts. Single user (the owner). Architecture and every past decision live in `docs/adr/`; domain vocabulary in `GLOSSARY.md`. Read both before planning work.

## Workflow: one issue → one PR

You work **unattended**. The owner is usually away from any laptop and controls the project at exactly two gates: promoting an issue to `ready`, and merging a PR. Everything between those gates is yours; never stop to ask for permission.

1. **Start from an issue.** Read it with its comments (`gh issue view <n> --comments`), plus the ADRs it touches. No issue, no work.
2. **Branch** off `main` as `claude/issue-<n>-<short-slug>`. When resuming an issue or answering review comments, continue its existing branch and PR. Never start a second one.
3. **Build in atomic green commits**, using the `tdd` skill: red → green → refactor, one behaviour per commit. Every commit must build and pass `pnpm check` on its own: CI checks out **each commit** in the PR and fails the PR if any one of them is red. The pre-commit hook runs the fast checks; never bypass it (`--no-verify` is forbidden).
4. **Open a PR** with `gh pr create`, body written with the `pr` skill, containing `Closes #<n>`. List every non-trivial choice you made under a **Decisions** heading.
5. **Stop.** Never merge, never push to `main`, never approve your own PR. The owner merges with rebase-merge, so your commits land on `main` as written: make their messages count.

### Decisions: when to ask, and how

Decide anything a reasonable engineer would decide alone, and record it in the PR. Ask only for a **decision**: a real fork in product behaviour, cost, data the owner cares about, or a contradiction with an ADR. To ask:

1. Comment on the issue in the `grilling` format: numbered questions, options, your recommended answer.
2. Add the `needs-decision` label.
3. Stop. The owner replies with `@claude`. When you resume, remove `needs-decision` and continue on the issue's existing branch.

### Testing layers

- **pre-commit** (`.githooks/pre-commit` → `pnpm check:fast`): typecheck, lint, unit tests. Under ~30 s.
- **CI per commit** (`pnpm check`): the full suite on every commit of the PR.
- **CI per PR**: e2e tests against the PR's Cloudflare preview deploy.
- **After merge**: deploy to production → smoke tests. On failure: automatic rollback, plus an issue labelled `bug` + `ready`.

Until the walking-skeleton issue lands there is no `package.json`, and every check is a no-op.

## Hard rules

- Never read `.env` files or the crawl profile, and never commit secrets: no Cardmarket cookies, Cloudflare tokens or API tokens. Agents never see production credentials.
- The crawl script and the extension only **read** Cardmarket pages the owner opens or lists. No automated clicks or form submissions, no challenge solving. Throttle every automated page load.
- **Migrations must survive a rollback.** A rollback restores the code, not the D1 database, so the previously deployed version must keep working after your migration. Only add: new tables, or new columns that are nullable or have a default. To rename or remove something, use expand–contract: add the new form and move the code to it in one PR, then drop the old form in a later PR, once the deployed version no longer uses it.
- Events are immutable. Fix a mistake by appending a compensating event, never by editing or deleting events.

## Defensive TypeScript

Types must be proven, not claimed (ADR-0006). Lint enforces most of this. Fix the code; never disable a rule or loosen `tsconfig.base.json`.

- **Give everything its real type.** No `unknown`, `any`, `as` (except `as const`), non-null `!` or `@ts-` comments. This includes tests: prefer a real dependency (such as the in-memory D1 in `apps/api/src/api.test.ts`) or a narrow interface over a cast fake.
- **Check all outside data where it enters**, with a zod schema, and derive the type from it with `z.infer`. Outside data is anything our code didn't just create: downloaded files, Cardmarket pages, HTTP and RPC answers, command output, and rows read from D1. Use `parseJson` from `packages/core` for JSON text. Don't use `.first<T>()` or `.all<T>()`: the type argument checks nothing.
- **Make schemas as strict as the real data allows**: whole positive ids, non-empty names, exact formats, known versions. Check them against a real sample.
- **Make invalid states impossible to write**: use a union of exact shapes, not optional fields that depend on each other. Handle every case of a union.
- **Fail loudly, before any write.** Never replace unexpected data with a default such as `?? []` or `?? 0`: "no data" and "wrong data" are different. Say what was wrong and where, and log an error before turning it into a fallback response.
- **Test the bad input too**: missing, malformed, and wrong-type data.

## Agent skills

### Issue tracker

Issues live in this repo's GitHub Issues (`gh` CLI). See `docs/agents/issue-tracker.md`.

### Triage labels

The canonical triage roles map to `idea`, `needs-decision`, `ready`, `ready-for-human`, `wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: `GLOSSARY.md` and `docs/adr/` at the repo root. See `docs/agents/domain.md`.
