#!/usr/bin/env bash
set -Eeuo pipefail
umask 077

die() { echo "restore: $*" >&2; exit 1; }
[[ $# == 1 && -f "$1" ]] || die "usage: $0 /path/to/backup.dump.gpg"
[[ "${CONFIRM_RESTORE:-}" == YES ]] || die "set CONFIRM_RESTORE=YES explicitly"
[[ "${PGDATABASE:-}" =~ ^[a-zA-Z_][a-zA-Z0-9_]*$ ]] ||
  die "set PGDATABASE to an empty target database"
export PGPASSFILE="${PGPASSFILE:-/etc/astrotools/restore.pgpass}"
export PGHOST=127.0.0.1 PGPORT="${PGPORT:-5432}" PGUSER="${PGUSER:-astrotools_migrate}"
unset PGPASSWORD PGHOSTADDR PGSERVICE PGOPTIONS
[[ -f "$PGPASSFILE" && -O "$PGPASSFILE" && ! -L "$PGPASSFILE" &&
   -n "$(find "$PGPASSFILE" -type f -perm 0600 -print)" ]] ||
  die "the recovery account must own a regular PGPASSFILE with mode 0600"

# Verify the encrypted input completely before allowing any database changes.
archive="$(mktemp "${TMPDIR:-/tmp}/astrotools-restore.XXXXXX")"
trap 'rm -f -- "$archive"' EXIT
gpg --no-options --batch --decrypt -- "$1" > "$archive"

tables="$(psql --no-password -XAt -v ON_ERROR_STOP=1 -c \
  "SELECT count(*) FROM pg_catalog.pg_tables
   WHERE schemaname NOT IN ('pg_catalog', 'information_schema')")"
[[ "$tables" == 0 ]] || die "target already contains tables"
pg_restore --no-password --dbname="$PGDATABASE" --single-transaction \
  --exit-on-error --no-owner --no-privileges "$archive"
echo "Restored $PGDATABASE. Apply the reviewed grants and run the readiness and catalogue checks."
