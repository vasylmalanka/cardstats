# Keep a daily price per product, and reconsider the storage after six months

Price trends over time are the core of the selling stats, and Cardmarket publishes only the current day. A day we don't store is lost for good.

So every day we keep each single's average, low and 7-day average. The owner builds their own trend from this history, so Cardmarket's trend isn't kept.

The owner needs the first six months. Measured growth is about 140 MB a year, so six months fill about a seventh of the free database, and a full one is about three years away. That makes the simplest form good enough for now. The owner decides again after six months, around July 2027; until then nothing is deleted.

The accepted costs: figures we don't keep can't be recovered later, and prices share their space with stock tracking, which would stop if the database filled up. That's why the dashboard warns well before that.

## Rejected

- **Storing only changes**: charts would have to guess whether a missing day means "same price" or "failed import", to save space we don't need yet.
- **Packing many days together, or thinning out old days**: more complexity or lost detail, for a limit that is years away.
- **Archiving the raw files**: a second storage service, for figures the owner doesn't need.
- **History only for some products**: a newly bought card would start without a history.
- **A separate database for prices**: protects stock tracking, but the space isn't tight within six months.
- **The paid plan**: a monthly fee for space we don't need yet.

## Imports run as a scheduled GitHub job

It's free and has enough computing time for Cardmarket's large files. The accepted cost: GitHub pauses schedules after 60 days without activity in the repo, and the owner has to switch them back on. The import runs late in the morning because Cardmarket publishes the day's file earlier that morning.

Rejected:

- **A scheduled job on Cloudflare**: the free plan's computing time per run is used up by reading the file alone.

## An import that looks wrong changes nothing

Yesterday's complete catalogue is more useful than today's broken one. So an import never deletes products, and it refuses a file that is invalid or suspiciously small.
