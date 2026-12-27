# Mosaic Planning Calculator

- Status: Work Package 19

The calculator at `/calculators/mosaic-planning` uses the saved effective focal
length and sensor dimensions to calculate exact single-panel field of view. It
then finds the smallest aligned rectangular grid that covers the entered target
extent with the requested adjacent-panel overlap.

Enter the effective focal length, then the sensor and target dimensions in width
and height order. Enter zero for a plan without overlap. A blank field or a
value outside the valid range pauses the calculation, and the results panel
links to the first field to check. Overlap must be at least 0% and less than
100%.

The plan shows columns × rows, total panels and total integration first. The
remaining results give field size, achieved coverage, overlap and edge margin.
The plan assumes target and sensor axes are aligned. Allow extra margin for
rotation, distortion, dithering, plate-solving error and stacking crops.

## Transfer from Field of View

When opened from the framing simulator, the calculator uses the current
effective focal length, sensor dimensions in the displayed orientation and the
target's full extent projected onto those axes. It preserves the last overlap
and time per panel. The mosaic grid remains rectangular in those axes. No
additional rotation is applied.

The transfer uses a bounded, validated `#framing=` URL fragment. Its numbers
stay out of the HTTP request. Invalid fragments fall back to the normal local
settings. Editing a value removes the transfer fragment so reloading preserves
the new settings.
