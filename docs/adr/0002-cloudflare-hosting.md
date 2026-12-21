# Host everything on Cloudflare's free tier

The dashboard (Pages), the API used by the extension and the crawl script (Workers), the database (D1), the daily price-file download (Cron Triggers) and the dashboard login (Access, email one-time PIN) all run on Cloudflare, on free `*.workers.dev` / `*.pages.dev` hostnames. The extension and the crawl script authenticate to the API with a bearer API token that only the owner holds; agents and CI never see production credentials beyond the deploy token stored as a GitHub secret. Claude offers no database an external client can write to.

## Considered Options

- **Supabase + Vercel**: real Postgres, but free projects pause after a week of inactivity. That's fatal for a hobby used in bursts.
- **VPS**: full control, but ongoing maintenance for one user.
- **Claude artifact DB**: only readable and writable from an artifact page by a signed-in claude.ai user. The extension can't reach it.
