#!/usr/bin/env bash
# Print API_URL and DASHBOARD_URL for production as KEY=value lines (append to $GITHUB_ENV).
source "$(dirname "$0")/lib.sh"
require_secrets
sub="$(cf "$CF_API/workers/subdomain" | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>console.log(JSON.parse(s).result.subdomain))')"
echo "API_URL=https://${API_WORKER}.${sub}.workers.dev"
echo "DASHBOARD_URL=https://${PAGES_PROJECT}.pages.dev"
