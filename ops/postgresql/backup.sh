#!/usr/bin/env bash
set -Eeuo pipefail
umask 077

die() { echo "backup: $*" >&2; exit 1; }
BACKUP_DIR="${BACKUP_DIR:-/var/backups/astrotools}"
METRICS_FILE="${BACKUP_METRICS_FILE:-/var/lib/node_exporter/textfile_collector/astrotools_backup.prom}"
RETENTION_DAYS="${BACKUP_RETENTION_DAYS:-30}"
export GNUPGHOME="${GNUPGHOME:-/var/lib/astrotools-backup/gnupg}"
export PGPASSFILE="${PGPASSFILE:-/etc/astrotools/backup.pgpass}"
export PGHOST=127.0.0.1 PGPORT="${PGPORT:-5432}"
export PGUSER="${PGUSER:-astrotools_backup}" PGDATABASE="${PGDATABASE:-astrotools}"
unset PGPASSWORD PGHOSTADDR PGSERVICE PGOPTIONS

[[ "${BACKUP_GPG_RECIPIENT:-}" =~ ^([[:xdigit:]]{40}|[[:xdigit:]]{64})$ ]] ||
  die "provide the full BACKUP_GPG_RECIPIENT fingerprint"
[[ "$RETENTION_DAYS" =~ ^[1-9][0-9]*$ ]] || die "invalid retention days"
[[ -f "$PGPASSFILE" && -O "$PGPASSFILE" && ! -L "$PGPASSFILE" &&
   -n "$(find "$PGPASSFILE" -type f -perm 0600 -print)" ]] ||
  die "the backup account must own a regular PGPASSFILE with mode 0600"
mkdir -p "$BACKUP_DIR"
[[ -O "$BACKUP_DIR" && ! -L "$BACKUP_DIR" &&
   -n "$(find "$BACKUP_DIR" -maxdepth 0 -type d -perm 0700 -print)" ]] ||
  die "the backup account must own BACKUP_DIR with mode 0700"

timestamp="$(date -u +%Y%m%dT%H%M%SZ)"
output="$BACKUP_DIR/astrotools-$timestamp.dump.gpg"
temporary="$(mktemp "$BACKUP_DIR/.astrotools-$timestamp.XXXXXX")"
temporary_metrics=""
trap 'rm -f -- "$temporary" "$temporary_metrics"' EXIT

# Compress in PostgreSQL and stream directly into GPG. Publish only after both
# exit successfully, without replacing a concurrent backup from the same second.
pg_dump --no-password --format=custom --compress=9 --no-privileges |
  gpg --no-options --batch --trust-model always --compress-algo none \
    --recipient "$BACKUP_GPG_RECIPIENT" --encrypt > "$temporary"
ln "$temporary" "$output"
find "$BACKUP_DIR" -maxdepth 1 -type f -name 'astrotools-*.dump.gpg' \
  -mtime "+$RETENTION_DAYS" -delete

if [[ -d "$(dirname "$METRICS_FILE")" ]]; then
  temporary_metrics="$(mktemp "${METRICS_FILE}.XXXXXX")"
  printf 'astrotools_backup_last_success_timestamp_seconds %s\n' "$(date +%s)" \
    > "$temporary_metrics"
  chmod 644 "$temporary_metrics"
  mv -f "$temporary_metrics" "$METRICS_FILE"
fi

echo "Encrypted backup written to $output"
