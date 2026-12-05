#!/bin/sh
set -e
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
API="${E2E_API_URL:-http://localhost:8080}"
EMAIL="${E2E_ADMIN_EMAIL:-admin@e2e.vibrent.pl}"
PASSWORD="${E2E_ADMIN_PASSWORD:-Admin1234!}"
curl -s -o /dev/null -X POST "$API/auth/register" -H "Content-Type: application/json" \
  -d "{\"email\":\"$EMAIL\",\"password\":\"$PASSWORD\",\"displayName\":\"E2E Admin\"}"
docker compose --project-directory "$ROOT" exec -T db \
  psql -U "${POSTGRES_USER:-vibrent}" -d "${POSTGRES_DB:-vibrent}" -q \
  -c "UPDATE \"Users\" SET \"Role\" = 'Admin' WHERE \"Email\" = '$EMAIL';" >/dev/null
echo "E2E_ADMIN_EMAIL=$EMAIL"
echo "E2E_ADMIN_PASSWORD=$PASSWORD"
