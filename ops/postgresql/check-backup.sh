#!/usr/bin/env bash
# Exercise both operators against an isolated cluster, never an existing database.
set -Eeuo pipefail
umask 077
cd "$(dirname "$0")/../.."
unset PGHOSTADDR PGSERVICE PGOPTIONS PGUSER PGPASSWORD PGPASSFILE PGDATABASE CONFIRM_RESTORE
scratch="$(mktemp -d "${TMPDIR:-/tmp}/astro-db.XXXXXXXX")"
export GNUPGHOME="$scratch/gnupg"
mkdir "$GNUPGHOME"
cleanup() {
  if [[ -f "$scratch/data/postmaster.pid" ]]; then
    pg_ctl -D "$scratch/data" -m fast -w stop
  fi
  gpgconf --kill all || true
  rm -rf -- "$scratch"
}
trap cleanup EXIT

# Only this OS account can access the administration socket.
port="$(node -e 'const s=require("node:net").createServer(); s.listen(0,"127.0.0.1",()=>{console.log(s.address().port);s.close()})')"
export PGHOST="$scratch" PGPORT="$port"
initdb -D "$scratch/data" --auth-local=peer --auth-host=scram-sha-256 \
  --locale=C --encoding=UTF8 >/dev/null
pg_ctl -D "$scratch/data" -l "$scratch/server.log" -w \
  -o "-h 127.0.0.1 -p $port -k '$scratch'" start

export MIGRATION_PASSWORD RUNTIME_PASSWORD BACKUP_PASSWORD
MIGRATION_PASSWORD="$(openssl rand -hex 32)"
RUNTIME_PASSWORD="$(openssl rand -hex 32)"
BACKUP_PASSWORD="$(openssl rand -hex 32)"
psql -Xq -d postgres -f ops/postgresql/least-privilege.sql.template
psql -Xq -v ON_ERROR_STOP=1 -d postgres \
  -c 'CREATE DATABASE astrotools_restore OWNER astrotools_migrate'
psql -Xq -v ON_ERROR_STOP=1 -d astrotools -c 'SET ROLE astrotools_migrate' \
  -f prisma/migrations/20260902180000_postgresql_catalogue_baseline/migration.sql \
  -c "INSERT INTO manufacturers (id, slug, name, website_url, updated_at)
      VALUES ('id', 'probe', 'Round trip', 'https://example.invalid', now())"
psql -Xq -d astrotools -f ops/postgresql/runtime-read-grants.sql.template

printf '127.0.0.1:%s:astrotools:astrotools_backup:%s\n' \
  "$port" "$BACKUP_PASSWORD" > "$scratch/backup.pgpass"
printf '127.0.0.1:%s:astrotools_restore:astrotools_migrate:%s\n' \
  "$port" "$MIGRATION_PASSWORD" > "$scratch/restore.pgpass"
unset MIGRATION_PASSWORD RUNTIME_PASSWORD BACKUP_PASSWORD

gpg --batch --pinentry-mode loopback --passphrase '' \
  --quick-generate-key 'Disposable backup test' default default 1d
export BACKUP_GPG_RECIPIENT BACKUP_DIR="$scratch/backups" BACKUP_METRICS_FILE="$scratch/backup.prom"
BACKUP_GPG_RECIPIENT="$(gpg --batch --with-colons --list-keys | awk -F: '$1 == "fpr" && !seen++ {print $10}')"
PGPASSFILE="$scratch/backup.pgpass" ops/postgresql/backup.sh
grep -Eq '^astrotools_backup_last_success_timestamp_seconds [0-9]+$' "$BACKUP_METRICS_FILE"
archive=("$BACKUP_DIR"/*.dump.gpg)
[[ ${#archive[@]} == 1 && -f "${archive[0]}" ]]

export PGPASSFILE="$scratch/restore.pgpass" PGDATABASE=astrotools_restore
if ops/postgresql/restore.sh "${archive[0]}" 2>/dev/null; then
  echo "Unconfirmed restore unexpectedly succeeded" >&2
  exit 1
fi
export CONFIRM_RESTORE=YES
ops/postgresql/restore.sh "${archive[0]}"
[[ "$(psql -XAt -c "SELECT name FROM manufacturers WHERE slug='probe'")" == 'Round trip' ]]
if ops/postgresql/restore.sh "${archive[0]}" 2>/dev/null; then
  echo "Restore into a populated database unexpectedly succeeded" >&2
  exit 1
fi
echo "Encrypted backup, success metric and restore checks passed."
