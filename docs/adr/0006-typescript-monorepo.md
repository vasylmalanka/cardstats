# One TypeScript monorepo

The extension and the crawl must understand Cardmarket's pages identically, so they share one implementation. Every part of the project can run TypeScript, so one language and one repository are enough.

## Types are proven at runtime

A type only claims what outside data looks like. When Cardmarket or a database answers differently, the claim is silently wrong, and wrong data can look like no data. So outside data is checked where it enters, and its type comes from that check.

Rejected:

- **Trusting declared types**: it already hid a bug, where an unexpected database answer switched off an import safety check.
- **Hand-written checks**: nothing proves that the check and the type agree. A schema library (zod) is worth its extra dependency.
