# Design system

## Planning workspace

The root layout owns the skip link, header, workspace navigation and footer. The
skip link focuses main content without replacing fragments used by filters and
target previews. Every route keeps its own main landmark and heading. The
sidebar separates equipment and reports from the six disciplines in
`lib/calculator-registry.ts`. A group opens in place and the active calculator
is marked with `aria-current="page"`. The calculator and group icons live in
`components/design-system/calculator-icon.tsx`. They are decorative and the
links and buttons have accessible names.

- From 1200 CSS pixels, users can collapse the labelled sidebar to icons. The
  choice persists under `astrotools.sidebar.compact` when storage is available.
  The six groups fit at 1366 × 768 when closed. The groups scroll independently
  of Report and Offline access.
- At 961–1199 CSS pixels, the icon rail opens a drawer for a selected group.
- Up to 960 CSS pixels, the menu button opens the same navigation in a modal
  drawer. The document remains stationary while the drawer scrolls.
- The toolbar search accepts pages, targets, quantities and questions. Open it
  with Ctrl+K or ⌘K. Arrow keys move between results, Enter selects a tool and
  Escape returns to the previous control. Each new search opens with an empty
  query and local shortcuts. Exact calculator names and catalogue codes rank
  first. A target result opens the corresponding preview. Planner shortcuts
  focus a section and keep any draft when moving within the planner.
- The directory at `/find` separates calculators from the searchable quantity
  index at `/find#quantities`. A shared discipline filter narrows both views.
  Search text and discipline stay in the URL fragment, so Back and reload can
  restore them without sending them to the server. A copied directory link
  includes these filters. Clear filters resets both in the current view.
- On `/`, Essentials contains one tool per discipline. The dashboard prefers
  Favourites when present, then Recent, then Essentials. A star on any tool
  page, dashboard card or directory card changes the same saved list. The
  browser stores known calculator slugs under
  `astrotools.favourite-calculators.v1` and `astrotools.recent-calculators.v1`.
  The six most recently visited calculators are kept in visit order, without
  duplicates. Neither list is added to shared URLs.
- The saved rig summary uses effective focal length and binned pixel size from
  the equipment bookmark. The dashboard clock uses UTC. The decorative
  observatory landscape is original local SVG artwork, separate from the
  calculated framing and technical diagrams.

## Visual language

Presentation view uses dark navy surfaces, a violet selection accent and cyan
measurement signals. The component palette, focus ring, layout dimensions and
control sizes are defined in `app/globals.css`.

CSS modules own component and feature styles. The small set of global classes is
limited to tokens, shared site chrome, homepage composition, and cross-cutting
focus, forced-colour, and reduced-motion rules.

## Controls

`components/design-system` contains controlled React primitives. Domain parsing,
bounding, and calculations stay in the feature or `lib/calculations`.

- `NumericInput` preserves the raw edit string and exposes linked description
  and error text.
- `RangeInput` uses the native range control and supplies a unit-aware
  `aria-valuetext`.
- `SegmentedControl` uses native radios in a fieldset, retaining browser Tab,
  arrow-key, and Space behaviour.
- `Combobox` follows the editable listbox pattern: DOM focus remains on the text
  input and Arrow keys, Enter, Escape, Tab, pointer selection, disabled options,
  and empty results are supported.
- `ResultGrid` and `ResultCard` render a semantic description list. Sampling
  status is always present in text rather than colour alone.

The Field of View Lab owns one polite, atomic live region for its compact
primary result. Detailed results are ordinary semantic content to avoid repeated
screen reader announcements.

## Equations

`components/equations` contains the first shared mathematical presentation
primitives. `MathExpression` places caller-supplied native MathML in a labelled,
keyboard-scrollable local viewport; overflowing expressions support explicit
ArrowLeft and ArrowRight scrolling across the supported engines. It never
converts a string into markup. `EquationCard` groups symbolic and substituted
expressions with visible prose, a semantic variable definition list, a final
result, and interpretation.

The MathML remains navigable content and is not replaced by an `aria-label`.
Ordinary visible “In words” text provides a dependable explanation alongside the
mathematical structure. Long expressions scroll only inside their own bounded
viewport, so 320 CSS-pixel layouts and 200% text enlargement do not create
page-level horizontal overflow.

The physical-unit segmented control sits with results rather than inside the
equipment hierarchy. It changes only physical result formatting and live
substitutions. Canonical millimetre inputs, preset customisation state,
calculation results, target geometry, and image sampling remain untouched.

## Responsive shell

Calculator headings use the registry name. The opening question and method come
first. **About this calculation** includes the expanded summary, guidance,
formula, confidence and input sources. Wide layouts show related links directly.
On phones, **Related** opens them beside the reference.

All 27 calculators provide a **Calculator sections** navigation landmark.
**Inputs** focuses the start of the form. **Results** focuses the first answer,
or the guidance for a missing file or invalid input. The 23 illustrated
calculators also have a **Diagram** link. On stacked layouts at least 32rem
high, the links stay below the site toolbar while scrolling. With side-by-side
panels, the links scroll away to leave both columns unobstructed. They are
hidden in print.

The `CalculatorWorkspace` component wraps the controls and results in a
fieldset. It keeps controls disabled while restoring saved settings and uses a
separate anchor so keyboard users can reach the workspace during loading. The
shared grid places the inputs on the left and results on the right above 54rem
of available space. On smaller screens inputs come first in reading order, then
results. Narrow panels stack the controls and result cards.

`CalculatorFields` and `readFields` use the same limits to render and check
required numbers. The unit remains beside the number and in the accessible
description. A blank entry, an out-of-range value or an invalid fractional count
prevents the panel from showing a misleading result. The error identifies the
field and provides a way back to it. Comparison cards keep paired values in
order. Other result grids emphasise the primary answer before supporting
measurements and equations.

The search button becomes available when its keyboard shortcut is registered.
The equipment page restores its rig and canonical link before enabling edits or
copying. The comparison fields accept pasted links once their input handlers are
attached. Advanced planning calculators can also run in memory when the browser
blocks storage.

Field of View places its controls next to results when the available content
width exceeds 54rem. At narrower widths the same DOM becomes a single column in
this reading order.

1. controls;
2. compact primary result;
3. visualisation and its text alternative;
4. detailed results.

The equations and interpretations follow the detailed results in the same
results region.

The visualisation remains deterministic and explicitly illustrative. Work
Package 5 adds an angularly proportional target footprint and sensor frame,
while its caption and text equivalent make clear that the artwork is not a
calibrated sky survey.

## Calculator technical figures

The 23 illustrated calculators pair a plain-language caption with one labelled
illustration below the workspace.
`components/diagrams/calculator-line-diagram.tsx` maps the 23 kinds to drawings
in `optics.tsx`, `sky.tsx` and `capture.tsx`. Field of View takes the current
telescope and accessories directly from the controls, including shared links.
Its sensor inset uses the calculated angles, sensor aspect ratio and effective
focal length. The star pattern illustrates a fixed set of angular offsets.

Modifier Effects, Resolution and Sampling, Sensor Tilt, Backfocus Spacing,
Guiding Ratio and Dew Heater pair the selected optical path with a close-up. The
other 16 calculators automatically display the telescope beside the full chart,
stacking the telescope above the chart on narrow screens. The original title,
chart description and equipment description are available together. Static
calculators use the versioned Field of View settings that My Equipment also
saves. They look up the preset in the small list of models and designs supplied
by the calculator layout. A missing, manual or unknown preset leaves the
instructional example in place. No equipment data is sent to the server.

The equipment diagram follows the selected optical design and accessories. The
framing simulator draws the sensor corners, target and angular scale using the
calculated geometry. Its compass indicates north and east.

The equipment view and saved rig on the home page share a front-camera cutaway.
The EdgeHD 11 uses it when the Fastar/HyperStar f/2 preset is selected. Removing
that preset restores rear focus. RASA 8, 11 and 14 use the front camera with
their built-in optics. A manual multiplier alone cannot identify a front-mounted
lens. Narrow panels keep the whole light path visible and enlarge the four main
labels. These schematics do not change the calculations. See
[Starizona’s HyperStar guide](https://starizona.com/blogs/tutorials/hyperstar-faqs)
and
[Celestron’s RASA design](https://www.celestron.com/products/cgx-800-rowe-ackermann-schmidt-astrograph-rasa-telescope).

The diagrams use blue-grey outlines for hardware, teal for optical components
and gold for rays or the main relationship. Dashed lines indicate references.
The shapes, labels and caption carry the meaning in both presentation and
academic views. Example figures use a 640 × 200 viewBox and expose their title
and caption as the accessible image name and description.

Narrow screens stack the selected telescope and close-up by default. They place
the caption above a keyboard-scrollable drawing. The “Fit diagram to screen”
checkbox scales the entire drawing to its container. Clearing it restores
full-size labels. This display preference has no effect on calculations, saved
equipment or shareable links.

Every calculator renders the shared `CalculatorExplainer` above its workspace.
Calculators with equipment context render a compact **Input sources** row from
the first paint. When a setup is restored, the row shows the rig name. Open it
to see the full name and the fields inherited from equipment, or an explanation
of which measurements the calculator needs separately. **My Equipment** stays
beside the summary, including when Filter Compatibility locks inherited sensor
dimensions. Mosaic Planning uses the same row for a Field of View handoff.

## Stable layouts during restoration

Compare rigs renders both saved-rig selectors above the bookmark inputs even
while local storage is being checked. The selectors stay disabled when there are
no choices. The bookmark inputs remain usable if storage cannot be read. My Rigs
keeps its link to My Equipment in the header.

The dashboard keeps four labelled metric positions and the planning shortcuts in
place. Before a setup exists, each metric explains its effect. The planner
renders its heading and section links before reading the saved observing plan.
The offline download button stays disabled during device checks. The main area
fills at least the first screen so the footer follows the workspace as it loads.

The sidebar reserves its initial width before the workspace renders. CSS selects
the icon rail at 961–1199 pixels. On larger screens the head script restores the
saved compact preference before the first paint. The sidebar contents follow the
available width, keeping the input and result columns in place when the
navigation becomes interactive.

Mosaic Planning reserves room for the first arcminute reading in each pair.
Filter Compatibility reserves space for millimetre values in the cards, meter
and breakdown. Longer readings can expand or wrap. Measurement precision and the
saved setup format are unchanged.

Desktop checks in `tests/e2e/layout-stability.spec.ts` hold the application
scripts until after the first paint. They compare the positions of the
multiplication signs and units after restoring equipment, including with
automatic and saved compact navigation. Chromium also checks for layout shift
entries during the load.

The mobile regression in `tests/e2e/layout-stability.spec.ts` compares input
coordinates in the server HTML and the interactive app at 390 × 844 CSS pixels,
both with and without equipment. It blocks application scripts on a separate
page to exercise the initial layout even when the browser cache is warm.

## Equipment configuration

Work Package 4 applies the control primitives to the production input hierarchy:

1. telescope source and searchable preset;
2. direct native focal length, aperture, and related focal ratio;
3. an ordered optical-modifier chain;
4. camera source and searchable preset;
5. physical sensor dimensions or pixel-resolution derivation;
6. binning or effective pixel grouping;
7. seeing; and
8. astronomical target.

Direct focal length is the default. The separate derived mode visibly makes
aperture and focal ratio responsible for focal length; read-only calculated
fields remain keyboard-focusable so their value and explanation are available to
assistive technology.

Telescope and camera state each retain an immutable snapshot of the most
recently selected preset. Moving to manual mode preserves every current value,
customised presets are marked in text, and Restore returns to that snapshot
rather than an unrelated default rig. The same inputs remain usable when the
server reports that the catalogue is unavailable.

Modifier presets may be added in optical-path order and visibly expose their
multiplier and compatibility notes. Manual modifiers cover reducers, flatteners,
Barlows, and custom factors not yet present in the curated catalogue. Every card
states whether its current multiplier changes effective focal length and focal
ratio. Customised catalogue multipliers can be restored to their own preset
baseline. The chain is bounded at eight entries so malformed or accidental
interaction cannot create unbounded work; removing or clearing entries returns
keyboard focus to a stable modifier control.

Target selection remains at the end of the equipment hierarchy. The framing
panel that follows it provides display-only zoom, frame rotation, and
landscape/portrait orientation before the graphic in DOM order. Those controls
alter only the pure framing geometry and never the optical calculation; frame
rotation and orientation can intentionally change the centred-fit assessment. A
semantic description list exposes the same target extent, position angle, field,
frame rotation, fit status, scale, source, and credit without requiring the
graphic. A concise target-and-fit message shares the existing polite result
status, while display-only zoom leaves that message unchanged.

## Presentation and Academic typography

Presentation view uses the system sans-serif family for headings and body text.
Academic view uses a compact Aptos, Segoe UI and Arial stack, white surfaces,
dark ink, teal measurements and violet selections. Both modes keep technical
values in a monospace family. There are no external font requests.

The view toggle updates the document colour scheme, browser theme colour and
accessible action label. Switching modes leaves the canonical inputs, results
and shared URLs unchanged. Printed reports omit the sidebar and toolbar.

## Planning and night vision

The dashboard leads from equipment setup and rig checks to targets, planning and
saved sessions. The equipment pages share links to Current setup, Saved rigs,
Compare and Compatibility. Tonight’s Planner keeps links to the observing site,
sky, session, export controls and saved sessions within reach. The four field
tools use calculator-specific measurements, summary panels and the same registry
as the original calculators.

The eye button switches the presentation to a red night view. The setting is
restored before page paint and uses an SVG colour matrix on the document so the
charts, artwork and controls change together. Print output is unfiltered. Device
brightness, operating system prompts and browser chrome remain under the user's
control. The ordinary Presentation and Academic views are still available.
