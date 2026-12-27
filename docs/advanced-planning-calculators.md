# Advanced planning calculators

The twelve specialist calculators from Work Package 30 show inputs and results
side by side when space permits. On phones, results follow the inputs. The main
answer comes first, with related limits and estimates beside or below it. The
governing equation, its plain-language explanation and a modelling note follow
the values. The technical diagram follows the workspace.

- Filter exposure pairs each channel’s priority and transmission in reading
  order. The corresponding results pair its time allocation and frame count.
- Integration shows the number of frames to capture for the whole target,
  including rejection allowance. Remaining accepted time accounts for the data
  already collected.
- A missing value, a value outside its bounds or a fractional count hides the
  estimates. The result panel links to the first field to correct. Enter zero
  explicitly where permitted, such as when no rejection is expected.
- Imaging window links to Tonight’s Planner after the estimate for a
  date-specific check of visibility and sky conditions.

The calculation functions live in `lib/calculations/advanced-planning.ts` and
have no React, browser, database or framework dependencies. UI definitions in
`features/advanced-planning` adapt those results for display without rounding
the calculation itself.

## Shared imaging train

Applicable fields inherit effective focal length, binned pixel size, binned
resolution or focal ratio from `astrotools.shared.imaging-train.v1`. Each page
stores its own specialist measurements separately. A changed shared train
updates only fields derived from equipment; ordinary navigation does not reset
sky measurements, planning targets or operational assumptions.

Plate Solving inherits focal length, effective pixel size and binned image
dimensions; Drizzle inherits binned dimensions; Autofocus inherits focal ratio.
The remaining advanced calculators display the saved rig only as available
context and explicitly state that their specialist measurements are not stored
in the equipment profile. They never claim that equipment values were applied
when no field is mapped.

## Interpretation limits

Optimal exposure, guiding, extinction, imaging-window, rotation and autofocus
outputs are planning models. Their pages name the missing real-world effects and
avoid presenting estimates as calibrated measurements. Measured electron rates,
local extinction, mount motion and actual focal travel should replace defaults
whenever available.
