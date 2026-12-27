# Bookmarkable Equipment Workspace

- Status: Work Package 15
- Canonical route: `/equipment`

The equipment workspace is the equipment-first entry point to Astrotools. Its
versioned URL contains telescope, camera, optical modifier, and binning state,
including canonical numeric fallbacks for catalogue selections. It intentionally
excludes target choice, seeing, display units, framing rotation, orientation,
and display zoom because those belong to individual calculations or observing
sessions rather than the physical equipment bookmark.

The workspace writes the canonical URL into browser history after every valid
equipment change. “Copy equipment URL” copies that same address. Opening the URL
in a fresh browser reconstructs manual values as well as available, inactive, or
later-retired catalogue selections without requiring an account or server-side
profile.

The page is deliberately equipment-only. It shows a concise effective-train
check, while `/calculations` lists every implemented calculator, derived result,
and explicit missing measurement. Both routes consume the same locally published
full imaging train. A bare `/equipment` route may restore the last locally
remembered setup as a convenience; the URL remains the portable source of truth.

Calculator navigation fetches the destination when the user follows a link.
Changing equipment, expanding groups and filtering the list happen locally.

The **Equipment pages** navigation connects **Current setup** (My Equipment),
**Saved rigs** (My Rigs), **Compare** and **Compatibility**. It marks the
current page and keeps all four destinations visible on small screens. On a
narrow display, **Jump to inputs** focuses the equipment group even while saved
values load. The fields stay disabled until the current setup is ready. **Setup
check** goes straight to the summary. On wider screens the controls and summary
sit side by side.

Once the browser restores a complete setup, Setup check links to the
compatibility review, target catalogue and **View all calculations** report. The
compatibility review links missing measurements to their calculators and missing
optical equipment to My Equipment. Use **Manage observing sites** beside the sky
readings to edit locations and horizons in the planner.

Calculator handoff is idempotent. Equipment-derived values are applied when the
published train changes and the applied marker is committed only after the
calculator state is persisted. Development-mode effect replay therefore cannot
replace inherited values with defaults, while a user's later specialist edits
remain intact when the same train is reopened.

Each detail calculator names the inherited fields. Optical and camera geometry
flow into Field of View, Modifier Effects, Resolution, Sensor Tilt, Guiding,
Polar Alignment, Exposure SNR, Mosaic, Dew Heater and Storage wherever the
equipment profile contains the required value. Back-focus remains
specialist-only because mechanical sensor depth and accessory thicknesses are
not part of the profile.

The optional rig name is canonical URL state (`n=`), limited to 80 normalised
plain-text characters. It becomes the equipment and calculations document title
so a browser bookmark is recognisable. It is also copied into the local shared
train; Astrotools does not send it to a profile or analytics service.

Optional observing-site context is canonical URL state too: Bortle class (`bo=`)
and an SQM reading in mag/arcsec² (`sqm=`). Both values travel with the shared
imaging train but remain independent observations; a Bortle category is not
presented as an exact conversion of an SQM measurement.

The Setup check includes a generated SVG train diagram. It renders the resolved
telescope, ordered modifier instances, camera and binning directly from the same
configuration used by the calculations. Its accessible description lists those
parts in optical order, and a horizontally constrained viewport protects narrow
screens when a train contains many modifiers.

The selected preset determines the optical cutaway. Gold rays enter from the
left. Refractors bring them to rear focus, Newtonians use a diagonal mirror to
direct them to a side camera, and Schmidt- and Maksutov-Cassegrains fold them
through the primary opening to a rear camera. Modifiers appear in order on the
corresponding camera axis. These are representative paths, drawn out of scale
for legibility. Manual telescopes and other optical layouts show a generic
equipment outline. The schematic and adjacent fact table progressively expose
aperture, native and effective focal properties, modifier types and factors,
sensor dimensions, resolution, pixel pitch, binning, exact field and image scale
only when each value is valid.

Other than the optional user-authored rig label and observing-site measurements,
the equipment URL contains no personal data, analytics identifier, secret, or
opaque lookup key. Clearing browser storage does not affect a bookmarked URL.

## My Rigs

On My Equipment, enter a name and select **Save rig**. This takes an explicit
snapshot of the setup, including the ordered modifiers and optional site
readings. Further edits update the active equipment. Saving over a different
setup under the same name requires **Replace saved rig**. The library stores up
to 100 named copies under `astrotools.rigs.v1` in this browser.

On `/rigs`, **Use rig** publishes a saved copy across calculators. **Rename**
changes its label and **Duplicate** creates a separate copy. Removing a saved
copy requires confirmation and leaves the active equipment intact. Per-rig
power, payload and filter measurements use the rig name and optical properties.
Check those readings after renaming or duplicating. When a current setup differs
from all saved copies, My Rigs warns you before switching.

**Compare** starts with the current setup, including unsaved edits, and another
saved rig when available. Choose a saved rig or paste an equipment URL in either
column. **Differences only** hides matching rows, including matching optical
modifier sequences. Comparison leaves the current setup unchanged and keeps
pasted links in memory only.

The library reuses the whitelist and parser for equipment bookmarks. It rejects
malformed storage and stale edits instead of overwriting newer copies. If local
storage is unavailable, keep a copy of your equipment URL.
