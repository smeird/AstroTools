# Operations

## Production profile

nginx terminates HTTPS at `astrotools.smeird.com` on Ubuntu 24.04 LTS. It
proxies to the standalone Next.js service on `127.0.0.1:3100`. PostgreSQL
listens on loopback, normally `127.0.0.1:5432`. Only nginx is public.
[ADR-001](adr/001-nextjs-behind-nginx.md) and
[ADR-004](adr/004-production-profile-and-catalogue-governance.md) describe the
accepted boundaries.

Obtain operational approval for releases. Changes to nginx, certificates,
systemd, PostgreSQL, monitoring or backups require separate approval. The
deployment script does not install or change those services' configuration.

The production checkout is `/var/www/AstroTools`, owned by `astrotools`. The
service unit expects Node.js 24.18.0 in
`/opt/astrotools/node-v24.18.0-linux-x64/bin`. Use npm 11.16.0 for builds,
migrations and seeding. Keep secrets outside Git. Populate the protected files
using the examples under [ops/systemd](../ops/systemd), with URL-encoded
passwords and values suitable for both Bash and systemd.

| File under `/etc/astrotools` | Owner and mode          | Purpose                                               |
| ---------------------------- | ----------------------- | ----------------------------------------------------- |
| `astrotools.env`             | `root:astrotools`, 0640 | Read-only runtime `DATABASE_URL`                      |
| `astrotools-migration.env`   | `root:root`, 0600       | `MIGRATION_DATABASE_URL` for full releases only       |
| `backup.env`                 | `root:root`, 0600       | PostgreSQL backup role, destination and GPG recipient |
| `backup.pgpass`              | `root:root`, 0600       | Password file for the backup role                     |

For a new database, follow the
[PostgreSQL setup guide](../ops/postgresql/README.md). Apply table grants after
the baseline migration and verify runtime access before starting the service. An
existing production database must have its own migration history verified. Never
reset it to install this release.

## Choose a release path

Use the reviewed commit that passed CI, including the PostgreSQL schema drift
check. Update the production checkout as its owner. Stop on local changes,
divergent history or a revision that differs from the approved commit.

```bash
cd /var/www/AstroTools &&
sudo -u astrotools git fetch origin main &&
sudo -u astrotools git switch main &&
sudo -u astrotools git merge --ff-only origin/main &&
sudo -u astrotools git rev-parse HEAD
```

### Download the merged release

The push-to-main quality job produces a standalone Linux x86-64 archive on
Ubuntu 24.04 with the exact revision, a SHA-256 checksum, compiled static assets
and the offline resource list. GitHub retains it for two days. Select the run
matching the approved merge. From a trusted checkout of that revision, download
into a fresh directory.

```bash
set -euo pipefail
revision="$(git rev-parse HEAD)"
run="$(gh run list --event push --workflow ci.yml --commit "$revision" --json databaseId --jq '.[0].databaseId')"
bundle="$(mktemp -d)"
gh run download "$run" --name "astrotools-linux-x64-$revision" --dir "$bundle"
(
  cd "$bundle"
  sha256sum --check astrotools-linux-x64.sha256
  tar -xzf astrotools-linux-x64.tar.gz
  test "$(cat REVISION)" = "$revision"
)
PREBUILT_DIR="$bundle" scripts/deploy-release.sh --check-prebuilt
```

Use the transfer and activation steps below. The artifact never triggers
automatic deployment. If expired, perform a clean matching build.

### Small servers and prebuilt releases

Build on a trusted Ubuntu x86-64 machine matching the production OS,
architecture and Node version. This avoids running the Next.js compiler on the
live host. Use a clean archive with no environment files or production secrets.
If the build needs catalogue access, supply a disposable, seeded loopback
database through an environment variable. From the reviewed Git checkout on the
builder, run the following in Bash.

```bash
set -euo pipefail
revision="$(git rev-parse HEAD)"
build="$(mktemp -d)"
bundle="$(mktemp -d)"
git archive "$revision" | tar -x -C "$build"
(
  cd "$build"
  npm ci --include=dev
  npm run build
)
cp -a "$build/.next/standalone" "$bundle/standalone"
printf '%s\n' "$revision" > "$bundle/REVISION"
PREBUILT_DIR="$bundle" scripts/deploy-release.sh --check-prebuilt
printf 'Transfer the contents of %s for %s\n' "$bundle" "$revision"
```

Use an authenticated transfer and verify the bundle's provenance and integrity
before activation. The revision marker detects a mismatched build, but does not
authenticate it. Use a fresh, protected directory on the host, such as
`/var/lib/astrotools-build/<full-revision>`, containing `REVISION` and
`standalone/`. Do not transfer the checkout, a development environment or
root-level `node_modules`. Remove disposable builder directories after transfer.

For an **application-only update**, use the following from the production
checkout. This path performs no npm install, migration, seed or database backup.
It requires an active release under `releases/` whose directory ends with a
12–40 character Git revision. The commit must be available locally and be an
ancestor of the approved update. The script checks package manifests, lockfile,
toolchain configuration, Prisma migrations and seed data, and target artwork.
The only dependency change permitted in an application-only update is the
reviewed addition of the zero-dependency Astronomy Engine 2.1.19 client library.
The guard reconstructs both expected JSON files and checks every field,
including the pinned package integrity. Any other dependency change requires a
full release. Changes to `prisma/schema.prisma` alone are permitted when CI
confirms that the declarations match the migrated database. If an input changed
or the release cannot be identified, arrange a full release.

```bash
cd /var/www/AstroTools &&
revision="$(sudo -u astrotools git rev-parse HEAD)" &&
bundle="/var/lib/astrotools-build/$revision" &&
sudo APP_ONLY=1 PREBUILT_DIR="$bundle" scripts/deploy-release.sh --check-prebuilt &&
sudo APP_ONLY=1 PREBUILT_DIR="$bundle" scripts/deploy-release.sh &&
sudo scripts/smoke-test.sh
```

### Full release

Schedule sufficient memory and disk space for npm, Prisma and seeding. Providing
a prebuilt bundle skips compilation but still installs the pinned migration and
seed tools. Use a maintenance window on a small host. Verify the database backup
configuration and the rollback plan before continuing.

```bash
cd /var/www/AstroTools &&
sudo BACKUP_BEFORE_MIGRATION=1 scripts/deploy-release.sh &&
sudo scripts/smoke-test.sh
```

To use the prebuilt bundle for a full release, add `PREBUILT_DIR="$bundle"`
after `sudo` on the deployment command. The script stages the reviewed Git
archive, runs `npm ci --include=dev`, performs the requested encrypted backup,
runs `db:migrate:deploy` and the idempotent seed, then builds or uses the
prebuilt runtime. Migration credentials are confined to the migration and seed
subshell. A failed backup stops the release before database changes.

### Activation and rollback

Both paths install only the standalone output, full revision marker and
PostgreSQL backup script under `releases/`. The writable Next.js cache is
release-specific under `shared/next-cache/`. The script switches the `current`
symlink atomically, restarts systemd and polls the loopback readiness endpoint.
On restart or readiness failure it attempts to restore the former release if one
exists. Check the symlinks, service and both health endpoints after any failure.

```bash
cd /var/www/AstroTools
readlink -f current
cat current/REVISION
sudo scripts/smoke-test.sh
sudo systemctl --no-pager --full status astrotools
sudo journalctl -u astrotools -n 100 --no-pager
sudo tail -n 100 /var/log/nginx/astrotools-error.log
```

Smoke tests require the correct live and ready statuses over both loopback and
public HTTPS, plus the expected security headers. Verify the new dashboard and a
calculator through nginx. If a public check fails, identify the cause and verify
the target of `previous` before rolling back the application.

```bash
sudo scripts/rollback-release.sh && sudo scripts/smoke-test.sh
```

Database rollback is separate. Any schema migration needs a reviewed
forward-compatible rollback plan.

## nginx and maintenance mode

[ops/nginx/astrotools.conf](../ops/nginx/astrotools.conf) is a site template for
nginx's `http` context. Replace both TLS placeholders in the installed copy with
the operator-managed certificate chain and key. Check that Certbot uses the
configured ACME webroot. The example redirects HTTP to HTTPS except for
validation traffic. It replaces incoming forwarding headers and caches
successful hashed Next.js assets while preserving the application's other cache
policies. Its access log omits query strings and client identifiers.

Run `scripts/check-nginx.sh` to test the repository example with a disposable
certificate in an isolated directory. The test copy uses loopback ports 18080
and 18443 so it can run without root. This requires nginx and OpenSSL. For an
approved installation or edit, validate the actual configuration before reload.

```bash
sudo nginx -t && sudo systemctl reload nginx
```

For planned downtime, ensure nginx can read
`current/.next/standalone/public/maintenance.html` and traverse `shared/`.
Create `/var/www/AstroTools/shared/maintenance.enabled` to return HTTP 503 with
the maintenance page. Remove the marker to resume traffic and rerun the smoke
test. Public readiness checks will fail while the marker exists.

## Backups and monitoring

The [PostgreSQL guide](../ops/postgresql/README.md) covers encrypted custom
dumps and isolated restores. Prepare the backup destination and GPG home as
root-owned directories with mode 0700. Import only the recipient's public key
into `/var/lib/astrotools-backup/gnupg`. This directory stays accessible with
`ProtectHome=true`. Keep the private key off-host. When changing destinations,
align the backup unit's `ReadWritePaths` with `backup.env`.

After the approved installation of the backup service and timer, run one backup,
verify the encrypted archive, then enable scheduling.

```bash
sudo systemctl daemon-reload &&
sudo systemctl start astrotools-backup.service &&
sudo systemctl enable --now astrotools-backup.timer &&
sudo systemctl list-timers astrotools-backup.timer
```

Align [Prometheus rules](../ops/prometheus/astrotools.rules.yml) with the
blackbox-exporter and node-exporter jobs. The local backup script writes a
success metric when the textfile collector directory exists. Off-host transfer
to approved storage, key custody, 30 daily restore points and quarterly restore
tests remain operational responsibilities. The recovery objectives are 24 hours
of data and four hours of downtime.

## Disk cleanup

From the production checkout run `sudo scripts/cleanup-server.sh` for a dry run.
Review candidates, then run `sudo scripts/cleanup-server.sh --apply`. The script
protects `current`, `previous` and two recent unused releases by default. It
removes each retired release's matching cache and disposable staging directories
older than seven days. Use `--keep-releases 4` to retain more releases. Only use
`--clean-checkout-caches` when the service runs from an atomic release symlink.
Review a dry run with the same options before applying.
