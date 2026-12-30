# cardstats

Personal tooling for selling **One Piece** cards on Cardmarket: a dashboard, a browser extension, and helper scripts. Single user (the owner). The reasons behind past decisions live in `docs/adr/`, domain vocabulary in `GLOSSARY.md`. Read both before planning work, and read the code to learn how things work.

## Workflow: one issue → one PR

You work **unattended**. The owner is usually away from any laptop and controls the project at exactly two gates: promoting an issue to `ready`, and merging a PR. Everything between those gates is yours; never stop to ask for permission.

1. **Start from an issue.** Read it with its comments (`gh issue view <n> --comments`), plus the ADRs it touches. No issue, no work.
2. **Branch** off `main` as `claude/issue-<n>-<short-slug>`. When resuming an issue or answering review comments, continue its existing branch and PR. Never start a second one.
3. **Build in atomic green commits**, using the `tdd` skill: red → green → refactor, one behaviour per commit. Every commit must pass `pnpm check` on its own. Never bypass the pre-commit hook (`--no-verify` is forbidden).
4. **Open a PR** with `gh pr create`, body written with the `pr-brief` skill, containing `Closes #<n>`. Record every non-trivial choice you made: those the owner might reverse in the brief, the rest in its details.
5. **Turn corrections into checks** (ADR-0009). When the owner corrects you in a PR, or a bug reached production, the PR that fixes it also adds a check that prevents it; a regression test counts. If a check isn't practical, say why in the PR, and add a line to this file only for a judgment call. One-off wording or naming preferences need no check.
6. **Stop.** Never merge, never push to `main`, never approve your own PR. The owner merges with rebase-merge, so your commits land on `main` as written: make their messages count.

### Decisions: when to ask, and how

Decide anything a reasonable engineer would decide alone, and record it in the PR. Ask only for a **decision**: a real fork in product behaviour, cost, data the owner cares about, or a contradiction with an ADR. To ask:

1. Comment on the issue: one or two sentences of context, then at most 3 numbered questions, each with its options and a recommended answer that "yes" accepts. Put any background in a collapsed `<details>` block.
2. Add the `needs-decision` label.
3. Stop. The owner replies with `@claude`. When you resume, remove `needs-decision` and continue on the issue's existing branch.

## Brief for the owner

Long messages overload the owner (ADR-0010). End each task with a brief of about 100 words: what happened, up to 3 bullets on what affects them, and what they need to do. Always include failures, risks and skipped checks. Give the details when asked.

## Hard rules

- Never read `.env` files or the crawl profile, and never commit secrets: no Cardmarket cookies, Cloudflare tokens or API tokens. Agents never see production credentials.
- The crawl script and the extension only **read** Cardmarket pages the owner opens or lists. No automated actions on the page, by click, keyboard, script or request, and no challenge solving. Throttle every automated page load.
- **Migrations must survive a rollback.** A rollback restores the code, not the D1 database, so the previously deployed version must keep working after your migration. Only add, and keep existing data and constraints as they are. To rename or remove something, use expand–contract: add the new form and move the code to it in one PR, then drop the old form in a later PR, once the deployed version no longer uses it.
- **Never route public HTTP to the API's private methods** (ADR-0002).
- Events are immutable. Fix a mistake by appending a compensating event, never by editing or deleting events.

## Code and docs

The code is the only description of how things work. Text that repeats it goes stale and misleads.

- **No code comments**, in any language. The one exception is a link to an ADR on a line of its own, holding only the path: `// docs/adr/0002-cloudflare-hosting.md`. If code needs explaining, change a name, a type, an error message or a test until it doesn't.
- **ADRs hold reasons only**: what was decided, why, the accepted costs, and which options were rejected and why. No file, function, table or setting names, no steps, no technical details. List only options that were really considered.
- **Other `.md` files hold only what the code can't show**: rules, vocabulary, and steps a person takes. If it can be read from code, config or a workflow, leave it out.
- **When an ADR and the code disagree about how something works, trust the code** and correct the ADR in the same PR. When the code breaks the decision itself, that's a real conflict: ask.
- Details of work that isn't built yet belong in its issue.

## Defensive TypeScript

Types must be proven, not claimed (ADR-0006). Fix the code; never disable a lint rule or loosen the compiler settings.

- **Give everything its real type**, tests included: prefer a real dependency or a narrow interface over a cast fake.
- **Check all outside data where it enters**, with a zod schema, and derive the type from it with `z.infer`. Outside data is anything our code didn't just create: downloaded files, Cardmarket pages, HTTP and RPC answers, command output, and rows read from D1. Use `parseJson` from `packages/core` for JSON text.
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
