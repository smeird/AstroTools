# ADR-004: Production profile and catalogue governance

- Status: Accepted
- Date: 30 July 2026
- Updated: 27 December 2026

## Context

Section 19 of the implementation baseline requires nine product decisions before
catalogue implementation. The production host and operational tooling also
constrain how the Work Package 3 database boundary is tested and documented.

On 27 December 2026 the owner requested that the repository follow the deployed
PostgreSQL and nginx stack. This revision supersedes the original database and
reverse-proxy decisions and retains the catalogue governance requirements.

## Decision

The accepted production profile is:

- Ubuntu 24.04 LTS.
- PostgreSQL on the application host, bound to `127.0.0.1`.
- Next.js standalone on Node.js 24.18.0 at `127.0.0.1:3100` under systemd.
- Direct, immutable versioned releases under `/var/www/AstroTools`.
- nginx as the sole public endpoint at `https://astrotools.smeird.com`, with
  Let's Encrypt certificates managed by Certbot.
- Prometheus/Alertmanager-compatible monitoring.
- A target of nightly encrypted S3-compatible backups with 30 daily restore
  points.
- No anonymous analytics or non-essential tracking.

The backup provider remains unspecified. The operator must approve the off-host
destination, key management, lifecycle, restoration and monitoring. See the
[operations runbook](../operations.md) for the repository's backup and release
procedures.

Catalogue administration is repository-driven. Release 1 has no protected
administration UI. Target visuals must have repository evidence of their exact
public-domain or Creative Commons source, licence, attribution, and verification
date. Where that evidence is unavailable or unsuitable, use an internally
created representation and disclose that it is illustrative.

## Consequences

- Development and CI use PostgreSQL 18. The production server version must be
  verified separately before planning an upgrade.
- Use distinct migration, runtime and backup roles. Grant runtime SELECT on the
  five API-readable catalogue tables only after the migration creates them.
- Keep Node and PostgreSQL private. Validate nginx configuration and the HTTPS
  path independently of loopback application tests.
- Catalogue changes require source review, provenance validation, and an
  idempotent seed. There is no runtime scraping or administration surface.
- Production releases and changes to nginx, PostgreSQL, systemd, certificates,
  monitoring or backups require operational approval.

## References

- [Astrotools implementation baseline](../../Astrotools_Production_Implementation_Plan.md)
- [ADR-001: Next.js behind nginx](001-nextjs-behind-nginx.md)
- [ADR-002: PostgreSQL and Prisma](002-postgresql-and-prisma.md)
