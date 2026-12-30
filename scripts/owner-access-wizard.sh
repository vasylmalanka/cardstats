#!/usr/bin/env bash

set -euo pipefail

if [[ -t 1 ]] && command -v tput >/dev/null 2>&1 && [[ "$(tput colors 2>/dev/null || echo 0)" -ge 8 ]]; then
  BOLD=$(tput bold || true); DIM=$(tput dim || printf '\033[2m'); RESET=$(tput sgr0 || true)
  BLUE=$(tput setaf 4 || true); GREEN=$(tput setaf 2 || true); YELLOW=$(tput setaf 3 || true)
else
  BOLD=""; DIM=""; RESET=""; BLUE=""; GREEN=""; YELLOW=""
fi

TOTAL_STAGES=0

_STAGE_INDEX=0
ENV_FILE="${ENV_FILE:-.env}"
WRITTEN_ENV=()
WRITTEN_SECRET=()
SKIPPED=()

_clear() {
  [[ -t 1 ]] || return 0
  if command -v tput >/dev/null 2>&1 && tput clear 2>/dev/null; then return 0; fi
  printf '\033[2J\033[3J\033[H'
}

banner() {
  _clear
  printf '\n%s%s  %s%s\n' "$BOLD" "$BLUE" "$1" "$RESET"
  printf '%s  %s stages%s\n\n' "$DIM" "$TOTAL_STAGES" "$RESET"
  printf '%s  You drive the browser; this wizard tells you exactly what to do and\n' "$DIM"
  printf '  captures the values you copy back. Stop any time with Ctrl-C and re-run\n'
  printf '  later, since it remembers values already saved.%s\n' "$RESET"
  pause "Ready to start?"
}

stage() {
  _clear
  _STAGE_INDEX=$((_STAGE_INDEX + 1))
  printf '\n%s%s▸ Stage %s/%s · %s%s\n' \
    "$BOLD" "$BLUE" "$_STAGE_INDEX" "$TOTAL_STAGES" "$1" "$RESET"
}

say()  { printf '  %s\n' "$1"; }
step() { printf '  %s•%s %s\n' "$BLUE" "$RESET" "$1"; }
note() { printf '  %s%s%s\n' "$DIM" "$1" "$RESET"; }
warn() { printf '  %s⚠ %s%s\n' "$YELLOW" "$1" "$RESET"; }

open_url() {
  local url="$1"
  printf '  %s↗ opening%s %s\n' "$GREEN" "$RESET" "$url"
  { if   command -v wslview     >/dev/null 2>&1; then wslview "$url"
    elif command -v explorer.exe >/dev/null 2>&1; then explorer.exe "$url"
    elif command -v xdg-open    >/dev/null 2>&1; then xdg-open "$url"
    elif command -v open        >/dev/null 2>&1; then open "$url"
    else false; fi
  } >/dev/null 2>&1 || warn "couldn't open a browser, so visit it manually: $url"
}

pause() {
  printf '  %s%s%s ' "$DIM" "${1:-Press Enter to continue}" "$RESET"
  read -r _ || true
}

confirm() {
  local reply=""
  printf '  %s? %s [y/N] ' "$YELLOW" "$1"
  read -r reply || true
  [[ "$reply" =~ ^[Yy] ]]
}

_existing() {
  [[ -f "$ENV_FILE" ]] || return 1
  local line value sq="'\\''"; line=$(grep -E "^${1}=" "$ENV_FILE" | tail -n1) || return 1
  value="${line#*=}"
  if [[ "$value" == \'*\' ]]; then value="${value:1:${#value}-2}"; value="${value//"$sq"/\'}"
  elif [[ "$value" == \"*\" ]]; then
    value="${value:1:${#value}-2}"
    [[ "$value" == *[\\\$\"]* ]] && return 1
  fi
  printf '%s' "$value"
}

ask() {
  local key="$1" prompt="$2" current input s=$'\001' e=$'\002' p rc=0
  current=$(_existing "$key" || true)
  p="  $s$BOLD$e$prompt$s$RESET$e "
  [[ -n "$current" ]] && p+="$s$DIM$e[Enter keeps current]$s$RESET$e "
  read -e -r -p "$p" input || rc=1
  if (( rc )) && [[ -z "$input" ]]; then return 1; fi
  [[ -z "$input" && -n "$current" ]] && input="$current"
  printf -v "$key" '%s' "$input"
}

ask_secret() {
  local key="$1" prompt="$2" current input rc=0
  current=$(_existing "$key" || true)
  if [[ -n "$current" ]]; then
    printf '  %s%s%s %s[Enter keeps current]%s ' "$BOLD" "$prompt" "$RESET" "$DIM" "$RESET"
  else
    printf '  %s%s%s ' "$BOLD" "$prompt" "$RESET"
  fi
  read -rs input || rc=1
  printf '\n'
  if (( rc )) && [[ -z "$input" ]]; then return 1; fi
  [[ -z "$input" && -n "$current" ]] && input="$current"
  printf -v "$key" '%s' "$input"
}

write_env() {
  local key="$1" value="$2" tmp sq="'\\''"
  [[ -e "$ENV_FILE" ]] || (umask 077 && : > "$ENV_FILE")
  tmp=$(mktemp)
  grep -vE "^${key}=" "$ENV_FILE" > "$tmp" || true
  printf "%s='%s'\n" "$key" "${value//\'/$sq}" >> "$tmp"
  cat "$tmp" > "$ENV_FILE"
  rm -f "$tmp"
  printf -v "$key" '%s' "$value"
  WRITTEN_ENV+=("$key")
  printf '  %s✓ wrote%s %s → %s\n' "$GREEN" "$RESET" "$key" "$ENV_FILE"
}

set_secret() {
  local name="$1" value="$2"
  if command -v gh >/dev/null 2>&1 && gh auth status >/dev/null 2>&1; then
    if printf '%s' "$value" | gh secret set "$name" >/dev/null 2>&1; then
      WRITTEN_SECRET+=("$name")
      printf '  %s✓ set%s GitHub secret %s\n' "$GREEN" "$RESET" "$name"
      return
    fi
  fi
  SKIPPED+=("GitHub secret $name (set it manually: gh secret set $name)")
  warn "skipped GitHub secret $name: gh not ready; set it later"
}

set_var() {
  local name="$1" value="$2"
  if command -v gh >/dev/null 2>&1 && gh auth status >/dev/null 2>&1; then
    if gh variable set "$name" --body "$value" >/dev/null 2>&1; then
      printf '  %s✓ set%s GitHub variable %s\n' "$GREEN" "$RESET" "$name"
      return
    fi
  fi
  SKIPPED+=("GitHub variable $name")
  warn "skipped GitHub variable $name, gh not ready; set it later"
}

finish() {
  _clear
  printf '\n%s%s  ✓ Setup complete%s\n' "$BOLD" "$GREEN" "$RESET"
  (( ${#WRITTEN_ENV[@]} ))    && note "wrote ${#WRITTEN_ENV[@]} value(s) to $ENV_FILE: ${WRITTEN_ENV[*]}"
  (( ${#WRITTEN_SECRET[@]} )) && note "set ${#WRITTEN_SECRET[@]} GitHub secret(s): ${WRITTEN_SECRET[*]}"
  if (( ${#SKIPPED[@]} )); then
    printf '\n'; warn "still to do by hand:"
    for s in "${SKIPPED[@]}"; do note "  - $s"; done
  fi
  printf '\n'
}

DASHBOARD_HOST="cardstats-dashboard.pages.dev"
OTHER_HOST="login-check.$DASHBOARD_HOST"

header_value() { printf '%s' "${1##*:}" | tr -d '[:space:]'; }

http_status() { local url="$1"; shift; curl -s -o /dev/null -m 20 -w '%{http_code}' "$@" "$url" || true; }

login_works() {
  local host status ok=0
  local token_headers=(-H "CF-Access-Client-Id: $CF_ACCESS_CLIENT_ID" -H "CF-Access-Client-Secret: $CF_ACCESS_CLIENT_SECRET")
  for host in "$DASHBOARD_HOST" "$OTHER_HOST"; do
    status=$(http_status "https://$host/")
    case "$status" in
      302|401|403) say "✓ $host stops strangers ($status)" ;;
      *) warn "$host does not ask for a login (got $status)"; ok=1 ;;
    esac
  done
  status=$(http_status "https://$DASHBOARD_HOST/api/health" "${token_headers[@]}")
  if [[ "$status" == 200 ]]; then say "✓ $DASHBOARD_HOST lets the tests in"
  else warn "$DASHBOARD_HOST blocks the tests (got $status): check its Service Auth policy"; ok=1; fi
  status=$(http_status "https://$OTHER_HOST/" "${token_headers[@]}")
  case "$status" in
    302|401|403|000) warn "*.$DASHBOARD_HOST blocks the tests (got $status): check its Service Auth policy"; ok=1 ;;
    *) say "✓ *.$DASHBOARD_HOST lets the tests in" ;;
  esac
  return "$ok"
}

run_wizard() {

TOTAL_STAGES=6

banner "cardstats: owner-only access"

stage "Generate the API token and store it as a Worker secret"
say "The API rejects every request except /health unless it carries this token."
say "It's stored only as a Worker secret and in your local .env (git-ignored)."
if ! command -v openssl >/dev/null 2>&1; then warn "openssl is needed to generate the token"; exit 1; fi
token=$(_existing CARDSTATS_API_TOKEN || openssl rand -hex 32)
write_env CARDSTATS_API_TOKEN "$token"
step "If you haven't yet, log in to Cloudflare:   pnpm exec wrangler login"
pause "Logged in? Press Enter to upload the secret to production and preview."
for worker in cardstats-api cardstats-api-preview; do
  if printf '%s' "$token" | pnpm exec wrangler secret put API_TOKEN --name "$worker"; then
    say "✓ $worker has API_TOKEN"
  else
    SKIPPED+=("wrangler secret put API_TOKEN --name $worker (deploy the Worker first if it doesn't exist yet)")
  fi
done
pause

stage "Turn on the email one-time PIN"
say "Access will email you a PIN before the dashboard loads."
open_url "https://one.dash.cloudflare.com/"
step "Pick your account → Zero Trust. If asked, create a team name and choose the Free plan."
step "Integrations → Identity providers → Add new identity provider → One-time PIN."
step "If One-time PIN is already listed, there is nothing to add."
pause "One-time PIN listed?"

stage "Give the automated tests their own way in"
say "The tests after each deploy open the dashboard. Without this token the login"
say "would block them, and every merge would be rolled back."
step "In Zero Trust: Access controls → Service credentials → Service Tokens → Create Service Token."
step "Name: cardstats-ci. Duration: the longest offered. When it expires, deploys start failing."
step "Select Generate token and keep the page open: the secret is shown only once."
ask CF_ACCESS_CLIENT_ID "Client ID:"
ask_secret CF_ACCESS_CLIENT_SECRET "Client Secret (hidden):"
CF_ACCESS_CLIENT_ID=$(header_value "$CF_ACCESS_CLIENT_ID")
CF_ACCESS_CLIENT_SECRET=$(header_value "$CF_ACCESS_CLIENT_SECRET")
if [[ -z "$CF_ACCESS_CLIENT_ID" || -z "$CF_ACCESS_CLIENT_SECRET" ]]; then warn "Both values are needed. Run the wizard again."; exit 1; fi
write_env CF_ACCESS_CLIENT_ID "$CF_ACCESS_CLIENT_ID"
write_env CF_ACCESS_CLIENT_SECRET "$CF_ACCESS_CLIENT_SECRET"
set_secret CF_ACCESS_CLIENT_ID "$CF_ACCESS_CLIENT_ID"
set_secret CF_ACCESS_CLIENT_SECRET "$CF_ACCESS_CLIENT_SECRET"
if (( ${#WRITTEN_SECRET[@]} != 2 )); then
  warn "GitHub doesn't have the token yet, so turning the login on now would break deploys."
  warn "Run 'gh auth login', then run this wizard again."
  exit 1
fi
pause

stage "Lock the production dashboard"
say "Stages 4 and 5 should leave you with two applications in Zero Trust →"
say "Access controls → Applications, both with the same two policies:"
say "  cardstats production     $DASHBOARD_HOST"
say "  cardstats-dashboard …    *.$DASHBOARD_HOST"
note "If both are already listed, only check their policies here and in stage 5."
open_url "https://dash.cloudflare.com/?to=/:account/workers-and-pages"
step "Open the project cardstats-dashboard → Settings → General → Preview access, and turn it on."
note "If that row only shows Manage, it is already on."
step "Select Manage to open the application it created, then edit it."
step "Under Public hostname, delete the * in the Subdomain field, so it covers $DASHBOARD_HOST itself."
step "Name the application: cardstats production."
step "Add policy 1: Action Allow, Include → Emails → only your own email address."
step "Add policy 2: Action Service Auth, Include → Service Token → cardstats-ci."
step "Remove the policy 'Cloudflare Pages Preview URLs' from the application (remove, don't delete)."
step "Leave browser-based RDP, SSH and VNC off. Save."
pause "Saved?"

stage "Lock every other dashboard address"
say "Each deploy, production included, also gets its own public address:"
say "<something>.$DASHBOARD_HOST. Left open, those would bypass the login."
step "Look at Zero Trust → Access controls → Applications."
step "If no application covers *.$DASHBOARD_HOST: go back to the project's"
step "Settings → General → Preview access, reload the page, and turn it on again."
step "Open the application for *.$DASHBOARD_HOST and keep its *."
step "Add the two policies you made in stage 4, and remove 'Cloudflare Pages Preview URLs'."
step "Save. The list should now match the one in stage 4."
pause "Saved?"

stage "Check it works"
until login_works; do
  note "A change can take a minute to apply."
  if ! confirm "Check again?"; then SKIPPED+=("Fix the dashboard login: the last check failed"); break; fi
done
ask API_URL "Production API URL (https://cardstats-api.<you>.workers.dev):"
say "API without the token (expect 401): $(http_status "$API_URL/auth/check")"
say "API with the token (expect 200): $(http_status "$API_URL/auth/check" -H "Authorization: Bearer $token")"
step "Open https://$DASHBOARD_HOST in a private window: it must ask for your email, then a PIN."
if ! confirm "Did the PIN let you in?"; then SKIPPED+=("Check the Allow policy and the One-time PIN login method"); fi
note "Give the extension and crawl script CARDSTATS_API_TOKEN from .env when they need it."
pause

finish
}

run_wizard "$@"; exit
