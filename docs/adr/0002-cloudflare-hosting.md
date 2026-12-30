# Host everything on Cloudflare's free tier

One provider covers the dashboard, the API, the database and the login at no cost, and nothing goes to sleep when the owner takes a break from the hobby.

## Rejected

- **Supabase + Vercel**: a real Postgres, but free projects pause after a week of inactivity. That's fatal for a hobby used in bursts.
- **VPS**: full control, but ongoing maintenance for one user.
- **Claude artifact database**: the extension can't reach it.

## The dashboard reads private data through a private entrance

The dashboard calls the API over a connection that public traffic can't use, so it doesn't need a copy of the owner's API token. The accepted cost: the dashboard's login is the only lock in front of this data. That's why the login must cover every address the dashboard gets, including the per-deploy ones, which are visible in this public repo's logs.

Rejected:

- **Giving the dashboard the API token**: one more copy of the secret to protect and rotate.
- **A separate, named private entrance**: a clearer split, but Cloudflare doesn't document that it works from the dashboard's hosting. Worth revisiting if it does.

## Previews have their own API and database

An unmerged PR must never be able to change production data. All PRs share one preview environment; the accepted cost is that they're tested one at a time.

## The databases are in Western Europe

That's near the owner. A database can't be moved after it's created, so the location has to be chosen up front.
