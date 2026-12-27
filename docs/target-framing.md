# Target framing geometry

- Status: Work Package 5 implementation
- Date: 30 July 2026

The framing simulator compares the exact field returned by the calculation
engine with a catalogue target's angular bounding footprint. Its geometry is a
pure feature model in features/field-of-view/model/target-framing.ts; React only
renders the returned coordinates.

## Finding the controls and results

In **Field of View**, the input panel starts with the telescope. Its section
links move focus to the modifiers, camera, capture settings or target without
changing the configuration. Select **Results** to see the current field and
whether the centred target fits. The summary links to the simulator, imaging
results and equations. When a measurement is missing, follow the **Check** link
to the field or equipment section that needs attention. **Diagram** opens the
separate optical illustration.

## Scientific boundary

The sensor field is exact for the supplied focal length, modifier chain, and
sensor dimensions. A target width and height are catalogue angular extents and
therefore a planning footprint, not a prediction of surface brightness or the
limit of faint structure. The centred fit result is geometric only. It does not
account for tracking, focus, optical aberrations, dithering, processing, or a
user's desired composition.

Target illustrations are recognisable, deterministic guides. They are not
calibrated sky-survey images, do not encode brightness, and are never used as
the source of angular dimensions.

## Coordinates and orientation

The angular scene is centred at (0°, 0°). North is up and east is left in the
display. `defaultRotationDeg` stores the catalogue position angle in the
astronomical convention: degrees from celestial north through east, canonical in
the interval 0° inclusive to 180° exclusive. The display converts that position
angle to its clockwise-from-horizontal SVG convention:

    display rotation = 90° − catalogue position angle

Equivalent rectangle axes are normalized modulo 180°. The catalogue position
angle is independent of the user-controlled sensor-frame rotation, for which a
positive value is clockwise. A half-turn is direction-neutral in explanatory
text because +180° and −180° describe the same frame line.

Landscape places the longer calculated field axis horizontally; portrait swaps
the displayed axes. Neither orientation changes the canonical horizontal,
vertical, or diagonal field returned by the calculation engine.

For a rectangle corner (x, y) and rotation α, the model evaluates:

    x′ = x cos α − y sin α
    y′ = x sin α + y cos α

The target's four converted and rotated bounding-box corners are transformed
into the rotated sensor-frame axes. The target fits only when every corner lies
within both sensor half-extents. Returned horizontal and vertical margins are
total angular clearance; negative values identify cropping.

## Display zoom, grid, and scale

The unzoomed viewport fits the rotated sensor and target bounds with
deterministic padding. Display zoom divides only that viewport:

    displayed angular span = base angular span / display zoom

It cannot modify calculated field dimensions, target dimensions, target-to-frame
ratios, fit classification, or margins. Unit and browser tests compare those
values before and after zoom.

Grid spacing and the scale bar use deterministic 1, 2, or 5 multiples of powers
of ten. Labels change between degrees, arcminutes, and arcseconds without
feeding formatted values back into geometry.

## Assets and accessibility

The six local SVG illustrations under public/targets/ are original Astrotools
assets licensed as CC BY 4.0. Seed validation requires a safe local target path,
credit, and HTTPS licence URL together. Before opening a database transaction,
the seed process parser-validates every declared SVG against a static allowlist;
it rejects declarations, scripts, animation, unknown markup, and unsafe resource
references. Adversarial repository tests lock that policy.

The target scientific source covers the catalogue angular extent and its
orientation reference. SIMBAD records major axis, minor axis, and position angle
for M31 and M42. The Rosette reference instead supplies a north-up, east-left
126 × 115 arcminute image frame, not a measured boundary of the nebula. Its
catalogue record and simulator therefore expose that size as a qualified
planning proxy, represented by a 90° position angle. Circular or equal-axis
footprints are geometrically invariant under their stored position angle.

The SVG has a programmatic title and full description. A visible semantic
description list repeats the target extent, displayed field, orientation,
rotation, fit result, zoom disclaimer, grid, scale, licence, scientific source,
and verification date. Fit is always stated in text and never conveyed by colour
alone. Framing controls precede the graphic in DOM order and use native range
and radio semantics.

On screens at least 1100 CSS pixels wide, the framing controls sit alongside the
diagram so a slider can be adjusted while its visual effect remains in view. The
DOM and keyboard order remain controls, fit result, then graphic; the layout
returns to that vertical order below the desktop breakpoint.

At 1500 CSS pixels and wider, the calculator packs the current field and imaging
results into one overview row above the simulator. The intro and overview also
compact at that breakpoint, leaving more of the changing workspace in the
initial desktop viewport. At 1900 pixels, the simulator uses separate control,
diagram, and description columns. Equations follow at full workspace width and
balance their cards into two columns, or three columns from 2100 pixels, instead
of producing a long narrow rail with empty space beside it. The document and
keyboard order remain unchanged.

## Deep-sky catalogue and personal fields

`/targets` provides a local search over 176 fixed deep-sky objects including 107
Messier objects. It supports catalogue designations, cross-identifiers, common
names, constellation abbreviations and object types. The Sun and Moon remain
available as illustrative size presets in Field of View. Their positions change,
so they are excluded from this J2000 list.

A link such as `/targets#target=m42-orion-nebula` opens the Orion Nebula preview
and selects its row on the matching catalogue page. The browser handles this
fragment locally and only known catalogue IDs open previews. Search text stays
in the browser. Back and Forward move between linked previews. Changing the
filters or selecting another result clears the old link.

Press Enter in **Search targets** to focus the current preview. On narrow
screens, selecting a row also jumps to its preview. **Back to results** returns
focus to that row, while **Edit custom field** returns to the form.

The landscape preview uses the browser's last active imaging train at 0° frame
rotation. With no active train it labels a 600 mm example with a 23.5 × 15.7 mm
sensor. The sensor and object share one angular scale. The dashed box represents
the tested bounds. Stars are decorative, and ellipses and illustrations indicate
angular size only.

**Frame target** opens the Field of View lab with the existing rig, orientation
and rotation. **Plan a session** loads the same coordinates in Tonight’s
Planner. The saved list keeps up to 500 validated IDs in this browser under
`astrotools.saved-targets.v1`. A custom field uses J2000 RA [0°, 360°),
declination [−90°, 90°], width and height [0.001°, 180°] and the position angle
of the width axis [0°, 180°). The custom field has no free-text label.

### Data provenance and licence

The numeric data in [openngc.ts](../features/targets/openngc.ts) is adapted from
[Mattia Verga and contributors’ OpenNGC](https://github.com/mattiaverga/OpenNGC/tree/d839b002484f4de9b3c3ead060df2bf12bc1e072),
verified on 27 December 2026. The adapted dataset is licensed under
[Creative Commons Attribution-ShareAlike 4.0](https://creativecommons.org/licenses/by-sa/4.0/).
Each record links back to its specific source row. The upstream
[field guide](https://github.com/mattiaverga/OpenNGC/blob/d839b002484f4de9b3c3ead060df2bf12bc1e072/NGC_guide.txt)
defines the units. The upstream repository credits the catalogue authors and
underlying datasets.

The adaptation selects records with coordinates and an angular extent,
standardises identifiers, adds common search names, converts sexagesimal
coordinates to degrees, and converts angular dimensions from arcminutes to
degrees. A lone diameter supplies both axes. Unequal axes without a known
position angle default to east–west with a visible qualification. Catalogue
dimensions vary with wavelength, survey and surface-brightness limit. A cluster
or bright core can cover much less sky than its surroundings.

For M31, M42, M45 and NGC 2237 the existing illustrated dimensions and angles
take precedence to preserve saved links. The PostgreSQL catalogue and original
SVG credits remain unchanged. All other deep-sky outlines are generated from
numeric data in the browser. There is no remote image service or additional
runtime database grant.

## Smart framing

The assistant checks all distinct whole-degree rotations of the selected
portrait or landscape frame. A rectangle repeats after 180°. Starting at the
current slider position it maximises the smaller of horizontal and vertical
total clearances. A tie keeps the closest equivalent position. The same
four-corner projection and tolerance used by the simulator determine the fit.
Zoom has no effect.

If every angle crops, the result reports the total angular overflow on the more
constrained axis. **Apply best rotation** changes only the sensor angle. **Plan
a mosaic** carries the current angle's projected dimensions to
[Mosaic Planning](mosaic-planning.md), so another angle can be tried before
leaving the lab.
