# Keep price history long-term; how it's stored is still open

Price trends over time are the core of the selling stats, and Cardmarket publishes only the current day. A day we don't store is lost for good.

**Open:** how to store it. Issue #4 measures and compares the options, and the owner decides. Until then, don't build anything that assumes a full snapshot per day in the main database.

## Rejected

- **A full snapshot per day in the main database**: estimated to fill the free database within one to two years, and stock tracking would stop with it.

## Imports run as a scheduled GitHub job

It's free and has enough computing time for Cardmarket's large files. The accepted cost: GitHub pauses schedules after 60 days without activity in the repo, and the owner has to switch them back on. The import runs late in the morning because Cardmarket publishes the day's file earlier that morning.

Rejected:

- **A scheduled job on Cloudflare**: the free plan's computing time per run is used up by reading the file alone.

## An import that looks wrong changes nothing

Yesterday's complete catalogue is more useful than today's broken one. So an import never deletes products, and it refuses a file that is invalid or suspiciously small.
