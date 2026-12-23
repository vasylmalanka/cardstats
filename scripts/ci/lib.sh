# Shared helpers for the Cloudflare deploy scripts. Source it; don't execute it.
# Needs CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_API_TOKEN (GitHub secrets from scripts/setup-wizard.sh).
set -euo pipefail

ROOT="$(git rev-parse --show-toplevel)"
DB_NAME="cardstats-db"
API_WORKER="cardstats-api"
PAGES_PROJECT="cardstats-dashboard"
CF_API="https://api.cloudflare.com/client/v4/accounts/${CLOUDFLARE_ACCOUNT_ID:-}"

# Point every helper at the preview API and database, so an unmerged PR never touches production data.
use_preview() {
  DB_NAME="cardstats-db-preview"
  API_WORKER="cardstats-api-preview"
}

require_secrets() {
  local missing=0 name
  for name in CLOUDFLARE_ACCOUNT_ID CLOUDFLARE_API_TOKEN; do
    if [[ -z "${!name:-}" ]]; then echo "::error::$name is not set. Run scripts/setup-wizard.sh to add the Cloudflare secrets." >&2; missing=1; fi
  done
  (( ! missing )) || exit 1
}

wrangler() { (cd "$ROOT" && pnpm exec wrangler "$@"); }

cf() { curl -fsS -H "Authorization: Bearer $CLOUDFLARE_API_TOKEN" "$@"; }

# json <expression>: evaluate a JS expression over the JSON on stdin (as `r`); prints nothing for null.
json() { node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>console.log(new Function("r","return "+process.argv[1])(JSON.parse(s))??""))' "$1"; }

# Prints nothing if the database doesn't exist. Lists instead of `d1 info`, which fails the same way
# for a missing database and for a real error.
database_id() { wrangler d1 list --json | json "r.find(d => d.name === '$DB_NAME')?.uuid"; }

# Writes apps/api/wrangler.deploy.jsonc (gitignored) with the real D1 id, creating the database on first run.
prepare_api_config() {
  local id
  id="$(database_id)"
  if [[ -z "$id" ]]; then
    wrangler d1 create "$DB_NAME" >&2
    id="$(database_id)"
  fi
  sed -e "s/DATABASE_ID_PLACEHOLDER/$id/" -e "s/\"cardstats-db\"/\"$DB_NAME\"/" -e "s/\"cardstats-api\"/\"$API_WORKER\"/" \
    "$ROOT/apps/api/wrangler.jsonc" > "$ROOT/apps/api/wrangler.deploy.jsonc"
}

api_config() {
  local id
  id="$(wrangler d1 info "$DB_NAME" --json 2>/dev/null | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{try{console.log(JSON.parse(s).uuid||"")}catch{console.log("")}})')"
  if [[ -z "$id" ]]; then
    wrangler d1 create "$DB_NAME" >&2
    id="$(wrangler d1 info "$DB_NAME" --json | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>console.log(JSON.parse(s).uuid))')"
  fi
  sed "s/DATABASE_ID_PLACEHOLDER/$id/" "$ROOT/apps/api/wrangler.jsonc" > "$ROOT/apps/api/wrangler.deploy.jsonc"
}

api_url() {
  local subdomain
  subdomain="$(cf "$CF_API/workers/subdomain" | json "r.result.subdomain")"
  echo "https://$API_WORKER.$subdomain.workers.dev"
}

# Read it back: Cloudflare adds a suffix when the project name is already taken on pages.dev.
dashboard_host() { cf "$CF_API/pages/projects/$PAGES_PROJECT" | json "r.result.subdomain"; }

api_config() { echo "$ROOT/apps/api/wrangler.deploy.jsonc"; }

# Newest production Pages deployment id, or empty if the project has none yet.
latest_pages_deployment() {
  cf "$CF_API/pages/projects/$PAGES_PROJECT/deployments?env=production&per_page=1" 2>/dev/null \
    | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{try{console.log(JSON.parse(s).result[0]?.id||"")}catch{console.log("")}})' || true
}

STATE_DIR="$ROOT/.deploy-state"
