# Architecture overview

- Status: accepted foundation
- Date: 29 July 2026
- Updated: 27 December 2026

Astrotools is one strict TypeScript application using the Next.js App Router.
nginx terminates TLS and proxies trusted requests to a standalone Node.js
24.18.0 service bound to `127.0.0.1:3100`. PostgreSQL stores the curated
equipment and target catalogue on the same Ubuntu 24.04 LTS host, bound to
`127.0.0.1`.

```mermaid
flowchart LR
    U["Browser"] -->|"HTTPS"| A["nginx"]
    A -->|"HTTP on 127.0.0.1"| N["Next.js service"]
    N -->|"private connection"| M[("PostgreSQL")]
    N --> L["structured logs"]
    A --> W["access and security logs"]
    M --> B["encrypted backups"]
```

## Boundaries

- `app/` coordinates routes, rendering, and API boundaries.
- `features/field-of-view/` owns the first calculator's orchestration and UI.
- `lib/calculations/` owns pure, deterministic, framework-free mathematics.
- `lib/db/` owns Prisma client creation and catalogue queries from Work
  Package 3.
- Browser-side calculations update without API latency or database writes.
- The Work Package 5 framing model remains pure feature code. It consumes exact
  calculated field dimensions and catalogue target angles; display zoom,
  rotation, orientation, grids, and illustrative assets never feed values back
  into the scientific calculation engine.
- The Field of View Server Component reads all pages of each active catalogue,
  with a 100-page hard limit and sequential follow-up reads, caches only
  successful results for one hour, and passes plain DTOs across the
  server/client boundary.
- A failed catalogue read is not cached. The page renders an explicit
  catalogue-unavailable state with blank, fully usable manual inputs; production
  never substitutes fixture or seed data silently. Missing required telescope,
  camera, or target seed data is treated as unavailable rather than caching an
  apparently healthy empty catalogue.
- Zod schemas validate URL, API, and environment input at their boundaries.
- The versioned share schema is parsed beside the Server Component before the
  reducer's first render. It whitelists and bounds known values, supplements the
  active catalogue with at most one referenced telescope, one camera, and eight
  modifier detail reads, then performs every later interaction locally.
- nginx owns public forwarding, request limits, caching for successful static
  assets and security headers. Only forwarding headers from the loopback proxy
  are trusted.

## Runtime and persistence

The production build uses Next.js standalone output in versioned release
directories under `/var/www/AstroTools`. systemd runs Node as a dedicated
unprivileged identity and loads secrets from an external, root-controlled
environment file. Prisma Migrate runs as a controlled release step with
credentials distinct from the read-only runtime role.

PostgreSQL stores measurements in `DECIMAL` columns. Catalogue records retain
provenance, verification dates and inactive records needed by old shared URLs.
Runtime scraping is prohibited. Development and CI use PostgreSQL 18.

nginx serves `astrotools.smeird.com`. The production profile specifies Certbot
for certificate management, Prometheus/Alertmanager-compatible monitoring and
nightly encrypted S3-compatible database backups with 30 daily restore points.
See [ADR-004](adr/004-production-profile-and-catalogue-governance.md) for the
accepted profile and the [operations runbook](operations.md) for release, backup
and recovery procedures.

## Evolution

The first real calculator establishes the calculator contract and design-system
primitives. A registry may be extracted when a second calculator needs it; Work
Package 0 does not invent that abstraction. See the accepted ADRs for rationale
and consequences.
