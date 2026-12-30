set -euo pipefail

ROOT="$(git rev-parse --show-toplevel)"
DB_NAME="cardstats-db-eu"
# docs/adr/0002-cloudflare-hosting.md
DB_LOCATION="weur"
API_WORKER="cardstats-api"
PAGES_PROJECT="cardstats-dashboard"
CF_API="https://api.cloudflare.com/client/v4/accounts/${CLOUDFLARE_ACCOUNT_ID:-}"

use_preview() {
  DB_NAME="cardstats-db-eu-preview"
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

json() { node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>console.log(new Function("r","return "+process.argv[1])(JSON.parse(s))??""))' "$1"; }

database_id() { wrangler d1 list --json | json "r.find(d => d.name === '$DB_NAME')?.uuid"; }

prepare_api_config() {
  local id
  id="$(database_id)"
  if [[ -z "$id" ]]; then
    wrangler d1 create "$DB_NAME" --location "$DB_LOCATION" >&2
    id="$(database_id)"
  fi
  sed -e "s/DATABASE_ID_PLACEHOLDER/$id/" -e "s/\"cardstats-db-eu\"/\"$DB_NAME\"/" -e "s/\"cardstats-api\"/\"$API_WORKER\"/" \
    "$ROOT/apps/api/wrangler.jsonc" > "$ROOT/apps/api/wrangler.deploy.jsonc"
}

api_url() {
  local subdomain
  subdomain="$(cf "$CF_API/workers/subdomain" | json "r.result.subdomain")"
  echo "https://$API_WORKER.$subdomain.workers.dev"
}

dashboard_host() { cf "$CF_API/pages/projects/$PAGES_PROJECT" | json "r.result.subdomain"; }

api_config() { echo "$ROOT/apps/api/wrangler.deploy.jsonc"; }

latest_pages_deployment() {
  cf "$CF_API/pages/projects/$PAGES_PROJECT/deployments?env=production&per_page=1" 2>/dev/null \
    | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{try{console.log(JSON.parse(s).result[0]?.id||"")}catch{console.log("")}})' || true
}

STATE_DIR="$ROOT/.deploy-state"
