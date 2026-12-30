# One TypeScript pnpm monorepo

`apps/dashboard`, `apps/api`, `apps/extension` and the crawl script share `packages/core` (Cardmarket page parsers, domain types, event definitions, stats). The extension and the crawl must parse Cardmarket pages identically, and Workers and extensions are both TypeScript-native, so one language and one workspace.

## Types are proven at runtime

TypeScript alone doesn't check data from outside: a cast or a type argument is only a claim. So every outside value is parsed with a **zod** schema where it enters, and its type is derived from that schema. The compiler and lint settings forbid `unknown`, `any`, casts and non-null assertions everywhere, tests included. The working rules are in `CLAUDE.md` under "Defensive TypeScript".

We chose zod over hand-written checks, which need a cast to turn checked data into a type, so nothing proves that the two agree. It adds one runtime dependency to the API Worker and the extension.
