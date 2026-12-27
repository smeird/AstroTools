# Security foundation

- Status: Work Package 8 hardening baseline
- Last reviewed: 27 December 2026
- Owner: Astrotools maintainers

Release 1 must not collect personal data or require accounts. nginx is the only
public endpoint. Next.js telemetry is disabled in the documented development and
CI build commands. No application analytics are included.

## Application boundary

Next.js sets a response-header baseline for direct loopback access. The
[nginx configuration](../ops/nginx/astrotools.conf) replaces upstream headers
with a single HTTPS policy covering HSTS, `nosniff`, same-origin framing,
restrictive referrer and permissions policies, and a Content Security Policy
without `unsafe-eval`. The policy allows inline framework bootstrap scripts and
styles. nginx sends a fixed host to the loopback upstream and replaces
client-supplied forwarding information. Its access log format omits query
strings, client IPs, user agents and referrers.

Route and global error boundaries present safe recovery language without stack
traces, SQL details, connection strings, or request values. Operational events
are bounded JSON objects containing only route, status, duration, correlation
identifier, error name, and event type. Request bodies, cookies, authorisation
headers, raw query strings, and database URLs are never accepted by logging.

## Catalogue and database controls

PostgreSQL runs on the Ubuntu 24.04 application host, bound to `127.0.0.1`. The
service uses a non-superuser runtime role without ownership of the schema or
tables. Grant SELECT only on the five API-readable catalogue tables. Deny access
to change history, migration metadata and future tables by default. Inject
`MIGRATION_DATABASE_URL` only for controlled migrations and seeding. Keep
production connection URLs and backup credentials outside the repository in
root-controlled files or an approved secret store.

The application accepts only `postgresql://` URLs targeting loopback. It rejects
`postgres` and `root` usernames, empty credentials, query parameters and URL
fragments. Verify effective grants separately when provisioning roles. Any move
to a remote database requires a revised production profile, a security review
and verified TLS.

CI uses disposable migration and runtime roles on an isolated PostgreSQL 18
service. Integration tests check that the runtime role cannot write or read
restricted tables. Catalogue input is repository-reviewed, boundary-validated
and queried through parameterised Prisma access. Runtime manufacturer or asset
scraping is prohibited.

Versioned calculator URLs contain only whitelisted calculator state. Parsing
uses strict decimal grammar, per-field ranges, scalar-duplicate rejection,
bounded modifier repetition, known-value length limits, and a total query-size
limit. Unknown parameters are ignored and never copied into a canonical link.
Raw invalid values are neither rendered nor logged. Sharing performs no write to
PostgreSQL and introduces no user, short-link, analytics, or personal-data
table. The runtime identity's existing SELECT-only grants cover the bounded
detail reads used to preserve inactive equipment in old URLs.

The runtime `pg` pool uses a two-second connection timeout. PostgreSQL also
enforces a two-second `statement_timeout` for runtime queries. The readiness
endpoint has its own two-second response deadline, which does not by itself
cancel a running query.

The backup target is 30 daily restore points in approved S3-compatible storage.
Encrypt `pg_dump` archives before off-host transfer. Keep the backup role
separate from the runtime and migration roles, restrict access to password files
and test recovery with `pg_restore` in an isolated database. See the
[operations runbook](operations.md) for approval and recovery procedures.

## Dependency audit policy

`npm run audit:production` is the blocking CI gate for high-severity findings in
the deployed dependency tree. `npm run audit:all` remains intentionally visible
for the complete development-tool tree.

Both audits reported zero findings on 23 December 2026. The lockfile resolves
patched versions of parse5 and semver within their declared ranges.

## Scoped dependency overrides

- Next.js 16.4.6 pins PostCSS 8.5.23. Use 8.5.34 beneath that framework version
  for the fix to `GHSA-r28c-9q8g-f849`. The framework now accepts patched Sharp
  versions directly. The integration suite exercises the image optimizer using
  the lockfile resolution.
- Prisma 7.10.1 pins a development-only database driver at 3.24.4. Keep the
  scoped 3.25.0 override under this CLI version for `GHSA-f763-mv98-7rv9`. The
  runtime uses `@prisma/adapter-pg` and `pg`.
- Prisma config 7.10.1 pins Effect 3.20.0. Use 3.22.5 beneath that config
  version for the fix to `GHSA-7589-6fvf-x4pw`. Client generation, migration
  deployment and catalogue seeding exercise the updated configuration stack.

Review each override on parent-package upgrades and remove it when upstream
selects a patched version. Direct dependency pins and the committed lockfile
control the install. npm 11.16's `allowScripts` field records the reviewed
lifecycle script inventory.
