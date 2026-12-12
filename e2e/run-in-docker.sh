#!/bin/sh
set -e
cd "$(dirname "$0")"
VERSION=$(node -p "require('./node_modules/@playwright/test/package.json').version" 2>/dev/null || echo 1.65.2)
eval "$(./scripts/ensure-admin.sh | sed 's/^/export /')"
exec docker run --rm --network host --ipc host \
  -v "$PWD":/e2e -w /e2e \
  -e E2E_BASE_URL -e E2E_API_URL -e E2E_MAILPIT_URL -e E2E_ADMIN_EMAIL -e E2E_ADMIN_PASSWORD -e CI \
  -e HOME=/tmp \
  --user "$(id -u):$(id -g)" \
  "mcr.microsoft.com/playwright:v$VERSION-noble" \
  npx playwright test "$@"
