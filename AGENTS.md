# Astrotools contributor guide

## Baseline and scope

The authoritative product baseline is
`Astrotools_Production_Implementation_Plan.md`. Implement one work package per
coherent task. Do not begin the next package while the current package has known
acceptance failures unless a written decision defers them. Release 1 is the
Field of View and Image Sampling calculator; later calculators are out of scope.

Structure implementation work as:

- **Goal:** user-visible or operational outcome.
- **Context:** relevant source, ADRs, and existing behaviour.
- **Constraints:** applicable baseline requirements and non-negotiables.
- **Done when:** explicit acceptance criteria and checks.

## Repository layout

- `app/`: Next.js App Router pages and API route handlers.
- `components/`: shared presentation primitives, equations, and visualisations.
- `features/field-of-view/`: calculator-specific UI, model, schemas, and
  services.
- `lib/calculations/`: pure domain calculations; no React, DOM, database, or
  framework imports.
- `lib/db/`, `lib/observability/`, `lib/security/`: infrastructure boundaries.
- `prisma/`: PostgreSQL schema, migrations, and idempotent catalogue seed.
- `tests/`: fixtures plus integration and Playwright end-to-end tests.
- `docs/adr/`: accepted architecture decisions. Update an ADR when its decision
  changes.
- `ops/`: nginx, systemd and PostgreSQL deployment examples. Deployment always
  requires operational approval.

## Commands

Use Node 24.18.0 and npm 11.16.0. Install only from the committed lockfile in
CI:

```bash
npm ci
npm run dev
npm run typecheck
npm run lint
npm run format:check
npm run test
npm run test:integration
npm run test:e2e
npm run build
```

Development and standalone production previews bind to `127.0.0.1:3100` by
default. Keep Playwright and the nginx proxy target aligned with this port.

Work Package 3 supplies the catalogue schema, reviewed migration,
provenance-rich seed, and read-only services. Work Package 4 consumes those
services during server rendering and keeps all ordinary equipment interaction
local to the browser.

Use PostgreSQL 18 for development and CI. As a local cluster administrator,
provision isolated development and test roles with
`ops/postgresql/development.sql.template` as described in the
[database setup notes](ops/postgresql/README.md). The setup script in those
notes populates `.env` and `.env.integration` from the example files. Keep both
generated files permission-restricted and gitignored. Use loopback
`postgresql://` URLs with separate non-superuser roles for runtime and
migrations. Never use production credentials for development or testing.

Apply the committed migrations to `astrotools_dev` and `astrotools_test` and
seed development with the following commands.

```bash
npm run db:generate
npm run db:migrate:deploy
npm run db:seed
npm run db:migrate:test:deploy
```

After both databases have catalogue tables, apply
`ops/postgresql/development-read-grants.sql.template` as the local cluster
administrator. Integration tests must use `astrotools_test`.

Use `npm run db:migrate:dev` only to develop migrations with the separate
`astrotools_shadow` database. Production releases may apply migrations only with
`npm run db:migrate:deploy` and controlled migration credentials.

## Engineering constraints

- TypeScript is strict. Validate untrusted input at the boundary with Zod.
- Use canonical millimetres, micrometres, arcseconds, degrees, and dimensionless
  multipliers. Unit switches are presentation-only.
- Keep full `Number` precision through calculations and round only in
  formatters.
- Keep calculator interaction local; ordinary control changes must not need a
  network request.
- Focal length is the primary field-of-view input. Aperture affects focal ratio,
  not field of view independently.
- Display zoom must never affect calculated field of view or target proportions.
- Accessibility targets WCAG 2.2 AA: semantic HTML, keyboard access, visible
  focus, 44px touch targets, reduced motion, sufficient contrast, and useful
  non-visual equivalents.
- Do not commit secrets, real certificate paths, credentials, personal data,
  generated Prisma clients, build output, or environment-specific paths.
- Pin direct dependency versions exactly. Commit `package-lock.json` changes
  with dependency changes.
- Run `npm run audit:production` for the blocking runtime-dependency gate and
  review `npm run audit:all` against `docs/security.md`; never hide or
  cross-major-force a tooling advisory.
- Treat npm's `allowScripts` manifest field as a reviewed advisory inventory,
  not as an execution sandbox.
- PostgreSQL uses DECIMAL for catalogue measurements. Keep provenance on every
  record and grant the runtime role SELECT only on the five public catalogue
  tables.
- The accepted production profile is Ubuntu 24.04 LTS, PostgreSQL on `127.0.0.1`
  and Node on `127.0.0.1:3100` under systemd. See
  [ADR-004](docs/adr/004-production-profile-and-catalogue-governance.md) and the
  [operations runbook](docs/operations.md).
- Catalogue administration is repository-driven. Target imagery requires
  recorded public-domain or Creative Commons evidence, or an internally created
  representation. Do not add an administration UI or analytics.
- nginx is the sole public endpoint. Node listens on loopback and trusts
  forwarding information only from local nginx.
- Add shared abstractions only when the first real calculator demonstrates the
  need.

## Verification and definition of done

Every change includes tests and documentation for the behaviour it changes. Run
type checking, linting, formatting, affected unit/integration tests, and a
production build. Run Playwright and inspect the browser for user-visible work;
record any environment-limited check explicitly. Consider accessibility,
security, privacy, and migrations. Review the final diff for unrelated changes,
secrets, generated credentials, and compliance with the active work package.
Never report completion without reviewing actual command results.

The nine prerequisite decisions for Work Package 3 are recorded in ADR-004.
Changes to that production profile require an ADR update.

## Delivery workflow

After a work package satisfies its definition of done, commit it on its
`agent/*` branch, push it, merge it into `main`, and provide the user with the
exact CLI commands appropriate to deploy that merged state. Never merge known
failing work. Clearly distinguish a loopback preview from the production site
served through nginx. Production releases and infrastructure changes require
explicit operational approval.
