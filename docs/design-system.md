# Design system

Work Package 2 establishes the first production visual and interaction layer. It
deliberately contains only primitives proven by the Field of View Lab; a generic
calculator registry or second-calculator abstraction is deferred until another
calculator requires one.

## Visual language

The system retains the demonstrator's observatory-dark surfaces, off-white
editorial typography, cyan measurement signals, and chartreuse decision accent.
All production values are named tokens in `app/globals.css`:

- semantic colours distinguish text, surfaces, interactive borders, focus,
  signals, and errors;
- body, editorial heading, and technical monospace font stacks have explicit
  roles;
- spacing, radius, minimum control size, and overlay shadow values are shared;
- the minimum interactive target is 44 by 44 CSS pixels;
- the decorative low-contrast border is never the sole boundary of an input.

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

At desktop widths, a fixed control rail sits beside the primary result,
visualisation, and detailed results. Below 900 CSS pixels the same DOM becomes a
single column in this reading order:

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

Each calculator pairs a plain-language caption with one labelled illustration.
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

Every calculator also renders the shared `CalculatorExplainer` before its
technical figure. It exposes the practical question, a concise purpose, an “In
words” description of the governing relationship, and calculator-specific input
guidance without requiring the collapsed reference panel to be opened.

`EquipmentInheritanceNotice` follows the figure when a saved rig is available.
It lists the exact fields inherited from equipment. When the calculator needs
only measurements that are not part of the equipment profile, it says so rather
than claiming that the rig was applied.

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
server reports that MySQL is unavailable.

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

Presentation view retains the editorial Georgia heading face and broad Arial
body text. Academic view switches the complete interface to a locally available,
normally proportioned technical sans-serif stack (`Aptos`, `Segoe UI`, then
Arial). Density comes from layout, sizing and spacing rather than a distorted or
overly narrow face. No webfont request, tracking service or layout-blocking
download is introduced. Headings gain a firmer technical weight while controls,
tables and ordinary text use the same readable family.

Academic view also changes the semantic colour tokens to a paper palette: white
surfaces, near-black ink, grey rules, dark teal measurements and a muted olive
decision accent. Panels lose decorative dark fills and shadows, while controls,
equations, diagrams and status treatments retain their boundaries and meaning at
WCAG AA contrast. Presentation view continues to use the original
observatory-dark palette.

All component surfaces, including the imaging-train diagram and Field of View
framing controls, use semantic surface tokens. The view toggle also updates the
document colour scheme, browser theme colour and its accessible action label so
browser chrome and assistive technology describe the active mode correctly.

The current homepage reflects the equipment-first product architecture. Its two
primary routes are the named equipment workspace and consolidated calculation
dossier. The rig-flow figure explains shared context, the workflow explains
bookmark-to-PDF use, and a semantic grouped index links all twenty-three
specialist calculators without reverting to a tall unstructured action list.
