# Host everything on Cloudflare's free tier

The dashboard (Pages), the API used by the extension and the crawl script (Workers), the database (D1) and the dashboard login (Access, email one-time PIN) all run on Cloudflare, on free `*.workers.dev` / `*.pages.dev` hostnames. The extension and the crawl script authenticate to the API with a bearer API token that only the owner holds; agents never see production credentials, and CI holds only two, as GitHub secrets: the deploy token, and an Access service token. Claude offers no database an external client can write to.

The daily catalogue download does **not** run as a Cron Trigger: the free plan allows 10 ms of CPU per run and parsing the ~2.4 MB file alone takes about that. It runs as a daily GitHub Actions job that writes to D1 with the existing Cloudflare secrets (ADR-0008).

## The dashboard's private entrance to the API

The dashboard's server-side functions read non-public data through RPC methods on the API Worker's default entrypoint (`Api extends WorkerEntrypoint`), over the service binding the two already share. Public HTTP can only invoke `fetch()`, which still requires the bearer token on every route except `/health`; the RPC methods are callable only through a binding. The dashboard holds no copy of the API token, and previews bind to the preview API and database. The accepted trade-off: Cloudflare Access is the only lock in front of this data, on the production address and on `*.cardstats-dashboard.pages.dev`. Never route an HTTP path or header to an RPC method.

A separate named entrypoint (`entrypoint: "Private"` in the binding) was the first idea. Cloudflare's Pages documentation never says Pages bindings honour `entrypoint`: its only Pages example (Workflows from Pages) calls RPC on the default entrypoint. So we use the pattern the docs do show. If Cloudflare documents named entrypoints for Pages, moving to one is a small change.

The login covers `*.cardstats-dashboard.pages.dev` as well as the production address. Every deploy, production included, also gets its own `<hash>` address there, printed in this public repo's logs, so leaving those open would bypass the login. The smoke and e2e tests get past it with the service token. It adds little exposure: the deploy token in the same workflows can already do more.

PR previews get their own API Worker and D1 database (`cardstats-api-preview`, `cardstats-db-eu-preview`), shared by all PRs and deployed one at a time, so an unmerged PR can never change production data.

Both databases are created in Western Europe, near the owner. A D1 database can't be moved later: the first ones landed in North America and were replaced while still empty, hence the `-eu` names.

## Considered Options

- **Supabase + Vercel**: real Postgres, but free projects pause after a week of inactivity. That's fatal for a hobby used in bursts.
- **VPS**: full control, but ongoing maintenance for one user.
- **Claude artifact DB**: only readable and writable from an artifact page by a signed-in claude.ai user. The extension can't reach it.
