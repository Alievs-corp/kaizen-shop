#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/.."

export SITE_URL="${SITE_URL:-http://localhost:3000}"
export SERVICE_PASSWORD_POSTGRES="${SERVICE_PASSWORD_POSTGRES:-$(openssl rand -hex 16)}"
export SERVICE_PASSWORD_REDIS="${SERVICE_PASSWORD_REDIS:-$(openssl rand -hex 16)}"
export SERVICE_BASE64_64_JWT="${SERVICE_BASE64_64_JWT:-$(openssl rand -hex 32)}"
export MSYS_NO_PATHCONV=1

project=kaizen-shop-smoke

compose() {
  docker compose -p "$project" -f docker-compose.prod.yml "$@"
}

fail() {
  echo "smoke: $1" >&2
  exit 1
}

finish() {
  status=$?
  if [ "$status" -ne 0 ]; then
    compose ps || true
    compose logs --tail 80 api web || true
  fi
  compose stop >/dev/null 2>&1 || true
  exit "$status"
}

if docker volume inspect "${project}_postgres-data" >/dev/null 2>&1; then
  fail "an earlier run left its data behind: delete the $project containers and volumes in Docker Desktop, then run again"
fi

trap finish EXIT

compose up -d --build --wait --wait-timeout 300

page=$(compose exec -T web wget -q -O - http://127.0.0.1:3000/)
[[ $page == *"<title>"* ]] || fail "the home page has no title"

categories=$(compose exec -T web wget -q -O - http://api:8080/api/v1/categories)
[[ $categories == *'"success":true'* ]] || fail "the web container cannot read the API"

logs=$(compose logs web)
if grep -qE "store api unavailable|Invalid URL" <<<"$logs"; then
  fail "the web container logged an error"
fi

backups=""
for _ in $(seq 1 30); do
  backups=$(compose exec -T db-backup ls /backups)
  [[ $backups == *.dump* ]] && break
  sleep 2
done
[[ $backups == *.dump* ]] || fail "no database backup was written"

echo "smoke: the production stack is healthy"
