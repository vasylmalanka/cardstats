# Host everything on Cloudflare's free tier

The dashboard (Pages), the API used by the extension and the crawl script (Workers), the database (D1), the daily price-file download (Cron Triggers) and the dashboard login (Access, email one-time PIN) all run on Cloudflare, on free `*.workers.dev` / `*.pages.dev` hostnames. The extension and the crawl script authenticate to the API with a bearer API token that only the owner holds; agents never see production credentials, and CI holds only two, as GitHub secrets: the deploy token, and an Access service token. Claude offers no database an external client can write to.

The login covers `*.cardstats-dashboard.pages.dev` as well as the production address. Every deploy, production included, also gets its own `<hash>` address there, printed in this public repo's logs, so leaving those open would bypass the login. The smoke and e2e tests get past it with the service token. It adds little exposure: the deploy token in the same workflows can already do more.

PR previews get their own API Worker and D1 database (`cardstats-api-preview`, `cardstats-db-eu-preview`), shared by all PRs and deployed one at a time, so an unmerged PR can never change production data.

Both databases are created in Western Europe, near the owner. A D1 database can't be moved later: the first ones landed in North America and were replaced while still empty, hence the `-eu` names.

## Considered Options

- **Supabase + Vercel**: real Postgres, but free projects pause after a week of inactivity. That's fatal for a hobby used in bursts.
- **VPS**: full control, but ongoing maintenance for one user.
- **Claude artifact DB**: only readable and writable from an artifact page by a signed-in claude.ai user. The extension can't reach it.
