# Keep price history long-term; how it's stored is still open

A daily cron imports the One Piece price guide, because price trends over time are the core of the selling stats. It also upserts the product catalogue, which maps `idProduct` to card name, set, rarity and number.

The first plan was one full snapshot per day in D1, never pruned, on the assumption that it would fit in the free 5 GB for years. That's the limit for the whole account: **one free D1 database stops at 500 MB**, and the free plan also allows only 100,000 written rows per day. At a rough estimate of a few hundred MB a year, that plan could fill the database in one to two years and block stock tracking with it.

Issue #4 measures real files, compares the options, and replaces this ADR's open question with the owner's decision. Until then, don't build anything that assumes full daily snapshots in D1.
