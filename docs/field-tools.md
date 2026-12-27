# Equipment compatibility and field tools

## Goal and context

Use the active optics and real measurements to check a rig before a session,
then inspect an exposure locally. The dashboard links to `/compatibility`. The
four field tools also appear in search, favourites and the calculation report.

## Reading the calculators

On desktop, enter measurements on the left and read the estimate on the right.
On phones, **Results** jumps past the inputs. The first card shows runtime,
remaining payload or the minimum filter opening. The two labelled bars show how
much you need and how much is available. When a reading is invalid, choose its
**Edit** action under Results to return directly to that field.

Power separates battery settings and session length from device loads. Mount
Payload separates the rating from mounted items. Filter Compatibility groups the
sensor and optics above the editable filter measurements and links back to My
Equipment when a rig controls the sensor.

## Constraints and local data

Calculator edits remain local. **Save for this rig** stores only the validated
numeric inputs for the power, mass or filter calculation in this browser.
Examples stay out of the report until explicitly saved. **Revert** restores the
last save. **Clear saved values** removes it and restores the starting inputs. A
browser that denies storage can still perform the calculations.

Versioned keys starting with `astrotools.field.` distinguish the rig name,
telescope, camera and optical dimensions. Changing the site or binning preserves
these readings. Renaming the rig or changing its optics selects a different set.
Without a configured rig the three tools use a separate manual setup. This data
stays outside equipment URLs and the database.

The compatibility view uses the active rig and the same saved values as the
report. Missing measurements open the corresponding calculator. Image sampling
uses the [existing seeing thresholds](calculations.md), the effective focal
length and binned pixel pitch. The seeing value comes from Resolution & Sampling
if available, or a labelled 2″ assumption. The last
[back-focus stack](backfocus-spacing.md) may contain example values or
measurements from another rig, so the view marks it for review. These checks
cannot certify mechanical or electrical safety.

## Power and Battery

Open `/calculators/power-budget`. Enter rated ampere-hours at the stated battery
voltage. For a watt-hour rating divide watt-hours by nominal battery volts to
obtain ampere-hours. Use average power at the devices and allow for variable
loads. The
[EcoFlow guide to measuring runtime](https://www.ecoflow.com/us/blog/test-power-station-runtime-before-emergency)
describes estimating runtime from measured draw and usable energy.

Let `P` be total average load in watts, `r` the fraction held in reserve and `η`
the efficiency fraction. The controls accept percentages. Usable energy is
`V × Ah × (1 − r) × η` watt-hours. Divide by `P` to obtain runtime. The required
energy is `P × hours`. A zero load leaves runtime undefined. Temperature,
battery condition, cutoff behaviour and peak draw are outside the model.

## Mount Payload

Open `/calculators/mount-payload`. Subtract the sum of the mounted masses in
kilograms from the manufacturer's imaging rating. Count each part once. Follow
the specific mount manual for counterweight treatment. For example,
[Celestron's guide](https://www.celestron.com/blogs/knowledgebase/what-are-the-payload-capacities)
includes accessories and excludes counterweights. The tool uses the entered
rating directly. Torque, wind, balance and tracking accuracy require separate
checks.

## Filter Compatibility

Open `/calculators/filter-compatibility`. The shared sensor width, height and
effective focal ratio are read-only when a rig is active. Enter the clear
aperture inside the filter cell and distance to the sensor in millimetres.

For parallel chief rays the cone at each sensor corner expands by `d / (2N)` per
side over distance `d` at focal ratio `N`. The estimated minimum circular
opening equals the sensor diagonal plus `d / N`. The maximum spacing is the
excess diameter over the diagonal multiplied by `N`. An opening smaller than the
diagonal has no usable spacing in this model. Actual
[pupil geometry varies with telescope design](https://astrobasics.de/en/tools-2/filter-diameter/).
Check corner illumination on flat frames.

## FITS Analyser

Open `/calculators/fits-analyser` and select or drop a local file. The analyser
uses in-memory browser APIs only. It never submits, caches or saves the image,
file name, header or results. **Clear frame** releases the current result and
discards any outstanding read. The calculation report links to the analyser
without retaining a previous frame.

The selected file name wraps below the picker. Results start with median FWHM,
candidate count, noise and median level. The object, dimensions, exposure and
scale follow. The panel explains what to look for before selection and how to
select another file after a read error.

- The reader follows the
  [FITS 4.0 primary image format](https://fits.gsfc.nasa.gov/fits_standard.html).
  It reads 80-byte cards, 2,880-byte blocks and big-endian pixels. The input
  limit is 128 MiB, with at most 360 header blocks and 100,000 pixels per axis.
  It accepts uncompressed two-dimensional primary arrays with BITPIX 8, 16, 32,
  −32 and −64. Cubes, compressed images, extension-only files and 64-bit
  integers are unsupported. Other extensions are ignored. BSCALE and BZERO
  adjust pixel values. Integer BLANK, non-finite values and extreme magnitudes
  above 10¹⁰⁰ are excluded.
- The [celestial WCS](https://fits.gsfc.nasa.gov/fits_wcs.html) needs a
  recognised pair of sky axes and a non-singular CD or CDELT transform, with
  optional PC terms for CDELT. Row units are converted to arcseconds before
  taking the column norms. The resulting X and Y scales describe the
  [linear projection plane at the reference pixel](https://docs.astropy.org/en/stable/api/astropy.wcs.utils.proj_plane_pixel_scales.html).
  Missing or inconsistent metadata leaves the scale unavailable.
- The median and
  [Gaussian-equivalent median absolute deviation](https://docs.astropy.org/en/stable/api/astropy.stats.mad_std.html)
  use up to 65,536 stratified pixels. Large structures and gradients can bias
  this background estimate. A stretched monochrome preview uses the original
  pixel grid without demosaicing. The stretch has no effect on measurements.
- The sharpness estimate scans up to 64 distributed tiles of up to 128 × 128
  pixels and checks up to 2,000 strict local peaks exceeding both the global and
  local backgrounds by six estimated noise deviations. A median border level
  defines the local background. Linear interpolation estimates the first
  half-height crossings along both axes. Widths outside 1.4–12 pixels or ratios
  above 2.5 are rejected. The result is the median geometric mean width of
  accepted candidates. A few candidates, blended profiles, colour mosaics and
  clipping limit reliability. Compare similar frames at the same image scale.

## Verification

The field-tool unit tests cover boundaries, rig separation, invalid restored
inputs, numerical FITS fixtures, all supported pixel formats, coordinate
transforms, missing pixels, sampling and a four-pixel Gaussian star. Browser
tests cover saved inputs, compatibility navigation, invalid frames, network
isolation, narrow viewports and accessibility.

```bash
npx vitest run features/field-tools lib/calculations/field-tools.test.ts lib/calculations/field-tools-fits.test.ts
npm run test:e2e -- tests/e2e/field-tools.spec.ts
```
