# PostgreSQL operations

Use a dedicated local PostgreSQL 18 cluster for development and CI. Run commands
from the repository root. Check the cluster, client version and identity before
provisioning. Production hosts require operator approval. Keep the database
listener on `127.0.0.1` and require SCRAM authentication for the application
roles.

## Local development and CI

Run the following in Bash against a **new local cluster** as its administrator.
The bootstrap creates separate roles and databases. It stops on a name
collision. Supply `PGHOST`, `PGPORT` and `PGUSER` for the local administrator if
the defaults on your machine differ. These examples use port 5432.

```bash
set -e
umask 077
test ! -e .env
test ! -e .env.integration
export DEV_PASSWORD DEV_RUNTIME_PASSWORD TEST_MIGRATION_PASSWORD TEST_RUNTIME_PASSWORD
DEV_PASSWORD="$(openssl rand -hex 32)"
DEV_RUNTIME_PASSWORD="$(openssl rand -hex 32)"
TEST_MIGRATION_PASSWORD="$(openssl rand -hex 32)"
TEST_RUNTIME_PASSWORD="$(openssl rand -hex 32)"
psql -X -v ON_ERROR_STOP=1 -d postgres -f ops/postgresql/development.sql.template

node --input-type=module <<'JS'
import { readFileSync, writeFileSync } from "node:fs";
for (const path of [".env", ".env.integration"]) {
  const template = readFileSync(path + ".example", "utf8");
  const data = template.replace(/:CHANGE_ME_([A-Z_]+)@/g, (_, role) => {
    const password = process.env[role + "_PASSWORD"];
    if (!password) throw new Error("Missing password for " + role);
    return ":" + password + "@";
  });
  writeFileSync(path, data, { flag: "wx", mode: 0o600 });
}
JS
unset DEV_PASSWORD DEV_RUNTIME_PASSWORD TEST_MIGRATION_PASSWORD TEST_RUNTIME_PASSWORD
```

Use a fresh shell without inherited database URLs. The application reads `.env`
and the integration runner reads `.env.integration`. Keep both files private. If
the cluster uses a different port, update each URL accordingly. Install the
pinned dependencies, migrate and seed, then grant read access as the same local
administrator.

```bash
npm ci
npm run db:migrate:deploy
npm run db:seed
npm run db:migrate:test:deploy
psql -X -v ON_ERROR_STOP=1 -d postgres -f ops/postgresql/development-read-grants.sql.template
npm run test:integration
```

| Database            | Migration owner           | Read-only application |
| ------------------- | ------------------------- | --------------------- |
| `astrotools_dev`    | `astrotools_dev`          | `astrotools_dev_app`  |
| `astrotools_shadow` | `astrotools_dev`          | None                  |
| `astrotools_test`   | `astrotools_test_migrate` | `astrotools_test_app` |

Only `npm run db:migrate:dev` uses the disposable shadow database. It must
remain separate from development and test data. CI provisions only the test
schema. The grant script skips an unmigrated development database.

## Production roles and grants

The
[original migration](../../prisma/migrations/20260902180000_postgresql_catalogue_baseline/migration.sql)
is the catalogue baseline. For an existing installation, compare the database
migration history with the reviewed checkout and check the existing roles and
grants. Preserve the recorded checksums. Stop for operator review on a mismatch.

For a new installation, use the following steps.

1. Provide the administrator's `psql` process with three independent secrets in
   `MIGRATION_PASSWORD`, `RUNTIME_PASSWORD` and `BACKUP_PASSWORD`. Generate each
   separately with `openssl rand -hex 32`. Keep them out of command arguments,
   logs and source control. Run
   `psql -X -v ON_ERROR_STOP=1 -d postgres -f ops/postgresql/least-privilege.sql.template`
   once. Remove the exported secrets from the environment.
2. Configure the
   [migration environment](../systemd/astrotools-migration.env.example) for the
   short-lived `astrotools_migrate` owner. Apply reviewed migrations with
   `npm run db:migrate:deploy` and seed with `npm run db:seed`.
3. As administrator, run
   `psql -X -v ON_ERROR_STOP=1 -d astrotools -f ops/postgresql/runtime-read-grants.sql.template`.
   Apply these grants again after a restore. Review them when adding tables.
4. Use only `astrotools_app` in the
   [service environment](../systemd/astrotools.env.example). Verify readiness
   and read access to the catalogue.

Each application login has a two-second statement timeout and can read the five
public catalogue tables. Migration history and the audit log remain private. The
separate `astrotools_backup` role can read the entire catalogue, including those
histories. The grants also cover new tables and sequences created by the
migration owner in the public schema.

## Encrypted backups

Use compatible PostgreSQL clients and GnuPG. Place the
[backup password file](backup.pgpass.example) at `/etc/astrotools/backup.pgpass`
and the [backup environment](../systemd/astrotools-backup.env.example) at
`/etc/astrotools/backup.env`. Replace all placeholders and set root ownership
and mode `0600` for both. Create `/var/backups/astrotools` and
`/var/lib/astrotools-backup/gnupg` with mode `0700` for the backup service.
Import the verified recipient's public key into that GnuPG home and set
`BACKUP_GPG_RECIPIENT` to its full fingerprint. Keep the private key off-host.

The [backup service](../systemd/astrotools-backup.service) and the release
script call [backup.sh](backup.sh). A manual run with the protected service
settings uses the same entry point.

```bash
sudo bash -c 'set -a; source /etc/astrotools/backup.env; exec ops/postgresql/backup.sh'
```

The script streams a compressed custom-format archive into GPG. It publishes
`astrotools-YYYYMMDDTHHMMSSZ.dump.gpg` only after both commands succeed, retains
30 days by default and writes `astrotools_backup_last_success_timestamp_seconds`
when the configured node-exporter collector directory exists. Arrange approved
off-host replication and monitor the last successful backup. Back up cluster
roles and configuration separately through the operator's protected
configuration store.

## Restore and verification

Use a trusted recovery host with the private decryption key, an authenticated
backup from a trusted source and a private temporary filesystem with enough
space for the decrypted archive. Provision the owner and an empty recovery
database. Restrict access to the recovery team. Install the
[restore password file](restore.pgpass.example) as
`/etc/astrotools/restore.pgpass` with mode `0600`, owned by the recovery
operator. Set the target database, role, port and password to match.

```bash
PGDATABASE=astrotools_restore PGUSER=astrotools_migrate PGPORT=5432 \
  CONFIRM_RESTORE=YES ops/postgresql/restore.sh \
  /var/backups/astrotools/astrotools-YYYYMMDDTHHMMSSZ.dump.gpg
```

The script verifies decryption before writing, rejects a populated target and
restores in a single transaction. The recovery user owns the objects. Reapply
the reviewed database connection and table grants for that target. Check the
migration history, row counts, audit log, catalogue endpoints and readiness
before approving a cutover. Test recovery quarterly and record elapsed time
against the four-hour recovery objective.

To test the scripts locally, run `ops/postgresql/check-backup.sh` as a non-root
user with PostgreSQL 18 server and client tools on `PATH`, Node.js, OpenSSL and
GnuPG. It creates a disposable cluster and keyring, loads a sample row, checks
the encrypted round trip, restore safeguards and success metric, then removes
the fixture. Use a short `TMPDIR` for local socket paths.
