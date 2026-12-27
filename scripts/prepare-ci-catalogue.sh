#!/usr/bin/env bash
# Provision only the isolated PostgreSQL service for this GitHub Actions job.
set -Eeuo pipefail
[[ "${GITHUB_ACTIONS:-}" == true && -n "${GITHUB_ENV:-}" && -n "${PG_CONTAINER:-}" ]]
mode="${1:-}"
[[ "$mode" == integration || "$mode" == browser ]]

# The same reviewed SQL provisions local test instances. Generate fresh
# passwords per job and pass them by environment, never on the command line.
for name in DEV_PASSWORD DEV_RUNTIME_PASSWORD TEST_MIGRATION_PASSWORD TEST_RUNTIME_PASSWORD; do
  printf -v "$name" '%s' "$(openssl rand -hex 32)"
  echo "::add-mask::${!name}"
  export "$name"
done

docker exec -i -e DEV_PASSWORD -e DEV_RUNTIME_PASSWORD \
  -e TEST_MIGRATION_PASSWORD -e TEST_RUNTIME_PASSWORD "$PG_CONTAINER" \
  psql -X -v ON_ERROR_STOP=1 -U postgres -d postgres \
  < ops/postgresql/development.sql.template

export DATABASE_URL="postgresql://astrotools_test_app:$TEST_RUNTIME_PASSWORD@127.0.0.1:5432/astrotools_test"
export MIGRATION_DATABASE_URL="postgresql://astrotools_test_migrate:$TEST_MIGRATION_PASSWORD@127.0.0.1:5432/astrotools_test"
unset DEV_PASSWORD DEV_RUNTIME_PASSWORD TEST_MIGRATION_PASSWORD TEST_RUNTIME_PASSWORD
npm run db:migrate:test:deploy
docker exec -i "$PG_CONTAINER" psql -X -v ON_ERROR_STOP=1 -U postgres -d postgres \
  < ops/postgresql/development-read-grants.sql.template

if [[ "$mode" == integration ]]; then
  npm run test:integration
else
  npm run db:seed
  # Only the read-only identity is needed by the browser-test server.
  printf 'DATABASE_URL=%s\n' "$DATABASE_URL" >> "$GITHUB_ENV"
fi
