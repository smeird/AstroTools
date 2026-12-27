# Accessibility

Astrotools targets WCAG 2.2 AA. Every user-facing package must preserve semantic
landmarks, complete keyboard operation, visible focus, 44 by 44 CSS-pixel touch
targets, sufficient contrast, reduced-motion support, useful live-result
announcements, and non-visual equivalents for framing graphics.

Automated checks complement, but do not replace, the manual keyboard and
screen-reader evidence required by the implementation plan.

## Workspace navigation checks

The navigation suite in `tests/e2e/navigation.spec.ts` exercises all registered
calculator links, the selected page, collapsed controls, drawer dismissal,
keyboard search, empty results, focus restoration and both dashboard palettes.
The mobile and desktop versions share link names and destinations. The skip link
is the first keyboard stop and the calculator input shortcut targets a focusable
workspace. The report print stylesheet removes the navigation and restores the
full page width.

## Work Package 2 evidence

Evidence recorded on 29 July 2026:

- Vitest exercises the visible labels, linked descriptions and errors, raw
  numeric edits, range value text, native radio keyboard behaviour, editable
  combobox keyboard and pointer behaviour, semantic result cards, one scoped
  live region, and logical reading order.
- Playwright runs the production build in Chromium, Firefox, WebKit, Pixel 7,
  and iPhone 15 profiles. All 45 checks pass.
- `@axe-core/playwright` scans the default calculator, expanded combobox, and
  invalid numeric-field states against WCAG 2 A/AA, WCAG 2.1 A/AA, and WCAG 2.2
  AA tags. No serious or critical findings remain.
- Browser checks prove a complete keyboard journey through the reference
  controls, visible focus, 44 by 44 CSS-pixel minimum pointer targets, reduced
  motion, and no page-level overflow at 320 CSS pixels or after 200% text
  scaling.
- The in-app browser was used to inspect the 1440-pixel desktop and 390-pixel
  mobile compositions, operate the combobox, and inspect valid and invalid
  calculation states. The mobile page reported zero horizontal overflow.

The visualisation is labelled as illustrative and has a textual equivalent that
reports the current angular field. Sampling state is always written in text;
colour is supplementary.

## Work Package 4 evidence

Evidence recorded on 30 July 2026:

- Reducer and component tests cover the prescribed input order, labelled direct
  and derived focal-length modes, preset/manual transitions, textual
  customisation status, deterministic restore behaviour, unavailable-catalogue
  fallback, modifier limits, and read-only calculated inputs.
- Playwright exercises the real seeded MySQL catalogue rather than browser
  fixtures. It covers searchable equipment and target selection, an ordered
  reducer, complete manual override and restore journeys, binning, seeing, and
  proof that those interactions issue no XHR or Fetch requests. All 60 checks
  pass across Chromium, Firefox, WebKit, Pixel 7, and iPhone 15 profiles.
- Axe scans the configured page, an expanded combobox, a manual modifier, and an
  invalid numeric state. Serious and critical findings are release-blocking.
- Keyboard checks verify key milestones in the prescribed control hierarchy and
  operate the editable combobox and native radio patterns without a pointer.
  Dynamic modifier removal and clearing explicitly return focus to a stable
  control. The 44 by 44 CSS-pixel target, visible-focus, reduced-motion, 320
  CSS-pixel, and 200% content-zoom checks remain part of every supported browser
  profile.
- The in-app browser was used to inspect the server-rendered MySQL preset state,
  search and select a telescope, review the desktop composition, and operate a
  typed manual Barlow at a 375 CSS-pixel mobile viewport. The mobile document
  reported no horizontal overflow.

## Work Package 5 evidence

Evidence recorded on 30 July 2026:

- Unit and component tests cover the simulator's text equivalent, fit and
  cropping language, display-only zoom, rotation, orientation, asset credits,
  illustrative-image disclosure, and target-control reading order.
- The seeded catalogue provides a recognisable local illustration, credit,
  licence, source, and verification date for each of the six initial targets.
  Repository tests reject unsafe paths, missing files, scripts, animation, and
  external references in those assets.
- Playwright checks the production build in Chromium, Firefox, WebKit, Pixel 7,
  and iPhone 15 profiles. It exercises the six target illustrations, exact zoom
  invariance, independent rotation and orientation, minimum pointer targets,
  reduced motion, and the full keyboard order into the simulator.
- Axe scans include the transformed simulator state with display zoom, frame
  rotation, and portrait orientation. Serious and critical findings remain
  release-blocking.
- Firefox's scrollable-element keyboard behaviour is covered explicitly: the
  combobox popup is excluded from sequential Tab navigation while remaining
  exposed as the controlled ARIA listbox.
- Desktop and 375 CSS-pixel mobile compositions were inspected in the in-app
  browser. The proportional target and sensor outlines, grid, scale bar, text
  equivalent, attribution, and no-overflow mobile layout were reviewed.

## Work Package 6 evidence

Evidence recorded on 30 July 2026:

- Direct MathML elements preserve fractions, roots, subscripts, powers,
  products, and equation tables. The mathematical content is not replaced by an
  ARIA text label; every card also provides visible words and a semantic
  variable/unit definition list.
- Symbolic and substituted expressions sit outside the single restrained live
  region. Current control changes therefore update the mathematics without
  repeatedly announcing the full derivation.
- Each expression has a visible caption and a bounded keyboard-focusable
  horizontal viewport. Component and Playwright checks prove that long
  expressions remain locally scrollable without page overflow at 320 CSS pixels
  and 200% text enlargement.
- The millimetre/inch radio control is labelled, described, keyboard-operable,
  and presentation-only. Automated tests prove the angular field, image scale,
  sampling assessment, target geometry, canonical inputs, and preset state do
  not change with units.
- Axe scans cover default and inch modes across Chromium, Firefox, WebKit, Pixel
  7, and iPhone 15 profiles. Serious and critical findings remain
  release-blocking.

Native MathML was selected because the top-level element has an implicit math
role and is widely available in current browser engines. The implementation
follows [MathML Core](https://www.w3.org/TR/mathml-core/) and the
[W3C MathML accessibility guidance](https://www.w3.org/TR/mathml4/#accessibility).

## Work Package 7 evidence

Evidence recorded on 30 July 2026:

- Shared configuration state is resolved before the first client render, so
  controls, preset labels, results, and framing geometry do not flash from a
  default state or trigger a hydration announcement.
- `Copy link` remains a native keyboard-operable button with a stable label and
  retained focus. A separate, initially empty polite status reports success,
  clipboard failure, or an invalid current form without placing an interactive
  element inside the calculated-result status.
- Clipboard failure exposes a labelled, read-only URL field without moving
  focus. Its width and overflow are bounded at 320 CSS pixels and 200% text
  enlargement.
- Invalid recognised URL values produce a visible static `role=note`, not an
  alert or live announcement. The note uses fixed field labels and never
  reflects raw query text.
- Component tests cover success, failure, focus retention, invalid forms, and
  first-render hydration. Playwright covers complete keyboard order, minimum
  pointer size, fresh-context reproduction, invalid-URL recovery, mobile
  overflow, and the absence of browser API writes during local interaction.

## Manual release checks still required

Automated evidence is not a screen-reader conformance claim. Before the Release
1 accessibility gate is signed off, record keyboard operation at 200% browser
zoom and at least one current VoiceOver/Safari or NVDA/Firefox session,
including the combobox, live result, invalid-field recovery, visualisation
equivalent, result description list, navigation by mathematical expression,
equation speech, braille structure where available, and unit switching. Work
Package 6 automated evidence is not presented as a screen-reader conformance
claim. This evidence is scheduled for Work Package 8's manual-accessibility
deliverable and remains a Release 1 gate.
