# Tonight’s planner

## Workflow

Open `/planner` from the workspace, a saved rig or a target. The first visit
uses Greenwich as an example location. Set the site and its time zone before
relying on a window. The date is the local evening that begins the plan. Select
**Tonight** after a time zone change to use the new site's current date.

The Night planning links move focus between sections and keep edits in place.
They stay in view on longer screens and scroll with the page when height or
width is limited.

- **Visibility** (`#tonight`) brings together the target, evening date and site.
  Select **Edit site** or **Site and horizon** to adjust the location. Check the
  visibility chart and usable windows before choosing **Plan exposures**.
- **Sites** (`#sites`) saves latitude, longitude, time zone, eight horizon
  elevations and a moonless sky reading. North and east are positive. Use the
  name of a saved site to update its values. The most recently saved site is the
  initial selection.
- **Moon & sky** (`#sky`) estimates sky-limited integration at an instant inside
  an imaging window. The initial time is the highest usable target altitude.
- **Exposures** (`#session`) uses the active rig's native sensor resolution and
  binning. When only physical size and pixel pitch are available, the planner
  estimates native resolution. Check the dimensions against the camera
  specification. No rig selected means an example camera.
- **Save & export** (`#exports`) lets you name and save this session in the
  browser, download CSV, print or save a PDF, or export a queue for Ekos.
- **Saved sessions** (`#sessions`) keeps independent snapshots of night, target,
  site, horizon, thresholds, camera dimensions, binning and capture queue.
  Opening a snapshot restores its settings. Applying the current rig explicitly
  replaces the snapshot's camera values. Change the session name to save a
  separate copy. Deleting a site leaves saved session copies intact.

Only explicit saves write to `astrotools.observing-library.v1` in the current
browser. The limit is 40 sites and 40 sessions. Zod validates stored snapshots
before use. A stale tab refuses to overwrite newer data. If storage is blocked
or invalid, calculation and export still work. The planner never requests
location permission or uploads site coordinates, site names or queues. Catalogue
targets can arrive as `?target=<id>`. Custom sky fields can arrive as
`#target=<id>`, keeping those coordinates in the browser. Returning to framing
uses a fragment. Review names and sky coordinates in exports before sharing.

## Night geometry

The engine samples every five minutes from local noon to the next local noon.
The start and end are resolved independently against the site's IANA time zone
so daylight saving changes affect the elapsed interval. Each sample uses
[Astronomy Engine](https://github.com/cosinekitty/astronomy/blob/master/source/js/README.md)
2.1.19 to rotate the fixed catalogue position from J2000 to the true equator of
date. Topocentric Sun and Moon positions include aberration. Altitudes are
geometric at sea level. Proper motion, atmospheric refraction, weather and
meridian flip downtime are excluded.

An interval counts only if both endpoints meet all these tests.

1. The Sun's centre is at or below −18° under the
   [US Naval Observatory definition of astronomical twilight](https://aa.usno.navy.mil/faq/RST_defs).
2. The target clears both the altitude limit and the local skyline. The skyline
   interpolates linearly between compass points and wraps from northwest to
   north.
3. While the Moon is above the geometric horizon, the target meets the chosen
   minimum angular separation.

Narrow gaps inside a five-minute interval can be missed. The slider exposes the
selected time and angles in text. The window list shows civil times with UTC
offsets, including both occurrences of an hour on a clock change.

## Light pollution and moonlight

The site SQM reading represents a moonless sky away from twilight. Its default
comes from the saved site, a rig's SQM value or a 20 mag/arcsec² example. A
Bortle category is never converted into a measured sky brightness.

The visual-band estimate uses the
[Krisciunas and Schaefer moonlight model](https://doi.org/10.1086/132921). It
derives lunar illuminance from phase angle and estimates scattering from angular
separation, airmass and extinction. Below the geometric horizon the lunar
component is zero. The conversion between nanoLamberts and magnitudes uses
[Garstang's equation 19](https://doi.org/10.1086/131768). The unit test
reproduces the
[specsim reference example](https://specsim.readthedocs.io/en/stable/_modules/specsim/atmosphere.html#krisciunas_schaefer)
of 19.855 mag/arcsec² for the scattered lunar component.

In the sky-noise limit, integration for a fixed signal-to-noise ratio scales
with linear sky brightness at equal target flux. The estimate compares the site
plus scattered moonlight to the selected dark reference. It excludes filter
transmission, cloud, local light domes, camera noise and source shot noise. SQM
is an approximation to visual brightness. The estimate is less reliable close to
the Moon or horizon and does not alter the queue.

## Session files

Up to twelve filter jobs run in order. A complete exposure and its allocated
overhead must fit inside one usable interval. Storage assumes one raw 16-bit
image plane with a minimal FITS header and block padding. Calibration frames,
compression and extra header blocks are excluded.

- CSV includes requested counts and completed-frame capacity by filter, with
  individual windows in UTC. Text fields are quoted and formula-like leading
  characters escaped.
- Print / save PDF opens the browser's print dialog with the visibility and
  capture plan in local time.
- The
  [KStars Ekos Capture](https://kstars-docs.kde.org/en/user_manual/ekos-capture.html)
  export is a version 2.6 `.esq` light-frame queue covering the full request.
  Use the exact filter wheel labels, or **None** for no filter. The file follows
  the
  [queue reader](https://github.com/KDE/kstars/blob/master/kstars/ekos/capture/sequencequeue.cpp)
  and
  [job fields](https://github.com/KDE/kstars/blob/master/kstars/ekos/capture/sequencejob.cpp).
  It contains no scripts, absolute output paths, scheduler jobs or mount
  commands. Estimated overhead is not a programmed delay. Check camera format,
  binning, output folder, filter assignments and time available in Ekos before
  running. Import depends on the user's equipment profile.

## Verification

Run the focused checks from the repository root.

```bash
npx vitest run lib/calculations/observing-plan.test.ts features/observing-plan/model.test.ts
npm run test:e2e -- tests/e2e/observing-plan.spec.ts
```

Fixtures include
[the April 2024 Dallas eclipse](https://science.nasa.gov/eclipses/future-eclipses/eclipse-2024/where-when/),
Greenwich summer twilight, autumn and spring clock changes, partial capture
windows, export escaping and validation of local snapshots.
