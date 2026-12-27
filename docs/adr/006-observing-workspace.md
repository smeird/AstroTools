# ADR-006 · Browser-based observing workspace

Accepted 27 December 2026 for the observing sprint requested after the 23-tool
release.

## Context

The equipment bookmark represents one imaging train. Planning a night also needs
a location, time zone, target, horizon and exposures. A session should survive a
change to the current rig. A user may be at a remote dark site with no signal.

## Decision

Keep the existing PostgreSQL catalogue, nginx proxy and versioned equipment
URLs. Store named rig copies in the browser and publish the active setup through
the existing shared equipment model. Keep observational sessions and site
coordinates separate from those URLs. Session exports are explicit local
downloads or print actions. KStars Ekos queue export does not operate equipment.

Use pinned Astronomy Engine for client ephemerides and a credited, versioned
OpenNGC subset for catalogue positions and outlines. Keep the original six
illustrated framing records. Do not send target searches or FITS data to an
external service. FITS files are selected by the user and read locally.

Offer an explicit offline download. A service worker uses the network first,
then a snapshot of public pages and client assets when unavailable. Only the
download process writes a snapshot. Requests carrying private settings, server
component responses and API results are never added to it. Refresh switches to a
new snapshot after every file has downloaded. The user can remove it separately
from saved rigs and sessions.

## Consequences

No new database role, migration, tracking, user account or hosting service is
required. Browser data is specific to the current browser profile and may be
cleared. Use an equipment link or export a plan for a portable copy. The offline
download needs a secure browser context and must be refreshed to pick up newer
catalogue data and calculations. FITS results remain transient.
