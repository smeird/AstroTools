# Astrotools

Astrotools brings 27 astrophotography calculators into one planning workspace.
Start with **My Equipment** to reuse your telescope, camera and accessories, or
open a calculator from one of six groups in the sidebar. On small screens, open
the menu at the top left.

- **Dashboard** shows your saved rig and shortcuts to favourite and recent
  tools.
- **All calculators** lets you filter by discipline, search by result and browse
  the quantity index. Back restores the search and discipline you were using.
  Related tools appear beside each calculator’s explanation.
- **Inputs** and **Results** move between the two parts of every calculator. On
  phones, use these links to check an answer or return to editing. **Diagram**
  jumps to the illustration where available. Expand **About this calculation**
  for guidance and input sources.
- **Ctrl+K** or **⌘K** opens quick search anywhere. Try `pixel scale`,
  `compare rigs`, `M31` or `saved sessions`. On phones, tap the magnifying
  glass.
- **My Rigs** saves named setups in this browser. Compare two saved rigs or
  paste equipment links. Open **Compatibility** from any equipment page to check
  sampling and available measurements for back-focus, filter clearance, power
  and payload.
- **Target Catalogue** previews 176 deep-sky objects and custom fields. Send a
  target to Field of View for rotation suggestions and mosaic planning.
- **Tonight’s Planner** finds dark intervals for a date, site and target. Save
  horizons and filter queues, estimate the effect of moonlight, then export CSV,
  print a PDF or download a KStars Ekos capture sequence.
- **Offline access** downloads the public workspace for observing without a
  connection. The eye button enables red night vision.
- **Calculation report** brings the results for your current setup together and
  provides an ordered PDF through the browser print dialog.

See [saved rigs](docs/equipment-workspace.md),
[target framing](docs/target-framing.md),
[session planning](docs/observing-plan.md) and
[field tools and local FITS analysis](docs/field-tools.md) for usage notes and
model limits. The [workspace decision](docs/adr/006-observing-workspace.md)
explains how browser storage and offline downloads work.

See [the design system](docs/design-system.md) for the responsive layout,
keyboard controls and local preferences.

## PostgreSQL and nginx

The [live site](https://astrotools.smeird.com) runs Next.js behind **nginx**.
**PostgreSQL** stores the equipment and target catalogue. Prisma uses the
PostgreSQL adapter, and the application role can read only the five catalogue
tables it needs. Changes to equipment, framing and display units stay in the
browser.

```mermaid
flowchart LR
    U["Browser"] -->|"HTTPS"| A["nginx"]
    A -->|"127.0.0.1:3100"| N["Next.js / Node.js 24"]
    N -->|"Prisma"| P[("PostgreSQL")]
    N --> L["Structured application logs"]
    P --> B["Encrypted backups"]
```

The [nginx site](ops/nginx/astrotools.conf),
[PostgreSQL setup](ops/postgresql/README.md) and
[operations guide](docs/operations.md) describe the production layout. The
[PostgreSQL baseline](prisma/migrations/20260902180000_postgresql_catalogue_baseline/migration.sql)
matches the existing catalogue. An existing installation with that migration
already recorded needs no reset or re-import.

## Local development

Use Node.js 24.18.0 and npm 11.16.0. With `nvm` installed, run the following
commands from the project root.

```bash
nvm install
nvm use
npm ci
```

For a quick look at the interface, run `npm run dev` and open
<http://127.0.0.1:3100>. Manual calculations work when the catalogue is
unavailable. Preset selection, the readiness probe and browser tests require a
migrated, seeded catalogue.

### Set up the catalogue and test databases

Use a local PostgreSQL 18 instance and its `psql` client. Follow the
[database setup guide](ops/postgresql/README.md) to generate four separate role
passwords, provision development, shadow and test databases, and fill out the
ignored `.env` and `.env.integration` files. Start from
[.env.example](.env.example) and
[.env.integration.example](.env.integration.example). Restrict both local files
to mode 0600.

Apply the reviewed migrations and seed the development catalogue.

```bash
npm run db:migrate:deploy
npm run db:seed
npm run db:migrate:test:deploy
```

After the tables exist, run the following command as the local cluster
administrator. This grants read access to the application roles.

```bash
psql -X -v ON_ERROR_STOP=1 -d postgres -f ops/postgresql/development-read-grants.sql.template
```

Use `npm run db:migrate:dev` only when authoring a schema change locally. It
uses a separate `astrotools_shadow` database. Production uses reviewed
migrations, a separate migration role and an approved release procedure.

## Verification

```bash
npm run typecheck
npm run lint
npm run format:check
npm run test
npm run test:integration
npx playwright install chromium firefox webkit
npm run test:e2e
npm run build
npm run audit:production
npm run audit:all
```

The integration runner reads `.env.integration` unless the environment already
provides the two connection URLs. It accepts only a loopback `astrotools_test`
database with distinct runtime and migration identities. It rejects production
mode. After deploying migrations, the runner compares the resulting database
with the Prisma schema and fails on any difference. CI provisions PostgreSQL 18,
applies the baseline, seeds twice, tests exact numeric storage and read-only
permissions, and checks the nginx template with a temporary certificate.

The production audit blocks high-severity findings. Review the development
tooling audit and scoped overrides against
[the security guide](docs/security.md). npm's `allowScripts` field records the
reviewed script inventory.

## Architecture

The application uses strict TypeScript and the Next.js App Router. Domain
calculations live in pure functions under `lib/calculations`; React components,
API handlers, and Prisma access cannot own calculation rules.

The Field of View page reads the catalogue directly on the server, caches
successful results for one hour, and passes serialisable DTOs to the interactive
client. A failed catalogue read is not cached and produces an explicit manual
configuration state rather than hidden fallback presets. An unseeded required
catalogue is handled the same way. Selecting equipment, editing values, changing
binning, changing seeing, or adjusting the framing view performs no browser API
request. Display zoom cannot alter calculations or geometric fit. Frame rotation
and sensor orientation leave the optical calculation unchanged while
intentionally changing the centred framing assessment where geometry requires
it.

Share parameters are parsed on the server before the first client render.
Recognised invalid values fall back predictably with a static explanation;
unknown future parameters are ignored. Bounded detail reads preserve inactive
equipment referenced by old links. Copying constructs a canonical v1 URL from a
strict whitelist, so arbitrary query values, personal data, and secrets cannot
be carried forward. The complete contract is documented in
[docs/shareable-state.md](docs/shareable-state.md).

The engine uses canonical millimetres, micrometres, arcseconds, and degrees. Its
public contracts, equations, golden reference case, input policy, and numerical
guarantees are documented in [docs/calculations.md](docs/calculations.md). The
framing model and its scientific limits are documented in
[docs/target-framing.md](docs/target-framing.md). The visual tokens, control
contracts, responsive reading order, and current scope boundary are documented
in [docs/design-system.md](docs/design-system.md). Versioned URL parameters,
compatibility behaviour, privacy boundaries, and copy recovery are documented in
[docs/shareable-state.md](docs/shareable-state.md).

Read the
[implementation baseline](Astrotools_Production_Implementation_Plan.md),
[architecture overview](docs/architecture.md), and
[architecture decisions](docs/adr/) before changing a package boundary. The
confirmed production and catalogue-governance choices are recorded in
[ADR-004](docs/adr/004-production-profile-and-catalogue-governance.md).

## Repository map

```text
app/                         routes and layouts
components/                  shared UI, equation, and visualisation primitives
features/field-of-view/      first calculator feature
lib/                         calculation and infrastructure boundaries
prisma/                      PostgreSQL schema, migrations, and seed entry point
tests/integration/           service and database boundary tests
tests/e2e/                   browser journeys
docs/adr/                    architecture decision records
ops/                         nginx, systemd, PostgreSQL and monitoring
```

See [AGENTS.md](AGENTS.md) for the engineering contract and definition of done.
