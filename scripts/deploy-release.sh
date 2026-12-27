#!/usr/bin/env bash
# Activate the reviewed checkout on the Ubuntu application host. An optional
# prebuilt runtime avoids running the Next.js compiler on small servers.
set -Eeuo pipefail

APP_ROOT="${APP_ROOT:-/var/www/AstroTools}"
RELEASES_DIR="$APP_ROOT/releases"
SHARED_DIR="$APP_ROOT/shared"
CURRENT_LINK="$APP_ROOT/current"
PREVIOUS_LINK="$APP_ROOT/previous"
RUNTIME_ENV="${RUNTIME_ENV:-/etc/astrotools/astrotools.env}"
MIGRATION_ENV="${MIGRATION_ENV:-/etc/astrotools/astrotools-migration.env}"
BACKUP_ENV="${BACKUP_ENV:-/etc/astrotools/backup.env}"
SERVICE_NAME="${SERVICE_NAME:-astrotools}"
NODE_DIR="${NODE_DIR:-/opt/astrotools/node-v24.18.0-linux-x64/bin}"
BACKUP_BEFORE_MIGRATION="${BACKUP_BEFORE_MIGRATION:-0}"
PREBUILT_DIR="${PREBUILT_DIR:-}"
APP_ONLY="${APP_ONLY:-0}"

die() { echo "deploy-release: $*" >&2; exit 1; }

check_prebuilt() {
  [[ "$PREBUILT_DIR" == /* && -f "$PREBUILT_DIR/REVISION" ]] ||
    die "PREBUILT_DIR must be an absolute directory containing REVISION"
  [[ "$(<"$PREBUILT_DIR/REVISION")" == "$revision" ]] ||
    die "prebuilt runtime does not match the reviewed commit"
  local runtime="$PREBUILT_DIR/standalone"
  [[ -s "$runtime/server.js" && -s "$runtime/.next/BUILD_ID" &&
     -d "$runtime/.next/static" && -f "$runtime/public/observatory.svg" ]] ||
    die "prebuilt standalone output or assets are incomplete"
  [[ ! -L "$runtime" && ! -L "$runtime/.next" ]] ||
    die "the runtime and its .next directory must be real directories"
  [[ -z "$(find "$runtime" -name '.env*' -print -quit)" ]] ||
    die "refusing a runtime containing environment files"
}

check_app_only() {
  [[ "$BACKUP_BEFORE_MIGRATION" == 0 ]] || die "APP_ONLY has no migration or backup phase"
  [[ -L "$CURRENT_LINK" && -d "$CURRENT_LINK" ]] || die "active release required for APP_ONLY"
  local active release_name short_sha previous_sha
  active="$(cd "$CURRENT_LINK" && pwd -P)"
  release_name="${active##*/}"
  [[ "${active%/*}" == "$(cd "$RELEASES_DIR" && pwd -P)" &&
     "$release_name" =~ -([0-9a-f]{12,40})$ ]] || die "cannot identify active release"
  short_sha="${BASH_REMATCH[1]}"
  previous_sha="$("${git_command[@]}" rev-parse --verify "${short_sha}^{commit}")" ||
    die "active release commit is unavailable or ambiguous"
  [[ "$previous_sha" == "$short_sha"* ]] || die "active release has an invalid commit suffix"
  if [[ -f "$active/REVISION" && "$(<"$active/REVISION")" != "$previous_sha" ]]; then
    die "active release metadata does not match its directory"
  fi
  "${git_command[@]}" merge-base --is-ancestor "$previous_sha" "$revision" ||
    die "active release is not an ancestor of the requested revision"
  # CI checks Prisma client declarations against the migrated catalogue.
  # Schema annotations alone do not change the deployed PostgreSQL tables.
  "${git_command[@]}" diff --quiet "$previous_sha" "$revision" -- \
    .nvmrc .npmrc tsconfig.json \
    prisma.config.ts prisma/ public/targets/ ':(exclude)prisma/schema.prisma' ||
    die "toolchain, database or seed inputs changed. Use a full release."
  if ! "${git_command[@]}" diff --quiet "$previous_sha" "$revision" -- package.json package-lock.json; then
    local node_bin="$NODE_DIR/node"
    if [[ ! -x "$node_bin" && "$(id -u)" != 0 ]]; then node_bin="$(command -v node)"; fi
    "$node_bin" scripts/check-client-dependency.mjs \
      <("${git_command[@]}" show "$previous_sha:package.json") \
      <("${git_command[@]}" show "$revision:package.json") \
      <("${git_command[@]}" show "$previous_sha:package-lock.json") \
      <("${git_command[@]}" show "$revision:package-lock.json") ||
      die "unreviewed dependency change. Use a full release."
  fi
}

[[ -e .git ]] || die "run from the Git checkout root"
# Read Git metadata as the checkout owner. Do not relax Git's global trust checks.
git_command=(git)
if [[ "$(id -u)" == 0 && ! -O .git ]]; then
  git_command=(runuser -u astrotools -- git)
fi
revision="$("${git_command[@]}" rev-parse --verify HEAD)"
[[ "$APP_ONLY" =~ ^[01]$ ]] || die "APP_ONLY must be 0 or 1"
if [[ -n "$PREBUILT_DIR" || "$APP_ONLY" == 1 || "${1:-}" == --check-prebuilt ]]; then
  check_prebuilt
  if [[ "$APP_ONLY" == 1 ]]; then
    check_app_only
  fi
fi
if [[ "$#" == 1 && "$1" == --check-prebuilt ]]; then
  echo "Prebuilt runtime matches $revision."
  exit 0
fi
[[ "$#" == 0 ]] || die "usage: deploy-release.sh [--check-prebuilt]"
[[ "$(id -u)" == 0 ]] || die "run the deployment through sudo"
[[ -f "$RUNTIME_ENV" ]] || die "missing runtime environment: $RUNTIME_ENV"
[[ "$BACKUP_BEFORE_MIGRATION" =~ ^[01]$ ]] || die "backup flag must be 0 or 1"
export PATH="$NODE_DIR:$PATH"
[[ -x "$NODE_DIR/node" && "$(node --version)" == v24.18.0 ]] || die "Node 24.18.0 required"
if [[ "$APP_ONLY" == 0 ]]; then
  [[ -f "$MIGRATION_ENV" ]] || die "missing migration environment: $MIGRATION_ENV"
  [[ -x "$NODE_DIR/npm" && "$(npm --version)" == 11.16.0 ]] || die "npm 11.16.0 required"
fi

"${git_command[@]}" diff --quiet || die "working tree has tracked changes"
"${git_command[@]}" diff --cached --quiet || die "staged changes are present"

release_id="$(date -u +%Y%m%d%H%M%S)-${revision:0:12}"
release_dir="$RELEASES_DIR/$release_id"
next_cache_dir="$SHARED_DIR/next-cache/$release_id"
mkdir -p "$RELEASES_DIR"
[[ ! -e "$release_dir" ]] || die "release directory already exists"
staging_dir="$(mktemp -d "$RELEASES_DIR/.staging-$release_id.XXXXXXXX")"
trap 'rm -rf -- "$staging_dir"' EXIT

echo "Creating release $release_id from $revision"
"${git_command[@]}" archive "$revision" | tar -x -C "$staging_dir"
cd "$staging_dir"

# Isolate credentials so neither package installation nor the runtime receives
# the migration identity. Prisma and tsx are pinned development dependencies.
unset MIGRATION_DATABASE_URL DATABASE_URL SHADOW_DATABASE_URL
if [[ "$APP_ONLY" == 0 ]]; then
  npm ci --include=dev --no-audit
  if [[ "$BACKUP_BEFORE_MIGRATION" == 1 ]]; then
    [[ -f "$BACKUP_ENV" ]] || die "missing backup environment: $BACKUP_ENV"
    (
      set -a
      source "$BACKUP_ENV"
      "$staging_dir/ops/postgresql/backup.sh"
    )
  fi
  (
    set -a
    source "$MIGRATION_ENV"
    [[ -n "${MIGRATION_DATABASE_URL:-}" ]] || die "missing MIGRATION_DATABASE_URL"
    npm run db:migrate:deploy
    npm run db:seed
  )
fi
if [[ -n "$PREBUILT_DIR" ]]; then
  runtime_dir="$PREBUILT_DIR/standalone"
else
  (
    set -a
    source "$RUNTIME_ENV"
    npm run build
  )
  runtime_dir="$staging_dir/.next/standalone"
fi

# Keep tools and source in staging. Only the cache is writable by Node.
install -d -m 0755 "$release_dir/.next" "$release_dir/ops/postgresql"
install -d -o astrotools -g astrotools -m 0755 "$next_cache_dir"
printf '%s\n' "$revision" > "$release_dir/REVISION"
cp -a "$runtime_dir" "$release_dir/.next/standalone"
install -m 0755 "$staging_dir/ops/postgresql/backup.sh" "$release_dir/ops/postgresql/backup.sh"
rm -rf -- "$release_dir/.next/standalone/.next/cache"
ln -s "$next_cache_dir" "$release_dir/.next/standalone/.next/cache"
chown -R root:root "$release_dir"
chmod -R u=rwX,g=rX,o=rX "$release_dir"

old_target=""
if [[ -L "$CURRENT_LINK" ]]; then
  old_target="$(readlink -f "$CURRENT_LINK")"
fi
systemctl daemon-reload
rm -f "$CURRENT_LINK.next" "$PREVIOUS_LINK.next" "$CURRENT_LINK.rollback"
ln -s "$release_dir" "$CURRENT_LINK.next"
mv -Tf "$CURRENT_LINK.next" "$CURRENT_LINK"

if systemctl restart "$SERVICE_NAME"; then
  for attempt in $(seq 1 30); do
    if curl --fail --silent --show-error --max-time 3 \
        http://127.0.0.1:3100/api/health/ready | grep -q '"status":"ready"'; then
      if [[ -n "$old_target" && -d "$old_target" ]]; then
        ln -s "$old_target" "$PREVIOUS_LINK.next"
        mv -Tf "$PREVIOUS_LINK.next" "$PREVIOUS_LINK"
      fi
      echo "Release $release_id is ready."
      exit 0
    fi
    sleep 1
  done
fi

echo "Release did not become ready." >&2
if [[ -n "$old_target" && -d "$old_target" ]]; then
  echo "Restoring $old_target." >&2
  ln -s "$old_target" "$CURRENT_LINK.rollback"
  mv -Tf "$CURRENT_LINK.rollback" "$CURRENT_LINK"
  systemctl restart "$SERVICE_NAME" || echo "Restart of previous release failed." >&2
fi
exit 1
