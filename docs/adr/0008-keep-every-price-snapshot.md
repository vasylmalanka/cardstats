# Keep price history long-term; how it's stored is still open

A daily job imports the One Piece price guide, because price trends over time are the core of the selling stats.

The **Product Catalogue** (singles only, Cardmarket game 18) is imported by a daily GitHub Actions job, `scripts/ci/import-catalogue.sh`, not a Cron Trigger (see ADR-0002). It downloads the file, validates all of it, reads the stored products and writes only new or changed ones to the `products` table, keeping a daily run far below D1's 100,000 written rows a day (the first run writes ~13,400). A failed download, an invalid file or a file much smaller than what's stored stops the job with a non-zero exit, so the failure is visible and nothing is deleted. The file has `idProduct`, name, category, `idExpansion`, `idMetacard` and `dateAdded`, but no set name or rarity, so the table has none either.

The first plan was one full snapshot per day in D1, never pruned, on the assumption that it would fit in the free 5 GB for years. That's the limit for the whole account: **one free D1 database stops at 500 MB**, and the free plan also allows only 100,000 written rows per day. At a rough estimate of a few hundred MB a year, that plan could fill the database in one to two years and block stock tracking with it.

Issue #4 measures real files, compares the options, and replaces this ADR's open question with the owner's decision. Until then, don't build anything that assumes full daily snapshots in D1.
