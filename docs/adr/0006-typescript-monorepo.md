# One TypeScript pnpm monorepo

`apps/dashboard`, `apps/api`, `apps/extension` and the crawl script share `packages/core` (Cardmarket page parsers, domain types, event definitions, stats). The extension and the crawl must parse Cardmarket pages identically, and Workers and extensions are both TypeScript-native, so one language and one workspace.
