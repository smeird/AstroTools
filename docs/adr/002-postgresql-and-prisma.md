# ADR-002: Use PostgreSQL and Prisma ORM

- Status: Accepted
- Date: 29 July 2026
- Updated: 27 December 2026

## Context

Equipment and target catalogue data needs durable, queryable storage, migration
history, numeric integrity, and typed access from the TypeScript application.
The production catalogue uses PostgreSQL. Development and CI need to exercise
the same provider and migration history.

## Decision

Use PostgreSQL on the Ubuntu 24.04 application host, bound to `127.0.0.1`. Use
PostgreSQL 18 in development and CI. Check the production server version with
the operator before choosing client and backup tooling.

Prisma 7 uses `prisma.config.ts`, the `prisma-client` generator, and
`@prisma/adapter-pg` with `pg`. Store measurements in exact `DECIMAL` columns.
Use Prisma Migrate for reviewed migrations and repository-controlled, idempotent
seed data with provenance on every record.

The runtime role can read only the five catalogue tables exposed through the
API. The release process uses a separate migration owner for
`npm run db:migrate:deploy` and `npm run db:seed`. Keep development and shadow
databases isolated from production.

## Consequences

- The
  [PostgreSQL baseline](../../prisma/migrations/20260902180000_postgresql_catalogue_baseline/migration.sql)
  creates a new catalogue. Check the migration history on an existing deployment
  before applying changes. Preserve applied migrations and their checksums.
- Application rollback and database recovery are separate operations.
- Integration tests check repeatable seeding and restricted runtime access with
  disposable credentials.
- Backups must be encrypted and restoration-tested.
- Runtime manufacturer scraping and database superuser access are prohibited.

## References

- [Prisma PostgreSQL connector](https://www.prisma.io/docs/orm/v7/core-concepts/supported-databases/postgresql)
- [PostgreSQL numeric types](https://www.postgresql.org/docs/18/datatype-numeric.html)
- [PostgreSQL privileges](https://www.postgresql.org/docs/18/ddl-priv.html)
- [Database operator notes](../../ops/postgresql/README.md)
