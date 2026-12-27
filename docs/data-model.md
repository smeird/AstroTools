# Data model

- Status: Work Package 3 catalogue contract
- Last reviewed: 27 December 2026

PostgreSQL and Prisma store the curated equipment and target catalogue. The
schema follows the core tables in the implementation baseline: manufacturers,
telescopes, cameras, optical modifiers, astronomical targets, and the catalogue
change log. Account, saved-rig, short-link, audit, and feedback tables remain
deferred until their capabilities are authorised.

The
[PostgreSQL baseline](../prisma/migrations/20260902180000_postgresql_catalogue_baseline/migration.sql)
creates the schema and indexes. Catalogue expansions described below refer to
seed changes on an existing schema. Check the applied migration history before
deploying to an existing database.

## Numeric and identifier policy

- Measurements use exact `DECIMAL` columns. Change history stores before and
  after snapshots as `JSONB`.
- Seed validation restricts slugs to lowercase letters, digits and hyphens.
  PostgreSQL enforces slug uniqueness within each catalogue table.
- Application calculations convert database values at the service boundary and
  retain full JavaScript `Number` precision until presentation formatting.
- Externally exposed records use stable identifiers and unique slugs. Primary
  keys, manufacturer references and the change log entity ID use PostgreSQL
  `text`, matching the applied baseline. Prisma generates UUID strings by
  default.
- Canonical units are millimetres, micrometres, degrees, arcseconds, and
  dimensionless multipliers.
- Sensor dimensions derived from resolution and pixel pitch are validated
  against stored dimensions with the initial 0.1 mm discrepancy tolerance.

## Catalogue governance

Catalogue administration is repository-driven; Release 1 has no administration
UI. Reviewed structured seed data is the source of truth, and the seed must be
idempotent. Every equipment and target record carries a source URL and
verification date. Inactive records remain queryable by stable identifier so
existing shared configurations can continue to resolve.

Target imagery must be either:

- public-domain or Creative Commons material whose exact licence, source,
  credit, and verification date are recorded in the repository; or
- an internally created representation labelled as illustrative.

Work Package 5 supplies six original local SVG illustrations under
public/targets/, credited as Astrotools and licensed under CC BY 4.0. Every
target seed now records its safe /targets/ path, credit, and HTTPS licence URL
as an all-or-none set. Seed validation rejects remote paths, traversal,
unsupported file types, and incomplete attribution. Before any database write,
the seed command parser-validates every declared SVG against a static
element-and-attribute allowlist and rejects declarations, executable content,
unsafe resource references, and malformed XML. Adversarial repository tests lock
that policy. The separate target sourceUrl continues to identify the scientific
angular-size and orientation source; it is not overloaded as an artwork source.

`framingNote` is a nullable, catalogue-governed scientific qualification for a
target footprint. The Rosette Nebula's 2.1° × 1.916667° footprint is a planning
proxy derived from the cited photograph's 126 × 115 arcminute north-up,
east-left frame, not a calibrated boundary of the nebula. Other initial targets
do not require a framing note. Any interface that presents a qualified footprint
must expose the note alongside that framing result.

`defaultRotationDeg` is the target's astronomical position angle, measured from
celestial north through east and stored from 0° inclusive to 180° exclusive. The
north-up, east-left simulator converts that value to its SVG coordinate system
before assessing fit. Equal-axis targets are rotation-invariant.

Runtime scraping is prohibited. A catalogue change updates its repository seed,
provenance evidence, validation tests, and change-log representation in the same
review.

## Telescope catalogue

The 23 December 2026 review covers 211 telescopes from ten manufacturers. The
calculator lists 210 active presets. The original Esprit 150ED stays inactive
and remains available by slug. Active means selectable by owners, including
owners of discontinued models. It makes no claim about retail availability.

| Manufacturer          | Records | Manufacturer   | Records |
| --------------------- | ------: | -------------- | ------: |
| Askar                 |      28 | Takahashi      |      18 |
| Celestron             |      35 | Tele Vue       |       5 |
| Explore Scientific    |      15 | Vixen          |      15 |
| PlaneWave Instruments |       8 | William Optics |      47 |
| Sky-Watcher           |      37 | ZWO            |       3 |

Each [manufacturer file](../prisma/data/telescopes/) records the model, optical
design, aperture and native focal length in millimetres, availability flag,
stable slug, product URL and review date. The
[seed](../prisma/data/catalogue.ts) validates all files together before writing.
Keep the original slug when correcting a specification. A new optical variant
gets a separate slug. Update the verification date only for records checked
against the source.

Use the published metric measurements for the specific model and configuration.
Prefer specification tables over rounded marketing values. The calculator
derives focal ratio from the stored measurements and applies any separately
selected reducer or Barlow once.

- The [Askar 103APO](https://www.sharpstar-optics.com/Products_1/79.html)
  specification table gives 700.4 mm. The overview rounds this to 700 mm.
- The
  [Quattro 150P](https://www.skywatcherusa.com/products/quattro-150p-imaging-newtonian-6)
  has a native focal length of 600 mm. The 518 mm figure requires the supplied
  reducer. The
  [US Quattro 200P](https://www.skywatcherusa.com/products/sky-watcher-quattro-200p-imaging-newtonian-8-205-mm)
  specification gives a 205 mm aperture.
- William Optics lists the
  [FLT 120](https://support.williamoptics.com/products/fluorostar-120) at 780 mm
  and the [FLT 132](https://support.williamoptics.com/products/fluorostar-132)
  at 910 mm. The
  [Skymax 127](https://www.skywatcherusa.com/products/sky-watcher-skymax-127)
  uses the 1540 mm Sky-Watcher USA specification.
- [PlaneWave's CDK specifications](https://store.observable.space/product/cdk/?view=OS-CDK20-77)
  distinguish two 508 mm models. The existing `cdk20` slug represents the f/7.7
  model at 3951 mm. The f/6.8 model has its own preset at 3454 mm.
- Takahashi's
  [English catalogue, page 15](https://takahashi-europe.com/assets/uploads/CATALOGUES/Takahashi_English_catalogue_2025%20.pdf#page=15)
  confirms the FC-76DCU focal length of 570 mm. The
  [Vixen manual, page 4](https://global.vixen.co.jp/en/vixen_cms/wp-content/uploads/manual/Manual_VMC95-110L-tube_UGE.pdf#page=4)
  distinguishes the VMC95L at 1050 mm from the VMC110L at 1035 mm.

This update preserves all 50 previous telescope slugs. On a database seeded with
that catalogue, `npm run db:seed` creates 161 telescopes, updates the 50
reviewed rows in place and records the source and snapshots in
`catalogue_change_log`. Repeating the seed makes no further changes. No schema
migration is required. Existing shared calculator URLs retain their saved
numeric values. Select the preset again to use its current specifications.

## Camera catalogue

The 23 December 2026 review covers 208 selectable imaging and guide cameras,
including 107 colour and 101 monochrome presets. The three original ZWO slugs
retain their measurements. Older models remain useful to their owners.

| Manufacturer and example source                                                                                  | Presets | Stated sizes | Calculated sizes |
| ---------------------------------------------------------------------------------------------------------------- | ------: | -----------: | ---------------: |
| [Atik](https://www.atik-cameras.com/wp-content/uploads/2017/02/Atik-Specifications-Tables-Feb-17.pdf)            |      28 |            0 |               28 |
| [Player One Astronomy](https://player-one-astronomy.com/product/artemis-m-pro-imx492-usb3-0-mono-cooled-camera/) |      35 |           35 |                0 |
| [QHYCCD](https://www.qhyccd.com/astronomical-camera-qhy268/)                                                     |      39 |           19 |               20 |
| [SVBONY](https://www.svbony.com/products/sv305m-pro-monochrome-camera)                                           |      15 |           12 |                3 |
| [ToupTek Astro](https://www.touptekastro.com/products/g3m178c)                                                   |      30 |           17 |               13 |
| [ZWO](https://www.zwoastro.com/guides-and-manuals/)                                                              |      61 |           55 |                6 |

Each [camera source file](../prisma/data/cameras/) records manufacturer evidence
and the verification date per model. Enter both sensor dimensions in millimetres
when the maker gives a compatible width and height. Omit both when only a
diagonal, a nominal format or conflicting dimensions are available. The seed
then calculates each side as pixels × pixel pitch in µm / 1000 and rounds once
to four decimal places for storage. The same 0.1 mm consistency check applies to
both paths. A row with only one dimension fails validation.

- Use the effective imaging region where documented. The QHY268 and QHY600
  presets exclude overscan. Dual-sensor cameras use the primary imaging chip.
- Keep resolution and pitch paired for one readout mode. The ASI294MM and
  QHY294M Pro presets use the standard 11.7 MP mode. The Artemis-M Pro uses 8288
  × 5648 at 2.315 µm. For another mode, edit the resolution and pitch together
  and select the option to derive sensor size from pixels.
- The Atik table lists mono and one-shot colour availability separately. Its
  combined sensor family names are preserved where the table groups variants.
  The SV305M Pro uses the full 1944 × 1096 array. The high-speed video mode
  crops this region.

On top of the previous telescope catalogue, a seed adds five manufacturers and
205 cameras, updates the three ZWO verification records in place and preserves
existing IDs. A second run writes no changes. No schema migration is needed.

### Finding a preset

In Field of View and Equipment, type a model or combine terms in any order, for
example `mono IMX 571`, `3.76 ZWO` or `Skywatcher refractor`. Filter by brand
and, for cameras, colour or monochrome. Each match shows its key specifications.
The search is local to the browser after the page loads.

Use the arrow keys and Enter to select a match. Home and End jump to the ends of
an untyped list. Clear resets the search and filters. Escape or leaving the
selector discards the search and preserves the current preset and manual edits.

## Optical modifier catalogue

The 23 December 2026 review covers 153 presets from 13 manufacturers. A preset
represents one optical configuration. Several presets may describe the same
hardware at different spacing or on different telescopes. The ten original
slugs, model names and factors are preserved. Running the seed against the
preceding catalogue adds 143 presets and three manufacturers and updates the ten
original records in place. A repeat seed makes no changes. No schema migration
is needed.

| Optical function      | Presets |
| --------------------- | ------: |
| Reducer               |      31 |
| Reducer and flattener |      37 |
| Reducer and corrector |      14 |
| Field flattener       |      19 |
| Barlow                |      30 |
| Focal extender        |      14 |
| Coma corrector        |       8 |

The [manufacturer files](../prisma/data/optical-modifiers/) include model,
category, dimensionless focal-length multiplier, compatibility notes, source URL
and review date. The seed validates the seven categories, requires notes and
limits factors to the calculator range of 0.1× to 10×. Manufacturer pages and
manuals describe nominal configurations. The actual factor can change with
spacing, lens placement or telescope design.

- The [Astro-Physics CCDT67](https://www.astro-physics.com/ccdt67) has separate
  0.67× and 0.75× presets at 85 and 50 mm respectively. Select only the setup
  matching the distance from the rear flange to the sensor.
- The SVBONY SV209 for the
  [80 mm SV550](https://www.svbony.com/products/sv209-field-flattener) preserves
  focal length. The
  [122 mm version](https://www.svbony.com/products/sv209-focal-reducer-for-sv550-122-apo)
  also reduces it by a factor of 0.8. A field flattener can even lengthen the
  system, as with the
  [1.04× FL55SS flattener](https://www.vixen-m.co.jp/item/37252_2.html).
- The
  [Starizona SCT Corrector LF](https://starizona.com/products/starizona-sct-corrector-lf-large-format-reducer-coma-corrector)
  preset uses the standard C11 at f/10. Its quoted f/7 output corresponds to
  0.7×. The C14 has different optics. The original EdgeHD 1100 Fastar entry
  remains a nominal front-mounted f/2 setup and replaces the rear reducer.
- Vixen publishes Japanese product specifications on its group store. The
  Explore Scientific HR corrector specification is on Bresser's site.
  Sky-Watcher sources include both the global and US catalogues.

### Choosing a modifier

In Equipment or Field of View, filter by manufacturer and optical function.
Combined products appear under both relevant filters. Search includes telescope
names, spacing, model codes and factors such as `0.8x`. Check the selected
preset's compatibility and source before using **Add selected modifier**. The
preview leaves the calculator unchanged. The applied entry retains its source
link and can be customised, restored or removed.

Each preset contributes one factor to the optical path. Apply combined kits once
to the telescope's native focal length. The calculator does not verify
mechanical fit, adjust spacing automatically or model aberration correction. A
1× flattener preserves field of view and sampling. Visual-only configurations
are identified in the notes. All selection and calculation work stays local
after the catalogue loads.

## Database identities

The long-running service uses a non-superuser runtime role with table-level
SELECT on manufacturers, telescopes, cameras, optical modifiers and astronomical
targets. It cannot read the catalogue change log, Prisma migration history or
future tables by default. A separate owner runs migrations and seeding with
`MIGRATION_DATABASE_URL`.

For local development `astrotools_dev` owns `astrotools_dev` and the separate
`astrotools_shadow` database. The application uses `astrotools_dev_app`.
Integration tests use `astrotools_test` with a dedicated
`astrotools_test_migrate` owner and `astrotools_test_app` reader. Apply the
runtime grants after migrations create the tables.

See [ADR-002](adr/002-postgresql-and-prisma.md),
[ADR-004](adr/004-production-profile-and-catalogue-governance.md), and the
[PostgreSQL operator notes](../ops/postgresql/README.md).
